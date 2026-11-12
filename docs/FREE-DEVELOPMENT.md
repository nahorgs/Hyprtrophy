# Continue without an Apple membership payment

Apple membership is not required to write code, use GitHub, run local tests, prepare content or use the web preview. Keep development moving and defer paid distribution until there is a reason and budget for it. No subscription or payment has been initiated.

## Testing options

| Option | What it enables | Limits |
| --- | --- | --- |
| Current Windows/web viewer | Exercise the shared app in a browser, test persistence and inspect responsive layouts | Does not test iOS SQLite, permissions, native controls, VoiceOver or signed-app behavior |
| Safari on the iPhone | Browser interaction and mobile web accessibility checks using a deliberately configured trusted-network preview | Still web behavior, not the native iOS app; current localhost URLs on the PC do not point to the PC when opened on the phone |
| Borrowed or otherwise available Mac, Xcode and free Apple Account Personal Team | Locally sign/install on a personal iPhone and test native behavior where free provisioning supports the required capabilities | Xcode/Mac required; profiles expire after seven days and must be rebuilt/reinstalled; no TestFlight distribution |
| Android emulator or personally available Android device | Native Android logging, offline persistence and accessibility development | Does not establish iPhone compatibility |
| Paid Apple Developer Program, later | TestFlight and App Store Connect distribution through an authorized account | Account-holder enrollment, signing and Apple review remain necessary |

Apple documents [free Personal Team provisioning and its limits](https://developer.apple.com/help/account/basics/about-your-developer-account/). Expo documents [development builds](https://docs.expo.dev/develop/development-builds/introduction/). Do not promise that a particular Expo Go installation will run this SDK 57 app on iPhone: availability, SDK compatibility and provisioning must be checked first. Expo Go also cannot replace testing the final app binary.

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
