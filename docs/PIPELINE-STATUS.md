# iPhone and RAG MVP execution record

Source of scope: the complete [v2.0 iPhone plan](plans/ios.md) and [RAG plan](plans/rag.md), preserved locally alongside their original v1 references. Later user requests retain the existing Overview, Activity, Nutrition, Workouts and Appearance features. The original milestone order remains the release sequence. See the [criterion-level MVP checklist](MVP-CHECKLIST.md) for implemented work versus unpassed exit gates.

## Current gate: M0 — device and signing

Local Expo app, SQLite persistence, a dependency lockfile, native bundle compilation, storage regression tests, disk-reopen tests, and v1→v2 migration/rollback tests are implemented. `apps/mobile/eas.json` defines preview, simulator and TestFlight build profiles. These are configuration, not signed builds.

**M0 is not passed.** The user reports an iPhone 17 Pro Max running iOS 26.6.2, available for testing. This is user-reported device information, not a completed compatibility test. The user does not yet have Apple Developer Program membership, App Store Connect access or an Expo/EAS account. A registered bundle identifier is also pending. No signing identity, device result or TestFlight approval has been invented. The Windows machine cannot run Xcode's iOS Simulator.

### Account setup

**Budget-aware path:** paid membership is not required to continue development. [Free development options](FREE-DEVELOPMENT.md) cover Windows/web testing and free Personal Team signing on an available Mac. TestFlight distribution can wait; its gate remains open. Starter-content review is independent of Apple membership; use the [review packet](CONTENT-REVIEW-PACKET.md).

1. Create an [Expo account](https://expo.dev/signup). This is the account used to configure EAS builds; no paid Expo plan has been selected.
2. For signed iPhone builds and TestFlight, enroll in the [Apple Developer Program](https://developer.apple.com/programs/enroll/). Apple currently lists USD 99 per membership year, with regional pricing and possible eligible fee waivers. The account holder completes identity verification, agreements and payment directly.
3. After enrollment, confirm App Store Connect access, choose the app's registered bundle identifier, and authenticate the local EAS CLI. Never send passwords, verification codes or signing keys in chat.
4. Complete the signed-device checks below. The reported iOS version has not yet been validated against an installed app build.

Local implementation and browser validation can proceed without these accounts. Signing, iPhone installation and TestFlight approval remain pending; they must not be marked complete by passing local tests.

### M0 device evidence to collect

1. Configure the real bundle identifier and link the app to the authorized EAS project.
2. Build an internal device preview with `eas build --platform ios --profile preview` after confirming provisioning access. This is a bundled app; it must not depend on Metro for the offline test.
3. Record build ID, iPhone model and iOS version. In airplane mode, start a workout and save a set, force-quit, reopen, and confirm the exact set remains.
4. Repeat save and finish actions; confirm one saved record per set. Record any failure before moving on.
5. Build the store-signed binary using the `testflight` profile, submit through the authorized Apple account, and verify installation and persistence from internal TestFlight.

Build profiles follow [Expo's build configuration](https://docs.expo.dev/build/eas-json/). A JavaScript/Hermes export does not prove signing, installation, native linking or device behavior.

## Remaining sequence

| Gate | Implemented or verified locally | Still required before completion |
| --- | --- | --- |
| M1 Workout loop | Create/resume/finish, custom exercise names, editable sets/history, scoped mutations, single draft, repeated save protection; kg/lb selection, optional RIR, stable set identity and save/edit timestamps; schema v4 migration/rollback; routine ID/version/name snapshots | Current rendered UI/error checks; signed-device offline and write-failure UI checks; catalog identity when reviewed catalog is admitted |
| M2 Starter kit | Searchable exercise names, manual entries; personal routines saved from finished workouts, atomic routine starts with fresh IDs/empty sets and immutable historical snapshots; version-2 JSON export including routines; native sharing/cache-cleanup code; workout-only transactional deletion | Current rendered and native routine/export/deletion/cleanup checks; independently reviewed catalog with stable IDs/instructions/equipment and starter templates; reviewed offline Learn |
| M3 External pilot | Responsive UI, appearance persistence, keyboard checks; no analytics SDK added | Device VoiceOver/Dynamic Type and upgrade evidence; privacy/backup verification; feedback contact; external TestFlight review and approval |
| R0 Evidence library | Validator and synthetic fixtures | Real sources, original summaries and independent scientific review for two topics; source reuse records; reviewed app bundle |
| R1 Benchmark | Synthetic retrieval smoke checks and evidence integrity tests | Independently reviewed development and frozen release cases; at least 20 supported and 10 boundary cases; review dates and split provenance |
| R2 / M4 Ask | Read-only local evidence lookup | Pilot-demand decision; authenticated staging service, quotas, redaction, rollback; 30 iPhone requests; offline fallback; release gates before enabling Ask |
| R3 Optional ranker | Deliberately not enabled | Measured improvement over deterministic baseline without critical regressions; approved budget and privacy flow |

No step is checked off merely because its implementation compiles. Templates and scientific claims must not be labeled reviewed without the plan's independent review. The current synthetic RAG records are engineering fixtures and cannot be published as training advice. Live health integrations remain outside this pilot's original scope and are still labeled samples in the existing UI.

## Front-end planning record

The [front-end design and architecture plan](FRONTEND-DESIGN-ARCHITECTURE.md), dated November 11, 2026, maps current code and visual references to proposed screens, accessibility, local-first architecture, analytics, integrations and future Ask. Its work table tracks planned increments against M0–M4 and R0–R3. This is documentation work only; no release gate or native validation status changed.

## Security and accessibility gate

Follow [security and accessibility requirements](SECURITY-ACCESSIBILITY.md) on every increment. Shared native/web repository guards now reject malformed sets and metric data; browser workout JSON is validated without erasing rejected records. Regression cases cover invalid writes and corrupted browser data. This is an integrity increment, not a completed security audit. Native assistive-technology checks, storage/backup protection, dependency/secret scanning and independent review for remote features remain required. M0 and release approval remain pending.

The [November 11 execution record](DEVELOPMENT-2026-11-11.md) details the new implementation, data preservation tests and remaining work. Navigation guards and a limited source credential-pattern check are automated. Live npm auditing is available with `--security` and currently fails: 3 high and 4 moderate affected packages, including the Router/query decoder chain. Public release remains blocked. Computer Use could not establish the current Chrome URL and stopped browser verification; new UI rendering and accessibility are unverified, even though platform exports pass.

## Repeatable local verification

From the workspace root:

```text
python scripts/validate-pipeline.py --node <node-executable> --bundles --security
```

Runs TypeScript, web/native storage checks, persisted SQLite migration and rollback checks, external navigation guards, a limited source credential-pattern check, evidence-integrity unit tests, the synthetic RAG evaluation and all three platform exports. `--security` additionally queries live npm advisories and fails for high/critical findings; network access and npm are required. Writes `docs/local-validation.json` with command results and an explicit `release_approved: false`. A failed check returns a nonzero exit status. Native exports use `.expo/pipeline-build`, preserving the original web preview.

The additional migration test injects a SQLite write failure, confirms the old rows remain, retries the same set, and checks that repeat saves do not create duplicates. Fixtures use disposable databases only. They never open the user's workout database.

## Latest UI/profile verification

The subsequent UI and profile increment passed local checks and all three platform exports in local-validation.json. See the latest section of DEVELOPMENT-2026-11-11.md for actual browser evidence and remaining light-mode/native accessibility checks. Profile is local-only, validated and separate from workout data. M0, native-device validation and the existing security advisory gate remain open; these exports do not approve release.

## Latest MVP continuation

Personal routines, immutable session snapshots, earlier exercise sets and schema v4 are implemented. The latest local-validation.json passes nine checks plus all three platform exports after moving Hermes intermediates into ignored project storage. GitHub CI is configured and locally parsed, but has not run remotely. Expanded limited credential scanning passed across 61 files. Latest rendered/browser and native-device verification remain pending. The user confirmed signing accounts are not set up. See MVP-CHECKLIST.md for the exact remaining criteria; no complete milestone exit gate or release approval is inferred from these local passes.

## GitHub connection resolved

The private nahorgs/HypertrophyIQ upload is verified, including the remote commit and 99-file source tree. Its first GitHub Actions run started; a pass is not claimed. See GITHUB-UPLOAD.md for the exact evidence and reviewed checkout. Earlier statements about unverified publication/remote CI describe the state before this upload. Apple payment is not required to continue the free-development and content-preparation work documented in FREE-DEVELOPMENT.md.

## Latest continuation: exercise history

Workouts → Trends now offers searchable exact-name exercise history with up to ten recent saved entries and links to original workouts. Both adapters exclude drafts, preserve missing/zero load and RIR, and keep duplicate exercise entries distinct. No migration, remote feature or reviewed coaching content was added. See [implementation, security/accessibility evidence and pending acceptance](EXERCISE-HISTORY-2026-11-11.md).

All ten local checks and separate web/iOS/Android exports passed. A fresh live dependency audit still reports three high and four moderate affected packages; release remains blocked. The final integrated report is in local-validation.json. Current rendered/browser accessibility and native-device checks remain unverified after the UI automation stopped on user activity; no M0–M3 exit gate is marked passed.

## Local launch recovery

November 11: the app at localhost:8099 and phone viewer at 127.0.0.1:8101 were both stopped, producing Chrome's ERR_CONNECTION_REFUSED page. Restarted both as hidden background processes with the compatible Node runtime. Both HTML endpoints and the development JavaScript bundle returned HTTP 200. Reopened the viewer and confirmed the Overview renders in Windows Chrome at the viewer's 430px setting with the existing dark theme and saved workout summary. This verifies launch/render recovery only; no new exercise-history interaction, native runtime or accessibility conformance result is inferred.

Added `Launch HypertrophyIQ.cmd` and `scripts/start-app.ps1`. The launcher finds Node 22.13+, starts missing services, waits for readiness, reuses running HypertrophyIQ services, leaves unrelated services untouched and opens the viewer. Startup logs stay in ignored `.expo/dev/logs`. PowerShell syntax, repeated launch with both services running, and browser opening were checked. No saved workouts, preferences or browser storage were changed.

## Distance units

Steps now includes separate distance traveled, with a persisted miles/kilometers choice in Settings. Current distance remains illustrative; missing historical readings are unrecorded. All eleven implementation checks and all three platform exports passed. The advisory check remains failing (three high/four moderate affected packages). See [distance behavior, integrity, rendered evidence and remaining acceptance](DISTANCE-UNITS.md). No native-device, complete accessibility or release approval is inferred.

## Daily activity and training-time bars

Renamed Daily totals to Daily activity, standardized the Steps/Active calories value areas and progress tracks, and added training-time bars in Overview/Activity. Activity → Edit goals now supports an optional daily minutes target; existing stored goals remain valid without it. All eleven implementation checks and all platform exports passed; the advisory gate remains failing. See [data, accessibility, recovery and unverified rendered acceptance](TRAINING-TIME-2026-11-11.md). No current visual, native-device or release approval is inferred from these passes.
