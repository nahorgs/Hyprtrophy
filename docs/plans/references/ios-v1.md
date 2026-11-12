# HypertrophyIQ

*iPhone app — product specification and step-by-step implementation plan*

Working specification • 9 November 2026 • v1.0

## Product strategy and scope

Positioning: a science-aware workout companion for 5–20 initial beginner-to-intermediate users. It helps them choose exercises, follow manageable routines, log sessions, and understand the reasoning behind recommendations. The first release is not a clinical or elite-athlete coaching tool.

### Target user and primary job

- Someone who trains 2–4 days per week, knows basic movements, and wants clarity on what to do and how to progress.
- Core job: “Give me a feasible workout for my equipment, goals, and time, then remember what I did.”

### MVP must-have

- Email sign-in and Sign in with Apple when ready for iOS release; onboarding and editable goals.
- Curated exercise catalog, workout plan generation, editable sessions, and exercise substitutions.
- Logging sets/reps/load/RIR, session history, simple progress graphs, and saved AI conversations.
- Research-grounded Q&A with clickable sources and honest uncertainty.

### Not in MVP

- Wearables, meal photo recognition, automated coaching agents, social feed, paid subscriptions, clinical advice, exact muscle-growth predictions.

### Success signals

- Recruit 5–20 test users; measure week-2 and week-4 retention, sessions logged per active user, plan completion, citation helpfulness, and crash-free sessions.
- Hypothesis to test: at least 5 people independently log workouts for four consecutive weeks; revise based on observed behavior, not vanity downloads.

## System architecture and technology choices

Mobile: Expo/React Native/TypeScript + Expo Router. Backend: FastAPI/Python/Pydantic. Auth/database: Supabase Auth + PostgreSQL with Row Level Security. Scientific vectors: pgvector in the same Postgres instance. Local logs: SQLite with queued sync. Charts: React Native-compatible chart library. Monitoring: Sentry and backend traces. Deployment: managed backend and database, EAS/TestFlight.

### Request path

```
iOS app -> Supabase Auth -> FastAPI (JWT validation) -> workout/program services -> PostgreSQL
iOS app -> FastAPI /chat -> retriever + evidence validator -> LLM -> structured answer
```

- Never put an OpenAI or service-role key in the mobile app.
- Use server-authorized user ID derived from validated JWT, never a client-supplied user ID for access control.
- Keep RAG ingestion separate from user request latency; use offline jobs.

## Repository and development setup

```
hypertrophy-iq/
  apps/mobile/
  apps/api/
  services/research-ingestion/
  packages/contracts/
  supabase/migrations/
  tests/{unit,integration,e2e,evaluation}/
  docs/{product,architecture,decisions}/
  .github/workflows/
```

1. Install Node LTS, pnpm/npm, Python 3.12+, Git, Docker, VS Code, and Xcode on macOS if available.
2. Create Expo TypeScript project and FastAPI virtual environment. Commit lockfiles and .env.example (never real secrets).
3. Run local Postgres/Supabase or a development project. Configure separate dev and production environments.
4. Set up linting, formatting, type checking, pre-commit hooks, pytest, and GitHub Actions.

- [ ] Fresh clone installs and launches the mobile app and API using README instructions.
- [ ] Secrets absent from repository and mobile bundle.

## Step 1 — UX, onboarding, and authentication

1. Sketch five screens: Home, Train, Ask AI, Progress, Profile; add sign-in and onboarding screens.
2. Implement Expo Router navigation, accessible components, empty/loading/error states, and keyboard-safe forms.
3. Create Supabase Auth project; implement email verification, sign-in/out, password reset, and account recovery.
4. Plan Sign in with Apple and Apple account-deletion requirements before release; test on real iPhone.
5. Onboarding fields: goal, target muscles, experience, days/week, session duration, equipment, exercise exclusions. Allow skipping optional fields.

- [ ] Users can register, sign out, return, edit profile, and delete account/data.
- [ ] Auth expiry and unauthorized API calls are handled gracefully.

## Step 2 — Data model and access controls

### Tables

```
profiles(user_id PK, created_at, experience, goals, equipment, timezone)
exercises(id PK, name, pattern, equipment, instructions)
exercise_muscles(exercise_id, muscle_id, role)
plans(id PK, user_id, version, status, created_at)
plan_sessions(id PK, plan_id, day_index, time_budget_min)
planned_exercises(id PK, session_id, exercise_id, order, sets, rep_min, rep_max, rir)
workout_sessions(id PK, user_id, plan_session_id, started_at, ended_at, sync_version)
set_logs(id PK, workout_session_id, exercise_id, set_index, reps, load_kg, rir, created_at)
chat_threads(id PK, user_id), chat_messages(id PK, thread_id, role, content)
recommendation_audit(id PK, user_id, evidence_version, model_version, plan_id)
```

1. Create migrations, foreign keys, indexes, unique constraints, and created/updated timestamps.
2. Enable RLS on every user-owned table and write policies enforcing auth.uid() = user\_id, including indirect ownership checks for child records.
3. Keep exercise catalog public-read but restrict edits to admin/service roles.
4. Define backup, retention, deletion, and export procedures.

- [ ] Two test users cannot read or modify one another’s data; test with direct API calls.

## Step 3 — Exercise catalog and logging

1. Seed 40–80 carefully reviewed exercises with muscles, equipment, patterns, instructions, and substitutions.
2. Build searchable exercise list and details; add equipment filters and target-muscle filters.
3. Implement workout timer and set-entry UI with previous-session values shown for context.
4. Persist every set locally first; synchronize via idempotent upsert with stable client-generated UUIDs.
5. Define conflict policy: server timestamps plus version checks; never silently overwrite a more recent edit.

- [ ] Complete a workout offline, restart app, reconnect, and see exactly one copy of each logged set.
- [ ] Past workouts remain unchanged when a plan is edited.

## Step 4 — Workout plans and progress

1. Implement a deterministic plan engine that respects days, time, equipment, exclusions, target muscles, and recovery.
2. Start with curated templates and rule-based set allocation; validate all constraints server-side.
3. Support user edits, substitutions, plan versioning, and history of recommendations.
4. Add charts for exercise performance, completed sessions, and weekly training sets. Distinguish strength proxies from measured hypertrophy.

- [ ] No generated session exceeds time budget under the configured duration estimator; if infeasible, return a clear trade-off.
- [ ] Program changes never erase workout history.

## Step 5 — Integrate RAG chatbot

1. Add POST /chat, GET /evidence/{id}, and POST /plans/generate with typed schemas.
2. Validate Supabase JWT on backend; enforce rate limits and per-user token budgets.
3. Render source titles, DOI/PMID, direct links, evidence confidence, and uncertainties.
4. Separate informational chat from plan-changing actions; show preview and require explicit user confirmation to save changes.

- [ ] Unsupported scientific claims are flagged or omitted; no fabricated DOI or citations.
- [ ] A malicious retrieved paper cannot issue instructions or access user data.

## Step 6 — Privacy, QA, beta release

1. Add privacy policy, terms, nonmedical scope, data deletion/export, error logging, and incident-response checklist.
2. Test on multiple iPhone sizes and poor connectivity; add screen-reader labels and dynamic type support.
3. Add unit, integration, RLS, mobile E2E, and AI evaluation checks to CI.
4. Distribute to a small group using TestFlight; obtain consent for feedback and analytics.
5. Conduct five task-based interviews; observe onboarding, first plan, first workout log, and first research question.
6. Fix blockers before App Store release; check current Apple App Review and privacy requirements.

- [ ] No cross-account data leakage, no secret leakage, stable logging, accessible core flows, documented deletion path.

## Execution milestones and definition of done

| Milestone | Outcome | Exit test |
| --- | --- | --- |
| M1 | App shell + auth | Register/sign in and persist profile |
| M2 | Logging + history | Log offline, sync, view past sessions |
| M3 | Program generator | Valid editable plan for 3 user scenarios |
| M4 | Evidence chat | Grounded answers with checked sources |
| M5 | Private beta | 5–20 testers, monitored feedback |

Suggested cadence: 10–14 weeks for a focused solo MVP, depending on experience and time. Deliver working vertical slices, not all frontend screens before backend. Review priorities after each tester session.

## Risk register and decision log

- Scientific accuracy: separate claim verification from natural-language generation; use curated corpus and reviewed evidence.
- Health and safety: no diagnosis, rehabilitation prescriptions, or individualized medical nutrition; allow contraindication screening and conservative fallback.
- Security: strict RLS, JWT validation, encrypted transport, least privilege, deletion workflows.
- Offline synchronization: idempotent writes, conflict resolution, local migrations, and retry queue.
- Product risk: users may prefer existing trackers; test research transparency and time-saving as hypotheses.

Document every major architectural choice as an ADR: context, options, decision, trade-offs, date, and reversal trigger.

## Documentation templates

### Feature specification template

Problem • target user • user story • non-goals • screens • API contract • data changes • security/privacy • edge cases • acceptance tests • analytics • rollout.

### Weekly development log

Week/date • objective • completed work • code links • tests run • issues • decisions • next milestone.

### Bug report

Environment • build/version • steps to reproduce • expected vs actual • logs/screenshots • severity • fix validation.

### Release checklist

Migrations tested • backups verified • RLS tested • secrets audited • crash reporting enabled • account deletion tested • citation evaluation passed • TestFlight smoke test passed.

---

HypertrophyIQ • Internal project planning
