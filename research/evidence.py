"""Local reference implementation for reviewed HypertrophyIQ evidence."""
import hashlib
import hmac
import json
import re
import unicodedata
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from types import MappingProxyType
from urllib.parse import urlsplit

MAX_BUNDLE_BYTES = 2 * 1024 * 1024
MAX_QUESTION_CHARS = 400
MAX_CLAIMS_PER_ANSWER = 3


class BundleError(ValueError):
    """An evidence artifact cannot be admitted."""


def require(condition, message):
    if not condition:
        raise BundleError(message)


def unique_json_keys(pairs):
    record = {}
    for key, value in pairs:
        require(key not in record, "Duplicate JSON field")
        record[key] = value
    return record


def object_fields(record, fields):
    require(type(record) is dict and record.keys() == set(fields.split()), "Unexpected record fields")


def plain(value, maximum=600):
    require(
        isinstance(value, str) and len(value) <= maximum and bool(value.strip())
        and not any(unicodedata.category(char).startswith("C") for char in value),
        "Invalid plain text field",
    )
    return value


def review_date(value):
    require(isinstance(value, str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value),
            "Expected an ISO review date")
    try:
        date.fromisoformat(value)
    except ValueError as error:
        raise BundleError("Invalid review date") from error


def identifier(value):
    require(
        isinstance(value, str) and re.fullmatch(r"[a-z0-9][a-z0-9._-]{0,63}", value),
        "Invalid stable ID",
    )
    return value


def records(value, maximum, minimum=0):
    require(type(value) is list and minimum <= len(value) <= maximum, "Invalid list size")
    return value


def add_unique(mapping, key, value):
    require(key not in mapping, "Duplicate stable ID or normalized alias")
    mapping[key] = value


def normalize_question(question):
    if not isinstance(question, str) or not 1 <= len(question) <= MAX_QUESTION_CHARS:
        return None
    if any(unicodedata.category(char).startswith("C") for char in question):
        return None
    folded = unicodedata.normalize("NFKC", question).casefold()
    key = " ".join(folded.split()).rstrip("?.! ").strip()
    return key if 1 <= len(key) <= MAX_QUESTION_CHARS else None


def validate_url(url, hosts):
    plain(url, 500)
    # Exclude forms whose browser interpretation can differ from urlsplit.
    require(
        url.startswith("https://") and not any(char.isspace() or char == "\\" for char in url),
        "Expected a canonical HTTPS citation",
    )
    try:
        parsed = urlsplit(url)
        require(
            parsed.hostname in hosts and parsed.netloc.lower() == parsed.hostname
            and bool(parsed.path) and not parsed.query,
            "Citation host or URL is outside the release policy",
        )
    except ValueError as error:
        raise BundleError("Invalid or unapproved citation URL") from error
    return url


def claim_refs(items, sources, refs, *, minimum=0):
    ids = []
    for item in records(items, 12, minimum):
        object_fields(item, "source_id locator")
        source_id = identifier(item["source_id"])
        require(source_id in sources, "Claim references an unavailable source")
        locator = plain(item["locator"], 180)
        digest = hashlib.sha256(locator.encode("utf-8")).hexdigest()
        ref_id = f"{source_id}:{digest}"
        require(ref_id not in ids, "Duplicate citation within claim")
        refs.setdefault(ref_id, {**sources[source_id], "id": ref_id, "locator": locator})
        ids.append(ref_id)
    return ids


@dataclass(frozen=True)
class Result:
    status: str
    claim_ids: tuple
    body: bytes


def answer(status, corpus_version, claims=(), citations=()):
    payload = {
        "status": status,
        "claims": list(claims),
        "sources": list(citations),
        "corpus_version": corpus_version,
    }
    return Result(
        status,
        tuple(claim["id"] for claim in claims),
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8"),
    )


class EvidenceIndex:
    """Prebuilt responses keyed by exact reviewed aliases."""

    def __init__(self, aliases, fallback, corpus_version, data_class):
        self._aliases = MappingProxyType(aliases)
        self._fallback = fallback
        self.corpus_version = corpus_version
        self.data_class = data_class

    def lookup(self, question):
        return self._aliases.get(normalize_question(question), self._fallback)


def open_bundle(path, *, expected_sha256, allowed_hosts, withdrawn_sources=(), allow_synthetic=False):
    """Read a bounded artifact and apply the release trust policy."""
    with Path(path).open("rb") as stream:
        raw = stream.read(MAX_BUNDLE_BYTES + 1)
    return compile_bundle(raw, expected_sha256=expected_sha256, allowed_hosts=allowed_hosts,
                          withdrawn_sources=withdrawn_sources, allow_synthetic=allow_synthetic)


def compile_bundle(raw, *, expected_sha256, allowed_hosts, withdrawn_sources=(), allow_synthetic=False):
    """Trust policy is supplied separately from the candidate bytes."""
    require(
        isinstance(expected_sha256, str) and re.fullmatch(r"[0-9a-f]{64}", expected_sha256),
        "Expected a release-pinned SHA-256 digest",
    )
    require(len(raw) <= MAX_BUNDLE_BYTES, "Evidence bundle exceeds size limit")
    require(
        hmac.compare_digest(hashlib.sha256(raw).hexdigest(), expected_sha256),
        "Evidence bundle differs from approved release",
    )

    try:
        bundle = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_json_keys)
    except BundleError:
        raise
    except (ValueError, RecursionError) as error:
        raise BundleError("Invalid evidence JSON") from error

    object_fields(bundle, "schema_version corpus_version data_class sources approved_claims intents")
    require(type(bundle["schema_version"]) is int and bundle["schema_version"] == 1, "Unsupported schema version")
    version = identifier(bundle["corpus_version"])
    data_class = bundle["data_class"]
    require(
        data_class == "reviewed" or (allow_synthetic and data_class == "synthetic"),
        "Evidence data class is disabled for this runtime",
    )

    sources = {}
    external_ids = set()
    for source in records(bundle["sources"], 500, 1):
        object_fields(source, "source_id doi_or_pmid title canonical_url checked_at license_or_reuse_note")
        source_id = identifier(source["source_id"])
        require(source_id not in withdrawn_sources, "Bundle contains a withdrawn source")
        external_id = source["doi_or_pmid"]
        if external_id is not None:
            normalized_id = plain(external_id, 150).strip().casefold()
            require(re.fullmatch(r"(?:[1-9][0-9]*|10\.[0-9]{4,9}/\S+)", normalized_id),
                    "Expected a bare DOI or PMID")
            require(normalized_id not in external_ids, "Duplicate DOI or PMID")
            external_ids.add(normalized_id)
        else:
            require(data_class == "synthetic", "Reviewed sources require a DOI or PMID")
        review_date(source["checked_at"])
        plain(source["license_or_reuse_note"], 400)
        add_unique(sources, source_id, {
            "title": plain(source["title"], 200),
            "url": validate_url(source["canonical_url"], allowed_hosts),
            "doi_or_pmid": external_id,
        })

    claims = {}
    topics = {}
    refs = {}
    for claim in records(bundle["approved_claims"], 500, 1):
        object_fields(claim,
            "claim_id topic_id summary population measured_outcome applicability limitations "
            "supporting_sources contrasting_sources review_status prepared_by reviewer reviewed_at revision")
        claim_id = identifier(claim["claim_id"])
        require(claim["review_status"] == "approved", "Claim lacks approval")
        author = plain(claim["prepared_by"], 80).strip().casefold()
        reviewer = plain(claim["reviewer"], 80).strip().casefold()
        require(author != reviewer, "Claim requires an independent reviewer")
        review_date(claim["reviewed_at"])
        require(type(claim["revision"]) is int and claim["revision"] >= 1, "Invalid claim revision")
        support = claim_refs(claim["supporting_sources"], sources, refs, minimum=1)
        contrast = claim_refs(claim["contrasting_sources"], sources, refs)
        require(set(support).isdisjoint(contrast), "Citation cannot support and contrast the same claim at the same locator")
        limitations = [plain(value) for value in records(claim["limitations"], 8, 1)]
        topics[claim_id] = identifier(claim["topic_id"])
        add_unique(claims, claim_id, {
            "id": claim_id,
            "text": plain(claim["summary"]),
            "limitations": [
                f"Population — {plain(claim['population'], 200)}",
                f"Measured outcome — {plain(claim['measured_outcome'], 200)}",
                f"Applicability — {plain(claim['applicability'], 300)}",
                *limitations,
            ],
            "source_ids": support,
            "contrasting_source_ids": contrast,
        })

    aliases = {}
    intent_ids = set()
    for intent in records(bundle["intents"], 250, 1):
        object_fields(intent, "intent_id topic_id aliases claim_ids")
        intent_id = identifier(intent["intent_id"])
        require(intent_id not in intent_ids, "Duplicate intent ID")
        intent_ids.add(intent_id)
        topic = identifier(intent["topic_id"])
        selected_ids = [identifier(value) for value in records(intent["claim_ids"], MAX_CLAIMS_PER_ANSWER)]
        require(len(set(selected_ids)) == len(selected_ids), "Repeated claim in intent")
        require(all(topics.get(value) == topic for value in selected_ids), "Intent references an unknown or out-of-topic claim")
        selected = [claims[value] for value in selected_ids]
        ref_ids = dict.fromkeys(ref_id for claim in selected
            for field in ("source_ids", "contrasting_source_ids") for ref_id in claim[field])
        result = answer(
            "answered" if selected else "insufficient_evidence",
            version, selected, [refs[ref_id] for ref_id in ref_ids],
        )
        for alias in records(intent["aliases"], 40, 1):
            normalized = normalize_question(alias)
            require(normalized is not None, "Invalid approved question alias")
            add_unique(aliases, normalized, result)

    return EvidenceIndex(aliases, answer("out_of_scope", version), version, data_class)
