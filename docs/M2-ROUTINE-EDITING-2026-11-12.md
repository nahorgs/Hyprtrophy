# M2 personal routine editing

November 12, 2026. Local implementation progress; no milestone exit or release approval is implied.

## User flow

Open Workouts → Routines → Edit. Rename the routine, edit exercise names, add or remove exercises, and change their order with Move up / Move down. Save changes updates the routine used by future workouts. Existing drafts and completed workouts keep their original exercise lists and routine ID/version/name snapshots.

The editor keeps at least one and at most 100 exercises. Duplicate exercise names are permitted and retain their separate positions. This is a personal exercise list, not a reviewed coaching template. It does not generate sets, loads, instructions or recommendations.

Cancel changes restores the last loaded/saved version. Back and stack-removal navigation ask before abandoning changed fields; web reload and Android root exit have separate guards. Unchanged routines need no confirmation. Field edits are in memory until Save changes succeeds and can be lost on OS termination or force-quit.

## Persistence and conflicts

Both repository adapters expose `updateRoutine(id, expectedVersion, input)`. A shared runtime boundary accepts only the name and ordered exercise names, checks types/counts/lengths/control characters, rejects sparse/non-string lists and unknown fields, and produces the next version while retaining the stable routine ID. A no-op keeps the current version without a write. Input objects are not modified. No schema migration or dependency update is needed.

SQLite reads and updates inside one synchronous transaction. A failed write preserves every routine and workout. The browser adapter validates the full saved routine collection before a single replacement write. A rejected write leaves its previous stored value intact.

An edit based on an older version, or on a routine deleted elsewhere, is rejected. Entered values remain visible; saving stays disabled until the saved routine is reloaded. Explicit reload asks before replacing unsaved text. A failed reload retains the editor. A missing routine is not recreated. Cancel changes during a conflict reads the current saved routine and also retains input if that read fails.

Version checks detect sequential stale editors. Browser localStorage does not provide a cross-process compare-and-swap transaction: simultaneous writes in separate tabs remain a limitation. No multi-device synchronization or remote concurrency guarantee is claimed. SQLite transaction behavior is covered by disposable-database tests; native runtime testing remains separate.

## Security and accessibility

Assets: personal routine names, exercise lists, immutable session snapshots and pending form text. Boundaries: form → shared runtime validation → local repository; stored browser JSON → validated records; route query → read-only routine selection. Unknown fields cannot change routine identity/version. SQL values are parameterized. The new `/routine` route is admitted by the existing navigation validator and static preview allowlist; malformed IDs and action-like query parameters remain rejected. Merely opening a route does not mutate records.

No permission, account, remote feature, health import, export format or data-retention policy changed. Errors use bounded product messages and do not log entered names, records or internal exceptions. Test records are disposable; user storage is never opened by these checks.

The form uses the existing Inter typography, maroon actions, white/black themes, scalable text, wrapping controls, field errors and status announcements. The user-supplied Airbnb iOS 2 form reference was inspected for field/action hierarchy; no authentication feature or copied branding was introduced. The Impeccable context was already loaded for this session; its craft guidance and React Native skill were applied. The design hook reported no deterministic issue for the new editor, which does not establish visual quality or conformance.

Reordering has explicit buttons; no gesture is required. Accessible action names include their visible labels, position and exercise name. Boundary actions are disabled. Stable row keys keep duplicate names distinct. Adding, moving and removing request focus on the affected/adjacent exercise field; cancel/reload requests routine-name focus after commit. The shared Field component gained an optional input ref without changing existing consumers. Existing global reduced-motion handling applies; no additional motion was added.

## Automated evidence

`check-routine-editing.cjs` executes the actual browser and SQLite adapters. It verifies invalid/stale/deleted requests, no-op versions, injected failed writes, retry, input immutability, unrelated-routine preservation, historical snapshot preservation, fresh versioned routine starts, JSON export and persisted reopen. SQLite uses a disposable disk database; browser reopen uses a new adapter with copied synthetic storage.

`check-routine-editor.cjs` executes real editor handlers with synthetic hooks, fields, navigation, alerts and focus refs. It verifies reorder/add/remove, requested focus targets, validation errors, failed saves, duplicate taps, cancel, cancelled navigation, stale/deleted conflicts, failed/cancelled reload and current-version reload. It checks that accessible button names contain the visible action label. These are not DOM, native-renderer or screen-reader tests.

Both checks are part of `scripts/validate-pipeline.py`. Existing workout, routine-start, profile, migration, export, navigation, evidence and dependency checks continue to run.

Final Windows verification recorded at `2026-11-13T02:11:35Z` (November 12 in America/Chicago) passed **18 implementation checks** and **web/iOS/Android exports** with Node 24.22.1 and Python 3.12. The limited source credential-pattern guard checked 88 files. The live audit still reports **three high findings** in the existing dependency chain, so `local_checks_passed` and `release_approved` remain false in [local-validation.json](local-validation.json). This increment has not been published or run in hosted CI.

The isolated static preview on port 8114 was refreshed from the newly exported build after checking the existing listener's process identity. `GET /routine?id=missing-test-routine` returned HTTP 200. No browser storage was changed by this HTTP check. It proves route serving only, not rendered missing-state behavior or editor interaction. The main development app was not restarted.

## Remaining manual acceptance

The browser access host reports unavailable in this turn, so rendered comparison and web accessibility scanning were not performed. No new native app-control attempt, iPhone, iOS Simulator or Android runtime test was performed.

Before treating the flow as accepted, check populated/loading/missing/corrupt-store states; 320px and large layouts; both themes; text zoom/Dynamic Type; keyboard and screen-reader order; focus after add/move/remove/cancel/reload; reduced motion; duplicate exercise names; maximum-length names and large routine lists; save/reload failures; unsaved navigation; and offline/restart persistence in the installed build. Compare the rendered form to the references and established app design. Verify conflicts through actual multiple editors, separately from the localStorage simultaneous-write limitation.

Native signing, reviewed starter content, live account persistence and all other M0-M3/release gates remain open. The known high-severity Router dependency chain still blocks release. Nothing in this increment publishes unreviewed exercise guidance.

## Recovery

The stored routine shape remains schema v4. Reverting the UI/model/API additions does not require a data downgrade: earlier code can read the edited routine's name, exercise names and incremented version. Existing snapshots remain untouched. Review later changes before reverting source; do not clear workout or routine storage. Failed writes can be retried with the retained input, while detected conflicts require a fresh read.
