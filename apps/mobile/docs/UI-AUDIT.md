# HypertrophyIQ UI audit — November 10, 2026

The shared Expo interface has been redesigned and Settings → Appearance implemented. The original local preview is available at http://127.0.0.1:8081/. Test interactions used a separate preview origin; existing entries in the original preview were preserved.

## Completed changes

- A quiet white or near-black interface, maroon primary actions, and consistent teal, amber, purple, and blue metric accents.
- A date directly below each journal title, a swipeable week strip, and a full calendar with month/year navigation and past-day entries.
- Clear step, calorie, and macro goal bars; sample activity and nutrition appear only for today. Missing values on other dates remain empty.
- Separate Activity, Nutrition, and Workouts pages; desktop sidebar and phone navigation; a quick-entry sheet for workouts, macros, and goals.
- Editable completed workouts, editable exercise names, removal of accidental empty exercises, draft recovery, and trends based on workout dates.
- Scrollable forms, validation messages, keyboard focus handling, unsaved-work protection, decorative icon hiding, and reduced-motion support.
- Settings accessible from the phone header and desktop sidebar. Light, Dark, and System persist on the device. Native status bar and input keyboard appearance follow the choice. Existing workout storage is unaffected.
- Explicit selected/expanded accessibility states on web, where React Native Web did not expose the native accessibilityState object.
- A repeatable static web preview that serves a built app immediately, avoiding slow development compilation on each preview launch.

## Verification

| Area | Evidence |
| --- | --- |
| Type safety | `npm run typecheck` passed. |
| Platform bundles | Expo export succeeded for web, iOS, and Android, including Hermes bytecode for native platforms. |
| Storage and editing | `npm run test:data` passed against real web adapter code with disposable storage and native adapter SQL against an in-memory SQLite database. Covers draft uniqueness, invalid dates/names, completed workout editing, session scoping, last-set protection, macros, and goals. |
| Past dates | Browser selected October 15 through the calendar, saw empty imports, entered macros, changed goals, and verified persistence after reload. |
| Workouts | Browser searched Bench press, rejected zero reps, saved a set, resumed a draft, finished it, reopened it, renamed the exercise, edited reps, and confirmed the history/trend. |
| Activity | Browser opened step charts and imported sessions (28-minute walk plus 37-minute strength session). |
| Nutrition | Browser verified prefilled sample values, validation and saved past-day entries. Keyboard Tab remained in the modal; Escape closed it and restored focus. |
| Appearance | Browser switched Light/Dark/System, confirmed saved Dark selection after reload, confirmed System followed device appearance, and restored Light in the test preview. Selection is exposed as a pressed state to assistive tools. |
| Responsive views | Phone, small-phone, tablet and desktop screenshots are in `docs/ui/`. Calendar and forms were inspected at 320px. |
| Runtime | No browser console warnings or errors were captured during the final tested flows. |
| Contrast | Main muted text exceeds 5:1 in Light and 8:1 in Dark. Maroon primary text/button pairing exceeds 10:1. The final cleanup darkened light-theme input borders to exceed 3:1 against their adjacent surfaces. |

## Design references

The user's MyFitnessPal and Lifesum images informed the category colors, progress bars, simple daily overview and quick-entry flow. The supplied desktop dashboard informed the sidebar and modular desktop layout. The installed design-taste-frontend skill informed spacing, hierarchy, reduced motion and browser review.

Additional primary references: [Apple Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode) and [Material color roles](https://m3.material.io/styles/color/the-color-system). Theme surfaces and foreground colors use separate tokens rather than applying a color inversion to the interface.

## Limits and remaining release checks

- Native bundles were compiled, but iOS and Android were not run on physical devices or simulators in this Windows environment. Native keyboard, system bars, VoiceOver/TalkBack and device-specific rendering still require device testing.
- Apple Health and MyFitnessPal are clearly labeled sample data, not connected integrations. No live health authorization or external import was added.
- The design skill's earlier marketing-page gate reported 13 findings and a layout-check timeout. Its requirements for sales headlines, hero imagery, full-screen sections and aligned marketing sections do not map directly to this app. That gate is not claimed as passed; responsive screenshots and app interaction checks provide the relevant evidence here.
- The pre-Settings performance run transferred about 296 KiB in three requests, with no broken requests. It recorded desktop FCP/LCP of 1.16 seconds and phone FCP/LCP of 0.34 seconds on this local machine (one run each, not field measurements). The 1.12 MiB parsed React Native/Expo JavaScript bundle exceeds the skill's static marketing-page JavaScript budget. This is an acknowledged bundle-size limitation, not a claim that every automated check passed.
- This audit establishes the tested behavior above; it does not guarantee that no untested bugs exist.

## Run locally

From `apps/mobile`, run `npm run build:web`, then `npm run preview`. Open http://127.0.0.1:8081/. Use `npm run typecheck` and `npm run test:data` for the source and storage checks. The data check uses Node's built-in SQLite support and never opens the app's real database or browser storage.
