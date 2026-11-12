# Development execution record — November 11, 2026

Scope: implement the next locally executable M1 workout requirements and M2 data controls from the design/MVP plans, preserving existing features and records. This record does not pass M0, approve distribution or certify security/accessibility.

## Implemented

| Area | Result | Main files |
| --- | --- | --- |
| Units | Persisted kg/lb choice in workout editor and Settings; canonical integer grams remain unchanged. Editing an unchanged displayed load preserves its original precision. Unit switches are disabled during set entry. | `workout-model.ts`, `workouts.ts`, `workouts.web.ts`, `app/workout.tsx`, `app/settings.tsx` |
| Effort | Optional nonnegative integer RIR, explanation, validation, editing and saved-set display. Blank remains unknown rather than zero. | Same workout model/adapters/editor |
| Provenance | Stable set IDs, new-save/edit timestamps, optional RIR; native schema v3 migrates v1/v2 atomically. Legacy browser sets gain persisted stable IDs on read. Old unknown set timestamps remain null. The editor allocates the save-attempt ID once and reuses it on retry. | Workout adapters, `data-validation.ts` |
| Portability | Versioned JSON export includes completed workouts and the active draft, canonical load units and metadata. Excludes sample imports, daily macros/goals, account/device identifiers and appearance preferences. | Workout adapters, `workout-sharing.ts`, `.web.ts`, Settings |
| Sharing | Native outgoing JSON share sheet uses an app-owned cache directory, cleanup after sharing and cleanup on next launch. Browser downloads a JSON Blob and revokes its URL. Neither path uploads through a new app backend. Native sharing remains untested on device. | Sharing modules, root layout |
| Deletion | Explicit two-step Settings confirmation; native transactional workout-only deletion and a single browser workout-key write. Preserves macros/goals/preferences. Failed deletion must preserve every session. The action is implemented; no user records were erased by development tests. | Workout adapters and Settings |
| Field accessibility | Exercise/set-specific names retain visible field labels; invalid fields expose associated error text, invalid state and focus recovery. Existing keyboard/layout/theme/reduced-motion handling is retained. | `src/ui.tsx`, workout editor |
| Navigation defense | Native system links reject malformed/oversized encoding, unapproved schemes/routes/parameters and action-like query inputs. This is a defensive layer, not a fix for upstream navigation advisories. | `navigation-input.ts`, `app/+native-intent.tsx` |
| Preview defense | Localhost-only preview validates/bounds URLs and adds MIME, referrer, anti-framing/object/base and permissions headers. This partial CSP is not a production XSS policy. | `scripts/preview.cjs` |
| Development checks | Added navigation cases, a limited source credential-pattern guard, optional live high/critical advisory gate, and supported-Node propagation to child commands. | Mobile test scripts and root validation scripts |
| Dependencies | Added SDK-compatible `expo-file-system` and `expo-sharing`; aligned Reanimated 4.5.1 / Worklets 0.10.1 with SDK 57's compatibility map. `npm ls` resolves the earlier peer conflict. No Expo major upgrade or force audit fix was performed. | `package.json`, lockfile, app config |

## Verification and its limits

Final command:

```text
<python> scripts/validate-pipeline.py --node <supported-node> --bundles --security
```

See `local-validation.json` for actual timestamps, per-command results and the explicit false release approval. Local evidence covers TypeScript, both real repository adapters with disposable stores, v1/v2-to-v3 preservation/rollback, disk reopen, failed-write retry/deduplication, stable identity, units/RIR, export/draft inclusion, failed deletion rollback and reopened deletion state. Navigation, limited credential-pattern, synthetic research mechanics and web/iOS/Android bundle checks are also included. The live advisory check intentionally remains a failing gate until remediated; an overall failure is not suppressed because the implementation compiles.

HTTP checks against the isolated localhost test preview passed for a valid Settings route, malformed and oversized URLs, a missing traversal target, security headers and no-store HTML. These requests do not establish rendered layout, keyboard or screen-reader behavior.

Browser review was attempted on a separate test origin. Port 8084 was already occupied and was left untouched; the test preview used 8097. Computer Use stopped because it could not confidently determine the current Windows Chrome URL for policy enforcement. No alternate browser automation was used to bypass that restriction. **No successful current rendered-screen or browser-flow verification is claimed.** Existing screenshots remain historical evidence. Theme, small-screen, reduced-motion, keyboard, download and confirmation-flow review are pending for this increment. Native iPhone/Android runtime, VoiceOver/TalkBack, share-sheet behavior and file-cleanup behavior are also pending.

## Security findings and disposition

The npm audit reported 7 affected packages: 3 high and 4 moderate, zero critical. The high dependency chain is `expo-router → query-string → decode-uri-component`; the moderate chain includes Expo fingerprint tooling, glob and minimatch. These are affected package counts, not seven independent application exploits. See `dependency-audit.json` for the captured JSON and the fresh advisory output in `local-validation.json`.

The [high decoder advisory](https://github.com/advisories/GHSA-qr28-fpjm-wq7f) identifies malformed-input denial of service and patched version 0.5.1. The installed query-string 7 dependency uses CommonJS; patched decoder 0.5.1 is ESM. A blind override is not accepted as a compatible fix. The npm-proposed remediation changes Expo/Router major versions. That upgrade needs a dedicated compatibility change, navigation regression checks and the signed-device gate. Until remediation and review, public release is blocked. Input limits and strict decoding reduce exposure on guarded paths; they do not erase the advisory or prove all entry points safe.

The source credential-pattern check found no matching patterns in its scoped files. This deliberately limited guard is not a full secret scanner or an independent audit. No claim of encrypted SQLite, production API security, device tamper resistance or zero vulnerabilities is made.

## Remaining work and actual blockers

1. Resolve the dependency advisories through a supported upstream update/SDK compatibility change; run fresh scans and full navigation/native tests before release.
2. Restore an authorized browser verification surface and exercise the changed screens against references in both themes, small layouts, large text, reduced motion, keyboard/error states and export/delete confirmation. Current UI work is implemented but unverified in rendering.
3. Complete M0 with the account holder's Expo/Apple access, registered app identity, signed iPhone offline/restart test and internal TestFlight evidence. No accounts, billing, provisioning or signing were invented or changed.
4. Finish M1 provenance requirements that depend on a stable reviewed catalog/template model. Current manual exercises retain IDs/names and new set metadata; reviewed catalog links/template snapshots are not claimed complete.
5. Obtain independently reviewed exercise instructions/templates and real scientific cards. Existing name suggestions and synthetic research fixtures cannot substitute for that review. R0/R1 and all Ask release gates stay open.
6. Perform native accessibility, OS file/backup protection, share/export cleanup and upgrade/recovery tests. Establish feedback/security ownership before the external pilot.
7. Keep advanced analytics, live health integrations, cloud accounts/sync and Ask in their documented post-pilot sequence. MyFitnessPal access remains conditional. No fake provider connection, empty AI handler or invented review status was added.

The original product/MVP/RAG documents remain intact. All storage tests used synthetic/disposable stores; no development operation opened the user's native workout database or intentionally altered the original web preview's records.
# Daily macro visual revision

Replaced the three colored icon-and-progress columns with a neutral nutrition ledger shared by Today and Nutrition. Logged grams and targets use aligned tabular numerals; thin row dividers replace the rounded container, badges, bars and repeated percentages. Source labels, missing-value handling, details navigation and the existing editor remain available. Screen-reader row labels include the nutrient, grams and target independently of the visual columns.

Validation: TypeScript passed. The live responsive web preview rendered the new summary at 430px and 320px in its current dark appearance. Details navigation opened Nutrition; Edit opened the populated editor; Cancel returned without saving. No user values were modified. Light appearance, enlarged text, native assistive technology and native device rendering remain unverified for this revision.


## Latest visual and profile increment

The user's subsequent direction replaces serif display typography with a single Manrope family and tightens content gutters and gaps. The overview now uses a morning/afternoon/evening greeting from a versioned local profile, initially Rohan. Profile editing covers optional birth date, height, body weight, training focus, experience, weekly frequency, equipment and preferences. No other personal facts were invented. Header and Settings provide entry points. Workouts and existing user data are preserved.

Activity and nutrition now use shared goal meters and named semantic data roles, with dark red actions, white light-mode canvases and black dark-mode canvases. Actual values remain visible above goals; missing readings stay unknown. Provider examples are disclosed through expandable source details. DESIGN.md records the system and reference sources.

Validation: TypeScript, workout adapters, new profile adapters/validation, SQLite migration/rollback, navigation, limited credential-pattern guard, synthetic research checks and web/iOS/Android exports passed in docs/local-validation.json. Profile tests cover reload, invalid input, write failures, malformed stored data and greeting hour boundaries on disposable stores. Earlier bundle failures were resolved by materializing identical bytes in 1,306 Reanimated/Worklets dependency files affected by OneDrive placeholders and rebuilding Metro's cache. No dependency source content was changed by materialization.

Browser evidence: pure white and black nutrition canvases and macro goal bars rendered; selecting Carbs changed detail to 38 g remaining. The latest Manrope overview displayed Good afternoon, Rohan. The profile opened, saved the authorized starter name, and returned save feedback. Dark overview/profile layouts were inspected at 430px and 320px. Small-screen review exposed an overlapping calendar dot; the dot is now omitted on the selected day and weekday minimum widths reduced. Latest light-mode typography, enlarged text, native assistive technology and device behavior still need review. These checks do not resolve the existing high dependency advisories or pass M0.

## Overview balance and profile pickers

Centered the overview greeting and calendar selector within the content width and added an exclamation to the time-based greeting. Steps now use a 42px featured value, while Log workout uses 19px bold text and Activity summary uses a 21px bold heading.

Profile measurements now offer cm or ft/in and kg or lb. Unit preferences are persisted, with backward-compatible metric defaults for older v1 profiles. Switching units leaves canonical centimeter/kilogram strings unchanged. Choosing a new value converts only that explicit selection; Done without editing preserves the original precision. Picker rounding carries into the integer column correctly. Birth dates display as DD-MM-YYYY while retaining ISO storage, preserving existing records.

The iOS implementation uses the installed Expo UI SwiftUI wheel Picker and native DatePicker, with en_GB date ordering. Web uses scrollable native select lists for numeric columns and day/month/year. Android has a scrollable selection fallback. Picker sheets provide Cancel, Clear and Done; profile changes still require Save profile. No profile values were saved or changed by this review.

Verification: TypeScript and profile adapter/validation tests pass, including old-record defaults, unit-switch precision, conversion boundaries and date formatting. The full local pipeline and web/iOS/Android exports passed before the final pure rounding-helper correction; that correction was then type-checked and regression-tested. Browser review confirmed the centered greeting, larger headings, smaller steps value, DD-MM-YYYY profile field and scrollable date/weight selectors. Dialogs were canceled without writes. Latest picker review used 430px dark responsive web; native runtime, light-mode picker and 320px picker review remain pending. The live Metro server was restarted to clear a stale development file map; public-release blockers remain unchanged.

## Metric sizing, icons and macro energy

Grouped greeting, calendar and week navigation with zero internal section gap. Calendar labels now use 16px text; Log workout uses 22px bold text and a 27px icon; Activity summary is 23px bold; featured steps is 38px with reduced vertical padding. Keep minimum control targets intact.

Protein, carbohydrate and fat use shared vector bicep, bread and avocado icons on web and native. Carbohydrate is golden brown, fat green, active energy brighter orange and training time cobalt blue, with theme-specific contrast variants. The Activity detail training-time row also uses the blue role.

The shared NutritionPanel now includes Total calories in both Overview and Nutrition. It is explicitly calculated from complete logged protein/carbohydrate/fat totals using 4/4/9 kcal per gram; incomplete or invalid totals show unavailable rather than assuming zero. This is an estimate, not a provider-supplied calorie total. Zero remains a valid complete reading. Existing entries and goals are unchanged.

Verification: the full local pipeline and all three platform exports passed; a subsequent small training-color mapping change only changes typed tone and palette literals. Separate calorie cases passed for complete totals, zero, missing macros and invalid numbers. Dark responsive web review confirmed the tightened overview, size changes, semantic colors, custom nutrient icons and calculated total in Nutrition. Native runtime, latest light-mode appearance and assistive-technology review remain pending. Existing dependency advisories still block release.

## Activity metric order and matching section headings

Moved Active energy above the two-column Steps and Training time row. All three use the same 30px value and 21px icon scale; Active energy spans the available width. Its goal bar and drill-down remain intact. Activity summary and Daily macros now share the same prominent Heading variant: 23px Manrope Bold. This applies to Daily macros in both Overview and Nutrition. TypeScript passed. No persistence code or user records changed.

## Continued development: persisted workout boundary

Browser workout reads now reject unknown workout/exercise fields and malformed optional start timestamps before migration or export. Older records without a start timestamp remain supported. Rejected JSON stays byte-for-byte in storage; there is no automatic reset, deletion or repair. This closes a validation gap and does not establish tamper-proof local storage.

Regression coverage adds four malformed timestamp cases and unknown fields at both object levels, asserting rejection and preservation. All eight local pipeline checks passed, including TypeScript, both workout adapters, profile validation, SQLite migration/rollback, navigation guards, limited credential-pattern scanning and synthetic evidence checks. No UI changed, no user database was opened by tests, and no new native runtime or accessibility verification is claimed. Platform exports were not repeated for this increment.

A fresh live npm audit still reports three high and four moderate affected packages. The registry proposes Expo/Router major upgrades; those have not been applied without compatibility validation. The first sandboxed request failed DNS; a subsequent authorized registry request succeeded. Existing dependency, signing, device and independent review release gates remain open. GitHub publication remains unverified; the reviewed snapshot is separate from subsequent working-tree changes.

## MVP reconciliation, personal routines and earlier sets

Reconciled implementation against the complete v2 iPhone/RAG specifications, now preserved in docs/plans with their complete v1 references. MVP-CHECKLIST.md distinguishes implemented slices from milestone exit evidence. The account holder confirmed that Expo/EAS and Apple Developer/App Store Connect setup is still not complete. No M0–M3 exit gate is marked passed; remote Ask remains optional post-pilot work.

Added Save as routine to finished workouts and a Routines section in Workouts. The preview lists exercise order before starting. A new session receives fresh session/exercise IDs, empty sets, and an immutable routine ID/version/name snapshot. No logged load, reps, RIR or performance is invented or copied. Personal routines are user-created records and do not replace independently reviewed starter coaching content. Repository support for updating a routine increments its version; already-started sessions remain unchanged. Removing a routine leaves historical snapshots intact.

SQLite schema v4 adds the routine table and session snapshot column in an atomic forward migration. Existing v1/v2/v3 data is preserved; unsupported schema versions fail. Browser routines use a separate validated JSON record. Browser routine starts make one atomic workout-storage write; SQLite starts use one transaction. Malformed data and failed writes are reported without reset or deletion. No new permission, account, external API or health import is introduced.

Version-2 exports add personal routines and historical snapshots. Workout-only deletion deliberately retains routines; Settings explains the scope, and routines can be removed individually with confirmation. Shared copies remain outside app control. Current SQLite encryption and native export cleanup are not claimed verified.

Exercise details now show the latest other completed session with the exact same exercise name, on or before the selected workout date. Different names are not merged. Unknown load remains unrecorded, and explicit zero remains zero. No estimated strength or muscle-growth claim is added. New UI reuses the existing Manrope, semantic palette and shared controls; it adds no motion. Form errors preserve input, successful saves announce only after commit, and the routine form participates in the unsaved-input/back guard.

Automated evidence: all nine non-bundle pipeline checks passed. Routine tests exercise both real adapters against disposable stores, fresh IDs/empty sets, repeated starts, version updates, history preservation, missing/invalid input, corrupted JSON, failed partial starts, export, deletion scope and SQLite reopening. Migration tests add an independent v3 fixture, a failed v4 migration with unchanged schema/rows, and successful retry preserving stable set IDs and units. Earlier-set cases exclude the current workout, other names and future workout dates. The expanded credential-pattern check passed across 61 source/config/CI files; this remains a limited check.

Configured GitHub CI for locked installs, local checks, all platform exports and a blocking dependency audit. Actions are pinned to commits verified against their official release pages; repository token permissions are read-only and checkout credentials are not persisted. YAML parsing and pin/permission inspection passed. The workflow has not run on GitHub; publication is still unverified. The upload-copy preparer now includes this workflow and rejects conflicting duplicate document destinations instead of overwriting them.

The first platform export attempt bundled web but failed native Hermes bytecode generation because the Windows sandbox temporary directory denied output-file writes. The validator now puts temporary intermediates inside ignored .expo/pipeline-temp. The rerun passed all nine local checks and web/iOS/Android exports; results are recorded in local-validation.json with release_approved still false. Existing advisories remain open. Registry metadata confirms decoder 0.5.1 is ESM while the current query-string dependency requires the CommonJS decoder function; no incompatible override or force-upgrade was applied.

Manual/platform limits: both preview servers returned HTTP 200 after the identified task-owned viewer restart. These responses do not prove rendering. Browser inventory reported local browser use disabled; the relevant Chrome windows were minimized and the available native control could not obtain their state. No current light/dark, 320px, reduced-motion, keyboard or assistive-technology result is claimed for the new routine/earlier-set UI. No simulator or physical-device verification occurred on this Windows host. Signed-device, native accessibility/backup, independent content review and public-release security gates remain open.
