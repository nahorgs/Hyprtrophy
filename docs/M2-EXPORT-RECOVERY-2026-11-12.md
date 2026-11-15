# M2 export reliability and recovery

## Browser download acceptance, November 14

In an isolated headless Chrome profile on Windows, the current `/settings` screen's **Export Workouts** button downloaded `hypertrophyiq-workouts.json` to the browser's configured download directory. The empty export was 123 bytes and parsed as schema version 2 with zero sessions and routines; the screen showed the download-requested status. After writing one valid synthetic completed workout and one routine into that disposable profile's browser storage and reloading, a second button click downloaded a 706-byte file. Its session and routine arrays matched the saved fixture exactly. No real user records were read or changed. The disposable CDP check remains under ignored `apps/mobile/.expo/visual-check/`; the downloaded files are local evidence, not release artifacts.

This closes the **Windows Chrome browser-download interaction and data-match check** for these two fixtures. It does not establish browser behavior on other engines, native share-sheet behavior, temporary-file cleanup on device, restored data after import, assistive-technology acceptance, or M2 completion. The export contains personal workout data and must be saved or shared deliberately; the existing Settings copy states that scope. No new permission, remote transfer or retention path was added.

November 12, 2026. This increment advances the starter-kit export checks. It does not close M2 or approve distribution.

## Result

A native cache-directory constructor failure previously left the export guard set indefinitely. Every subsequent attempt failed with `An export is already open`, even after the underlying cache issue cleared. Directory construction now happens inside the guarded `try/finally`, so a later attempt can succeed. The new regression check reproduced the stuck state before the fix and passed afterward.

The browser adapter now releases its object URL if anchor creation fails, and still schedules URL revocation if anchor removal fails. Download names, payload format, existing Settings feedback and native share options are retained. No screens, persistence schemas, permissions or account services changed.

## Automated acceptance

`apps/mobile/scripts/check-workout-sharing.cjs` executes the actual platform sharing adapters using synthetic filesystem, share-sheet and DOM ports. It checks:

- Native directory construction, existence, deletion and creation failures; file construction, creation, write, existence and deletion failures; unavailable sharing and rejected share operations. Each case permits a later successful retry.
- A second export is rejected while the first share is open. Startup cleanup leaves the active file in place, then completed sharing removes it.
- Startup cleanup failure preserves stale exports for a later retry. Successful cleanup is scoped to the dedicated export directory and preserves an unrelated cache file.
- Browser URL creation, anchor creation, insertion, clicking and removal failures, followed by retry and object-URL revocation.
- Exact exported JSON bytes from both real repository adapters using disposable workouts. Completed sessions, the active draft, routines, stable IDs, historical snapshots, zero values and missing values match repository reads. Successful and failed shares preserve the source records.

The check is included in `scripts/validate-pipeline.py` and therefore the existing CI validation command. Synthetic native ports verify JavaScript control flow; they do not verify actual iOS/Android filesystems or share targets. DOM ports do not establish browser download or accessibility acceptance.

## Isolated installation

`scripts/check-clean-install.py` copies only the manifest and lockfile into a newly generated `.expo/clean-install-*` folder, runs `npm ci --ignore-scripts --no-audit --no-fund`, checks the installed dependency tree, verifies both copied and original manifests remain byte-identical, and removes only that generated folder. It never installs into or deletes the live app's `node_modules`. Lifecycle scripts are deliberately disabled, so this does not prove a normal install's postinstall behavior.

Run with a compatible Node on PATH:

```text
python scripts/check-clean-install.py --node <node-executable>
python scripts/validate-pipeline.py --node <node-executable> --bundles --security --clean-install
```

Results are recorded in `clean-install-validation.json` and `local-validation.json`. The optional clean-install flag requires network/npm access and is separate from routine offline domain checks.

## Security, accessibility and recovery

Assets and boundaries: personal workout JSON crosses repository-to-file/share-sheet and repository-to-browser-download boundaries. No provider credentials, health imports, local profile or device identifiers are added to exports. The change reduces temporary-resource retention and restores retry after a cache error. It does not add automatic backup, import, encryption or remote synchronization. User-saved export copies remain under the user's control.

Settings continues to report export/cleanup failure through its existing error message and retains workout records for retry. No new visual control, focus behavior, theme or motion is introduced. Rendered small-screen, keyboard, screen-reader, text-scale and both-theme acceptance remain pending; no accessibility conformance is inferred from these tests.

Recovery: retain this regression check when changing export implementation. Reverting the two sharing adapters restores the earlier resource/retry defects without altering stored workouts. The installation helper checks the resolved cleanup target before recursive removal and leaves a failed-cleanup report if removal fails.

Required native follow-up: on the installed signed iPhone build, compare shared JSON to saved sessions/draft/routines, cancel sharing, repeat export, simulate a storage/share failure, force-quit/reopen to exercise stale-cache cleanup, and verify accessible Settings feedback. Native deletion/upgrade/backup checks and independent content review remain open.

## Dependency gate

Live registry inspection confirmed that Router 57.0.31 still requests query-string `^7.1.3`, and 7.1.3 remains the latest query-string 7 release. Its decoder chain remains affected by the [upstream high-severity advisory](https://github.com/advisories/GHSA-qr28-fpjm-wq7f). The [SDK 57 Router manifest](https://github.com/expo/expo/blob/sdk-57/packages/expo-router/package.json) and installed consumer API were reviewed. No incompatible ESM override, advisory suppression or framework migration was introduced. The advisory remains a release blocker.

Installed SDK 57 file-system types declare synchronous `File.write` and deletion methods; sharing returns a promise. See the official [FileSystem reference](https://docs.expo.dev/versions/v57.0.0/sdk/filesystem/) and [Sharing reference](https://docs.expo.dev/versions/v57.0.0/sdk/sharing/) when upgrading. Runtime behavior must still be checked on the target device.

## Verification result

On Windows with Node 24.22.1 and Python 3.12, the integrated run recorded at `2026-11-13T00:54:43Z` (November 12 in America/Chicago) passed all **15 implementation checks** and **web/iOS/Android exports**. The limited credential-pattern check covered 82 files. The live audit failed with **three high findings** in the existing decoder/query-string/Router chain, leaving `local_checks_passed: false` and `release_approved: false`. See [local-validation.json](local-validation.json).

The separate [isolated-install report](clean-install-validation.json) passed the locked installation and dependency-tree checks. Both manifests retained their recorded SHA-256 hashes; the generated folder was removed successfully. Lifecycle scripts were disabled. The live install and application data were not changed by that check. No hosted CI run, browser download interaction, native share-sheet run, signed-device acceptance or accessibility review was performed in this increment.
