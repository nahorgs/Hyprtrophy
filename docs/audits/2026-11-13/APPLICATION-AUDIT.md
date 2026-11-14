# HypertrophyIQ application audit — November 13, 2026

**Follow-up:** implementation changes for all twelve findings are recorded in the [remediation report](REMEDIATION.md), with current checks and outstanding runtime/release acceptance. This audit's verdict, line references and evidence below describe the original snapshot.

## Verdict

HypertrophyIQ has a credible local workout foundation, useful integrity tests, and a coherent reference-led visual system. It is still a development prototype with important recovery, accessibility and scaling defects. It is not ready for an external pilot or public release.

**12 findings: 0 P0, 4 P1, 8 P2.** No P3 items are included. No exploitable critical/high security vulnerability was demonstrated. This is an engineering audit, not a penetration test, scientific review, accessibility certification or native acceptance test.

The first repair priorities are failed-read presentation, unsaved profile edits, accessible control names, and modal semantics. Existing records should be preserved through every repair.

This audit changes no application implementation, dependency versions, account settings or user records. It adds this report, disposable probes, evidence snapshots and a source manifest. Running the existing validator also refreshes `docs/local-validation.json` and generated exports.

## Scope and method

The scope is the active application in `apps/mobile`, its research prototype, build/validation scripts, security requirements and product/design documentation. The route inventory contains nine user-facing routes: Overview, Activity, Nutrition, Workouts/History, Workout, Routine, Profile, Settings and Account. The app also has its root layout and native-intent entry. The shared source directory contains 58 files.

Reviewed the current product, design, security and pipeline contracts before assessing implementation. The latest glass brief takes precedence over older flat-canvas instructions. Inspected the user-supplied source reference folder and the two glass JPEGs in the project. Reference branding, financial content and meal features are not requirements.

Modern Web Guidance was actually executed using Node 24.22.1. Searched `accessible form validation`, listed the catalog once for the broad audit, and retrieved `accessibility`, `forms`, `security`, `performance`, `responsive-design`, `dialog` and `dark-mode-toggle`. Impeccable context ran once; its native audit and iOS references informed the source review. No agents were delegated.

The guidance was adapted to Expo/React Native. HTML-only suggestions are not reasons to replace native controls or rewrite the app. Its analytics examples do not justify collecting health telemetry. Clearing all local storage on sign-out would contradict the app's explicitly separate local-data model.

### Evidence collected in this audit

| Evidence | Current result | What it establishes |
| --- | --- | --- |
| Existing implementation checks | **22/22 passed** | TypeScript, both storage adapters, failure recovery, routines, export adapters, progress, profile, units, account boundaries, migrations, navigation, dependency compatibility, limited credential scanning and research checks |
| Live dependency query | **0 vulnerabilities reported** | npm advisory results for this dependency tree at this run; not a guarantee against unknown issues |
| Platform exports | **Web, iOS and Android passed** | Current source compiles/exports; no installed native binary was tested |
| Limited credential-pattern guard | **105 files, no matching patterns** | Its specific patterns and configured file roots only |
| Research tests | **13 passed** | Loader/lookup integrity and failure paths |
| Research smoke evaluation | **12 synthetic cases: 3/3 expected answers, 9/9 boundaries** | Fictional fixtures and exact alias behavior; not scientific validity or representative retrieval quality |
| Additional probes | Reproduced failed-read fallback, stale read presentation and UTC+14 birth-date rejection; measured large-history CPU work | See `probe-results.json` and `probes.cjs` |
| Windows Chrome, live viewer | Observed 430 CSS px dark Overview and calendar, including their accessibility trees | Limited web presentation and semantics |
| Windows Chrome, isolated current export | Observed Overview and Activity at a roughly 950px browser width; read Settings accessibility state | Current built web shell and some navigation; separate origin from user data |
| Native device / simulator | **Not run** | No native accessibility, keyboard, performance, storage-protection or signing result |

Successful validator timestamp: **2026-11-13 21:58:16 UTC**. Its snapshot is `local-validation.json` beside this report. Additional probe timestamp and exact measurements are in `probe-results.json`.

The first restricted validator run passed the 22 implementation checks but could not query npm or execute Hermes successfully. The rerun with required access passed both. Those initial environment failures are not reported as application defects. The installed system Node 20 was unsuitable; the existing project-compatible Node 24 runtime worked without changing dependencies.

Browser access through the browser host was unavailable. Native Windows Computer Use provided the limited observations above, then stopped because it could not determine Chrome's current URL confidently. No further browser actions were attempted. Its final attempted Profile navigation is **not** counted as observed Profile validation. The isolated export's initially light/system state appeared dark/inverted in the browser capture; environmental color transformation was not isolated, so that capture is not used to assert a theme contrast failure.

No complete 320/390px matrix, 200–400% zoom, enlarged OS text, synthesized touch, screen-reader traversal, controlled reduced-motion/transparency run, axe/Lighthouse scan or Core Web Vitals trace was completed here. Earlier documentation's browser results belong to those earlier runs.

### Provisional technical health score

These are source-led estimates, limited by the runtime coverage above; they are not conformance scores.

| Dimension | Score / 4 | Reason |
| --- | --- | --- |
| Accessibility | 2 | Widespread names/states and field support; verified label mismatch and unnamed calendar dialog; profile recovery gaps |
| Performance | 2 | Route chunks and bounded progress calculation exist; whole-history synchronous work and unvirtualized history remain |
| Appearance/theming | 3 | Shared palettes, both appearances and reduced-transparency paths; composited contrast and full runtime matrix pending |
| Platform conformance | 2 | Native symbol/picker paths, safe-area abstraction and navigation guards; native interactions unverified |
| Adaptivity | 2 | Responsive rail/dock, wrapping and font-scale branches; largest text, narrow calendars, keyboard and native orientations unverified |
| **Total** | **11/20** | **Significant work remains; provisional source assessment** |

The custom glass, DM Sans, reserved logo space and central Add control are user-pinned decisions. They are not findings merely because a generic platform preference differs. Native platform conformance cannot receive a final pass/fail verdict from Windows web captures.

## Architecture and capability assessment

| Layer | Current implementation | Assessment |
| --- | --- | --- |
| App shell | Expo Router; shared Page, navigation, fields, cards, themes and motion | Coherent shared foundation. Main navigation keeps date parameters; some detail/profile routes do not carry that context |
| Workouts | Native SQLite schema v4; browser validated JSON; exercises, sets, units, RIR, dates, draft and finish/edit paths | Strongest implemented workflow. Parameterized SQL, scoped writes, stable set IDs and preservation tests are useful controls |
| Routines | Finished-workout extraction, immutable history snapshots, ordered editing, version conflicts, atomic native starts | Substantive functionality with meaningful synthetic regressions. Browser multi-tab atomicity remains limited |
| Daily metrics | Manual macro totals and global goals; sample current-day activity/nutrition fallback | Supports nutrition entry, but real activity collection and durable activity history are not implemented |
| Progress | Four-week consistency summary; exact-name exercise history; 28/84-day load, reps and volume | Avoids claiming muscle growth. Mixed date windows and exact-name fragmentation need attention |
| Profile/preferences | One versioned local profile; canonical height/weight with display preferences; appearance and distance units | Local persistence is tested. Profile editing/recovery is less robust than workout/routine editing |
| Accounts | Optional iOS Apple → Supabase Auth flow; project-scoped SecureStore; verified user checks | Auth prototype only. No remote profile table write or workout/profile synchronization |
| Research | Separate Python artifact loader and exact reviewed-alias lookup | Deliberately bounded prototype, not an in-app generative coach or a production RAG service |
| Delivery | Lockfile, pinned CI action commits, scoped workflow permissions, local validation and exports | Useful local/CI configuration. Hosted CI execution and signed release acceptance were not verified in this audit |

## Confirmed findings

P1 means repair before external release because of significant integrity, recovery or accessibility impact. P2 means a bounded issue, scaling concern or usability problem with a workaround. Some P2 recommendations are preventive; their exact evidence limits are stated.

### F01 — P1: failed journal reads can present sample or stale values as the current readings

**Location:** `apps/mobile/src/journal.tsx:20–34`, `apps/mobile/src/ui.tsx:56–68`, `apps/mobile/app/index.tsx:35–36,68–72,84`.

**Category:** Data integrity / error presentation. `useLocalData` retains its previous `data` after an exception. `useDailyJournal` independently chooses today's sample imports and example goals even when `failed` is true. Home renders its metric panels before the error that appears in Training Log. A failed initial read therefore produces example nutrition/goals, and a failed refresh can retain manual values without a stale-state indication in those panels.

**Evidence:** The disposable hook probe returns `failed: true` together with sample nutrition and a 2,000 kcal goal. A second probe returns stale manual nutrition alongside `failed: true`. No real stored record was modified.

**Repair:** Model read status separately from whether a record exists. On failure, show unavailable or explicitly stale data with a nearby retry; do not interpret failure as missing data eligible for sample fallback. Preserve the damaged/original records. Keep demo-mode disclosure consistent with the user's preference against repeated sample badges.

**Acceptance:** Initial macro/goal/workout read failures and failed refreshes on today's and historical dates must never silently replace or relabel readings. Verify recovery after retry and unchanged persisted bytes. Suggested command: `$impeccable harden`.

### F02 — P1: leaving Profile silently discards unsaved changes

**Location:** `apps/mobile/app/profile.tsx:19–56` versus guarded editors in `apps/mobile/app/workout.tsx:61–91` and `apps/mobile/src/routine-editor.tsx:40`.

**Category:** Recovery / UX. Profile holds all edits in component state and writes only on Save. It has no dirty-state navigation guard, reload protection or recoverable draft. Its Page exposes routes away from the form. Editing a name, measurement or training preference and navigating away can lose the input without warning.

**Evidence:** Source-confirmed control flow; no browser/device reproduction was completed. Existing profile tests check adapters and validation, not this navigation flow.

**Repair:** Reuse the established keep-editing/discard navigation behavior, or explicitly save a recoverable local draft. Guard route replacement, stack back and browser reload while preserving original saved profile data.

**Acceptance:** Cancelled navigation retains every edit; confirmed discard restores the saved baseline; save failure retains input. Suggested command: `$impeccable harden`.

### F03 — P1: the visible “View All” control has a different accessible name

**Location:** `apps/mobile/app/index.tsx:80`.

**Category:** Accessibility. The visible label is “View All,” but `accessibilityLabel` is “View workouts.” Chrome's accessibility tree exposes the latter. A voice-control user following the visible label can fail to activate it.

**Standard:** WCAG 2.5.3 requires the accessible name to contain the visible label text. [W3C explanation](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html).

**Repair:** Use a name such as “View All Workouts,” or align visible and accessible text. Check other explicit label overrides across the app.

**Acceptance:** The visible words appear in the computed accessible name and voice-control targeting is checked on the target platform. Suggested command: `$impeccable harden`.

### F04 — P1: calendar dialog lacks a concise programmatic name

**Location:** `apps/mobile/src/calendar.tsx:101–106`. Related modal implementations: `src/imported-metrics.tsx:179–184`, `src/profile-measurements.tsx:15–19`, `src/ui.tsx:213–220`.

**Category:** Accessibility. The observed Chrome tree exposed an unnamed outer `dialog`; its child was a group named with the calendar's entire text. The heading exists visually but is not associated with the dialog container. Background page content also remained in the returned tree. That warrants a modality review, but this observation alone does not prove keyboard escape or a screen-reader trap.

**Standard:** Dialog naming and focus/inert-background expectations are described in the [W3C modal pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). Native `accessibilityViewIsModal` is not evidence that web dialog naming is complete.

**Repair:** Provide supported platform-specific dialog naming, initial focus, containment, dismissal and focus return. For web, evaluate a shared accessible dialog adapter; for native retain appropriate platform semantics. Do not replace all native modals with HTML.

**Acceptance:** Calendar, macro editor, goals, quick entry and profile pickers each announce a concise name; Tab/Shift+Tab stay inside; Escape/Back behaves correctly; dismiss restores useful focus. Keyboard and actual VoiceOver/TalkBack tests are required. Suggested command: `$impeccable harden`.

### F05 — P2: Trends combines two different date reference points

**Location:** `apps/mobile/app/history.tsx:39–40,61–78`; `apps/mobile/src/exercise-progress.tsx:30–46`.

**Category:** UX / calculation context. The page calendar selects `day`, and exercise progress is calculated through that day. `WeeklyTrends`, however, accepts only workouts and computes its window from `new Date()`. Selecting an old date can show today's last four weeks beside historical exercise progress.

**Evidence:** Source-confirmed. Weekly counts are not shown to be arithmetically wrong; the inconsistency is the reference window.

**Repair:** Pass the selected day to both summaries or explicitly state that the consistency panel always ends today. Display the actual interval for each summary.

**Acceptance:** With fixtures on both sides of a historical selected date, each panel's interval and count agree with its stated reference point. Suggested command: `$impeccable clarify`.

### F06 — P2: valid birth dates are rejected in UTC+13/+14 time zones

**Location:** `apps/mobile/src/profile-model.ts:28–31`.

**Category:** Date correctness. Validation constructs local noon and compares the UTC ISO date with the input date. In UTC+14, January 1 local noon is December 31 UTC. A valid date fails validation; a profile containing that date can also fail to load after a time-zone change.

**Evidence:** Disposable probe with `TZ=Pacific/Kiritimati` rejects `2000-01-01`; the generated instant is `1999-12-31T22:00:00.000Z`. Existing saved data is not changed.

**Repair:** Validate calendar components as a date-only value; use one consistent calendar basis for round-tripping and future-date comparison.

**Acceptance:** Leap days, invalid dates, UTC−12/UTC/UTC+14, travel and today's date pass the appropriate boundary checks without rewriting birth dates. Suggested command: `$impeccable harden`.

### F07 — P2: browser reads repeatedly parse and validate the entire workout history

**Location:** `apps/mobile/src/workouts.web.ts:12–38,145–180,240`; `apps/mobile/src/journal.tsx:21–24`.

**Category:** Performance / scale. Both `activeWorkout()` and `completedWorkouts(day)` call `read()`, parsing and validating all sessions. Most mutations read the whole collection and stringify it again. Today's page performs both reads before showing data even if no workout exists for today.

**Evidence:** A valid disposable fixture of 1,000 workouts / 24,000 sets is 3,643,591 bytes. Five combined active/day-history reads measured approximately **235–321 ms** in this Node VM/Map-backed harness. This excludes real browser localStorage cost and is not an INP or iPhone measurement.

**Repair:** Profile the browser flow, then use an indexed persistence strategy or carefully invalidated validated snapshot. Preserve boundary validation, corruption recovery and cross-tab correctness. Avoid simply skipping validation.

**Acceptance:** Compare representative 100/1,000/5,000-session read/save traces in the actual browser and target device; set a budget for input-blocking work. Suggested command: `$impeccable optimize`.

### F08 — P2: History and Routines render unbounded collections

**Location:** `apps/mobile/app/history.tsx:11–12,48`; `apps/mobile/src/routines.tsx:36`; `apps/mobile/src/ui.tsx:192–196`; native queries in `src/workouts.ts:104–115`.

**Category:** Performance / adaptivity. The full history is loaded, mapped into components and placed in a ScrollView. Routines similarly maps every saved routine. There is no pagination or virtualization at these surfaces. The bounded exercise-history view is a useful contrasting implementation.

**Evidence:** Source-confirmed; no dropped-frame, memory or native scrolling measurement was collected.

**Repair:** Introduce bounded reads and virtualized/paginated history with accessible date filtering. Retain stable row identity and avoid competing nested scroll containers.

**Acceptance:** Long history remains searchable/editable, focus survives updates, and scroll/memory performance is measured on hardware. Suggested command: `$impeccable optimize`.

### F09 — P2: browser multi-tab writes can overwrite each other

**Location:** `apps/mobile/src/workouts.web.ts:12–38,78–89,240–262`; `apps/mobile/src/theme.tsx:14–45`.

**Category:** Persistence / concurrency. Browser workout/routine operations use read-modify-write JSON with no cross-tab transaction or revision compare-and-swap. Two tabs can read the same baseline and overwrite another tab's completed change. Routine version checks catch a previously completed edit only when its updated version is read; they cannot make the entire cross-tab sequence atomic. Theme state also has no storage-event synchronization.

**Evidence:** Source-confirmed architectural limitation already acknowledged in project docs; no destructive live concurrency test was run.

**Repair:** Use browser transactional storage or a documented lock/revision protocol with conflict recovery. Add storage synchronization for preferences. A storage event by itself does not make writes atomic.

**Acceptance:** Two-tab independent edits are merged or visibly rejected, never silently lost; reload and crash recovery preserve both baselines. This finding concerns the web adapter, not the native SQLite transaction guarantees. Suggested command: `$impeccable harden`.

### F10 — P2: Profile validation lacks field-level recovery

**Location:** `apps/mobile/app/profile.tsx:26–35,49–54`; shared support in `apps/mobile/src/ui.tsx:298–322`.

**Category:** Accessibility / forms. Profile catches a generic validator message and displays a bottom alert. Its fields do not receive `errorText` or a focus target for the offending field, unlike the workout and metrics editors. A user may have to search a long form to fix a blank name or invalid measurement/training value.

**Evidence:** Source-confirmed; the alert itself does identify some errors in words. This is not a claim that every error is inaccessible or that a specific screen reader failed.

**Repair:** Return structured field errors and connect them to controls using the shared Field behavior; focus the first invalid input or an accessible error summary. Preserve the draft on write failure.

**Acceptance:** Keyboard and screen-reader users can locate and correct the first invalid field, repeat invalid submission, and retry a failed save without re-entering valid fields. Suggested command: `$impeccable harden`.

### F11 — P2: the decorative workout photograph adds a large initial asset

**Location:** `apps/mobile/app/index.tsx:56–60`; `apps/mobile/assets/images/workout-background.png`; current export manifest.

**Category:** Performance / delivery. The photograph is **1,824,605 bytes** and appears in the first Home viewport. The main web entry is **1,117,271 raw bytes**, with additional runtime/common/route assets. Route splitting exists; these numbers alone do not establish a load-time failure. Native and web exports contain platform-specific copies, so duplicate output filenames must not be counted as duplicate network requests.

**Repair:** Measure initial requests on a throttled connection, then produce a visually equivalent size/format variant appropriate to supported web/native decoders. Preserve its decorative treatment, offline availability, provenance and text contrast.

**Acceptance:** Document transferred/compressed bytes, decoded dimensions, first-render timing and visual equivalence. Do not claim an LCP improvement from file size alone. Suggested command: `$impeccable optimize`.

### F12 — P2: web routes share the generic app title

**Location:** `apps/mobile/app/_layout.tsx:25–37`, route files, generated `index.html:7`.

**Category:** Accessibility / orientation. The export supplies `<title>HypertrophyIQ</title>`, and the observed browser title remained generic on Activity/Settings. Source has no route-specific document-title configuration. Users navigating history or several open tabs have less context.

**Repair:** Set route-specific titles such as “Training Journal | HypertrophyIQ,” keeping the visible page heading aligned. Verify the actual rendered title after client navigation and direct route load.

**Acceptance:** Every main/detail route has a descriptive current title. Relevant guidance: WCAG 2.4.2, as covered by the retrieved accessibility guide. Suggested command: `$impeccable clarify`.

## Existing capability gaps and release gates — separate from the 12 findings

These are not newly discovered exploits. Some are deliberately disabled/deferred capabilities and should remain described honestly.

| Gap | Evidence / implication | Required next evidence |
| --- | --- | --- |
| Real health imports and manual activity history | `journal.tsx:28–33` supplies activity only from today's samples. No activity persistence adapter or manual step/distance/energy/time editor exists. Historical activity cannot yet satisfy the full health-logging goal | Choose the next authorized manual/provider slice; persist/retrieve it; verify units, date boundaries, deduplication, partial access and revocation for providers |
| Health/body progress over time | `profile-model.ts` holds one height/weight snapshot, not dated measurements. Exercise progress exists; body measurements do not form a history | Define dated measurement records and editable history before claiming body-composition/growth tracking |
| Remote account/profile persistence | `supabase-account.ts` calls Auth and `getUser`; it has no profile-table write. `account.tsx:40` explicitly says local data is not linked/uploaded | Real sign-in, persisted profile retrieval after restart, retry/idempotency and two-account authorization tests if remote profiles are introduced |
| Account deletion and Apple revocation | Account UI offers local sign-out; service/adapter has no account-deletion endpoint or Apple token-revocation path | Keep sign-in disabled for release until the enabled account lifecycle meets the applicable requirements. [Apple requires in-app deletion initiation for apps supporting account creation](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion) |
| Restorable backup and complete data export | `settings.tsx:132–137` correctly discloses workout/routine export and no import. `workoutExport` omits manual macros, goals, profile and preferences. There is no app restore path | Versioned import validation, preview, conflict policy, rollback and round-trip restoration. Decide explicitly which personal data belongs in backup; do not call the current workout export a full backup |
| Native storage and backup protection | Workouts/profile are SQLite-backed; only auth credentials use SecureStore. No encrypted-database claim or signed-device lock/backup proof is present | Lock/restart, OS file-protection, backup/restore, key-loss and migration evidence on installed devices. Plain browser storage remains readable to same-origin script |
| Scientific content and Ask/Learn | Research is separate, exact-alias and synthetic. Current smoke evaluation has only three answerable cases | Independently reviewed corpus, representative frozen answer/boundary set, citation-support review, correction drill and API authorization before any remote Ask feature |
| Signed native installation and external pilot | Current app config/build profiles and exports are not signatures/installations. M0 remains open in the pipeline register | Registered identifiers, authorized account-holder setup, signed installed build, offline force-quit/reopen/upgrade and pilot evidence |
| Production web hosting | Local preview sets anti-framing/MIME/referrer/permission protections, but its CSP has no script policy. It binds loopback and is not production hosting | Hosting-specific HTTPS/CSP/cache/session policy and compatibility testing before exposure. Do not turn development-server policy differences into an unsupported exploit claim |
| Independent security and accessibility evidence | CI has a limited credential guard and functional/synthetic tests; no full accessibility regression job or independent secret scan is wired here | Appropriate code/artifact/history secret scanning, manual accessibility review, API ownership tests when APIs exist, and documented residual risks |

No account provisioning, paid enrollment, production service access or release signing was performed. Hosted GitHub state and any uploaded copy were not established as matching this source snapshot.

## What should be preserved

- Parameterized SQL, foreign keys, one-active-workout uniqueness and transactional migrations/writes.
- Runtime validation of browser records and native workout reads; damaged records are not silently wiped.
- Stable set identity, original load precision, optional RIR and exact-name exercise history. A reviewed exercise identity/alias strategy is future work; fuzzy merging would risk mixing exercises.
- Retry paths that preserve input and saved data; duplicate-action protection and guarded workout/routine navigation.
- Immutable routine snapshots so later routine edits do not rewrite previous sessions.
- Honest missing-versus-zero values, bounded/overflow-aware progress totals, calorie calculation from complete macro totals and no muscle-growth claims from load alone.
- Explicit local/account separation, scoped secure token storage, nonce/state checks, server-verified identity and origin-bounded auth fetches.
- Reduced-motion/transparency source paths, focus outlines, spoken units, accessible metric summaries, textual chart alternatives and larger-text layout branches.
- Local fonts/images, no health analytics SDK added, readonly research boundary and independently pinned evidence policy.

## Visual/reference analysis

The observed live dark dashboard shares the references' continuous rounded frame, translucent material, broad panels and substantial central Add dock. Maroon and DM Sans preserve a distinct identity. Home exposes the selected-centered week, workout-first action and joined Steps/Training strip. The calendar provides full spoken dates and disabled future days.

The main visual concern to investigate is information density on short screens: in the observed 430px-wide viewer at a roughly 540px app height, the greeting/date/week and 148px workout action consumed most of the first viewport, with metrics beginning below the dock. This is an observed composition tradeoff, not a verified obstruction: content scrolls and dock clearance is implemented. Test actual small phones and enlarged text before changing the user-pinned order or material.

No full theme/contrast verdict is issued. Earlier neutral-token/photo contrast results predate or cover narrower states than the latest composited glass. Measure actual backgrounds, hover/focus/selected states and opaque fallbacks. Do not undo settled aesthetics or add meals while addressing usability.

## Repair order and acceptance plan

1. **`$impeccable harden`:** F01–F04 first. Add meaningful regressions for failed-read/sample separation, profile navigation and computed control/dialog names. Verify keyboard/modal behavior on web and target native builds.
2. **`$impeccable harden`:** F06, F09 and F10. Repair date-only validation, cross-tab conflict handling and profile field recovery with disposable corruption/concurrency/time-zone fixtures.
3. **`$impeccable clarify`:** F05 and F12. Align date context and route titles; verify historical selections with known fixtures.
4. **`$impeccable optimize`:** F07, F08 and F11. Capture actual browser/hardware baselines, then bound reads/rendering and optimize assets without weakening validation.
5. Select the next product capability against the MVP sequence: real durable health logging, restorable backup, and account lifecycle gates remain distinct work. Remote features need server-side authorization before enablement.
6. **`$impeccable polish`:** Finish with the actual matrix: empty/populated/error, 320/390/430 and desktop widths, both themes, keyboard/IME, 200–400% zoom, largest text, reduced motion/transparency, VoiceOver/TalkBack and installed-device offline/restart/upgrade checks. Re-run `$impeccable audit` after repairs.

These passes can be requested individually or together. This audit does not implement them automatically.

## Evidence files and reproducibility

- `probes.cjs`: reads current source and uses a disposable Map/SQLite harness. It never connects to user browser storage or a backend.
- `probe-results.json`: observed outputs and timing caveats; defect observations are not passing acceptance tests.
- `local-validation.json`: snapshot of the successful existing validator run.
- `source-manifest.json`: SHA-256 hashes for the active source/config/tests reviewed as this workspace snapshot.
- `guidance.md`: retrieved Modern Web Guidance used in the audit; package/runtime details are recorded in the manifest metadata.

Run from the project root with the supported Node runtime:

```powershell
& '<local-user-home>/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe' docs/audits/2026-11-13/probes.cjs
& '<local-user-home>/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe' scripts/validate-pipeline.py --node <local-user-home>/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe --bundles --security
```

The validator requires network access for advisories and permission to execute Hermes. It regenerates the current validation report/exports. It does not install dependencies, sign a build, test a device or approve a release.

Impeccable's loader reported schema/platform parsing and stale-sidecar metadata. In particular it treated the prose-valued `Platform` field as web even though the app is iPhone-first; this audit explicitly used the native reference as well. `init` owns product-record repair and `document` owns sidecar refresh. Those diagnostics are recorded, not repaired as a side effect. The build-path choice is irrelevant to this audit's existing Operate surface.

### Modern Web Guidance

I checked accessibility, forms, dialogs, security, performance, responsive layout and theme guidance against the current implementation. This audit applies those guides to assessment and recommendations; it makes no application-code changes.
