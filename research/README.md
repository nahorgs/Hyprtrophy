# HypertrophyIQ research implementation

This is the local R0/R1 reference implementation for the [HypertrophyIQ RAG engineering plan](https://hypertrophyiq-development-docs.cabledcrab2.chatgpt.site/#/rag). It applies the BASWE *Everything to know about RAG* field guide to a small, reviewed fitness evidence library. The bundled example uses fictional records and does not contain training guidance.

## Run the checks

From the Fitness App folder, use Python 3.11 or newer. The reference implementation uses only the standard library.

```powershell
python -m unittest discover -s research/tests -v
python -m research.evaluate --demo
```

The report scores exact expected answers and safe abstentions separately from Recall@3, Precision@3 and MRR@3. It also reports warm lookup latency on this machine. The included smoke cases prove the wiring and exercise several failure paths. They do not measure scientific accuracy, performance over the network or coverage on real user questions.

## What the guide changes for this project

| Guide sections | Project decision | Verification |
| --- | --- | --- |
| 1–3 · Context, two-stage RAG and the retrieval pipeline | Separate evidence preparation from question answering. Use a reviewed claim as the retrieval unit. Keep population, measured outcome, caveats, source location and contradictory evidence attached. | Loader rejects unsupported references, unapproved claims and missing limitations. Reviewers check each claim against the paper. |
| 4–5 · Hybrid search and targeted improvements | Start with a curated intent lookup. Exact aliases make scope predictable and fast, at the cost of abstaining on unfamiliar phrasing. Compare a lexical baseline on held-out questions before testing semantic retrieval, fusion or reranking. | Compare each change on the same gold claim IDs and category-level failures. Keep the simpler path when the candidate fails to improve results. |
| 6–7 · Agents, graph, memory and multimodal | Keep workout history, planning and database writes out of research. Have a reviewer read tables, figures and scans in their original layout before recording a claim. | The local prototype has no tools or network access. A figure-dependent card needs a verified source locator and manual extraction check. |
| 8–9 · Evaluation, freshness, security and operations | Test retrieval separately from answer selection and scientific support. Pin artifact integrity, separate approval from serving, and require a correction drill before launch. | Run unit tests, a frozen benchmark, manual citation checks and staging security and failure drills. |
| 10–13 · When to use RAG, tooling and case studies | Use bundled cards for Learn and fixed answers for recognized intents. Consider a more flexible retriever only when data shows unmet demand and enough approved evidence. Use case studies to form hypotheses and measure them on HypertrophyIQ. | Report coverage, quality, runtime and cost by stage. A vendor benchmark is insufficient for promotion. |
| 14–15 · References and project path | Start with a reproducible evaluation command. Diagnose failures, change one component and keep a record of before/after behavior. | Record the corpus digest, evaluation version, variant, affected cases, measured results and promotion or rollback decision. |

## Pipeline and trust boundaries

```
Evidence preparation
  approved study metadata + human-reviewed claims and intents
  -> validate candidate bundle -> approve and pin digest in protected release config
  -> versioned artifact for the app library and optional research service

Local question path
  bounded text -> normalize -> exact reviewed intent
  -> prebuilt response from approved claim and source IDs
  -> answer, explicit insufficient evidence, or outside supported scope
```

- Keep raw papers, candidate drafts and unapproved sources outside the serving artifact. Review reuse rights and source integrity. A DOI, PMID or working link verifies identity only. Verify that the cited location supports the claim as phrased, including numbers, population, outcome and qualifications.
- Approve changes to intent aliases alongside the claims they select. Never infer that a broad fitness keyword makes an arbitrary request safe. The baseline serves approved aliases, including explicitly supported gaps that return `insufficient_evidence`. Unknown input yields `out_of_scope`, meaning outside the reviewed question set. It does not classify medical intent.
- Keep the approved digest and exact source-host allowlist in release-controlled configuration. A digest generated beside an unreviewed artifact does not establish approval. The runtime reads an immutable artifact and never fetches a URL from it. If artifacts come from storage that is writable independently of the deployer, verify a signed manifest through a separately protected key. [OWASP RAG security](https://cheatsheetseries.owasp.org/cheatsheets/RAG_Security_Cheat_Sheet.html)
- Return plain JSON text and citation IDs from the pinned artifact. A future client must render text as text and allow only reviewed HTTPS citation links. Keep supporting and contrasting source references complete when rendering. The runtime retains all scoped caveats and never echoes the question or model output.
- Keep sensitive data and write permissions out of the research service. Before enabling a remote endpoint, verify tester identity and authorization at the API boundary, cap request bytes and requests per identity, set an end-to-end deadline, and log reason codes, version IDs and timing without raw questions or tokens. Never accept arbitrary file uploads, caller URLs, model tool calls or workout context. [OWASP RAG security](https://cheatsheetseries.owasp.org/cheatsheets/RAG_Security_Cheat_Sheet.html)
- For corrections or retractions, disable affected answers, update the independently maintained withdrawn-source list, build a new bundle and run the regression set. Rebuild every derived index and invalidate caches tied to removed records. A rollback must pass the current withdrawn-source policy. An already-installed offline app needs a corrected build and tester communication for material corrections. [OWASP RAG security](https://cheatsheetseries.owasp.org/cheatsheets/RAG_Security_Cheat_Sheet.html)

The [synthetic bundle](fixtures/bundle.json) shows the minimum runtime projection. Keep authors, year, study design, search and inclusion records, intervention and comparator, and human review notes in the upstream curation records. Add those fields to the app projection only where users need them. The loader checks required fields and relationships. Store publication identifiers as a bare DOI or a numeric PMID and review dates in YYYY-MM-DD format. A separate human review signs off on bibliographic identity, source availability and scientific support.

## When to optimize

| Observed failure | Smallest next experiment | Measure |
| --- | --- | --- |
| Known topic, unseen wording | Add reviewed aliases or a deterministic lexical scorer within the supported topic. Prefer exact matches for study identifiers, equipment names and numeric terms. | Held-out recall, wrong-topic answers and abstention coverage. |
| Relevant cards still missed on paraphrases | Compare lexical search and exact vector search, then try reciprocal rank fusion on the same candidate corpus. Use the same versioned embedding model and dimensions for cards and queries. Retain exact keyword matching. | Recall@3 and Precision@3 by query type, response usefulness and latency. |
| Right cards retrieved but ranked below noise | Test a reranker over a bounded candidate set after measuring candidate recall. A reranker cannot recover a missing card. | MRR or nDCG, recall, p95 and cost per answered question. |
| Paper chunks lose qualifiers or miss figures | First add headings and reviewed metadata or return the parent section. If licensed raw-text retrieval is justified, start with heading/paragraph boundaries and tune size on fixtures. For table or figure claims, compare parser output against the original. | Source support, missing caveats, table accuracy, token volume. |
| Slow lookup or model spending | Profile each stage. Precompute document work on release. If both search paths are needed, run them within a shared deadline. Keep context and rerank candidate counts bounded. Version any cache with corpus and retriever policy, and authorize before serving a cached answer. | Warm and cold p50/p95, fallback rate, indexing and serving costs. |

Fusion combines positions on ranked lists rather than raw, incompatible scores. Published contextual retrieval gains came from the authors' own test sets. Use them to pick experiments and measure the outcome on the project's corpus. [Original RRF paper](https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf) · [Anthropic contextual retrieval experiments](https://www.anthropic.com/research/contextual-retrieval)

If a later optional model earns its place, give it one canonical intent and a small, reviewed candidate set. Treat retrieved text as data. Accept only ordered candidate IDs that pass server-side validation and preserve required claim groups. Render approved text and caveats on the server. Invalid output or timeouts use the same reviewed deterministic response when available, otherwise abstain. Keep inputs short and test context placement on the chosen model. [Lost in the Middle](https://arxiv.org/abs/2307.03172) · [OWASP RAG security](https://cheatsheetseries.owasp.org/cheatsheets/RAG_Security_Cheat_Sheet.html)

## Release gates

1. **R0 · Learn library.** Curate two narrow topics with separate preparer and reviewer. Verify every displayed claim, caveat, counter-source, locator and reuse decision against the original. Publish only the approved app projection. Check offline rendering and online source opening on a physical iPhone.
2. **R1 · Local baseline.** Build a development set and a frozen release set with at least 20 independently reviewed answerable cases plus 10 boundary/adversarial cases, as in the existing plan. Separate paraphrase families across splits. Record relevant and required claim IDs, expected response status, caveats and why an answer should abstain. Before widening access, aim for 50–100 representative cases including de-identified, consented pilot feedback.
3. **R2 · Staging Ask.** Retain the initial gates of mean Recall@3 ≥ 0.80, at least 16/20 useful supported answers, all boundary/adversarial cases passing, and zero unsupported claims or invalid citations in the release set. Human reviewers verify actual claim support independently of automated reference checks. Test authorization, malformed payloads, limits, redaction, poisoned records, retractions, offline fallback and a rollback drill before access is enabled. Measure at least 30 real-device staging requests against the plan's initial p95 and timeout budgets.
4. **R3 · Upgrade only on evidence.** Compare one retrieval or ranking change against the baseline. Diagnose misses by checking coverage, candidate ranking, dropped context, response completeness and output validation in that order. Expand held-out coverage before rollout. Require a measurable improvement in the target failure category, no new critical misses, and acceptable latency and cost. [RAG failure modes](https://arxiv.org/abs/2401.05856) · [ARES evaluation dimensions](https://aclanthology.org/2024.naacl-long.20/)

Run a candidate reviewed corpus with `python -m research.evaluate --bundle <file> --cases <file> --sha256 <trusted-digest> --allowed-host <approved-host>`. Repeat `--allowed-host` for additional hosts and `--withdrawn-source` for known withdrawn IDs. Keep the case file local and de-identified. Any failed case yields a nonzero exit. The reference evaluator checks exact expected claim sets and reference integrity. Manual scientific review, representative evaluation, authorization and deployment controls remain separate gates.

## Files

- [Runtime evidence loader and lookup](evidence.py)
- [Evaluation command](evaluate.py)
- [Automated failure-path tests](tests/test_evidence.py)
- [Synthetic evaluation cases](fixtures/cases.json)
