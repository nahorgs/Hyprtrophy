# HypertrophyIQ

*iPhone app implementation plan for a local-first TestFlight pilot*

Working specification • 9 November 2026 • v2.0

## Start here

**The first working demo is one workout on a real iPhone.** Start a session, log a set in airplane mode, force-quit, reopen, and find the set. Prove this before adding a second workflow.

| Milestone | What to build | Exit test |
| --- | --- | --- |
| M0 · Device and signing | Expo starter, SQLite spike, physical iPhone, TestFlight signing path | A device build opens, commits a row and reads it after a restart. A signed build is installable through internal TestFlight. |
| M1 · Workout loop | Start, log, resume and finish a workout, then view history | A user completes the loop offline. Restart and repeated taps preserve one copy of each saved set. |
| M2 · Useful starter kit | Small catalog, reviewed templates, static evidence cards, export and delete | Someone can choose a template, log a workout and inspect a source. Export and local deletion pass on-device tests. |
| M3 · External pilot | Accessibility, upgrade testing, privacy and feedback | First external TestFlight build is approved and all release checks pass before inviting testers. |
| M4 · Evidence question answering | Optional post-pilot service with read-only answers | The [RAG release gate](#/rag/step-9-evaluation-and-experimentation) passes. A server outage leaves every workout function usable. |

Work through the rows in order. Research curation can start after M0, but a research service is unnecessary for the pilot. Estimate the next slice after M0 using actual time spent, including review and build delays.

## Product strategy and scope

- Audience is 5–20 adult beginner-to-intermediate lifters who know basic movements and want a repeatable routine and simple training history.
- First release has three destinations. **Train** starts a blank or templated session and resumes a draft. **History** shows completed sessions and prior logged sets. **Learn** opens reviewed evidence cards with sources and limitations. A settings entry handles units, export, deletion and feedback.
- Ship a small catalog of roughly 12–20 reviewed exercises and two or three templates for a single equipment setting you can recruit for. Support a blank session and manual substitutions from the catalog. Describe the assumptions and intended audience on each template. Release with a smaller catalog if review is the bottleneck.
- Defer mandatory onboarding, accounts, multi-device sync, generated programs, timers, charts, saved conversations, wearable integrations, nutrition, subscriptions and public App Store launch. The pilot is for general training education and logging.
- In the first five observed sessions, target four people independently completing and reopening a workout. Collect opt-in weekly counts and short feedback. Track invitees, installs, first workouts and repeat workouts separately. Five people logging at least once per week for four consecutive weeks is a learning target. Report the denominator and follow-up gaps.

## System architecture and technology choices

**Pilot stack:** Expo + React Native + TypeScript, Expo Router and expo-sqlite. Bundle the exercise catalog, templates and reviewed evidence JSON with the app. SQLite is the workout source of truth. Screens call typed repository functions for writes and reads. The workout loop has zero network dependencies. EAS builds iOS binaries and TestFlight distributes them.

```
Train / History / Learn
  -> local repository -> SQLite (sessions and sets)
  -> versioned bundled JSON (catalog, templates and reviewed evidence)
  -> system share sheet (export at the user's request)
```

Use the Expo SDK and compatible packages selected at setup. Record actual versions and commit a lockfile. Use Expo Go only for the first smoke test if device and SDK support it, then test the actual signed build. From Windows, use EAS for cloud builds and a real iPhone for device testing. Confirm Apple Developer Program membership, App Store Connect access, bundle ID and signing before committing to TestFlight. A missing membership or signing issue blocks distribution. Continue the device prototype while resolving it. [Expo on Windows](https://docs.expo.dev/faq/) · [Expo store builds](https://docs.expo.dev/deploy/build-project/)

## Repository and development setup

```
hypertrophy-iq/
  apps/mobile/          screens, repository, migrations, bundled data
  research/             source and claim records, schema validation, fixtures
  docs/                 runbook, decisions and release checklist
  apps/api/             add only at the post-pilot API gate
```

1. Create the Expo TypeScript app, commit the lockfile and document the fresh-clone commands, supported phone/iOS versions and build profiles.
2. Open a SQLite database, migrate to schema version 1 and write/read one test row on the phone. Verify on the signed build early, before expanding features.
3. Start CI with type checking, domain tests, schema validation and a migration fixture. Keep a short real-device smoke checklist. Add broader automation after the workout flow stabilizes.

- [ ] M0 — A fresh clone runs on a physical iPhone and the signed TestFlight build reads its saved SQLite row after restart.

## Step 1 — Workout flow and screen states

1. Implement Train and History with one exercise. Show empty, loading, saving, error and resume states. Add Learn once the workout path passes M1.
2. Store each set on explicit **Save set**. Show it as saved after the transaction succeeds. Keep entered values available for retry after a write error. In-progress field edits that have not been saved may be lost on quit.
3. Allow one active workout. Starting another requires finishing or explicitly discarding the active draft. A draft remains resumable after restart. History includes completed workouts only.
4. Use a numeric keypad, visible field labels, screen-reader names, large touch targets and dynamic type. Confirm delete actions and give errors a recovery path.

## Step 2 — Data model and access controls

```
workout_sessions(
  id UUID PRIMARY KEY, status active|completed,
  started_at_utc, completed_at_utc NULL, started_local_date,
  template_id NULL, template_version NULL, template_name NULL
)
session_exercises(
  id UUID PRIMARY KEY, session_id FK, exercise_id,
  exercise_name_snapshot, position, UNIQUE(session_id, position)
)
set_logs(
  id UUID PRIMARY KEY, session_exercise_id FK, set_index,
  reps, load_grams NULL, rir NULL, logged_at_utc,
  UNIQUE(session_exercise_id, set_index)
)
```

- Store integer reps, optional nonnegative load in grams and optional integer RIR. Keep unloaded/bodyweight distinct from explicitly entered zero. Convert kg/lb at input and display boundaries with tested rounding. Store the session's local date at start and UTC times for ordering so travel and midnight do not regroup history unexpectedly.
- Enforce the single active workout in SQLite and guard allowed state transitions. Use foreign keys and transactions for multi-row changes. Snapshot names and exercise order when starting a workout. Historical logs use those snapshots, even after a catalog or template update.
- Serialize repository access through one SQLite connection. Turn on foreign keys before transactions, bind user values, and keep reads/writes outside a migration transaction from interleaving. Use explicit forward migrations with a schema version. Run migration and schema-version change atomically. On failure, preserve the database and show a recoverable error. Test with a previous-version database containing a draft and a completed workout. [Expo SQLite transaction behavior](https://docs.expo.dev/versions/latest/sdk/sqlite/)
- Allocate a stable set ID for a save attempt and reuse it on retry. Disable the save action while pending. Scope updates and deletion to their intended row. Finish and discard operations run transactionally and are safe to retry.

- [ ] A schema upgrade preserves a draft and completed workouts. A failed migration keeps the previous data intact.

## Step 3 — Exercise catalog and logging

1. Complete start → add exercise → save/edit/delete a set → finish → reopen history with a single exercise. Verify history totals against the stored rows before expanding the catalog.
2. Add reviewed exercises with stable IDs, plain-text instructions, muscles and equipment. Use simple name search and an equipment filter. Review and record rights for any media before bundling it.
3. In History, show last session and recent entries for a selected exercise. User-reported load and reps describe performance. The product makes no measurement claim about muscle growth.
4. Test repeated taps, backgrounding during save, disk/write errors, incomplete inputs and no connectivity. Verify expected behavior in a signed build.

- [ ] M1 — In airplane mode, a saved set survives force-quit. Repeated save taps or retry produce one entry. The finished workout appears in History.

## Step 4 — Workout plans and progress

Ship **reviewed templates** with a clear equipment list and rough time band. A template is a starting point. The user can remove or substitute an exercise for the current workout without changing the bundled template or a past workout. Avoid guaranteed duration claims. Confirm templates and substitutions with pilot testers first.

After the pilot, consider an engine only if users repeatedly ask for it. Start with a pure deterministic function that filters a small set of templates by days, allowed equipment, exclusions and time. Include setup, warm-up, sets, rest and transitions in the estimate. Return explicit infeasibility and a user-controlled choice of which constraint to change. Version the inputs and rules, validate every output, and preview before saving a new plan version.

- [ ] A user can start and modify a template workout. Substitutions and template updates leave existing History entries intact.

## Step 5 — Evidence library and optional Ask

**Pilot:** Learn renders bundled topic cards with plain-language claims, limitations and links to source records. The data comes from the [reviewed evidence workflow](#/rag/step-2-scientific-data-model-and-provenance). When a topic is missing, show the available topics and ask what the user wanted to find. Workout data never enters this path.

**Post-pilot:** Add an opt-in Ask screen only after the [RAG API contract](#/rag/starter-implementation-contracts) and evaluation gates pass. Use the single endpoint `POST /research/ask` with question text only. Display the returned claims, caveats and source links. Map unsupported topics, timeout and unavailable service to the built-in Learn cards. Disable the feature if service quality drops. The endpoint cannot save plans or access training history.

- [ ] M2 — Learn works offline, shows the scope of each claim and opens the correct source when online. The app's workout flow works without a research service.

## Step 6 — Privacy, QA, beta release

1. Document what the app stores on the phone, how iOS backups may handle it, what TestFlight collects, and how testers can export or erase data. Verify actual backup behavior and avoid claiming encryption or backup guarantees you did not test. No third-party analytics SDK in the pilot. Do not collect injury history, photos or account data.
2. Add **Export workouts** as versioned JSON via the share sheet. Include sessions, exercises and sets. Exclude device identifiers and remove temporary export files after sharing or on the next launch. Explain that files users share are separate copies. Add **Delete all workouts** with confirmation and a transactional local wipe. Treat export as portability and warn that reinstall or device loss can lose history. Import is deferred.
3. Verify app startup, offline use, date/unit behavior, large text, VoiceOver, network transitions, low-storage/write errors and upgrade from the previous build. Track build and device for every result. If a release causes data loss, stop invitations and ship a forward fix tested against affected versions before resuming.
4. Use internal TestFlight with authorized team members first. Create the external group, supply review metadata and feedback contact, submit the first external build for TestFlight App Review, and invite testers only after approval. [Apple external TestFlight guide](https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers)
5. Observe the first workout and collect feedback through an opt-in channel. Avoid requesting screenshots or exports that include training records. Triage data loss, failed saves and blocked workouts before feature ideas.

- [ ] Export matches the saved workouts. Delete clears workouts and draft, including after restart. Both actions are verified on iPhone.
- [ ] M3 — Offline, upgrade, accessibility and privacy checks pass on the signed build, and the first external TestFlight build is approved.

## Post-pilot expansion decisions

| Trigger | Next increment | Gate before release |
| --- | --- | --- |
| Repeat users need a second device or recovery | Add Supabase Auth and Postgres behind a small sync adapter. Keep SQLite as the local write path. | Versioned writes, stable IDs, queued retries, tombstones and explicit version conflicts. Test cross-account isolation and recovery. |
| Testers ask repeatable evidence questions the cards cannot find | Build the gated FastAPI research endpoint. Keep it isolated from workout records. | Citation, abstention, privacy and budget gates in the RAG plan. |
| Testers spend repeated effort adapting templates | Introduce deterministic template selection and preview. | No output violates a hard constraint. Infeasible requests show trade-offs. |

If accounts ship, use Supabase-managed sessions and access tokens, verify JWT signature and expected issuer, audience and expiry, derive ownership from the authenticated identity and enforce RLS on parent and child tables. Never embed a service-role or AI key in the app. Validate export and deletion end to end, including queued writes on a second device. Apple requires in-app deletion when account creation is supported. Review current requirements before submission. [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)

## Documentation templates and prior design

- **Feature:** user job, scope, data flow, risks, failure states, test evidence and rollout.
- **Release record:** build number, source revision, devices, migration fixture, smoke results, known issues and stop criteria.
- **Decision:** context, options, decision, owner, trade-offs and reversal trigger.
- **Bug report:** device/OS, build, steps, expected/actual behavior and redacted diagnostics.

[Original v1 iPhone implementation plan](references/ios-v1.md) · [RAG + LLM engineering plan](#/rag)
