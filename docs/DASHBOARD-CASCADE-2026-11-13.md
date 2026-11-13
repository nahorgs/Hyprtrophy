# Dashboard continuity, calorie goals and scroll cascade

Latest Home/Activity follow-up: Home no longer exposes Details or target editing; those actions remain on Nutrition. Activity rows now have 16px gaps, each interactive metric participates in the cascade, and motion is softened to 8px. A local-time sunrise/sun/crescent sits beside the greeting. See [newer scope and verification](HOME-ACTIVITY-POLISH-2026-11-13.md). Earlier manual observations and 12px motion statements below describe the preceding iteration.

Brand-fill follow-up, November 13: HI, Add Entry/Add, selected weekday/date, tracking-date chip and the calendar popup's selected cell now share #800000. The popup selection uses white text instead of a pink text/tinted selection. Shared primary buttons and Add keep that fill through hover/press. White against #800000 calculates to 10.95:1. The dark 430px Windows embedded preview was observed with the mark, date chip, selected weekday, Add control and opened calendar selection; the calendar was then closed without changing the selected day. Light-theme rendering and native-device acceptance remain pending. All 22 implementation checks, live auditing and platform exports pass after this styling change.

November 13, 2026. Implements the user's supplied soft dashboard reference and subsequent metric/spacing corrections. The existing Expo stack, DM Sans family, maroon identity, white/black canvases, workout photo and local-first records are retained. No finance features or meal workflow were added.

## Final behavior

Energy Burned replaces the visible Active energy/Active calories labels. Its existing `activeCalories` value/key remains active energy from the source, not resting expenditure or a new calculation. Calories Consumed replaces Total calories and still uses complete macro totals at 4/4/9 kcal per gram. Missing macro input remains unknown; explicit zero remains zero. Unsafe computed totals return unavailable instead of an imprecise number.

Calories Consumed has a progress bar, target, percentage and remaining/above-target text. Set Target/Edit Target opens the existing goals editor for the selected journal date. The optional `caloriesConsumed` property is stored inside DailyGoals JSON by both adapters. No SQLite table/version migration is needed. Old goal records remain valid without this property and do not acquire a stored target. The current-day preview example includes 2,000 kcal; expandable source details explicitly disclose illustrative targets, including when macro values are manually entered. Targets are user choices, not recommendations. Blank clears the optional target. Unknown values/targets give an empty bar; fill clamps at 100% while above-target quantities remain explicit. Non-finite percentages are not displayed.

Repository guards reject unknown, invalid, non-finite, nonpositive and numerically unsafe target values before writes. Failed saves retain editor input for retry. The goal editor is disabled until existing local data can be read successfully, preventing an unreadable goal record from being overwritten with a fallback. Workouts, routine names/snapshots, macros and other goals are separate records.

## Composition and typography

- Added a static warm maroon/mauve welcome wash with an opaque light/dark fallback palette, using the existing SVG library. It is decorative and does not take pointer or assistive focus. No new image, font or runtime dependency was introduced.
- Matched 30px Activity Summary/Calories Consumed header lines, 10px divider padding and 16px internal section spacing. Added a soft separator below Activity Summary and a matching separator for Calories Consumed. Details/Edit shares the baseline row with the value and kcal unit, wrapping at constrained widths.
- Desktop dashboard columns stretch together. Their source controls use bottom-anchored flexible space; Training Log is below the complete row, so its contents do not determine only one column's footer position. Narrow layouts retain a single reading order and stack the columns. Expanded source text remains free to grow; exact alignment in expanded/large-text layouts remains manual acceptance.
- Centralized capitalization of authored headings, fields, action labels and metric labels. Profile/stat labels were finished explicitly. Unit symbols/acronyms are preserved, and user-authored exercise/routine headings opt out. This changes presentation, not stored names or query identity. Explanatory prose remains sentence case.

## Scroll-linked motion

The shared page scroll surface uses Animated scroll offset, with native-driver event mapping on native platforms and direct Animated updates on web. React state is not updated on each scroll frame. Card/section positions are measured only on layout/resize/content geometry changes. A four-point viewport range produces at most 12px vertical translation as content enters/leaves either edge. Reversing scroll retraces the same range without a delay queue or sticky direction state. Cards remain fully opaque and interactive. Large blocks are left static instead of moving an entire long form. Reduce Motion defaults conservatively to static and remains observed at runtime. The existing timed Overview entrance was removed from use.

This is an implementation/performance design, not a measured frame-rate claim. No native device profiling was available. The 12px effect, measurement failure fallback, changing keyboard/viewport dimensions and reduced-motion behavior still require installed-device and controlled browser acceptance.

## Verification and finish review

The active [pipeline report](local-validation.json) contains **22 implementation checks**, the live advisory check and web/iOS/Android exports. The new check covers both storage adapters, preservation after rejected targets, persisted SQLite close/reopen, real goal-editor invalid-input/write-failure/retry paths through synthetic UI ports, unavailable-data write prevention, zero/unknown/above-target progress, title-label units and reversible/reduced-motion cascade bounds. All fixtures are disposable; the user's live workout database was not opened.

Final run: all 22 implementation checks, the live dependency audit and web/iOS/Android exports pass with Node 24.22.1 on Windows. The audit reports zero findings. The [17 route/script checks](preview-validation.json), [six exact-byte font responses](font-delivery-validation.json) and [development/built photo responses](workout-photo-delivery.json) also pass after the final export. The limited credential-pattern guard checks 102 source/tooling files without matches. HTTP/font/asset delivery is separate from the manual observation described below.

[Computed contrast evidence](dashboard-contrast-validation.json) covers 18 light/dark welcome-wash text/accent endpoint pairs at 4.5:1 or better; the existing 26 metric/photo checks also pass. The Impeccable deterministic detector returned no findings. These results do not establish accessibility conformance or visual quality.

Actual manual observation: Windows VS Code's embedded phone viewer at its 430px setting displayed the dark Overview with Calories Consumed, 1,646 kcal, the 2,000 kcal example target, 82%, remaining calories, Details and Edit Target. Accessibility state also exposed Energy Burned, Training Time, both About These Readings controls and the existing navigation. A subsequent attempted scroll check reached an Activity route state; a controlled down/up animation sequence was not established. No goal was saved or user record changed during this observation. The general browser host remained unavailable; the embedded view was accessible through its exact application window.

| Review area | Evidence and verdict |
| --- | --- |
| Typography | DM Sans retained, title-label/unit tests pass; dark phone names and calorie summary observed. Large text and other themes pending. |
| Surfaces | Dark phone calorie panel/details row observed; desktop baseline/footer arrangement implemented from the supplied screenshot, not visually measured. |
| Motion | Reversible bounds, static fallback and native/web event mapping implemented; controlled smoothness/reversal/reduced-motion rendering remains pending. |
| Icons/semantics | Flame and bolt remain distinct; meaningful metric/source labels observed. Native assistive traversal remains pending. |
| Performance | No new dependency, timer stagger, per-frame React setState or animated layout sizing; frame-time/device profiling pending. |

Impeccable context had already been loaded once in this session. Applied its animation/craft guidance together with interaction, Expo and React Native rules. The frontend taste skill was consulted for composition/consistency; its company-website scaffold/gates do not replace native-app requirements. No standalone website or alternate styling stack was introduced.

Finish verdict: implemented and locally verified, with the limited dark phone observation above. Desktop/light-theme/320px/zoom/keyboard/reduced-motion/native runtime and accessibility acceptance remain open. Public release and complete milestone gates remain unapproved.

Recovery: visual/motion changes can be reverted without resetting user records. Retain the new goal-field validator/model support if users have saved calorie targets; an older reader rejects unknown fields. Use a forward fix or preserve/export the goal record before a deliberate data-format downgrade. Do not clear user storage to recover a preview.
