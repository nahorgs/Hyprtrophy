# Scoped dependency remediation

November 12, 2026. Local development work; no deployment or release approval.

## Change

The prior live audit reported three high and three moderate affected packages. Scoped overrides now make `@expo/fingerprint` resolve `glob@14.0.6` and `minimatch@11.0.8`. The lockfile changes only four package entries: Fingerprint's glob upgrade, the minimatch upgrade, and removal of its obsolete nested lru-cache/path-scurry copies. No direct dependency, Expo SDK, Router, React Native, application route, screen or persistence schema was upgraded or changed. Installation used `--ignore-scripts`.

The fresh `docs/dependency-audit.json` reports **three high, zero moderate, zero critical findings**. This removes the Fingerprint/glob/minimatch moderate chain. It does not pass the security gate.

Upstream references: [glob cancellation advisory](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4), [minimatch amplification advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249), and the maintained [glob](https://github.com/isaacs/node-glob/tree/v14.0.6) / [minimatch](https://github.com/isaacs/minimatch/tree/v11.0.8) package sources.

## Compatibility evidence

`apps/mobile/scripts/check-dependency-compatibility.cjs` is part of the normal validation pipeline. It resolves dependencies from the actual Fingerprint and Router consumers, rather than assuming that a root import refers to the right package. It checks:

- Router's named CommonJS `parse` and `stringify` methods, Unicode/space handling, URL round-trips, repeated keys, empty/null values and fragment extraction.
- Fingerprint's real ignore matcher with dotfiles, negation/re-inclusion, parent-relative paths, path normalization and directory match pruning.
- Glob discovery with nested synthetic files, explicit recursive exclusions and the calling signature used for gitignore discovery.
- Cancellation during a real directory read: rejection returns the cancellation reason and no more directory reads are scheduled afterward; the synthetic source file remains intact.

The focused compatibility check passed on Windows with Node 24.22.1. Fixtures are created under the ignored project `.expo` directory and their absolute target is checked before cleanup. They never open user workout/profile storage.

The first test assumed POSIX output and recursive exclusion from the consumer's directory-only ignore pattern. An isolated comparison with the original `glob@13.0.7` established that **both versions** return Windows separators and traverse the nested node_modules gitignore with that signature on this host. The check now normalizes paths and separately verifies explicit `node_modules/**` exclusion. This is an existing consumer behavior, not a regression fixed by the override. The unrelated consumer implementation was not patched.

## Remaining high-severity chain

The installed `expo-router@57.0.30` uses `query-string@7.1.3`, which uses `decode-uri-component@0.2.2`. The current compatible Router 57 patch also requests query-string 7. The [decoder advisory](https://github.com/advisories/GHSA-qr28-fpjm-wq7f) names 0.5.1 as patched, but that package is ESM while query-string 7 expects `require('decode-uri-component')` to be a callable function. Current query-string 9/10 expose a default ESM API, while the installed Router consumes named methods. Blind transitive overrides can therefore compile yet break navigation.

The new compatibility check protects those method contracts for a later tested Router/SDK migration. No local fork, package suppression, audit exclusion, forced framework upgrade or unverified module bridge was introduced. The audit still fails for the remaining high chain; public release remains blocked. A route-input guard is not claimed to repair the vulnerable package.

## Security, accessibility and recovery

Assets affected: the dependency manifest/lockfile and a development/test-time filesystem discovery path. No account permission, provider configuration, sensitive-data transmission, retention behavior, UI semantics, theme, motion or stored health/workout record changed. No new rendered or native accessibility result is inferred from this tooling increment. All existing device/signing, database-account persistence, independent content and release gates remain open.

Pre-change manifests are preserved in ignored `apps/mobile/.expo/dependency-remediation-before-2026-11-12`. To roll back, review later edits, restore only those manifests and perform a locked install; do not replace application storage. This reinstates the earlier known dependency findings and is not a security remediation.

## Final local verification

The sequential run recorded at `2026-11-12T23:57:38Z` in [local-validation.json](local-validation.json) passed all **14 implementation checks** and the **web, iOS and Android exports** on Windows with Node 24.22.1. The limited credential-pattern guard checked 80 source files. The live advisory check failed with the remaining **three high, zero moderate** findings; `local_checks_passed` and `release_approved` remain false. [dependency-audit.json](dependency-audit.json) contains the structured advisory evidence.

During verification, `npm ci --dry-run --ignore-scripts --no-audit --no-fund` unexpectedly removed installed dependency files before failing on a Windows `EBUSY` lock. It disrupted the validation running in parallel. Dependencies were restored using `npm install --ignore-scripts --no-audit --no-fund`, and the complete sequential rerun above replaced that interrupted report. The lockfile still differs from its saved baseline by exactly the four intended package entries. Application source and user storage were not changed by recovery. A successful clean `npm ci` installation is **not claimed**. Future clean-install checks must use a separate disposable checkout and run without concurrent dependency mutations.

The existing Expo preview process was unresponsive after restoration. Restarting exposed a stale Metro file-map entry (`readlink` on a regular dependency file); clearing the development cache resolved it. The recovered app HTML, its 4,346,016-byte development JavaScript response and the phone viewer each returned HTTP 200. Only the identified app preview process on port 8099 was restarted; the existing viewer and unrelated services were left running. This is availability evidence, not a new rendered or interaction review. The disposable old-dependency comparison installation was removed after use.

The live audit is a dependency check, not proof of attack resistance or a complete security review. Exports do not establish native runtime, assistive-technology or signed-device acceptance.
