# Workout export recovery — November 17, 2026

## Implemented

Settings now provides a paste-based **Import workouts** flow for the version-2 JSON produced by the existing workout export. It works through the shared Expo code path on native SQLite and browser storage, so it does not require a new native dependency or signed-device build.

- Import validates the schema, timestamps, workout structure, routine structure, set values and allowed fields before writing.
- Existing workouts and routines are never overwritten. Matching IDs with identical data are skipped, making a retry idempotent; matching IDs with different data reject the entire import.
- A current active draft must be finished or discarded before an imported draft is accepted.
- Native SQLite writes run in one transaction. Browser storage restores both original keys if the second write fails.
- Manual activity, macros, goals, profile and preferences are outside the workout export and remain untouched.

## Verification

- `apps/mobile/scripts/check-data.cjs`: passed for web and native SQLite, including first import, routine restoration, idempotent retry, conflict rejection and preservation.
- TypeScript: passed with `tsc --noEmit -p apps/mobile/tsconfig.json`.
- Full local pipeline on November 17: all implementation, storage, account, routing, content, evidence and clean locked-install checks reached passed. The dependency advisory request failed at the npm audit endpoint; isolated web bundling passed, while isolated iOS/Android Hermes export failed with the existing Windows permission error for `hermesc.exe`.

## Still open

This is local implementation evidence only. Signed iPhone behavior, VoiceOver, large text, safe-area/keyboard layout, real sharing/import file selection and TestFlight remain release gates. The current paste flow is intentionally available without claiming those gates are complete.
