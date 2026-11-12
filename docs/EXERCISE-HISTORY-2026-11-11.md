# Recent exercise history

November 11, 2026. Implementation evidence; no milestone exit or release approval.

## Behavior and scope

Workouts → Trends now includes **Exercise history**. Search names from finished workouts, expand an exercise, inspect up to ten recent entries and open the original workout for editing. Each entry shows its stored workout date, set positions, reps, load in the saved display unit and optional RIR. Missing load/RIR are explicitly unrecorded; zero is preserved. Entries sort by workout day, completion time, workout ID and exercise order. Multiple entries with the same name in one workout remain separate. Drafts and exercises without saved sets are excluded.

Matching uses the exact saved name, including case. Search is case-insensitive only for choosing a name; it does not merge histories. This deliberately avoids inventing catalog identity or equating different movements. The view describes logged performance and does not estimate muscle growth. Older entries remain available through the full workout history. Exercise choices reveal eight at a time with a Show more action; detail reads are capped at ten entries.

This implements Step 3, item 3 of the [preserved iPhone plan](plans/ios.md). The same requirement was checked in `HypertrophyIQ-Documentation-v2.zip`, `hypertrophyiq-docs/content/ios.md`. That archive was inspected as planning material, not executed. The user-supplied MyFitnessPal iOS 36 image informed readable grouping; the existing Manrope, maroon, white/black surfaces and shared controls remain the interface system.

Official references consulted: [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/), [React Native accessibility](https://reactnative.dev/docs/accessibility) and [AccessibilityInfo](https://reactnative.dev/docs/accessibilityinfo). Existing synchronous repository APIs remain in place; no async transaction conversion was needed for this read-only feature.

## Data, security and recovery

- Assets: existing local workout records and the saved kg/lb preference. No new network call, permission, account, provider import, retention policy or schema migration is added. The existing browser legacy-record migration remains unchanged.
- Native queries bind the cleaned exercise name as data. Both adapters enforce the existing name boundary. Browser history passes through persisted-record validation; invalid JSON is reported rather than reset. No workout content enters a URL; opening a workout uses its existing local ID.
- Rejected input, repeated reads, return-value mutation and failed/corrupt reads must preserve records. No production/user database is opened by regression tests. UI failures retain search text and expose Retry. A failed unit read does not silently choose pounds.
- Recovery: the feature can be removed from the Trends screen without a data migration. Existing History and workout editing remain available. There is no cache capable of restoring deleted workouts.
- Existing local storage/backup protection and dependency risks remain release gates. This feature is not an independent security review.

## Accessibility and platform evidence

The screen reuses labeled fields, semantic headings, 44–48-point shared controls, wrapping text, theme tokens and polite result counts. Exercise choices are disclosure buttons with expanded state. Expanding a row keeps its initiating control mounted; navigation has a named button for each original workout. No gesture-only interaction, chart, timer or new animation is introduced. Native reduced-motion behavior remains inherited from the existing navigation provider.

Automated regression coverage runs the real browser and SQLite adapters on disposable stores: empty history; exact-name identity; exclusion of drafts/empty exercises; duplicate named exercises; chronological and set ordering; missing versus zero values; invalid names and SQL/markup-like strings; unchanged records on reads/rejections; returned-object isolation; edits/date/name corrections; ten-entry bounds; corruption preservation/retry; and deletion without stale results. It is included in `scripts/validate-pipeline.py` and therefore the configured CI workflow. A local run does not establish a hosted CI result.

All ten local checks passed with Node 24.22.1, including TypeScript, both adapters, routines, history, profile, migrations/rollback, navigation guards, the limited 63-file credential-pattern scan and synthetic evidence checks. Separate web/iOS/Android exports passed. The live npm 10.8.2 audit reports seven affected packages: three high and four moderate; no critical findings. Registry-proposed remediation requires Expo/Router major upgrades and remains unresolved. The final integrated results are recorded in [local-validation.json](local-validation.json); security failure must continue to block release.

The November 11 audit identifies these underlying advisories (other affected packages inherit them):

| Package | Advisory | Reported severity |
| --- | --- | --- |
| decode-uri-component | [GHSA-vcc3-ghjq-m6fr](https://github.com/advisories/GHSA-vcc3-ghjq-m6fr) | Moderate |
| decode-uri-component | [GHSA-qr28-fpjm-wq7f](https://github.com/advisories/GHSA-qr28-fpjm-wq7f) | High |
| glob | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) | Moderate |
| minimatch | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) | Moderate |

The decoder findings concern malformed URI processing. Existing navigation length/decoding guards cover specific app entry points, but comprehensive exploitability has not been established. Glob/minimatch findings involve pattern processing and filesystem traversal; their presence is not dismissed as harmless merely because they are in tooling. The registry proposes Router 58.0.31 and Expo 58.0.24. A coordinated compatible upgrade and regression/device testing remain necessary; no force upgrade, incompatible decoder override or release waiver was applied. The integrated report preserves the complete human-readable advisory output. No dependency or lockfile changed in this increment.

Current browser review was attempted through Computer Use on Windows. Browser inventory reported its host unavailable, the app window was minimized, and the native Chrome path subsequently stopped on detected user activity. No alternate browser automation was used to bypass that stop. **No current rendered comparison, automated browser accessibility scan, keyboard interaction or small-screen/light/dark/reduced-motion result is claimed.** No simulator, iPhone or Android runtime was tested.

Pending acceptance: rendered empty/populated/no-match/retry states; 320/390/430px and large text/zoom in both themes; keyboard focus and navigation back from an edited workout; reduced motion; automated browser accessibility scanning plus manual review; browser restart persistence; and signed-device SQLite/offline/restart, VoiceOver/TalkBack and Dynamic Type checks. These are necessary acceptance evidence, separate from passing exports or repository tests.
