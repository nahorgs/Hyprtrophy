# Exercise progress from saved sets

## Follow-up optimization, November 14, 2026

The bounded progress aggregation loop now parses the range start once and reuses each validated row's UTC timestamp for week bucketing. This removes repeated date parsing and the temporary date allocation previously used for date validation. Existing malformed-date rejection and the 100,000-set read limit remain. The existing exercise-progress checks passed for browser and SQLite adapters, timezone/DST/leap-day windows, malformed rows, overflow, preservation and read-only behavior; TypeScript passed. This is a code-path optimization, not a measured benchmark.

November 12, 2026. Read-only progress implementation supporting the product's history and training-metric priorities. This does not close a complete milestone or approve release.

## User flow and calculations

Open Workouts → Trends → Exercise history and select an exercise. Exercise progress offers 28-day and 84-day ranges ending on the selected journal date. It shows completed-workout count, saved-set count, recorded reps, highest entered load, recorded volume and a textual weekly breakdown. The existing ten most recent history entries remain available below, across all dates.

Only the exact saved exercise name is combined. Case variants and similarly named movements remain separate until a reviewed catalog establishes identity. Duplicate occurrences within one session contribute their own sets while counting as one workout. Drafts and workout dates outside the chosen inclusive range are excluded. Historical date selection excludes later workout dates; manually backdated sessions are grouped by their saved workout day.

Volume is the sum of recorded reps × entered load, accumulated in canonical grams before display conversion. Its display unit is kg × reps or lb × reps, following the saved weight preference. A missing load is excluded and remains unknown; an explicitly entered zero is included as a recorded load. Coverage appears for the whole range and each populated seven-day period, so a partial volume is not presented as a complete total. No bodyweight load, estimated maximum, sample health reading or muscle-growth measurement is inferred.

The highest logged load is the largest entered set load regardless of rep count. It is a descriptive record, not proof of increased strength at comparable effort. The summary makes no improvement-percentage or coaching claim. The weekly breakdown uses four or twelve seven-day periods aligned to the selected end date, rather than assumed calendar-week boundaries.

## Implementation and integrity

Both adapters expose `exerciseProgress(name, endDay, days)`, separate from the ten-entry detail query. SQLite reads matching completed sets in one parameterized query. The browser adapter validates the stored workout collection and selects matching sets. Both use the same pure range/calculation model, with no write or migration.

The accepted windows are 28 and 84 days ending on a valid non-future calendar date. Range arithmetic uses UTC calendar dates to avoid DST shifts in stored day strings. Invalid dates, names, set rows and unsupported windows fail without rewriting storage. Native results are bounded at 100,001 rows to detect the 100,000-set calculation limit; excess data raises a recoverable error instead of silently clipping totals. This is an engineering read limit, not a physiological recommendation or a performance benchmark.

Integer totals/products that cannot be represented safely are reported unavailable. Unknown volume remains distinct from recorded zero. Returned summaries cannot mutate saved records. Corrections to reps, loads, exercise names or workout dates are reflected on the next read. Deletion removes records from subsequent summaries; no new history cache was introduced.

## Security and accessibility

Assets/boundaries: saved workout records → validated local summary → plain-text UI; saved weight preference → display conversion. SQL binds names and dates. Malformed browser JSON is rejected without clearing it. No account, provider, permission, retention policy, export format or remote endpoint changed. Tests use disposable records/databases only.

The component preserves Inter, the existing maroon/neutral palette, white/black themes and shared controls. The supplied `28fa73a29b14ed8deb8e0d90cbdd789d.webp` reference was inspected for numeric hierarchy; its finance content, imagery and branding were not copied. Impeccable's already-loaded session context, craft/Operate guidance and React Native guidance inform the addition. The design hook found no deterministic issue; that does not establish visual quality.

Range buttons expose selected state and accessible names containing visible labels. Data is text, with explicit date range, units, source and coverage, and does not depend on chart color or hover. Rows and buttons wrap without fixed text heights. Existing font scaling and reduced-motion behavior are retained; no new animation was added. Empty, loading and retry states have visible copy. A prior successful read is never relabeled as a different exercise, range or end date while a new read is pending. Failed reads hide stale values and preserve stored workouts.

## Automated evidence

`check-exercise-progress.cjs` runs the real web and SQLite adapters and the shared model. It checks inclusive boundaries, 28/84-day differences, exact-name matching, duplicate occurrences, draft/later-date exclusion, more than ten detail entries, missing versus zero loads, coverage, known volume totals, overflow, edits/renames/date corrections/deletion, malformed query/record rejection, corruption preservation and recovery. Separate processes verify the same date ranges in UTC, America/Chicago and Pacific/Auckland, including a DST boundary and leap year. The model's read cap is checked without creating 100,001 actual SQLite rows.

`check-exercise-progress-ui.cjs` executes the real component with synthetic hooks and UI ports backed by both repositories. It checks range/date freshness, selected buttons, kg/lb conversion without rewriting loads, empty/missing/zero states, read-error hiding and retry, coverage text and read-only interaction. These tests do not render React Native or a browser DOM and do not prove screen-reader behavior.

Both checks run in the standard validation pipeline alongside the existing workout, routine, profile, migration, sharing, navigation and evidence checks.

The final Windows run recorded at `2026-11-13T04:05:10Z` (November 12 in America/Chicago) passed **20 implementation checks** and **web/iOS/Android exports**, using Node 24.22.1 and Python 3.12. The limited credential-pattern guard checked 92 files. The live audit remains failing with **three high findings** in the existing decoder/query-string/Router chain, leaving `local_checks_passed: false` and `release_approved: false` in [local-validation.json](local-validation.json). No dependency was changed, suppressed or force-upgraded.

The existing isolated preview served the new export at `http://127.0.0.1:8114/history` with HTTP 200. This is availability evidence only. Browser storage and the main development app were not changed by that request. Publication and hosted CI of this increment are not claimed.

## Manual acceptance and recovery

The browser access host reports unavailable in this turn. No rendered browser comparison, accessibility scan, native app-control, simulator or physical-device test is claimed. Still check the populated/empty/error flows at 320px and large widths, both themes, keyboard and screen-reader traversal, text scaling, reduced motion, long exercise names, changing journal dates and returning from corrected workouts. Verify kg/lb display against saved sets on the installed signed build.

The implementation is read-only and needs no data downgrade to revert. Removing the new query/model/component leaves persisted records intact. Review subsequent source changes before reverting; never clear storage to recover from a failed read. Native signing, independent starter-content review, account persistence and all other milestone/release gates remain open.
