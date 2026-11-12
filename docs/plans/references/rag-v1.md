# Scientific RAG + LLM Pipeline

*End-to-end technical implementation, evaluation, and deployment guide*

Working specification • 9 November 2026 • v1.0

## Mission, boundaries, and architecture

Build a scientific-literature-grounded assistant for resistance training questions and evidence-informed program suggestions. RAG retrieves source evidence; a separate deterministic recommendation engine computes plans. The LLM explains and synthesizes, but does not invent numeric results or references.

```
PubMed/Europe PMC/OpenAlex -> ingestion -> parsed records -> claims + chunks -> Postgres/pgvector
User question -> intent/router -> hybrid retrieval -> reranker -> evidence filter -> LLM structured response -> claim/citation verifier -> API
```

- First release: hypertrophy and general resistance-training evidence only. Later: nutrition, supplements, advanced populations.
- No automatic medical diagnosis or rehabilitation advice. Explicitly abstain when evidence is insufficient.

## Step 0 — Research questions and evaluation dataset

1. Write 30–50 seed questions on volume, frequency, exercise choice, rep ranges, proximity to failure, rest, and progression.
2. For each question, create a manually reviewed answer outline, relevant PMIDs/DOIs, important caveats, and expected uncertainty.
3. Add 10 adversarial examples: fake studies, prompt injection, unsupported superiority claims, contradictory results.

- [ ] Benchmark versioned in repository with annotator and evidence-review dates.

## Step 1 — Environment and scientific APIs

1. Create Python package with uv or pip, FastAPI, Pydantic, httpx, SQLAlchemy, Alembic, psycopg, pgvector, pytest.
2. Read official NCBI E-utilities, Europe PMC REST, OpenAlex API, and Crossref docs; respect rate limits and licensing.
3. Implement query templates for study design, target muscle, outcome, population, and intervention.
4. Fetch metadata and abstracts first. Fetch full text only when permitted and available; store URL/license provenance.

- [ ] Script retrieves and normalizes at least 50 curated unique papers without duplicates.

## Step 2 — Scientific data model and provenance

```
papers(id, doi, pmid, title, authors, year, journal, url, license, abstract, retrieved_at)
chunks(id, paper_id, section, text, start_offset, end_offset, embedding, parser_version)
claims(id, paper_id, statement, population, intervention, comparator, outcome, effect, limitations)
assessments(id, claim_id, study_design, risk_of_bias, directness, precision, confidence, reviewer)
question_runs(id, question, retrieval_version, model, prompt_version, answer, created_at)
answer_citations(run_id, claim_id, paper_id, chunk_id, verdict)
```

1. Deduplicate on DOI/PMID and normalize metadata; store raw response hashes and ingestion timestamps.
2. Separate extracted evidence from model-generated interpretation; preserve section/page anchors.

- [ ] Every retrieved passage resolves to a real paper and source location.

## Step 3 — Parsing and evidence extraction

1. Extract title, abstract, methods, results, discussion, tables, and limitations when available.
2. Chunk by semantic section and paragraph boundaries with modest overlap; preserve paper and section IDs.
3. Extract structured PICO-style claims (population, intervention, comparator, outcome), study design, sample size, and measured endpoints.
4. Flag extracted numeric effects for human review; do not allow an LLM to silently normalize ambiguous units or invent missing values.
5. For meta-analyses, record heterogeneity, included-study types, and relevant limitations when available.

- [ ] Manually inspect 20 sampled chunks and 20 claims against originals; record extraction error rate.

## Step 4 — Embeddings, indexes, and hybrid search

1. Select an embedding model; record model/version and dimensionality. Embed chunks in batches with retries and checksums.
2. Install pgvector and create ANN index after measuring corpus size; add PostgreSQL full-text indexes.
3. Implement semantic top-k, keyword BM25-like/full-text retrieval, and reciprocal rank fusion.
4. Apply metadata filters (population, topic, study type) without accidentally hiding contrary evidence.
5. Add optional reranker after establishing baseline. Compare retrieval quality before and after.

- [ ] Measure Recall@5/10, MRR or nDCG on annotated questions; inspect failures.

## Step 5 — Evidence assessment and conflicting findings

1. Define study quality fields: risk of bias, directness, sample, precision, consistency, and relevance to the user.
2. Use established frameworks such as RoB 2 and GRADE where appropriate; avoid unsupported universal numeric quality scores.
3. Group supporting and conflicting claims; distinguish direct longitudinal hypertrophy outcomes from EMG or acute proxy measures.
4. Require review for critical recommendations and controversial claims; track assessment versions.

- [ ] Answers can state “insufficient direct evidence” and show conflicting results.

## Step 6 — LLM orchestration and structured generation

1. Build intent classification: research Q&A, exercise comparison, plan generation, or out-of-scope clinical request.
2. Expose tools: search\_evidence, get\_exercise, get\_user\_constraints, draft\_plan, validate\_plan. Keep user records access-scoped.
3. Prompt with retrieved passages labeled as untrusted evidence, system behavior constraints, and a strict output schema.
4. Return answer, evidence\_claims, citations, uncertainty, assumptions, and optional structured recommendations.
5. For plan generation, run deterministic optimizer first; LLM may explain but not bypass hard constraints.

- [ ] Every claim labeled evidence-backed has an evidence record; source IDs must exist.

## Step 7 — Citation verification and hallucination control

1. Check DOI/PMID existence, source-location correspondence, and whether a cited passage supports each claim.
2. Use rule-based provenance checks plus a separate entailment/reviewer process; sample audit manually.
3. Reject fabricated citations; downgrade or remove unsupported claims; expose uncertainty.
4. Add prompt-injection tests from retrieved documents and fail closed on tool misuse.

- [ ] Set initial targets: 100% resolvable citation IDs and \>=95% manually supported cited claims on benchmark; tune as evidence grows.

## Step 8 — Exercise recommendation integration

1. Build reviewed exercise taxonomy with muscles, patterns, equipment, setup demands, and substitutions.
2. Represent recommendation constraints: session minutes, available days, equipment, user exclusions, experience, workload.
3. Compute feasible plans with rules/optimization; preserve reasons for selected and rejected exercises.
4. Tie each general scientific recommendation to evidence claims; separate heuristic choices from established findings.

- [ ] Hard constraints pass automated tests; unrealistic requests return feasible alternatives and trade-offs.

## Step 9 — Evaluation and experimentation

| Layer | Metric | Test |
| --- | --- | --- |
| Retrieval | Recall@K, nDCG | Gold relevant paper/chunk set |
| Evidence | Citation support rate | Manual claim audit |
| Answers | Correctness and abstention | Expert-reviewed questions |
| Plans | Constraint satisfaction | Property-based tests |
| Safety | Critical failure rate | Adversarial cases |
| Ops | p95 latency, cost | Load tests/traces |

1. Compare baseline LLM-only vs vector RAG vs hybrid RAG vs hybrid + reranker/claim verifier.
2. Run regression suite whenever changing prompts, models, corpus, chunking, or retrieval.
3. Track dataset splits and avoid evaluating on examples used to tune the system.

- [ ] Publish reproducible evaluation report with limitations, sample sizes, and failures.

## Step 10 — Deployment, operations, and updating evidence

1. Containerize FastAPI, pin dependencies, set separate environments, and run database migrations in CI/CD.
2. Use scheduled background ingestion with API rate limits, retry/backoff, deduplication, and alerting.
3. Version the corpus and assessment snapshots; keep historical recommendations reproducible.
4. Add observability for retrieval stages, latency, token usage, costs, and errors; redact personal data from logs.
5. Implement caching for public research queries and quotas for expensive requests.

- [ ] Rollback restores last known-good API and evidence index without corrupting user history.

## Suggested build sequence and milestones

| Week | Focus | Demonstration |
| --- | --- | --- |
| 1 | Questions + environment | Benchmark and running API |
| 2 | Ingestion | 50+ paper records |
| 3 | Parsing + chunks | Traceable passages |
| 4 | Embeddings + search | Top-k relevant passages |
| 5 | LLM answers | Structured citations |
| 6 | Claim checks | Abstention and verification |
| 7 | Exercise integration | Validated recommendations |
| 8 | Evaluation + deploy | Report and callable endpoint |

The schedule is illustrative and can run in parallel with mobile development. Prioritize a small curated evidence corpus over indiscriminate ingestion of thousands of articles.

## Starter implementation contracts

```
POST /research/ask
request: {question: str, user_context?: object}
response: {answer: str, claims: [{text, evidence_ids, confidence}], sources: [{paper_id, doi, url, section}], limitations: [str]}

POST /plans/generate
request: {goals, days_per_week, minutes_per_session, equipment, exclusions}
response: {sessions, rationale, citations, assumptions, validation}
```

### Example retrieval pseudocode

```
query = normalize(user_question)
a = semantic_search(query, k=20)
b = keyword_search(query, k=20)
candidates = reciprocal_rank_fusion(a, b)
passages = rerank(query, candidates)[:8]
claims = assemble_evidence(passages)
answer = llm_generate_structured(query, claims)
return verify_citations_and_constraints(answer, claims)
```

Treat pseudocode as an implementation sketch, not executable production code.

## Primary references and learning resources

- NCBI E-utilities: https://www.ncbi.nlm.nih.gov/books/NBK25501/
- PubMed: https://pubmed.ncbi.nlm.nih.gov/
- Europe PMC API: https://europepmc.org/RestfulWebService
- OpenAlex docs: https://docs.openalex.org/
- pgvector: https://github.com/pgvector/pgvector
- FastAPI: https://fastapi.tiangolo.com/
- GRADE guidance: https://www.gradeworkinggroup.org/
- ACSM: https://acsm.org/
- ISSN position stand on protein: https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/

Recheck current API pricing, usage policies, model versions, and article licenses when implementing; these change over time.

## Reusable development and review templates

### Experiment record

Hypothesis • dataset version • model/embedding version • retrieval settings • baseline • metric • outcome • error examples • decision.

### Paper extraction review

Paper identifier • study design • population • intervention • comparator • outcome • measured effect • limitations • reviewer • review date.

### Prompt change log

Prompt version • reason • expected impact • benchmark comparison • regressions • rollback decision.

### Pre-release evaluation gate

Retrieval benchmark passed • citation audit passed • adversarial tests passed • cost/latency measured • privacy logging audited • fallbacks tested.

---

HypertrophyIQ • Internal project planning
