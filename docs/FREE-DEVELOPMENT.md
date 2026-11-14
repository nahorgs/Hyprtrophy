# Continue without an Apple membership payment

Apple membership is not required to write code, use GitHub, run local tests, prepare content or use the web preview. Keep development moving and defer paid distribution until there is a reason and budget for it. No subscription or payment has been initiated.

## Active route: Windows and Expo now, Mac later

User confirmed November 13, 2026: no Mac is currently available; proceed with Windows + Expo and introduce a Mac later. Keep the current Expo / React Native codebase. A Mac purchase, macOS VM or Xcode MCP connection is not a prerequisite for continuing local development.

1. **Continue on Windows:** implement the approved scope, validate storage/domain behavior and use the web preview for rendered checks when computer access is available. Android testing can provide additional platform evidence if a device/emulator is available, but does not establish iPhone behavior. The current OneDrive Metro dependency-entry problem remains separate; hash-verified isolated exports are available, not proof that live development-server resolution is repaired.
2. **Prepare Expo cloud builds:** the account holder creates/signs into the authorized Expo account; select the real bundle ID and link the intended EAS project. `apps/mobile/eas.json` retains `preview` and internal store-distribution `testflight` profiles and adds a separate final `release` profile. Internal TestFlight uses the preview environment for milestone proof; final release uses production and a configuration guard. The real bundle ID/project link, submission profiles and signing access are still pending. No IDs or credentials should be guessed.
3. **When signing access is available:** initiate an EAS cloud `preview` build from Windows, install it on the registered iPhone and run offline/save/force-quit/reopen tests without Metro. EAS cloud iPhone builds need the applicable paid Apple Developer signing access. A preview build already bundles the app; adding `expo-dev-client` is a separate optional development-loop decision, not required for this offline acceptance build. Review the Expo plan's limits/costs before starting builds. [Expo build setup](https://docs.expo.dev/build/setup/), [development-build options](https://docs.expo.dev/develop/development-builds/introduction/).
4. **When ready for distribution:** use `testflight` for internal signed-device proof, then create the final store build with the `release` profile and upload it through an authenticated matching submission profile. Test that exact binary in TestFlight and complete public review separately. Windows can initiate iOS upload; a local Mac is not required for this route. Apple membership, agreements and device acceptance still apply. [Expo iOS submission](https://docs.expo.dev/submit/ios/).
5. **Introduce the Mac later:** use the same authoritative source revision and lockfile, install compatible Xcode/Node tooling, generate/open the native iOS workspace through Expo's supported workflow and add simulator/native debugging or Xcode MCP. Review generated changes and capabilities before committing them. Keep the same registered bundle ID, Apple team, EAS project and signing identity to preserve application continuity. No Swift rewrite is planned.

Adding a Mac does not automatically transfer browser localStorage or Android SQLite records into an iPhone installation. A full cross-platform migration/restore feature is not implemented. Preserve existing data and test a real in-place app upgrade; do not uninstall or change identifiers as a shortcut. Native simulator, VoiceOver, storage protection and physical-device results remain distinct from web/export evidence.

M0 remains open until its actual installed-device persistence and internal-TestFlight criteria pass. The later Mac is optional for EAS deployment, but useful for local iOS debugging and simulator work. Follow the [deployment todo](APP-STORE-DEPLOYMENT-TODO.md) for owners and release gates. This route decision does not enroll an account, purchase a plan, upload source or start a cloud build.

## Testing options

| Option | What it enables | Limits |
| --- | --- | --- |
| Current Windows/web viewer | Exercise the shared app in a browser, test persistence and inspect responsive layouts | Does not test iOS SQLite, permissions, native controls, VoiceOver or signed-app behavior |
| Safari on the iPhone | Browser interaction and mobile web accessibility checks using a deliberately configured trusted-network preview | Still web behavior, not the native iOS app; current localhost URLs on the PC do not point to the PC when opened on the phone |
| Borrowed or otherwise available Mac, Xcode and free Apple Account Personal Team | Locally sign/install on a personal iPhone and test native behavior where free provisioning supports the required capabilities | Xcode/Mac required; profiles expire after seven days and must be rebuilt/reinstalled; no TestFlight distribution |
| Android emulator or personally available Android device | Native Android logging, offline persistence and accessibility development | Does not establish iPhone compatibility |
| Paid Apple Developer Program, later | TestFlight and App Store Connect distribution through an authorized account | Account-holder enrollment, signing and Apple review remain necessary |

Apple documents [free Personal Team provisioning and its limits](https://developer.apple.com/help/account/basics/about-your-developer-account/). Expo documents [development builds](https://docs.expo.dev/develop/development-builds/introduction/). As checked November 13, 2026, the App Store version of Expo Go on a physical iPhone supports through SDK 54, while this app uses SDK 58; Expo's [version-mismatch guidance](https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/) directs newer physical-iPhone SDKs to internal distribution, which requires signing access. Expo Go is therefore not a verified free physical-iPhone route for this build and cannot replace testing the final app binary. Recheck Expo's current compatibility before planning a device session.

The original M0 combined native persistence proof with internal TestFlight installation. We can record free Personal Team testing as native-development evidence if a Mac becomes available. Internal/external TestFlight milestones remain pending until paid membership is available. Do not mark the distribution criteria passed or require payment to continue local implementation.

For a free native test on an available Mac: install the project from its reviewed source, select the real app identifier, sign in to Xcode using the account holder's free Apple Account, select Personal Team and the connected iPhone, and build/install locally. Verify Expo package/Xcode/iOS compatibility before changing native configuration. Test airplane-mode logging, force-quit/reopen, duplicate saves, migrations, VoiceOver, large text, share/export and deletion. Record actual build/device/OS/results. No Mac or provisioning result has been verified here.

## Starter content is a separate review task

Payment to Apple does not approve exercise or scientific content. The next content deliverable is a review packet, not generated coaching labeled as validated.

1. Define a single equipment setting and beginner/intermediate adult audience. Prepare about 12–20 exercises with stable IDs, equipment, muscles, plain-language instructions and explicit rights for any included media. Plain text avoids unlicensed media.
2. Prepare two or three starter routines with version, assumptions, equipment, exercise order and a rough time band. Check substitutions and constraints. Keep these distinct from the user's personal saved routines.
3. Choose two narrow evidence topics. For each source, record bibliographic identity, relevant page/section/table, population, intervention, measured outcome, limitations, contrasting findings and reuse rights. Write original short summaries; a DOI alone does not verify support.
4. A different qualified person reviews the packet against the original sources and records corrections, identity, review date and approval or rejection. A qualified volunteer/collaborator can do this; Apple membership is irrelevant. No reviewer or approval is invented.
5. Admit only approved versions into the app, then test offline rendering, source links, empty/error states and correction handling. Keep unreviewed drafts and fictional research fixtures out of the user-facing evidence library.

Use the [review packet template](CONTENT-REVIEW-PACKET.md) to make review concrete. We can prepare and revise candidate material before independent approval. Scientific release and reviewed-content claims wait for that approval.

GitHub connection/upload, dependency remediation and browser QA can proceed independently. See [MVP-CHECKLIST.md](MVP-CHECKLIST.md) for the remaining gates.
