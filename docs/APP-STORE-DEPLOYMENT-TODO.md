# HypertrophyIQ — App Store deployment todo

Created November 13, 2026. Apple and Expo sources checked on that date. Recheck changing requirements immediately before building/submitting. This is the ordered deployment backlog, not an approval to publish or a claim of App Store readiness.

**Selected development route:** user confirmed no Mac is available and chose Windows + Expo now, with a Mac introduced later. Use EAS cloud builds/submission once authorized account/signing prerequisites are available; a local Mac or macOS VM is not required for that route. See the [active workflow and later Mac handoff](FREE-DEVELOPMENT.md#active-route-windows-and-expo-now-mac-later). Accounts are required in version one; the provider and device release gates remain open.

Owners: **You** = account holder/product owner; **Dev** = implementation and build work; **QA** = recorded testing on the actual build; **Reviewer** = separate qualified content reviewer. A checked task needs dated evidence. For an inapplicable task, record why it is N/A rather than silently skipping it. Tasks within a stage can run together; do not bypass its exit gate.

## Current position

| Area | Verified state / remaining work |
| --- | --- |
| Local engineering | The current Node 24 Windows pipeline passed 27/27 checks at 2026-11-15 18:24:05 UTC, including live dependency audit and web/iOS/Android exports. A prior run proved a locked isolated install and hash-checked exports before the recovery increment. [Hosted run 43746990112](https://github.com/nahorgs/HypertrophyIQ/actions/runs/43746990112) passed app and account-policy jobs for recovery source commit `382c37f`. Four empty-day web screens were rendered at 320px/430px in both themes before the current account UI. This is not an installed iPhone result. |
| First-release decisions | November 14: accounts are required; unsaved activity and macro dates show only real or manual readings, with no illustrative targets. [Implementation and remaining gates](FIRST-RELEASE-DATA-2026-11-14.md). |
| Audit fixes | Implementation changes for all 12 findings; fresh rendered/native acceptance remains open. See [remediation](audits/2026-11-13/REMEDIATION.md). |
| Apple / Expo accounts | Owner confirmed `zzeplfxxiyhqxzomdksb` is disposable development, signed into the Supabase CLI, and authorized the applied account migration. Anonymous reads are denied; no authenticated account-row test exists. Apple provider, Apple Developer enrollment, Expo account/project linking and signed-device setup remain open. Follow the [development account setup runbook](DEVELOPMENT-ACCOUNT-SETUP-2026-11-14.md). |
| App identity | `apps/mobile/app.json` contains proposed `com.nahorgs.hypertrophyiq`; Apple has not registered it. No EAS project ID or final store icon is configured. |
| Build configuration | `apps/mobile/eas.json` has preview, simulator, internal `testflight` and final `release` build profiles with explicit preview/development/preview/production environments. The final profile uses the account/identity configuration guard. No submission profile or App Store Connect app ID is configured. |
| Milestones | M0–M3 exit gates remain open. See [MVP checklist](MVP-CHECKLIST.md) and [pipeline status](PIPELINE-STATUS.md). |

**Start here:** agree release scope → establish account/identity/signing → prove M0/M1 on iPhone → finish M2/content and M3/accessibility/privacy → TestFlight pilot → public App Review → release and monitor.

The numbered stages group workstreams, not a requirement to finish later milestones before building. After stages 1–3, use **N01–N03 and T01–T03** for the first native persistence/internal-TestFlight proof. Complete M0 before admitting M2 starter content, then repeat the build/TestFlight steps for the final release candidate. Metadata and policy preparation can proceed independently.

Development, documents and local tests can continue before paying for Apple membership. Free Personal Team signing on an available Mac can provide development evidence, but does not enable TestFlight. EAS cloud builds and submission can be initiated from Windows; a local Mac is not mandatory for that route. An actual iPhone is still needed for this project's device acceptance. [Free-development options](FREE-DEVELOPMENT.md), [Expo iOS submission](https://docs.expo.dev/submit/ios/).

## 1. Fix the first release's scope

- [ ] **S01 · You + Dev:** Approve the version-one feature list, supported languages, minimum iOS version, supported device families, launch territories and intended adult audience. Record the decision; preserve workout logging, health metrics and progress. Meal features remain excluded.
- [ ] **S02 · You:** Choose free versus paid release. Subscriptions, advertising and remote AI are not assumed requirements. If introducing monetization, complete the conditional payment tasks below before enabling it.
- [ ] **S03 · You + Dev:** **Decision recorded November 14: accounts are required in version one.** Follow the [development project and Apple setup runbook](DEVELOPMENT-ACCOUNT-SETUP-2026-11-14.md), then complete account creation with a persisted/retrievable owner-scoped row, in-app deletion, Apple revocation, server authorization, two-account isolation and signed-device tests. The [account-row implementation](ACCOUNT-ROW-PIPELINE-2026-11-14.md) is preparatory; an Auth session alone is insufficient.
- [ ] **S04 · Dev:** Inventory every screen and remove unfinished release surfaces: setup-only buttons, future-logo placeholders, dead links, developer diagnostics, fictional research fixtures and user-specific seeded profile values such as “Rohan.” Keep intentional demo data distinct from real user records. [Source inventory and unresolved decisions](RELEASE-SURFACE-INVENTORY-2026-11-14.md).
- [ ] **S05 · You + Dev:** **Decision recorded November 14: real or manually recorded readings only.** The runtime sample fallback and example goals have been removed; verify empty, manual, failure and migrated-record states in the rendered app and on iPhone. Real imports, dated body measurements and full restore remain separate capabilities unless included and tested.
- [ ] **S06 · You + Reviewer:** Retain the project's M2 reviewed starter kit/Learn gates, or explicitly approve and document a revised release scope before excluding them. Never turn unreviewed draft material into approved coaching to satisfy a checkbox.

**Exit:** a written scope that the app, store listing, privacy declarations and tests all describe consistently.

## 2. Establish Apple and Expo ownership

- [ ] **A01 · You:** Confirm the Apple Account, two-factor authentication, legal seller identity and whether enrollment is individual or organization. Organization enrollment needs legal-entity verification and normally a D-U-N-S Number. [Apple enrollment](https://developer.apple.com/help/account/membership/program-enrollment).
- [ ] **A02 · You:** Enroll in the Apple Developer Program when budget permits; review the current local price and any eligible waiver. Apple currently lists USD 99 per membership year, with regional pricing. Complete identity checks, payment and agreements personally. Record active membership and renewal responsibility. [Apple enrollment](https://developer.apple.com/help/account/membership/program-enrollment).
- [ ] **A03 · You:** Confirm App Store Connect access and accept required current agreements. Complete tax, banking and paid-app agreements if the selected business model requires them. Do not add paid features merely to complete setup.
- [ ] **A04 · You:** Create/confirm the Expo account and intended project owner/organization. Review EAS build limits and costs before choosing a plan or starting chargeable work.
- [ ] **A05 · You + Dev:** Give collaborators only the Apple/Expo roles they need. Set up secure signing/upload credential storage and recovery; keep passwords, `.p8` keys, certificates, private keys, provisioning credentials and tokens out of Git and chat.
- [ ] **A06 · You:** Declare the applicable DSA trader status in App Store Connect. If distributing as a trader in the EU, complete Apple's contact verification and understand what information will be public. Status is the account holder's assessment. [Apple DSA requirements](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/).

**Exit:** authorized Apple/Expo accounts and usable, securely managed signing/upload access. No account details are invented in configuration.

## 3. Configure the app and release build

- [ ] **B01 · You + Dev:** Select and register the real reverse-domain bundle ID. Add that exact `ios.bundleIdentifier` to `apps/mobile/app.json`; match it across Apple, EAS, entitlements and backend configuration. Do not use a guessed placeholder for an actual upload.
- [ ] **B02 · Dev:** Link the intended Expo project and record its actual project ID/owner. Confirm this source workspace is the release source, rather than an older upload or trial copy.
- [ ] **B03 · You + Dev:** Create the iOS app record in App Store Connect using the registered bundle ID, app name, primary language and unique SKU. Record its numeric Apple ID (`ascAppId`) and Apple Team ID.
- [ ] **B04 · Dev:** Configure release version and unique build numbering. Existing `testflight` uses remote app-version sourcing and `autoIncrement`; verify how the first real store version/build will be assigned.
- [ ] **B05 · Dev:** Set device-family, orientation and deployment-target choices explicitly. Ensure the minimum OS meets both Expo's supported floor and Apple's upload rules; test the oldest supported OS. Do not imply support for every OS Apple accepts.
- [ ] **B06 · Dev + You:** Prepare and configure the final app icon, launch treatment and display name. Check the generated asset catalog and current App Store validation, not just a web logo or mockup.
- [ ] **B07 · Dev:** Review generated entitlements, Info.plist usage descriptions, URL schemes and capabilities. Current config enables Apple sign-in; retain it only for an active release feature. Do not request HealthKit, camera, location, tracking or background access without a shipped purpose and tests.
- [ ] **B08 · Dev:** Verify the EAS image/archive meets Apple's current toolchain requirement: the source checked on November 13 lists Xcode 26+ with iOS 26 SDK+ for uploads. Record the actual compiler/SDK and recheck before submission. This SDK rule is separate from the deployment target. [Upcoming requirements](https://developer.apple.com/news/upcoming-requirements/).
- [ ] **B09 · Dev:** Set production environment/configuration deliberately. Accounts are required but remain disabled until their gates pass; the final `release` configuration guard blocks a disabled-account release build while internal TestFlight can prove earlier device milestones. Keep AI/import flags disabled unless their gates pass. Confirm no service-role key, development host, debug bypass or sensitive value enters the client bundle.
- [ ] **B10 · Dev:** Add EAS **submit** profiles for the intended internal TestFlight and final release uploads with the real `ascAppId`; these are separate from the existing **build** profiles. Configure authorized upload authentication. [Expo submission configuration](https://docs.expo.dev/submit/ios/).
- [ ] **B11 · Dev:** Document the reproducible build environment. Use a clean locked checkout outside OneDrive if its dependency-entry problem persists; preserve live data and dependencies. Establish a source revision/hash before building.

**Exit:** the correct app identity, complete assets and reproducible signed build configuration. A simulator export cannot satisfy this gate.

## 4. Complete development and content gates

- [ ] **D01 · Dev:** Close remaining acceptance items for all 12 audit findings, including modal focus/return, Profile recovery, selected-date trends, route titles, real two-tab behavior, bounded history and measured cold-read/save performance. Track any remaining risk with an owner and decision. [Audit remediation](audits/2026-11-13/REMEDIATION.md).
- [ ] **D02 · Dev:** Resolve release-blocking crashes, data loss, inaccessible core flows and incomplete error/retry states. Verify old records, drafts and preferences survive changes.
- [ ] **D03 · Dev:** Run the full validator on the exact release candidate with platform exports and live dependency auditing; retain timestamp, source identity, logs and results. Run meaningful corruption, failed-write and migration cases on disposable data.
- [ ] **D04 · Dev:** Run the configured CI from the authoritative repository and record a completed result for the release revision. Local success is not a hosted CI result. Perform appropriate source/history/artifact secret scanning in addition to the limited existing credential-pattern guard.
  - November 17 hosted checkpoint: run [44139829566](https://github.com/nahorgs/HypertrophyIQ/actions/runs/44139829566) for `a3a0b2e` passed `secret-history`, `account-policy`, locked install and platform exports. `local-checks` failed its npm audit gate on 33 high-severity vulnerabilities in the current Expo/Metro/picomatch chain. D04 remains open; no force-upgrade or suppression was applied, and artifact and independent review remain separate work.
- [ ] **D05 · Dev + Reviewer, after M0:** If the original M2 starter kit ships, prepare the small stable-ID exercise catalog, two or three starter templates and two evidence topics; complete separate review, rights/provenance, corrections and exact approved artifact versions. [Review packet](CONTENT-REVIEW-PACKET.md).
- [ ] **D06 · QA:** Verify approved bundled content works offline, source links open, missing content is handled and routine changes never rewrite historical session snapshots. Fictional research tests are not scientific validation.
- [ ] **D07 · Dev:** Inventory licenses and redistribution rights for code, fonts, images, instructional content and any model output. Retain required notices and the workout image's provenance. [Preparatory source and rights inventory](RELEASE-ASSET-RIGHTS-2026-11-14.md); final archive review remains open.

**Exit:** scoped functionality and approved shipped content are complete, with reproducible engineering checks.

## 5. Finish privacy, security and conditional services

- [ ] **P01 · Dev + You:** Inventory data on-device and off-device, including profile, health/workouts, account identifiers, export files, diagnostics and every SDK. Inspect release runtime network behavior rather than inferring it from package names.
  - Source-side inventory: [privacy data-flow inventory](PRIVACY-DATA-FLOW-INVENTORY-2026-11-15.md). Runtime network/SDK, hosted retention and signed-artifact review are still required before this box can close.
- [ ] **P02 · You + Dev:** Publish a working HTTPS privacy policy and support page/contact. Link the policy inside the app and in App Store Connect; cover actual collection, sharing, retention, consent and deletion behavior. [App Review privacy requirements](https://developer.apple.com/app-store/review/guidelines/#privacy).
  - November 15 implementation: Settings opens configured HTTPS policy/support pages, and the `release` profile fails without both URLs. Next: identify the operator and support contact; write and review the policy against final account, SDK and deletion behavior; publish both pages; verify their content and links on an iPhone and in App Store Connect. URL syntax alone does not complete P02.
- [ ] **P03 · Dev + You:** Complete App Privacy answers from observed release behavior, including SDKs. On-device-only processing is treated differently from transmitted data; do not select “Data Not Collected” without verifying all SDK/service behavior. Reconcile policy, labels and code. [Apple privacy details](https://developer.apple.com/app-store/app-privacy-details/).
- [ ] **P04 · Dev:** Inspect the generated app/framework privacy manifests and required-reason APIs in the actual archive. Use only applicable approved reasons, verify third-party SDK declarations/signatures where required, and resolve upload warnings. Do not invent reason codes or assume Expo config alone proves compliance. [Required-reason API documentation](https://developer.apple.com/documentation/bundleresources/describing-use-of-required-reason-api).
- [ ] **P05 · Dev + QA:** Verify native storage protection, lock/restart, backup policy, upgrade/migration, export cleanup and local deletion. Test complete backup/restore only if that capability ships; current workout/routine export is not a full app backup. [Project acceptance criteria](SECURITY-ACCESSIBILITY.md).
- [ ] **P06 · You + Dev:** Review encryption/export-compliance questions against actual dependencies and use. Supply any required documentation and only then set an exemption/config flag if justified. Confirm regional permits/regulatory declarations where applicable; do not automatically declare a health app to be a medical device.
- [ ] **P07 · Dev + QA:** Accounts are required. Verify Apple and confirmed-email provider setup, recovery-code delivery and reset, consent, server-verified sessions, secure credential storage, offline/expiry/cancel/revoke behavior and in-app account-deletion initiation. Email deletion is deployed only to the disposable development project and untested with real users. Apple deletion source now performs fresh native reauthentication, server-side code exchange, subject binding and token revocation before Auth deletion, but it is not deployed or configured with Apple credentials. The local-data keep/erase choice and Settings retry action are covered synthetically; validate both providers on a signed iPhone, then verify two-account read/write/delete/export isolation for every remote resource. [Deletion checkpoint](ACCOUNT-DELETION-2026-11-15.md), [account pipeline](ACCOUNT-ROW-PIPELINE-2026-11-14.md), [recovery acceptance](EMAIL-RECOVERY-2026-11-15.md), [Apple account-deletion requirements](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/).
- [ ] **P08 · Dev + QA, if imports ship:** Implement least-privilege health consent, truthful purpose strings, unit/date/source validation, duplicate handling, partial permission, revocation and deletion. Verify the shipped permissions on iPhone; preserve manual operation without consent.
- [ ] **P09 · Dev + You, if monetization ships:** Recheck current storefront/IAP rules, complete products/agreements and test entitlement verification, restore, cancellation, interrupted purchase and required price/renewal disclosures. Mark N/A with rationale for a free release without purchases. [Current App Review guidelines](https://developer.apple.com/app-store/review/guidelines/).
- [ ] **P10 · Dev + QA, if tracking exists:** Determine whether actual cross-company tracking requires ATT; gate it on authorization and test denial/restriction. Do not add tracking or an ATT prompt just for submission. Mark N/A with observed evidence when no tracking exists.
- [ ] **P11 · Dev + Reviewer, if remote AI ships:** Complete authorization, privacy/consent, safety boundaries, reviewed corpus and representative release evaluation. Otherwise keep it unavailable and out of product claims; synthetic RAG smoke checks do not enable it.

**Exit:** declarations and observed behavior agree; enabled services meet their specific release gates. Disabled services cannot be marked tested.

## 6. Build and prove M0/M1 on iPhone

- [ ] **N01 · You + Dev:** Create the signed native development/internal build with correct provisioning. Register a device if the selected distribution route requires it; install and launch on the actual iPhone.
- [ ] **N02 · QA:** Record source revision, build ID, version/build, device model, iOS version, installation method and tester. In airplane mode: start → add exercise → save set → force-quit → reopen → confirm the exact saved record. This is M0 native persistence evidence.
- [ ] **N03 · QA:** Complete the whole workout offline, resume a draft, save/edit/delete sets, finish, open History and reopen after restart. Repeat Save and retry after interrupted saves; verify one saved entry per intended set. This is M1 exit evidence.
- [ ] **N04 · QA:** Exercise failed writes/low storage, background/foreground, app termination, invalid input, historical dates, units/RIR, DST/time-zone changes and cancellation. Verify clear recovery and unchanged prior records.
- [ ] **N05 · QA:** Test routines, historical snapshots, exercise history/progress, profile, macros/goals, preferences, share/export and deletion on-device according to the approved scope. Compare exported records with the stored fixtures after restart.
- [ ] **N06 · QA:** Test upgrades from supported old data/schema versions using an actual installed upgrade. Record forward migration, failed-migration preservation and recovery; do not rely only on an in-memory database test.
- [ ] **N07 · QA:** Measure cold launch, large-history read/save, scrolling and memory on representative devices. Confirm the app runs without Metro or a development network connection.

**Exit:** documented signed-device results for all applicable persistence/functional criteria. M0's internal TestFlight installation criterion is completed in stage 8, not by free local provisioning.

## 7. Complete accessibility and visual acceptance

- [ ] **V01 · QA:** Test every core flow at small and large supported sizes, both themes, supported orientations, safe areas, keyboard-open states and enlarged text. Check content clipping and readable supporting text over the workout photo.
- [ ] **V02 · QA:** Complete core tasks with VoiceOver and Voice Control: labels/values, reading order, field errors, dialogs, focus return, chart summaries and confirmations. Test touch targets and alternatives to gestures.
- [ ] **V03 · QA:** Test Reduce Motion/Transparency, contrast and non-color information. Record actual settings/device results; compilation and color calculations alone are insufficient.
- [ ] **V04 · Dev + You:** Complete any Accessibility Nutrition Labels using Apple's current criteria and only supported claims. Record evidence per device and recheck whether the fields are required at submission time. [Accessibility labels](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/overview-of-accessibility-nutrition-labels/).
- [ ] **V05 · QA:** Recheck the current web preview's changed dialogs, navigation, titles and two-tab editing where web remains supported. Record browser/version, keyboard checks and any computer-use blocker separately from native results.

**Exit:** no unresolved accessibility issue blocks a core task, and declared support matches tested behavior.

## 8. Upload and test through TestFlight

- [ ] **T01 · Dev:** Build the final store-distribution `.ipa` using the configured `release` profile after earlier internal `testflight` proof. Retain build logs, compiler/SDK, source identity, artifact hash, version/build, privacy/entitlement validation and environment identity. Resolve meaningful warnings before upload.
- [ ] **T02 · You + Dev:** Upload that exact build using the configured submission profile. Confirm successful Apple processing; resolve signing, privacy, export-compliance or unsupported-SDK messages. Upload is not public App Review or release. [Expo upload workflow](https://docs.expo.dev/submit/ios/).
- [ ] **T03 · You + QA:** Add authorized internal testers and install from TestFlight. Repeat the offline save/restart test and smoke-test the actual uploaded binary. Record the result to close the remaining M0 distribution criterion.
- [ ] **T04 · You + Dev:** Complete TestFlight beta details, test instructions, feedback contact and review access. Submit the intended external-test build for Beta App Review where required; wait for approval before inviting external testers.
- [ ] **T05 · You + QA:** Run the project's external pilot with consent and a clear feedback path. Record installations, observed workout completion/reopen, failures and denominators. Collect only the agreed data; do not add hidden health/session telemetry.
- [ ] **T06 · Dev + QA:** Fix pilot blockers, increment the build, rebuild/reupload and rerun affected tests. Explicitly select and verify the exact final candidate; do not assume the last uploaded build is the approved one.

**Exit:** M0–M3 evidence recorded, applicable Beta App Review passed, and the chosen release candidate passes TestFlight acceptance. Beta approval is separate from public App Review.

## 9. Prepare the App Store product page

- [ ] **L01 · You + Dev:** Complete app name, subtitle, description, keywords, categories, copyright and localizations. Describe shipped logging/progress features accurately; omit unshipped imports, accounts, AI and unsupported medical/body-growth claims.
- [ ] **L02 · You:** Complete the current age-rating questionnaire honestly. Answer health/regulatory, content-rights, advertising and other app-information declarations as applicable to the selected version/territories.
- [ ] **L03 · QA + Dev:** Capture screenshots of the actual release candidate with synthetic, non-sensitive records. Supply the required current iPhone display set; Apple's checked specification accepts a 6.9-inch set, with a 6.5-inch fallback when it is absent. If the app runs on iPad, supply the required 13-inch set. Verify accepted dimensions/formats immediately before upload. [Screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/).
- [ ] **L04 · You + Dev:** Upload validated screenshots and any optional preview video per supported locale/device family. Keep them consistent with the binary and licenses; no browser mockups presented as native screens or private health/account information.
- [ ] **L05 · You:** Set price, countries/regions and availability deliberately. Complete local declarations/permits where applicable and verify support/privacy URLs are publicly reachable without login.
- [ ] **L06 · You + Dev:** Add App Review contact and concise reproduction notes: offline workout steps, sample-data explanation, unusual permissions/hardware and access to every enabled feature. If login is required, provide a working authorized demo account or acceptable review mode through App Store Connect, without committing credentials.

**Exit:** all required fields/media accepted; reviewers can use the exact submitted feature set.

## 10. Submit for public App Review

- [ ] **R01 · You + Dev:** Freeze the release candidate and record source/build/artifact identity. Resolve release blockers and sign off functional, privacy, security, content, accessibility and device evidence together.
- [ ] **R02 · You:** Select the final processed build for the correct App Store version. Complete export compliance and any remaining required fields. Ensure this is not a TestFlight-internal-only build.
- [ ] **R03 · You:** Choose release control. Prefer manual release for the first launch so approval does not publish unexpectedly; scheduled/automatic release is a separate product decision.
- [ ] **R04 · You:** Review the concrete submission and authorize the public submission. Add the version for review and then submit the review submission; saving metadata/uploading alone does not start review. [Apple submission steps](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/).
- [ ] **R05 · You + Dev:** Monitor status and respond to review questions. For rejection, map the cited guideline to actual behavior, fix/retest, increment/reupload when the binary changes and resubmit. Supply evidence or appeal when warranted; do not promise a review deadline.
- [ ] **R06 · You + QA:** Record approval and reconfirm all linked support/policy pages and required services before release. Approval of a different version/build does not approve this candidate.

**Exit:** the correct version/build is approved for public distribution, with deliberate release authorization still respected.

## 11. Release and verify the live app

- [ ] **G01 · You:** Authorize and perform the first public release after final readiness review. Confirm chosen territories, price and availability; retain the approval/release timestamp and version.
- [ ] **G02 · QA:** Check the actual App Store page, seller, icon, screenshots, price and support/privacy links. Install from the public store on iPhone and verify launch, offline save/restart, History and other critical scoped flows.
- [ ] **G03 · Dev + You:** Monitor privacy-conscious crash/performance evidence, support reports and service availability. Establish who handles data-loss/security reports and a clear escalation path.
- [ ] **G04 · Dev + You:** Prepare an emergency forward-fix build and data-preserving migration/recovery procedure. Removing availability does not uninstall the app from existing users or automatically roll back their data.
- [ ] **G05 · You + Dev:** For later **updates**, consider Apple's phased-release option and monitor it; it is an update mechanism, not the first-launch checklist or a guaranteed rollback. Re-run this checklist for changed capabilities and declarations. [Phased version updates](https://developer.apple.com/help/app-store-connect/update-your-app/release-a-version-update-in-phases).
- [ ] **G06 · You:** Maintain membership, signing/upload access, agreements, support, privacy declarations and required SDK updates. Track certificate/key renewal and dependency maintenance before the next submission.

**Done means:** the intended version is publicly available, a real store-installed build passes critical acceptance, and ongoing support/recovery has an owner. A successful upload, TestFlight approval or bundle export alone is not deployment completion.

## Commands to use after the prerequisites are completed

These are preparation notes, not commands executed by this checklist. Use the project's supported Node version and an authenticated, reviewed EAS CLI. The `testflight` build profile is for internal milestone proof with the preview environment; `release` is the final production build profile with an account/identity config guard. Matching submit profiles still need the real App Store Connect app ID. EAS may prompt for provisioning/account-holder steps. Review build cost before starting.

```powershell
# From the workspace root: local engineering evidence, not signing/device proof.
python scripts/validate-pipeline.py --node <SUPPORTED_NODE_EXECUTABLE> --isolated-bundles --security

# From apps/mobile, after real Apple/Expo identity and credentials are configured.
eas build --platform ios --profile release

# After the submit profile exists: select the exact recorded store build ID.
eas submit --platform ios --profile release --id <EAS_BUILD_ID>
```

The upload command sends a binary to App Store Connect; complete TestFlight setup and public App Review/release separately. [Expo submission](https://docs.expo.dev/submit/ios/).

## Release evidence record

Copy this for each candidate and keep sensitive data out of the record. Store controlled-access build/QA evidence in the project's agreed location.

| Field | Value |
| --- | --- |
| Candidate version / build / source revision or digest | Pending |
| Apple Team / bundle ID / ascAppId / EAS project | Pending |
| EAS build ID / artifact hash / Xcode / iOS SDK | Pending |
| Production feature/config identity | Pending |
| Device models / iOS versions / installation channel | Pending |
| Functional / offline-restart / migration evidence | Pending |
| Accessibility / privacy / security / content sign-off | Pending |
| TestFlight / Beta App Review / public App Review result | Pending |
| Open risks / owner / planned resolution | Pending |
| Public release authorization / date / live verification | Pending |
| Support and emergency-fix owner | Pending |

Keep [MVP-CHECKLIST](MVP-CHECKLIST.md), [PIPELINE-STATUS](PIPELINE-STATUS.md) and [SECURITY-ACCESSIBILITY](SECURITY-ACCESSIBILITY.md) synchronized as evidence is collected. This document creates the todo list; it does not mark any external gate passed.
