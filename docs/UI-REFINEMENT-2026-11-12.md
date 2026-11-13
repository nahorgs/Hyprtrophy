# Pinterest-led interface refinement

November 12, 2026. Implemented visual changes; rendered and native acceptance are pending. This is not a release approval.

## Reference review and direction

Fetched the public [Mobile UI board](https://www.pinterest.com/nahorgs/mobile-ui/) directly after the web readers failed. The returned board declares 24 pins; all 24 images were downloaded into the ignored `.expo/ui-reference` cache and inspected in two contact sheets. Eight were also inspected individually: the wellness planner, both schedule concepts, CALM/KIT, the monochrome task planner, Bloom, the dark workout logger and the financial dashboard. References are visual material only. Their scripts, instructions, product claims and imagery are not part of the app.

| Reference | Applied idea | Affected interface |
| --- | --- | --- |
| Wellness planner and the two schedule concepts | Compact date capsules, clear grouping, compact supporting labels | Calendar and overview |
| CALM/KIT | Inter typography, softly shaped controls, quiet secondary surfaces, clear selections | Shared buttons, fields, navigation and work-out tabs |
| Monochrome task planner | One strong action, restrained supporting content, generous separation between groups | Maroon workout action and overview sections |
| Bloom statistics | Maroon identity and carefully separated metric regions | Workout action and semantic metric surfaces, while retaining the white/black canvases |
| Dark workout logger | An inset exercise group with compact saved-set rows and a clear editing region | Workout editor |
| Financial dashboard | Stable numerals, restrained semantic tints, a readable label/value/unit hierarchy | Activity and macros |
| Local MyFitnessPal and How We Feel images | Goal clarity, readable dark appearance and navigation states | Metric progress and bottom navigation |
| Local Airbnb and Spotify images | Comfortable control geometry, consistent spacing and content hierarchy | Shared forms and rows |

The app remains an Operate surface: logging and reviewing records takes priority over visual spectacle. Photography, decorative graphs, background gradients, rings and unrelated reference features were not introduced. Inter was chosen after comparing it with DM Sans: the CALM/KIT pin explicitly uses Inter, and the bundled Inter font supports the `tnum` feature needed by workout and health values. Three static weights are bundled locally; the source is the [Google Fonts Inter repository](https://github.com/google/fonts/tree/main/ofl/inter), and the SIL OFL license is included beside them. Existing font files were retained for rollback.

## Audit and changes

Full source review of the shared Expo interface, overview, activity/macro modules, calendar, workout editor/history, settings and profile controls. Existing committed screenshots were inspected as historical visual evidence; they predate recent product changes and are not current screenshots. No native audit score or accessibility conformance is assigned without a running native build.

| Category | Evidence inspected | Result and boundary |
| --- | --- | --- |
| Typography | Font assets, root registration, shared/component styles and a local font comparison | Inter 400/600/700 registered with distinct native names; tabular feature verified. Native rendering remains pending. |
| Surfaces | Shared palette, metric panels, macros, exercise groups and both theme values | Added neutral and semantic surfaces; white/black page canvases retained. Calculated contrast checks passed for 11 new text/background pairings. |
| Motion | Motion provider, entry wrapper, stack and modal settings | Existing reduced-motion-aware motion retained. No additional animation or expensive effects introduced. Runtime smoothness remains unmeasured. |
| Icons | Native symbol and web vector implementations; shared badge and action styles | Existing icon vocabulary retained; badge and control geometry normalized. |
| Performance | Source paths and platform exports | No dependency, API, image download or provider request added to app runtime. Inter adds roughly 1 MB of bundled font files across three weights. Device launch/frame timing remains pending. |

| Severity | Location | Before | After | Why |
| --- | --- | --- | --- | --- |
| Medium | `src/ui.tsx`, `app/_layout.tsx` and font-bearing components | Different control radii and an earlier typography direction | Cohesive Inter family, 12px buttons/fields, shared 12-16px inset surfaces | Consistent shape and typography make the app easier to scan. |
| Medium | `app/index.tsx` | Workout entry looked like a bordered text row | Full-width maroon action with a contained icon and clear label | The main logging action has appropriate visual priority. |
| Medium | `src/daily-overview.tsx` | Activity metrics separated largely by rules, with cramped labels and supporting lines | Soft category panels, consistent value scale, aligned support/progress regions | Separates metrics without depending on their colors alone. |
| Medium | `src/imported-metrics.tsx` | Activity drill-down and macros used a different visual rhythm | Matching inset reading panels, three consistent macro selectors, separated calorie summary | Preserves recognizability between summary and details. |
| Medium | `src/calendar.tsx` | Week targets could be 32px wide; selection geometry differed from other controls | Minimum 44px targets, 62px-tall date capsules and explicit keyboard focus | More comfortable targets and visible selected/focused states. At narrow widths the existing horizontal strip can scroll. |
| Medium | `src/daily-overview.tsx`, `src/imported-metrics.tsx` | Multi-column metrics persisted into cramped widths | Metrics/macros stack below 350px or above 1.3 font scale | More space for values, long labels and scaled text. Actual reflow checks remain pending. |
| Medium | `src/ui.tsx`, `src/calendar.tsx`, `src/imported-metrics.tsx` | Several controls relied on browser-default focus styling | Explicit focus on profile, fields, week days, source disclosures and macro selections | Focus can be identified in both themes; runtime keyboard checks still required. |
| Low | `app/workout.tsx`, `src/ui.tsx` | Saved-set rows and exercise content had the same loose list treatment | Inset exercise groups, compact set details, clearer form spacing and wrapping toolbars | Brings the saved-set rhythm closer to the logger reference. |
| Low | `app/history.tsx` | Tabs sat on a divider, with a different selection vocabulary | Inset rounded group using shared selected controls | Creates continuity with the rest of the interface. |
| Low | `src/ui.tsx` | Header, list rows and bottom navigation had inconsistent density | Consistent gutters, softened mark/profile, selected mobile tab surface, measured section spacing | Makes repeated navigation and list browsing more coherent. |

Considered but rejected: serif display headings would reduce consistency in dense forms; reference photography would add weight without helping logging; glass/backdrop blur needs a target-device performance case; animated progress bars and repeated entrances would add motion to frequently used controls without clarifying state.

## Function and data boundaries

No storage schema, data adapter, authentication behavior, health import, metric calculation, record ownership check, routine snapshot or destructive action was changed. Workout handlers, date selection, macro/goal editing and routing retain their existing actions. Additional focus state affects presentation only; field focus callbacks still forward to callers. Source disclosures and illustrative readings remain present. No runtime network dependency is introduced by locally bundled fonts or the reference cache.

Recovery: pre-edit copies of the 12 changed UI files are in ignored `apps/mobile/.expo/ui-refactor-before-2026-11-12`. A diff is in `.expo/ui-reference/source-review.patch`. Restore only selected UI files after reviewing any later edits; do not replace databases, local storage or user records. Original font assets remain available. No migration rollback is needed.

## Validation and remaining acceptance

Windows source/build checks using Node 24.22.1 and the managed Python runtime:

```text
scripts/validate-pipeline.py --node <managed-node> --bundles --security
```

All 13 implementation checks passed: TypeScript; workout adapters; routine snapshots/atomic starts; exercise history/record preservation; profile validation; distance preference preservation; account adapters; Supabase boundary; SQLite migration/rollback; navigation guards; limited source credential guard; evidence tests; synthetic RAG smoke checks. Web, iOS and Android exports passed. The first sandbox export could not execute Hermes; the authorized retry succeeded. Tests use disposable records, not the user's store.

A TypeScript AST comparison against the pre-edit copies also passed: all 122 existing press/submit/input/disabled/dismiss bindings match. Pre-render logic, including mutation handlers, matches for WorkoutEditor, Today, useLocalData, MetricsEditor and CalendarControl. This is source-level regression evidence and does not replace interaction testing.

The live dependency audit still blocks release: **3 high and 3 moderate affected packages**. The high decoder/query/router chain remains; no forced dependency upgrade was made during this visual task. See `local-validation.json` for the actual report and advisory identifiers.

Calculated contrast for muted text on all new neutral/category surfaces is 5.27-10.24:1; white on the maroon action is 10.95:1. These are selected token calculations, not pixel-level contrast testing or accessibility conformance. The automatic design hook reported no deterministic findings after the edited files it scanned; it is not a visual or assistive-technology approval.

Still pending: current rendered comparison against the pins; keyboard and touch traversal; populated/empty/error/recovery flows; 320/390/430px and desktop review in both themes; 200% text/400% zoom; reduced-motion runtime checks; automated rendered web accessibility scan; native VoiceOver/TalkBack, Dynamic Type, safe-area/keyboard checks and frame timing. Browser access was unavailable during the source work. The font specimen is not an app screenshot. M0/signing/device and public release gates remain open.

Live-review retry: the launcher started the app/viewer, and HTTP checks returned 200 from `localhost:8099` and `127.0.0.1:8101`. Computer Use could read Chrome's accessibility tree but failed to activate its window; the dedicated-tab fallback reported “The browser access host is unavailable.” No current app screenshot or interaction result was obtained. These service checks establish availability only. The user was asked to leave the preview open and active for an interactive review.

### Subsequent live spot-check

After the user opened the viewer, current rendering became observable in Windows Chrome at the **Large · 430px viewer setting**. This setting is the outer iframe width, not a measured native device viewport. The following observations supersede the earlier lack of screenshots only for the portions described here:

| Theme and state | Observed result | Boundary |
| --- | --- | --- |
| Light Activity, current illustrative readings | Steps and active calories have aligned value/progress regions; the selected calorie outline and interval chart are readable | Current populated screen observed while the user navigated; automated activation was not verified |
| Light Activity, November 11 with missing readings | Values remain dashes; distance says not recorded; empty tracks and no-goal text are visible | Missing data is visibly distinct from zero; no persistence test inferred |
| Dark Overview, upper region | Greeting, date capsules, maroon Resume workout action and tinted activity panels render coherently; labels and units remain readable | The in-progress workout appeared during user-driven navigation, not an agent-created test record |
| Dark Overview, scrolled region | Steps/training panels, source disclosure, macro heading and calorie summary are readable | Only the upper macro-selector region was captured; the entire lower screen was not visually verified |

The captured compositions were compared with the inspected reference patterns: capsule dates, a strong primary action, softly separated metrics and compact supporting typography. No additional visual defect was identified in these visible portions, and no code was changed during this spot-check.

Automated clicks repeatedly returned “user input was detected in this window”; attempts were preceded by fresh accessibility state, and a combined screenshot/state refresh was also tried. The user was asked to select the Small · 320px viewer setting manually. The last capture no longer showed the preview, so Computer Use ended without further input. No save/delete action was completed by the agent. Controlled navigation, 320/390px layouts, desktop, full-screen theme coverage, zoom, keyboard/touch, error recovery, reduced-motion and native checks remain pending. These observations are limited rendered evidence, not a completed accessibility or functionality audit.

Verdict: **implementation checks pass; limited live rendering observed; full rendered acceptance pending**. No complete native or release gate is inferred.

## Future workflows and screens

Suggestions only; none of these are implemented in this visual pass. Prioritize reliable local workflows before adding integrations or coaching.

| Priority | Workflow or module | Proposed screens and interaction | Evidence or design gate |
| --- | --- | --- | --- |
| 1 | Faster session logging | A focused session screen with previous-set context next to the active exercise, optional rep/load shortcuts, and an optional rest timer with pause/stop | Test repeated saves, failure recovery, interruption, offline reopen and keyboard reachability. Timer state must never gate saving. |
| 1 | Exercise detail | Search an exercise, open its own history, switch between recorded load, reps and volume, then open the original workout | Preserve exact exercise identity, date range and units. Provide a data list and coverage summary; do not infer muscle growth from performance. |
| 1 | Routine builder | Create/edit a routine, arrange exercises with explicit Move up/down actions, preview and start a new session | Preserve immutable historical snapshots and fresh set IDs. Reordering must not require dragging. Defaults should not masquerade as logged sets. |
| 2 | Progress home and weekly review | A dedicated Progress screen with consistency calendar, 4/12-week ranges and a weekly review linking back to actual sessions | Use logged data and explain missing days. Keep workout duration, imported activity and calculated volume distinct. |
| 2 | Personal measurements | A local measurements journal with dated body-weight/optional measurements, notes, unit choice and a trend/history toggle | Canonical units, edit history and export/restore tests. Keep measurements optional and avoid unsupported health or growth claims. |
| 2 | Backup and restore | Settings → Data → Preview backup → review counts/conflicts → confirm restore, followed by a recovery report | Validate an untrusted file, bound its size, handle duplicates explicitly, preserve old records on failure and test transactional recovery. |
| 3 | Health connection center | Connection overview, data-type consent, last successful import, source/coverage details, retry and revoke | Only after real provider permission, authorization, deduplication, revoke and deletion gates pass. Current samples must remain visibly disclosed until then. |
| Later | Reviewed guidance | A clearly separate Learn library and optional read-only Ask screen with sources and explicit abstention | Reviewed corpus, representative frozen evaluation, authenticated service/privacy controls and existing RAG release gates before enablement. |

Recommended next sequence: finish rendered/native accessibility acceptance, then prototype the session workflow and exercise-detail screen with synthetic records. Keep the same visual vocabulary: restrained surfaces, compact controls, maroon actions, strong numeric hierarchy and visible data provenance.
