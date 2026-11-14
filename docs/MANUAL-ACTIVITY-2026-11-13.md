# Manual daily activity development record

## Scope

Activity now accepts dated manual steps, distance, Energy Burned and training time. The selected date is used for reads, edits and removal. A manual record replaces the illustrative activity values on Overview and Activity for that date; it is labeled `Manual entry`. Removing it returns the current-day illustrative preview where applicable. The example is never copied into a manual record, and historical dates remain empty until entered. Saved goals, workouts, macros and preferences are unaffected.

The distance field uses the saved miles/kilometers preference and stores meters. When the displayed rounded distance is left unchanged, saving preserves the exact stored meter value. If the distance preference cannot be read, editing is disabled while the existing reading remains visible; the unit retry control remains available.

## Storage and failure boundaries

- Native SQLite advances the local schema from v4 to v5 in the existing migration transaction and adds `daily_activity(day, readings)`. Earlier v1-v3 versions migrate forward through v5 without deleting workouts.
- Browser preview uses a distinct localStorage key per date and the existing exclusive writer coordination. No network request or health-provider authorization was added.
- Repository input validation rejects malformed dates, empty/unknown fields, negative/nonfinite/oversize numbers and fractional steps before writing. A read rejects corrupt persisted JSON without rewriting it.
- The editor focuses the first invalid field, retains entered values after a write failure and requires a separate confirmation action before removing a manual entry. Native SQL write failure keeps the previous row. The workout-only export is still not a full app backup and does not include manual activity.

## Checks and remaining acceptance

Targeted checks exercised both real storage adapters with disposable data: date isolation, zero and positive values, invalid-write preservation, removal, browser corruption preservation, v4-to-v5 rollback/retry, SQLite disk reopen and failed activity update preservation. Synthetic component checks exercised invalid steps, focus, failed-save retry, exact distance preservation and the explicit removal step. These are source and synthetic UI checks, not a rendered or native-device acceptance result.

The full Windows pipeline passed at **2026-11-14 05:28:25 UTC**: **25/25 implementation checks**, live dependency advisory check with **zero findings**, isolated locked install, and web/iOS/Android exports. The authoritative machine report is [local-validation.json](local-validation.json), with isolated-export details in [isolated-bundle-validation.json](isolated-bundle-validation.json). `release_approved` remains false.

Actual small-screen and both-theme rendering, reduced-motion and keyboard/screen-reader behavior, iPhone SQLite upgrade, and signed-device persistence remain pending. The browser host was unavailable for new interactive review; no simulator or signed iPhone build was available on this Windows machine. M0-M3 exit gates remain open. Manual activity records need inclusion in a future complete backup/restore flow if that capability ships; the existing export is deliberately scoped to workouts/routines.

Rendered-check attempt: the fresh exported web build served its Activity route over local HTTP, but isolated headless Chrome and Edge both stopped before producing a screenshot with a fatal GPU-process failure (`GPU process isn't usable`). Their temporary profiles were removed. No screenshot, visual inspection or browser interaction result is claimed from this attempt.
