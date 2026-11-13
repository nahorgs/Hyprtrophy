# M1 workout navigation and recovery

November 12, 2026. M1 implementation progress; the signed-device milestone exit remains open.

## Behavior

The workout editor previously confirmed its own Back button, Android hardware back and browser reload, but did not protect other stack-removal actions. It now uses the installed SDK 57 `usePreventRemove` hook from `expo-router/react-navigation` to intercept removal while a set, exercise rename, exercise name or routine editor is open. Cancelling keeps the screen and entered values. Confirming dispatches the original blocked action, preserving Router's visited-route metadata and intended destination.

Repeated native navigation attempts open one confirmation at a time. Cancel and system dismissal both permit a later attempt. The editor's own Back button uses the same guard, avoiding a second independent confirmation. Android hardware back defers to the stack guard when there is navigation history; at the stack root, confirmed app exit uses a separate handler. The existing iOS gesture setting and browser `beforeunload` handler are retained.

After a successful, explicitly confirmed draft deletion, navigation bypasses a redundant unsaved-input prompt. Failed deletion does not bypass the guard, change fields or navigate. Saved-set persistence and repository APIs are retained. Input that has not been saved is still held only in memory and can be lost on force-quit or OS termination; this is not automatic draft-field backup.

The installed SDK's removal implementation was inspected to verify action replay semantics. Current Expo documentation describes the [prevent-screen-removal workflow](https://docs.expo.dev/router/advanced/prevent-screen-removal/), but its newer root-level hook import must not be copied into this SDK 57 app without a migration. No dependency was added or upgraded.

## Regression evidence

`apps/mobile/scripts/check-workout-editor.cjs` executes the real screen handlers and the installed Router's `shouldPreventRemove` algorithm with synthetic React hooks, UI controls, browser events, native alerts and hardware-back ports. It uses the real web and SQLite repository adapters with disposable records. The pipeline includes this check.

Verified with synthetic web, iOS and Android paths:

- Invalid reps identify the field and preserve the saved record.
- Cancelled navigation keeps reps, weight and RIR, without changing saved sets.
- Repeated native navigation does not stack alerts; dismissing the alert permits another attempt.
- A storage failure keeps the set fields available for retry. Retry updates the existing stable set rather than creating a duplicate.
- A failed Finish action keeps the active workout and does not navigate.
- Browser reload protection is installed while input is pending and removed after a save.
- Confirmed Back replays one navigation action without another confirmation and preserves saved sets.
- A failed draft deletion retains the exercise-name input and stored workout. Successful confirmed deletion navigates with no second leave prompt.
- Android root exit requires confirmation; stack back remains handled by the removal guard.

These are handler and navigation-algorithm tests, not a React renderer, DOM, native stack, filesystem, screen-reader or device-runtime test. The synthetic UI only invokes enabled controls. Tests do not open the user's workout database or existing browser storage.

## Security, accessibility and design

Boundary: pending form state to navigation and the existing local repository. No permissions, authentication, remote service, retention policy, export payload or storage schema changed. Entered values and raw errors are not logged. Saved mutations still pass through repository validation. The confirmation reuses existing visible copy and native alert/browser confirmation controls; cancellation is explicit and a repeated request cannot stack native prompts.

The user-supplied MyFitnessPal iOS 36 image, current design system, Impeccable hardening/craft guidance and native iOS guidance were inspected. The maroon identity, Inter typography, layout, touch controls, themes and motion are retained. The design hook reported no deterministic issues for the changed screen; that is not visual approval or accessibility conformance.

Actual rendered comparison, keyboard focus, screen-reader announcements, narrow-screen layout, both themes, large text and reduced-motion interaction remain pending. Real iOS confirmation dismissal, navigation gestures, interrupted saves, Android back/app exit and force-quit/reopen still need installed-device checks.

Recovery: reverting the navigation changes does not alter stored records, but restores the unsaved-navigation gap. Keep the regression fixture when migrating Router; recheck its hook import and action replay behavior against the selected SDK.

## Local verification and remaining gates

The Windows run in [local-validation.json](local-validation.json) passed **16 implementation checks** and **web/iOS/Android exports** with Node 24.22.1 and Python 3.12. The expanded editor test was rerun successfully after adding validation, system-dismissal and hardware-back cases. The live audit remains failing on **three high findings** in the existing decoder/query-string/Router chain; release approval remains false.

A separate static preview was started on `http://127.0.0.1:8114/`, with an isolated Chrome profile under ignored project `.expo` storage. Its HTML returned HTTP 200 and a HypertrophyIQ window appeared in window inventory. Automatic approval review rejected selecting the unrelated existing Chrome authentication window because it could expose private content; selecting the separate test window later timed out awaiting app-control approval. No browser UI was inspected or manipulated, no workout was entered in that profile, and reachability/window inventory do not establish rendered acceptance. The preview remains available for follow-up.

No signed iPhone, simulator, live-provider account persistence, independent content review, hosted CI or release validation is claimed. M0-M3 exit gates remain open.
