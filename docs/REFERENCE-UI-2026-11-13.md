# Reference-led interface refinement — November 13, 2026

## Intent and reference reading

The user supplied three Apple Health screenshots and asked for a carefully designed daily workout and health tracker. Their confirmed primary task is **see daily metrics and start a workout**. Preserve the existing maroon identity, DM Sans, centered headings, white/black canvases, manual entry, history and saved data.

The supplied screenshots use neutral raised surfaces against a quiet canvas, category-colored labels, large values with secondary units, clear disclosure chevrons and small data graphics beside the values. The activity detail separates time range, reading and plot; the pinned summary favors short, readable rows. Borrow the hierarchy and interaction clarity without representing training duration as Apple's Exercise or Stand metrics.

Also inspected the supplied local MyFitnessPal and How We Feel screenshots in `<local-user-home>/OneDrive/Desktop/Muscle App/UI References`. MyFitnessPal groups calorie totals and macro targets; How We Feel gives one clear action prominence and uses quiet navigation. The existing photo remains the app's workout-specific visual element.

Reviewed official [Hevy product material](https://www.hevyapp.com/) and its [logging](https://www.hevyapp.com/wp-content/uploads/image-2-768x785.png) and [progress](https://www.hevyapp.com/wp-content/uploads/image-4-1-768x785.png) screenshots. Their compact set rows and separate exercise history reinforce preserving direct editing and showing actual recorded data. [Strong](https://www.strong.app/) describes a notebook-like logging experience; its product text was reviewed, but its linked image could not be retrieved through the research tool. No claim of a hands-on competitor-app audit is made.

## Implemented scope

- Home's greeting is 24/31px, without the previous ambient wash. The date control uses 14px text; weekday controls retain touch targets and maroon selection. Full calendar access remains.
- The photographic Log/Resume Workout action is 112px minimum height with 20px corners, one clear label, a short description and plus/resume affordance. Existing local image, opacity and shading are retained.
- Overview has three full-width neutral metric rows. Values are 36px with secondary units; energy and training show bounded goal rings, steps show the actual existing interval readings. No fabricated trend or missing history is drawn. Values, goals, distance and detail routes remain accessible in text.
- Light inset surfaces are `#F4F4F6`, dark inset surfaces `#1C1C1E`. Light hover is `#FAFAFC`, dark hover `#2C2C2E`. Semantic accents carry category meaning alongside labels and icons. This supersedes the older tinted-card treatment.
- The calorie ring appears only on a summary without editing actions. Nutrition keeps its goal bar and Details beside the value when space permits; narrow layouts wrap. Editing and target actions remain on Nutrition.
- The dock has a neutral 24px shell, inset selected states and the existing maroon Add action. Existing routes and date preservation remain. Exercise groups share the 20px corner language. Activity interval charts are 136px tall; weekly workout bars are 12px tall.
- Redundant Overview chart graphics disappear below 350px or when font scale exceeds 1.3, preserving the numeric information. The existing opaque, bounded 8px scroll cascade and Reduce Motion fallback are retained; no new timed animation was added.

## Validation and actual scope

`docs/local-validation.json` records all **22 implementation checks passing** plus web/iOS/Android exports. The final calorie-ring placement and hover-token edits were additionally checked with TypeScript, the dashboard regression and another all-platform export. The synthetic UI harness gained a stub for the decorative ring import; its assertions for persistence, target validation and recovery remain.

Chrome web was exercised on Windows using a separate loopback origin at `127.0.0.1:8137`. This isolates browser test records from the user's existing `localhost:8099` draft. The embedded review avoids a browser-injected top-document color inversion; direct filtered screenshots were excluded from final evidence.

Observed browser paths:

- Overview in both themes at 320px and 390px, and the responsive desktop layout in both themes at 1440px.
- Steps → Activity with the selected date and expanded chart; Nutrition with the corrected value/Details arrangement in both themes at 390px and dark at 320px.
- Create workout, search Bench press, save 8 reps at 135 lb, finish, reload, reopen the completed record and confirm the exact saved set; edit the historical set to 9 reps at the same load.
- Enter negative macro input, receive the validation error, cancel and retain the original totals. Choose an older date and retain explicit missing-data states rather than zero readings.
- Keyboard Tab moves from the selected Friday to Log Workout, skipping the disabled future day. This is a focused keyboard check, not an exhaustive keyboard or assistive-technology audit.

Captures and limited DOM evidence are in `.impeccable/review/`. The 320px Nutrition DOM scan found no horizontal document overflow and no enabled rendered button below 44 CSS pixels in either dimension. This scan covers that surface only.

`neutral-contrast.json` covers 54 computed named text-role combinations against neutral canvas, surface and hover colors. All pass 4.5:1 after correcting the two failing light hover combinations. This is arithmetic evidence, excludes photographic pixels and does not establish accessibility conformance. Existing photograph bounds are documented in `WORKOUT-PHOTO-2026-11-13.md`.

## Security, accessibility and recovery boundaries

This change adds no runtime dependency, permission, health provider, account enablement, storage schema, retention rule or remote API. Workout, macro and goal adapters remain unchanged. The new interval display bounds its work to 48 finite nonnegative readings; invalid data draws no history. Rings clamp the visual fill and do not replace the actual value or goal. Graphics are decorative and excluded from assistive traversal; Activity retains the interval-value alternative and source text.

The health readings remain illustrative examples, disclosed through About These Readings. The workout used for browser verification is synthetic and lives only in the separate review origin. Industry reference images are authoring evidence and are not bundled into the app.

Native iPhone/Android behavior, VoiceOver/TalkBack, Dynamic Type, safe areas, touch/gesture behavior, real reduced-motion runtime, browser zoom/reflow at enlarged text and complete keyboard/modal traversal remain unverified. No iOS Simulator ran on this Windows host. Platform exports do not prove device behavior, signing, storage protection, accessibility conformance or release approval. Live dependency auditing was not rerun for this dependency-free UI increment; the prior zero-finding result remains dated historical evidence.

Rollback consists of reverting the presentation files and restoring their existing styles; there is no data migration or stored-record conversion. Error recovery and saved data are covered by the unchanged adapter and editor checks.

The design context loader ran once. It reported legacy PRODUCT metadata and a prose Platform field it could not parse. That separate cleanup was not performed as a side effect of the UI refinement.

## Finish review and documentation

A fresh Impeccable reviewer opened the supplied references and eleven required/follow-up Chrome captures. Its initial disposition was `fix` for stale design documentation; it found no material visual repair at that reviewed web scope. The user then selected **merge new decisions and keep the history**. The documenter added current token-bearing guidance and `.impeccable/design.json`, preserving the entire earlier design text under an explicit superseded-history marker. JSON structure, token references, component properties, canonical section order and historical preservation were checked; PyYAML was unavailable and no package was installed for this task.

The final verdict scored documentation alignment and the separately disclosed hover-contrast correction **resolved**, with disposition **ship** for those fixes. It explicitly did not approve native runtime, assistive technology, enlarged text/zoom, real reduced motion, accessibility conformance or release readiness. The final default 390px captures were refreshed from the last exported bundle and visually inspected after the contrast correction.
