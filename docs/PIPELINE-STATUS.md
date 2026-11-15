# iPhone and RAG MVP execution record

November 14 M2 browser export checkpoint: the current Settings button downloaded version-2 JSON in a disposable Windows Chrome profile. An empty export parsed correctly; a second download exactly matched one synthetic completed workout and routine saved in that profile. See [browser evidence and limits](M2-EXPORT-RECOVERY-2026-11-12.md#browser-download-acceptance-november-14). Native sharing, device cleanup, assistive technology and M2 exit remain open.

Hosted account-policy checkpoint, November 14: reviewed commit `12456a1` on `milestone/account-policy-2026-11-14` passed [GitHub Actions run 43656695735](https://github.com/nahorgs/HypertrophyIQ/actions/runs/43656695735). Both `local-checks` and `account-policy` succeeded; the latter applied the migration to disposable Postgres and passed **12/12 pgTAP assertions**, including idempotent creation and Auth-user cascade cleanup. This verifies the minimal account table policy, not live account creation, Apple revocation, signed-device behavior or complete deletion. M0–M3 remain open.

Hosted branch checkpoint, November 14: `502ec93` on `milestone/account-policy-2026-11-14` passed [GitHub Actions run 43654986070](https://github.com/nahorgs/HypertrophyIQ/actions/runs/43654986070), with both account-policy and app jobs successful. Remote `main` was separately verified unchanged at `52a0662`, and the worktree/225-file upload manifest were clean and hash-matched at that checkpoint. [Rendered web evidence](RENDERED-EMPTY-DAY-2026-11-14.md) now covers manual Activity and Nutrition invalid-entry focus, save and full reload in disposable profiles. Verify CI again for later branch heads. Native, live account and release gates remain open.

Hosted branch checkpoint, November 14: documentation evidence commit `fff2f58` on `milestone/account-policy-2026-11-14` passed [GitHub Actions run 43654137042](https://github.com/nahorgs/HypertrophyIQ/actions/runs/43654137042); both `local-checks` and `account-policy` completed successfully. Later commits need their own hosted result before claiming validation at the current head. Release gates listed below remain open.

November 14 hosted gate result: after explicit user authorization, reviewed commit `02bc008` was pushed to the private `milestone/account-policy-2026-11-14` branch while `main` remained at `52a0662`. [GitHub Actions run 43653525991](https://github.com/nahorgs/HypertrophyIQ/actions/runs/43653525991) completed successfully with both `local-checks` and `account-policy` jobs passing. The latter applied `20261114_account_profiles.sql` to an isolated local Supabase database and passed **8/8 pgTAP assertions**. Hosted app exports, account SDK checks, release-config guard and npm audit also passed; the job log reported zero vulnerabilities. This proves the migration/policies on that disposable Postgres instance, not a deployed account, actual Apple sign-in, deletion/revocation or signed iPhone behavior. [Rendered empty-day evidence](RENDERED-EMPTY-DAY-2026-11-14.md) covers four web screenshots at 320px/430px in both themes, without horizontal overflow or sample readings. M0–M3 and release approval remain open.

November 14 local account-policy continuation: `.github/workflows/validate.yml` has a separate local Supabase database job and `supabase/config.toml` gives it an isolated project name. Windows has no working Docker daemon. The full Windows rerun at **2026-11-14 18:44:42 UTC** passed **28/28 checks**, including a live zero-finding dependency audit, disposable locked install and isolated web/iOS/Android exports with 77 recorded file hashes. [Machine report](local-validation.json) retains `release_approved: false`. The hosted result above subsequently executed the database job.

November 14 first-release choices: accounts are required, and activity/macro readings and goals must come from actual records. [Data policy and implementation](FIRST-RELEASE-DATA-2026-11-14.md) describes removal of runtime examples, production blank first-run name with development `Rohan` retained, and the final release configuration guard; internal TestFlight remains available for earlier device proof. [Account-row preparation](ACCOUNT-ROW-PIPELINE-2026-11-14.md) adds a minimal owner-scoped migration and client write/read requirement; synthetic SDK checks pass, but the migration/pgTAP test have **not** run against Postgres and no actual account has been created. The full Windows run at **2026-11-14 18:29:00 UTC** passed **27/27 checks**, zero live dependency advisories, and isolated locked install plus web/iOS/Android exports with 77 exact file hashes. [Machine report](local-validation.json) retains `release_approved: false`. Rendered/native, signed iPhone, server authorization, account deletion/revocation and M0–M3 gates remain open.

November 14 release-surface continuation: the [screen inventory](RELEASE-SURFACE-INVENTORY-2026-11-14.md) records every current route and open product/release decision. Settings now hides its account entry when the service is unavailable and accurately limits workout export/deletion copy; direct account route and Apple capability remain pending the account-scope decision. Synthetic Settings checks and both storage adapters confirm the wording and that workout deletion preserves manual activity. The [asset and rights inventory](RELEASE-ASSET-RIGHTS-2026-11-14.md) records current font/photo provenance and unfinished archive review. The full Windows pipeline at **2026-11-14 17:51:31 UTC** passed **26/26 checks**, live advisory audit with **zero findings**, and isolated locked install plus web/iOS/Android exports. The isolated exporter now replaces its output exactly and records SHA-256 hashes for 77 exported files; a seeded stale marker was removed. [Machine results](local-validation.json) retain `release_approved: false`; no rendered/native acceptance or milestone exit is inferred.

November 14 M2 pipeline continuation: the [candidate review packet](CONTENT-REVIEW-PACKET.md) now pins the exact unapproved starter draft digest and lists all exercise, routine and evidence decisions for a separate reviewer. [Source-access notes](content/SOURCE-CHECK-v0.1.md) identify what was checked in PubMed/PMC and what still requires full-text/retraction review. The new pending-content check verifies 12 unique exercise IDs, two routines with valid references, two topic drafts, source-record links and absence of draft content from app sources. The full Windows run at **2026-11-14 05:53:41 UTC** passed **26/26 pipeline checks**, including a zero-finding live advisory audit, isolated locked install and web/iOS/Android exports. [Machine results](local-validation.json) retain `release_approved: false`. This is content integrity and build evidence, not review approval, rendered/native acceptance or a passed M2 exit.

Latest manual Activity increment, November 13: dated steps, distance, Energy Burned and training time can be entered, edited and removed locally. Native schema v5 and browser storage preserve workouts and prior activity on failed writes; manual readings override illustrative activity only for their date and retain a clear source label. The full Windows run passed **25/25 implementation checks**, the live dependency advisory check with **zero findings**, an isolated locked install and web/iOS/Android exports at **2026-11-14 05:28:25 UTC**. [Feature evidence](MANUAL-ACTIVITY-2026-11-13.md) and [machine results](local-validation.json) distinguish these checks from pending rendered, native-device and release acceptance. No milestone exit gate is closed.

M2 preparation after that run: [starter kit candidate v0.1](content/STARTER-KIT-CANDIDATE-v0.1.md) contains 12 commercial-gym exercise drafts, two routine layouts and two narrowly scoped research-card drafts with source locators and visible limitations. A local consistency check found 12 unique exercise IDs, two routine rows and 12 valid routine references. This documentation-only draft is **not approved or bundled**; separate qualified content review, full-text source checks, final artifact validation and native Learn/catalog tests remain open.

Active platform decision, November 13: the user confirmed no Mac is available and selected Windows + Expo development, EAS cloud builds when account/signing access is ready, and a Mac later for local Xcode/simulator/MCP work. See the [active route](FREE-DEVELOPMENT.md#active-route-windows-and-expo-now-mac-later). This retains Expo and all current milestone/device gates; it does not start an EAS build or establish signing access.

Use the [ordered App Store deployment todo](APP-STORE-DEPLOYMENT-TODO.md) for the path from current development through Apple/Expo setup, device milestones, privacy/content/accessibility, TestFlight, public review and live release. Account-holder tasks and conditional capabilities are explicit; creating this checklist changes no gate status.

Latest application-audit remediation, November 13-14: implementation changes address all twelve confirmed findings, including failed-read presentation, Profile draft/error recovery, modal semantics, historical trend dates, time-zone validation, bounded history, validated web caching, coordinated browser writes, image bytes and route titles. A follow-up keeps legacy browser workouts readable in a tab without the writer lock and raises the calculated minimum white caption contrast on the photo above 4.5:1. All **23 implementation checks**, the live dependency audit (**zero vulnerabilities**) and web/iOS/Android exports passed at **2026-11-14 04:42:29 UTC**. See the [finding-by-finding results and remaining acceptance](audits/2026-11-13/REMEDIATION.md). The current validation JSON is authoritative; exports use a hash-verified temporary locked install outside OneDrive because the live dependency file map remains unreliable. Actual browser/native/accessibility and release gates remain open; earlier rendered observations do not validate these new changes.

Latest glass/dashboard follow-up, November 13: the supplied glass references now drive the frame, material and hierarchy. Log/Resume Workout is above metrics; a future-logo area, wider shared date control, selected-centered rolling week, circular activity/nutrition progress, selectable Home Calories Consumed and content-only tab transitions are implemented. Limited Windows Chrome review covered both Home themes, narrow light layout, shared tab dates, macro/Activity rings and actual calorie-card navigation with the date preserved. **Current automated validation passes:** all 22 implementation checks, the live dependency audit and web/iOS/Android exports passed on November 13 at 21:36:51 UTC. This clears the earlier approval-capacity validation blocker. Complete visual/native acceptance remains pending. See [current scope, source review and exact evidence boundaries](GLASS-UI-2026-11-13.md). Earlier appearance-specific and validation statements below are historical.

Latest reference-led UI refinement, November 13: the supplied Apple Health screenshots informed neutral metric rows, truthful compact goal/interval graphics, a tighter greeting/date area, a 112px photographic workout action and a cohesive neutral dock. This supersedes earlier warm-wash, tinted-metric and 128px action descriptions. All 22 implementation checks and web/iOS/Android exports pass; the final placement/hover edits also passed targeted validation and exports. Chrome on Windows was exercised at 320/390px in both themes and 1440px in both themes, with isolated workout create/save/finish/reload/history editing and invalid macro rejection. These are web results; native/device, broader assistive technology, zoom and reduced-motion runtime gates remain open. See [scope, references and evidence](REFERENCE-UI-2026-11-13.md).

Latest Home/Activity follow-up, November 13: Home calorie Details/target actions now live only on Nutrition, Activity card rows have 16px gaps, the reversible cascade is softened to 8px, and a time-based gold sunrise/sun or blue crescent sits beside the greeting. All 22 implementation checks, live audit and web/iOS/Android exports pass. Dark 430px Home/Activity/Nutrition were observed in the Windows embedded web viewer; native and broader rendered acceptance remain open. See [scope and actual evidence](HOME-ACTIVITY-POLISH-2026-11-13.md). This supersedes earlier Home action placement and 12px motion notes.

November 13 brand-color follow-up: the HI mark, Add controls and date selections share #800000; the dark phone date/calendar treatment was visually checked. All 22 implementation checks, live audit and platform exports pass. See [brand-fill evidence](DASHBOARD-CASCADE-2026-11-13.md).

For interrupted/context-limited work, use the [development resumption checkpoint](DEVELOPMENT-CONTINUITY.md). Automatic execution after a token reset has not been scheduled from this session.

**Latest dashboard continuation, November 13:** Energy Burned and Calories Consumed labels, an editable persisted calorie target/progress bar, matched dashboard header/separator spacing, baseline Details/kcal arrangement, aligned source-footer structure, authored label capitalization and a reversible scroll-position cascade are implemented. All **22 implementation checks**, the live audit and web/iOS/Android exports pass; the audit reports zero findings. The new regression covers both repositories, actual SQLite close/reopen, invalid/unreadable-data and goal-editor failure/retry paths, goal progress bounds and reduced-motion/static cascade ranges. A limited dark 430px embedded web preview was observed; controlled motion, desktop/light-theme and native acceptance remain open. See [scope, finish review and acceptance boundaries](DASHBOARD-CASCADE-2026-11-13.md). No complete milestone or release is approved.

**Latest layout/type refinement, November 13:** replaced custom app typography with DM Sans, centered page/section headings, removed the redundant Daily activity/Daily macros headings, enlarged Total calories and compacted the Training Journal summary/tabs. All 21 implementation checks, live audit and web/iOS/Android exports pass; the new lockfile's isolated install also passes. Both previews serve exactly three font files correctly. See [typography/layout evidence and remaining visual acceptance](TYPOGRAPHY-2026-11-13.md). Browser control remains unavailable, so no rendered/native or milestone acceptance is inferred.

**Latest UI refinement, November 13:** the Overview workout action now includes a faded locally bundled workout photo in a taller card. Daily activity Steps, Active calories and Training time use the existing soft category backgrounds in both themes. See [scope, asset prompt, verification and remaining visual acceptance](WORKOUT-PHOTO-2026-11-13.md). No persistence, schema or account behavior changed.

**Latest verified state, November 13:** the authorized SDK 58 upgrade is applied. All **21 implementation checks**, live dependency auditing and **web/iOS/Android exports** pass; a separate isolated locked install also passes. The active audit reports **zero findings**. App/viewer/static previews are running, and 17 HTTP checks include actual JavaScript and workout routes. See [application evidence and remaining acceptance](SDK58-APPLIED-2026-11-13.md). Older failing audits and pending-approval entries below are historical. M0, rendered/native accessibility, independent content review and release approval remain open.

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

Runs TypeScript, web/native storage checks, persisted SQLite migration and rollback checks, external navigation guards, Router/Fingerprint dependency compatibility, a limited source credential-pattern check, evidence-integrity unit tests, the synthetic RAG evaluation and all three platform exports. `--security` additionally queries live npm advisories and fails for high/critical findings; network access and npm are required. Writes `docs/local-validation.json` with command results and an explicit `release_approved: false`. A failed check returns a nonzero exit status. Native exports use `.expo/pipeline-build`, preserving the original web preview. Run dependency installation separately from validation; use a disposable checkout for clean-install checks.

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

## Pinterest-led visual refinement, November 12

Reviewed all 24 pins from the user's direct Mobile UI board, with eight examined individually, plus the local references. Updated shared controls/navigation, calendar, overview, metric surfaces, workout rows/groups and history tabs. Inter replaces the earlier font with the user's authorization. Existing persistence, calculations, routes and mutation handlers are retained. The [audit and future workflow suggestions](UI-REFINEMENT-2026-11-12.md) records scope, recovery and outstanding acceptance.

All 13 implementation checks and web/iOS/Android exports passed in the latest `local-validation.json`. The authorized native compiler retry resolved the sandbox's Hermes execution restriction. The live advisory gate still fails with three high and three moderate affected packages. Selected new text/surface contrast calculations passed. Current rendered comparison, web accessibility scanning, keyboard/reflow checks and native-device/assistive validation remain pending; no release or milestone gate is marked complete.

Subsequent limited live rendering was observed in Windows Chrome at the viewer's 430px setting: light Activity with populated and missing readings, and portions of dark Overview. No additional visual defect was identified in those visible portions. Automated interaction was paused by detected input; the preview later lost the foreground before narrow-layout review. Controlled flows, other sizes, complete theme/accessibility coverage and native checks remain pending. See the spot-check table in the audit for the precise boundary; no save/delete test or native verification is claimed.

## Scoped dependency remediation, November 12

Fingerprint now resolves `glob@14.0.6` and `minimatch@11.0.8` through scoped overrides. No direct framework dependency, UI, route, schema or user record changed. A new pipeline check covers the actual Router query API, Fingerprint ignore/negation behavior, discovery and cancellation. See [remediation, compatibility evidence and recovery](DEPENDENCY-REMEDIATION-2026-11-12.md).

The final sequential run passed all **14 implementation checks** and **web/iOS/Android exports**. The limited credential-pattern guard checked 80 files. The fresh audit reports **three high, zero moderate, zero critical** findings, reduced from three high/three moderate. The Router/query decoder chain still blocks release; no force upgrade, suppression or incompatible override was applied. The integrated report remains failing and `release_approved` remains false. Dependencies were restored after an unsuccessful clean-install preview; a successful clean `npm ci`, hosted CI, new rendered acceptance and native-device validation are not claimed.

The local app preview was recovered by restarting its identified process and clearing a stale Metro development cache. App HTML, development JavaScript and the existing phone viewer returned HTTP 200 afterward. No browser storage or saved workouts were cleared; no new rendered or native acceptance is inferred.

## M2 continuation: export recovery, November 12

Fixed native export retry after cache-directory construction failure and browser object-URL cleanup after DOM errors. Added exact export-byte comparisons and synthetic platform-port checks for failed shares, retry, duplicate requests, active-file protection and stale-cache cleanup. Both real storage adapters preserve the disposable source records through successful and failed sharing. See [M2 export evidence and pending acceptance](M2-EXPORT-RECOVERY-2026-11-12.md).

The latest integrated report passes **15 implementation checks** and **web/iOS/Android exports**; the source credential-pattern guard checked 82 files. Live npm audit still fails with **three high findings**, so the overall run remains failing and release approval remains false. A separate isolated `npm ci --ignore-scripts` and dependency-tree check passed without modifying the live install; [clean-install-validation.json](clean-install-validation.json) records hashes and lifecycle-script limits. Use the new `--clean-install` pipeline flag to repeat that optional network check in a generated folder.

This is M2 implementation/testing progress, not completion of M0-M3. Actual browser download, signed-device sharing/cache cleanup/export matching, assistive-technology acceptance, live account persistence, independent content review and release gates remain pending. No hosted CI or publication of this increment is claimed.

## M1 continuation: unsaved navigation and write recovery, November 12

The workout editor now guards stack-removal navigation while fields are open, replays the original action after confirmation, prevents duplicate native leave prompts, and avoids a second prompt after committed draft discard. Android root exit and browser reload retain separate guards. New handler-level regression checks use both real repository adapters and the installed Router removal algorithm with synthetic UI/platform ports. See [M1 behavior, security/accessibility evidence and manual blockers](M1-NAVIGATION-RECOVERY-2026-11-12.md).

All **16 implementation checks** and **web/iOS/Android exports** passed on Windows. The live advisory check still fails on three high findings, so the integrated run and release approval remain false. Current rendered/browser acceptance remains pending: the browser-access host was unavailable, automatic review rejected an unrelated Chrome authentication window, and control approval for the separate isolated HypertrophyIQ window timed out. The test preview at port 8114 returned HTTP 200; this is reachability only. Native devices, assistive technology and M0-M3 exit gates remain unverified.

## M2 continuation: edit personal routines, November 12

Workouts → Routines → Edit now supports renaming the routine, editing/adding/removing exercise names and changing their order with explicit buttons. Version-checked repository writes preserve existing drafts/history and reject detected stale/deleted routine edits. Save/reload errors retain entered values. No migration, reviewed exercise guidance or remote feature was added. See [routine editing, security/accessibility evidence and limitations](M2-ROUTINE-EDITING-2026-11-12.md).

The final integrated run passes **18 implementation checks** and **web/iOS/Android exports**; the limited credential-pattern scan checked 88 files. The live audit still fails on three high findings, keeping overall validation and release approval false. The isolated preview serves the new `/routine` route with HTTP 200. Browser access remains unavailable, so rendered small/large-screen, both-theme, reduced-motion, keyboard and assistive-technology checks are pending. Native acceptance and all complete milestone exit gates remain open. Browser stale-version detection is not an atomic simultaneous-write guarantee across tabs.

## Exercise progress, November 12

Workouts → Trends → Exercise history now shows a selected exercise's 28/84-day summary through the selected journal date, with workout/set/repetition counts, highest entered load, recorded volume, missing-load coverage and a textual weekly breakdown. Queries include all matching sets within the range rather than the ten-entry display limit, preserve exact-name identity and exclude drafts/later workout dates. No migration or write path was added. See [calculation, security/accessibility evidence and remaining acceptance](EXERCISE-PROGRESS-2026-11-12.md).

All **20 implementation checks** and **web/iOS/Android exports** passed on Windows; the limited credential-pattern guard checked 92 files. The live audit still fails on three high findings, and release approval remains false. The isolated preview's History route returned HTTP 200. The browser access host remains unavailable, leaving rendered comparison, both-theme/reflow/keyboard/reduced-motion and native assistive-technology acceptance pending. No complete milestone, live health integration or muscle-growth measurement is claimed.

## Historical SDK 58 trial, November 12; applied November 13

An isolated SDK 58 upgrade passed **22 trial checks**, including app regressions, installed dependency/Expo alignment, live auditing and web/iOS/Android exports. Its fresh structured audit reports **zero findings**. It includes the new navigation replay contract, strict text-input refs, awaited export writes, web CSS safe areas and current Router/Fingerprint compatibility checks. See the [review patch, reports, preview and application scope](SDK58-UPGRADE-REVIEW-2026-11-12.md).

At the trial review, the active app remained SDK 57 with three high dependency findings. Automatic approval review rejected promotion without specific authorization. The user authorized application on November 13, and the upgrade is now applied and revalidated in the working tree. The original source/dependency backup is retained. Metro now excludes rollback/trial/disposable install trees after an actual startup failure exposed a watcher conflict. The app at 8099, phone viewer at 8101 and static previews at 8114/8118 were restarted. See the [application record](SDK58-APPLIED-2026-11-13.md); current local-validation.json now records the passing SDK 58 working app. No rendered/native or release acceptance is inferred.
