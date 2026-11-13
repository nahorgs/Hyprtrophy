# SDK 58 upgrade review, November 12

**Applied with the user's authorization on November 13, 2026.** See the [working-app verification, preview recovery and remaining gates](SDK58-APPLIED-2026-11-13.md). The review patch, file hashes and trial reports below preserve the result reviewed before application.

Historical trial state, November 12: the upgrade was implemented and tested in an isolated local copy. At that point it had not been applied to the working app, which remained on SDK 57 with three high dependency findings. Statements below about active SDK 57 or pending approval describe that historical state.

## Reviewable result

- [Source/config patch](sdk58-upgrade.patch): 20 file targets, including matched dependency versions, lockfile, navigation/sharing adaptations, safe-area support, compatibility tests and launcher/validation updates.
- [File hashes](sdk58-upgrade-files.json): original and candidate hashes. The active app's source hashes still match the trial baseline.
- [Trial validation report](sdk58-trial-validation.json): all **22 checks passed**, including app storage/handler tests, SDK compatibility, installed dependency tree, Expo alignment, live audit and web/iOS/Android exports.
- [Structured dependency audit](sdk58-dependency-audit.json): **zero critical, high, moderate, low or informational findings** in the trial's installed dependency tree.
- [Limited source credential-pattern scan](sdk58-source-scan.json): candidate mobile sources/config, prepared root scripts and shared tooling checked with the existing patterns unchanged. This is not independent secret scanning or a security audit.
- [Separate SDK 58 preview](http://127.0.0.1:8118/): served from the trial export on an independent local-only port. Its HTTP endpoint returned 200. Browser storage on this origin is separate from existing app previews.

`git apply --check docs/sdk58-upgrade.patch` passed without applying anything. The prepared launcher parses and selects the available Node 24.22.1 runtime. The prepared root validation command adds SDK dependency/safe-area checks; it has not run against a promoted working tree.

## Changes and rationale

The candidate uses Expo 58.0.25, Router 58.0.31, React/React DOM 19.3.0 and React Native 0.88.1, with the installed Expo package's matched native modules. It follows the official [SDK upgrade process](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) and [Router 57-to-58 migration guide](https://docs.expo.dev/router/migrate/sdk-57-to-58/). No force upgrade, peer-dependency suppression or audit exclusion was used.

Router's new query path replaces the vulnerable query-string/decoder chain. Consumer-level tests cover its real query round-trips, repeated keys, malformed encoded values and prototype-like query names. The lockfile is checked for removal of the old chain. Null query flags now normalize to empty strings; the app's supported ID/date/metric strings round-trip correctly.

Fingerprint retains one scoped `minimatch@11.0.8` override. Its real ignore/re-inclusion helpers and file hashing are checked, including the effect of modifying included versus ignored files. SDK 58's Fingerprint no longer consumes glob, so the obsolete glob override/discovery/cancellation checks are replaced by current-consumer hashing tests. This is not suppression of an active vulnerable path.

Unsaved-edit guards use the new Router hook and its replay callback. Confirming departure clears the prevention condition before the original action is repeated. Cancellation keeps fields intact. Synthetic navigation ports execute the actual installed SDK 58 hook and queue action replay until the updated screen state commits; they do not render the native stack.

SDK 58 file writes are asynchronous. Native export awaits the write before sharing; regression cases cover pending/rejected writes, retained duplicate protection and cleanup. Native file/directory create/delete methods remain synchronous in the inspected installed API.

Text-input refs use the current instance type. Web safe-area spacing uses additive CSS environment insets while retaining existing padding, because Router 58 supplies zero web inset values. Native safe-area components are unchanged. The appearance, user data schema, routines, workout history and account/provider configuration are retained. SDK upgrades require a matching native build; this is not a JavaScript-only update for an older native binary.

## Isolation and evidence limits

The candidate lives under `apps/mobile/.expo/sdk58-trial-20261112`. It copies source/config/assets and excludes actual environment credentials, native databases and browser storage. Installation used lifecycle scripts disabled. A clean trial dependency/lockfile regeneration was necessary after npm initially kept an invalid old nested minimatch version; subsequent installed-tree, Expo alignment, matching-code tests and live audit all passed.

The trial is a separate package installation within the workspace, not a hermetic OS/container sandbox. Node can resolve ancestor packages, so removal of the vulnerable chain is checked against the candidate lockfile and actual Router implementation, rather than inferred from failure to resolve a package name. The installed-tree check passed with no invalid/missing packages.

The browser access host is unavailable, so no rendered UI comparison or accessibility scan is claimed. Native iPhone/simulator behavior, VoiceOver/Dynamic Type, safe-area behavior on actual devices, account providers, storage/backup, signed upgrade installation and independent content review remain open. Windows exports and synthetic ports do not establish these gates. The independent trial preview has no imported user records.

The audit is a point-in-time dependency result, not a complete security review. A clean trial audit does not clear the active app's advisories until the upgrade is approved, applied and revalidated. `docs/local-validation.json` remains the active SDK 57 report; the separate trial report cannot substitute for it.

## Approval and application

Automatic approval review rejected the proposed promotion because it would replace the working dependency tree and multiple source files and stop running preview services without specific user authorization. No promotion command ran, no working service was stopped by that rejected action, and no rollback tree was created. A separate trial preview was allowed and started without altering existing services.

The user subsequently authorized applying the reviewed SDK 58 source/dependency upgrade and restarting identified HypertrophyIQ preview services. The application verified baseline hashes, retained the original source and dependency tree for rollback, and kept environment files and saved workout/profile/browser data. See the November 13 record above for final active-app results and the additional Metro startup fix.

After approval, apply the prepared source/root changes, install or promote the matched locked dependency tree, run the complete working-tree validation with platform exports and live security auditing, and verify a clean isolated locked install. Recover the local previews and record their actual results. Keep release approval false until signing, device, content and accessibility gates pass. On failure, restore the exact prior source/dependencies; do not downgrade or clear user records.
