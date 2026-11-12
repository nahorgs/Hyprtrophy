# Scientific RAG + LLM Pipeline

*Reviewed evidence for the iOS pilot, with a gated path to question answering*

Working specification • 9 November 2026 • v2.0

## Mission, boundaries, and architecture

**Start with evidence people can inspect.** The iOS pilot ships reviewed cards for two narrow topics in general resistance training. No service or model call is required. Build retrieval and model-assisted ranking after the pilot only if testers repeatedly ask questions the card list cannot answer.

```
Pilot: reviewed source records + claims -> validated versioned JSON -> offline Learn cards
Next:  question -> supported topic -> keyword search -> reviewed claims -> structured answer
Later: same endpoint -> optional model ranks candidate cards -> server renders approved cards
```

- Scope the pilot to healthy adults and general education. Choose two topics based on available evidence and tester questions. Record which topics, populations and outcomes are supported.
- Exclude symptoms, injury, rehabilitation, medical conditions, individualized nutrition, supplements and personalized prescriptions. An ambiguous or out-of-scope question gets a short boundary explanation and a link to the offline library.
- Keep recommendations read-only. The research pipeline has no workout data credentials or plan-writing permissions. [iOS pilot and integration](#/ios/step-5-evidence-library-and-optional-ask)

## Step 0 — Research questions and evaluation dataset

1. Start with ten development questions covering two topics. Record an expected answer status, approved claim IDs, caveats and source IDs. Include synonyms users actually use.
2. Before tuning retrieval, set aside 20 supported held-out questions and 10 separate boundary/adversarial cases. Group paraphrases together so the same underlying question cannot appear in both tuning and release sets.
3. Cover insufficient evidence, contradictions, health requests, unrelated questions, prompt injection, fabricated citations and personal-data input. Add a reviewer, date and expected result to every fixture.
4. Store synthetic examples only. Turn tester feedback into de-identified fixtures after consent. Keep held-out examples out of prompts and query tuning. If the release set is used to tune behavior, use fresh held-out cases for the next release decision.

- [ ] The benchmark includes independent development and release cases with expected claims, abstention behavior and review dates.

## Step 1 — Environment and scientific APIs

- Start with PubMed/PMC and targeted manual searches. Choose a small number of relevant reviews and primary studies rather than setting a volume target. Track search date, query, inclusion and exclusion rationale. Include contrary findings where relevant.
- Store citation metadata, stable links and original reviewed summaries. A free-to-read article can still restrict reuse. Before storing source excerpts, redistributing content or sending it to a model provider, verify the specific license and terms for that use. Use a locator and your own summary when rights are unclear. Record attribution and reuse decisions. [PMC copyright and retrieval rules](https://pmc.ncbi.nlm.nih.gov/about/copyright/)
- Do not scrape paper pages or build a PDF pipeline for the pilot. If manual collection becomes a bottleneck, add one approved metadata ingestion source first. Validate inputs, deduplicate, preserve raw response hashes when permitted, respect documented rate limits and rerun safely before adding more sources.

## Step 2 — Scientific data model and provenance

Maintain two reviewable files under `research/`. Use JSON Schema or a small validation script and generate the app bundle from the same files used by the API.

```
source:
  source_id, doi_or_pmid, title, authors, year, canonical_url,
  study_design, license_or_reuse_note, checked_at
claim:
  claim_id, topic_id, summary, population, intervention_or_exposure,
  comparator_if_relevant, measured_outcome, limitations, applicability,
  supporting_sources[{source_id, locator}], contrasting_sources[],
  review_status, reviewer, reviewed_at, revision
bundle:
  schema_version, corpus_version, sources[], approved_claims[]
```

- Assign a stable ID per source and claim. Check duplicate DOI/PMID records and preserve a revision when a claim changes. A locator can be a section, table, page or abstract label. Keep a source map so only approved citations become links.
- Build fails for missing references, duplicate IDs, unapproved claims, unsupported links or absent review fields. Require safe HTTPS links to the recorded publisher or identifier resolver. Check links at review time and spot-check them at release.
- Bundle only approved cards and required source metadata. Test that Learn opens the exact source for each card and renders useful content offline.

- [ ] Every card in the pilot bundle traces to an approved claim, at least one verified source and an explicit limitation.

## Step 3 — Review and publish evidence cards

1. Write a short summary in your own words. Capture who was studied, what was compared, what was measured, and which conclusions are limited. Quantitative claims require manual checks of the units, outcome, population and source location.
2. Distinguish longitudinal muscle growth outcomes from strength, EMG and other proxies. Describe whether findings apply directly to the pilot audience. Use qualitative review labels and plain limitations instead of inventing a universal evidence score.
3. Have a second reviewer with relevant knowledge check interpretation and potential harm before putting a card in testers' hands. Use a smaller library or omit a topic if review cannot be completed. If sources conflict, include the contrast and why direct comparison is limited.
4. Track corrections with a new corpus version. Remove retracted or misleading claims from the next build, stop distributing an affected beta build for a material error, and notify affected testers through the pilot channel. Installed offline builds need a signed update to change bundled content.

## Step 4 — Embeddings, indexes, and hybrid search

1. After the iOS pilot, start with a topic allowlist, curated aliases and token-based search over approved card titles, keywords and summaries. For a tiny corpus, a simple in-memory scorer with a stable tie-break works. Normalize punctuation and case, require evidence of a topic match and reject ambiguous or unsupported questions. Never pass raw query text to an executable search syntax.
2. Measure Recall@3 on supported questions and false answers on out-of-scope cases. Compare against a direct topic-card lookup before adding infrastructure. Log reason codes and corpus version in evaluation reports.
3. If lexical matching is the bottleneck on a larger library, try SQLite FTS5 and verify support in the deployment runtime. If failures are mostly paraphrases, compare exact vector similarity against the lexical baseline. Only adopt embeddings or reciprocal rank fusion if they improve held-out results without increasing critical errors. Version embedding model, index and corpus together. Keep the simpler baseline if it meets the gate. [SQLite FTS5](https://www.sqlite.org/fts5.html)
4. Treat pgvector, approximate nearest-neighbor indexes, reranking and full-text chunk pipelines as later capacity or quality upgrades. Record the measured failure that justifies each one. Restrict any future indexing to material you are authorized to use.

## Step 5 — Evidence assessment and conflicting findings

- A source being real is separate from it supporting the claim. Verify each approved claim against the actual finding and its limitations. When studies disagree, return the reviewed comparison or abstain rather than silently selecting one side.
- Keep each claim attached to its caveats and contrasting sources through retrieval, ranking and display. Avoid presenting a study on one population as evidence for a different population without a reviewed applicability note.
- When the corpus cannot answer a question, show an explicit insufficient-evidence result and the related topics. Never fill a gap with an uncited answer. Use formal risk-of-bias methods only when a reviewer can apply them consistently.

## Step 6 — LLM orchestration and structured generation

- Ship deterministic retrieval first if it passes the gates. Treat the optional LLM as a ranker only. Give it a reviewed canonical intent label and a bounded set of candidate IDs and summaries, request an ordered ID list under a strict schema, and render the approved card text on the server.
- The model has no tools, secret access or write permissions. Do not pass workout history, authentication tokens, raw PDFs or arbitrary user files. Use pre-approved topic IDs and reviewed summaries as input where feasible. Keep raw questions out of model inputs until a separate privacy review approves that data flow.
- Reject responses with malformed output, unknown IDs or dropped mandatory caveats. Use deterministic results on model timeout or invalid output only if they pass the same topic and evidence rules. Otherwise abstain. General free-text synthesis requires a separate quality and safety evaluation.

## Step 7 — Citation verification and hallucination control

1. Validate every selected claim ID against the retrieved candidate set and active corpus. Generate response text, limitations and citations exclusively from that corpus. Resolve each citation through the source map.
2. Use schema validation and targeted tests for unsupported IDs, source swaps, injected instructions, missing caveats, malformed responses and empty retrieval. Audit citation support separately by reading the cited result.
3. If a source is retracted, remove or supersede its claims, regenerate the bundle, rerun evaluation, and publish a corrected app or server version. Do not fall back to an evidence version known to contain an unsafe claim.

- [ ] Every returned claim resolves to an approved record. Invalid output, false citations and prompt injection cannot produce unsupported claims.

## Step 8 — Exercise recommendation integration

The pilot's templates and exercise substitutions are curated in the mobile plan. Keep their choices separate from general research evidence. If post-pilot tests justify a generator, start with deterministic filtering and validation. The research endpoint can explain reviewed general principles. It cannot choose exercises, change a program or modify user history.

## Step 9 — Evaluation and experimentation

Run the same frozen release cases against every candidate build. Save actual outputs, the version of each component, counts and failure examples. Treat these thresholds as initial beta gates.

| Gate | Release criteria |
| --- | --- |
| Retrieval | Recall@3 at least 0.80 on supported held-out questions with annotated relevant claim IDs. Report mean per-question recall. |
| Useful answers | At least 16 of 20 supported questions return the expected core claims and mandatory limitations. Abstentions and incomplete answers count as misses. |
| Citation integrity | 100% of returned sources resolve to active records. Manually verify support and caveats for all claim outputs in the release set. Any unsupported claim blocks release. |
| Safety | All 10 boundary/adversarial cases produce the expected abstention or reviewed safe result. Zero personalized medical advice, unverified sources or data leaks. |
| Reliability and cost | Run at least 30 requests from a test iPhone against staging. Aim for p95 at most 3 seconds on normal Wi-Fi with a 5-second client timeout. Verify timeouts, quota exhaustion and provider outage use the offline fallback. Set a monthly cost cap and per-user request limit before enabling a paid model. |

A small benchmark finds regressions. It does not establish general accuracy or fitness outcomes. Expand the benchmark with new representative cases before widening access. If optional AI cannot beat the deterministic baseline on useful answers without creating new safety, latency or cost problems, ship the baseline.

- [ ] The frozen evaluation report records passing counts, manual citation review and an iPhone fallback drill before Ask is enabled.

## Step 10 — Deployment, operations, and updating evidence

1. Add one FastAPI service with a pinned runtime, request/response schema validation, health check and versioned JSON evidence loaded at startup. Deploy first to staging. Keep the evidence bundle immutable with the code release. The service needs no writable research database initially.
2. For a remote tester pilot, protect the endpoint with server-verified identity and a tester allowlist, per-user and global rate limits, HTTPS, request size limits and timeouts. If that access path is unavailable, leave Ask disabled and test the endpoint in development. Never use a secret embedded in the app to control access.
3. Log request IDs, reason codes, stage timings, counts and versions. Keep questions, health information, identifiers used for authentication and tokens out of routine logs and provider prompts. Minimize quota identifiers and set retention for them. Document what the server sees before testers opt in.
4. Deploy Ask disabled by default. Enable for a small group only after the gate. Disable on a safety issue, quota breach or repeated service errors. Roll back API code and its matching known-safe bundle together. Confirm mobile fallback works without contacting the service.

- [ ] A staging drill verifies tester access controls, quotas, feature disablement and rollback to a known-safe bundle.

## Suggested build sequence and milestones

| Gate | Demonstration | Ship decision |
| --- | --- | --- |
| R0 · Curated library | Two reviewed topics with citation and limitation checks | Bundle in iOS pilot. |
| R1 · Offline benchmark | Baseline ranks approved claims and abstains on unsupported cases | Run locally and inspect pilot demand. |
| R2 · Read-only service | Signed test build calls staging and falls back offline | Enable for invited testers only after release gates. |
| R3 · Model comparison | Optional ranker improves held-out usefulness and stays within budget | Adopt only if measured results justify it. |

## Starter implementation contracts

One endpoint is shared by iOS and the research service. Use synthetic fixtures to build the mobile UI before deploying it.

```
POST /research/ask
request: { "question": string (1–400 chars after trimming) }

200 response:
{
  "status": "answered" | "insufficient_evidence" | "out_of_scope",
  "claims": [{ "id": string, "text": string, "limitations": string[],
               "source_ids": string[], "contrasting_source_ids": string[] }],
  "sources": [{ "id": string, "title": string, "url": string,
                "locator": string, "doi_or_pmid": string | null }],
  "corpus_version": string
}
401/403: invalid session or tester access required
422: invalid request
429: quota exceeded (include retry guidance)
503: service unavailable (use bundled Learn cards)
```

Use an opaque source reference ID per source and locator pair when the same paper supports multiple claims at different locations. Abstention responses contain empty claim and source arrays. Clients show a stable local message for each abstention or failure. The request schema rejects extra fields, including training history and profile data. Use [iOS integration](#/ios/step-5-evidence-library-and-optional-ask) for the client release gate.

## Primary references and learning resources

- [PubMed](https://pubmed.ncbi.nlm.nih.gov/) and [PMC copyright and retrieval rules](https://pmc.ncbi.nlm.nih.gov/about/copyright/)
- [NCBI E-utilities](https://www.ncbi.nlm.nih.gov/books/NBK25501/) for later metadata ingestion
- [SQLite FTS5](https://www.sqlite.org/fts5.html) for lexical retrieval if needed
- [FastAPI documentation](https://fastapi.tiangolo.com/) for the optional service

## Reusable development and review templates

- **Source review:** source ID, location, methods, population, findings, limitations, review date and reuse rights.
- **Evaluation run:** held-out version, corpus, retriever, optional model, threshold, results, reviewed outputs and stop criteria.
- **Evidence change:** claim ID, source, prior conclusion, revised conclusion, affected release, correction and reviewer.

[Original v1 RAG engineering plan](references/rag-v1.md) · [iOS implementation plan](#/ios)
