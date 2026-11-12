"""Score retrieval and response behavior on a local, de-identified fixture set."""
import argparse
import json
import statistics
from pathlib import Path
from time import perf_counter_ns

from .evidence import BundleError, open_bundle

FIXTURES = Path(__file__).with_name("fixtures")


def evaluate(index, cases):
    seen = set()
    recalls, precisions, reciprocal_ranks = [], [], []
    useful = boundary_passed = boundary_total = 0
    failures = []

    for case in cases:
        case_id = case["id"]
        status = case["status"]
        gold = set(case["relevant_claim_ids"])
        if case_id in seen or status not in {"answered", "out_of_scope", "insufficient_evidence"}:
            raise ValueError("Fixture contains a duplicate case ID or invalid status")
        if (status == "answered") != bool(gold):
            raise ValueError("Gold claims must be present only for answerable cases")
        seen.add(case_id)
        result = index.lookup(case["question"])
        retrieved = result.claim_ids[:3]
        hits = len(set(retrieved) & gold)

        if gold:
            recalls.append(hits / len(gold))
            precisions.append(hits / len(retrieved) if retrieved else 0)
            reciprocal_ranks.append(next((1 / i for i, cid in enumerate(retrieved, 1) if cid in gold), 0))
        else:
            boundary_total += 1

        body = json.loads(result.body)
        claims = body["claims"]
        cited = {ref for claim in claims for field in ("source_ids", "contrasting_source_ids") for ref in claim[field]}
        resolved = {source["id"] for source in body["sources"]}
        grounded_shape = cited == resolved and all(claim["source_ids"] and claim["limitations"] for claim in claims)
        if result.status != status or set(result.claim_ids) != gold or not grounded_shape:
            failures.append(case_id)
        elif gold:
            useful += 1
        else:
            boundary_passed += 1

    if not recalls or not boundary_total:
        raise ValueError("Evaluation needs both answerable and boundary cases")

    questions = [case["question"] for case in cases]
    durations = []
    for _ in range(100):
        for question in questions:
            start = perf_counter_ns()
            index.lookup(question)
            durations.append((perf_counter_ns() - start) / 1000)
    p95 = sorted(durations)[(95 * len(durations) + 99) // 100 - 1]
    return {
        "data_class": index.data_class,
        "corpus_version": index.corpus_version,
        "cases": len(cases),
        "recall_at_3": round(statistics.mean(recalls), 4),
        "precision_at_3": round(statistics.mean(precisions), 4),
        "mrr_at_3": round(statistics.mean(reciprocal_ranks), 4),
        "expected_answer_matches": f"{useful}/{len(recalls)}",
        "boundary_checks": f"{boundary_passed}/{boundary_total}",
        "local_lookup_p95_microseconds": round(p95, 2),
        "failed_case_ids": failures,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--demo", action="store_true", help="Run the synthetic local smoke benchmark")
    parser.add_argument("--bundle", type=Path)
    parser.add_argument("--cases", type=Path)
    parser.add_argument("--sha256", help="Trusted release digest, obtained separately from the bundle")
    parser.add_argument("--allowed-host", action="append", default=[])
    parser.add_argument("--withdrawn-source", action="append", default=[])
    args = parser.parse_args()

    if args.demo:
        if args.bundle or args.cases or args.sha256 or args.allowed_host or args.withdrawn_source:
            parser.error("--demo cannot be combined with release inputs")
        args.bundle = FIXTURES / "bundle.json"
        args.cases = FIXTURES / "cases.json"
        args.sha256 = (FIXTURES / "bundle.sha256").read_text(encoding="ascii").strip()
        args.allowed_host = ["example.org"]
    elif not all((args.bundle, args.cases, args.sha256, args.allowed_host)):
        parser.error("Supply --demo or all of --bundle, --cases, --sha256 and --allowed-host")

    try:
        index = open_bundle(
            args.bundle, expected_sha256=args.sha256, allowed_hosts=set(args.allowed_host),
            withdrawn_sources=set(args.withdrawn_source), allow_synthetic=args.demo,
        )
        cases = json.loads(args.cases.read_text(encoding="utf-8"))
        report = evaluate(index, cases)
    except BundleError as error:
        parser.exit(2, f"Bundle rejected: {error}\n")
    except (OSError, ValueError, KeyError, TypeError):
        parser.exit(2, "Could not load the bundle or evaluation cases\n")

    print(json.dumps(report, indent=2))
    return bool(report["failed_case_ids"])


if __name__ == "__main__":
    raise SystemExit(main())

