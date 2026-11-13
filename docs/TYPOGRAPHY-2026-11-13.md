# Centered headings, calorie hierarchy and DM Sans

November 13, 2026. The user supplied current Activity, Nutrition and Training Journal screenshots and requested removal of repeated Daily activity/Daily macros headings, a larger Total calories field, capitalized Training Journal, slightly smaller journal counters/tabs, centered section headers and a different font package throughout.

## Implemented changes

- Replaced Inter font roles in custom app typography with DM Sans Regular, SemiBold and Bold. Installed exact `@expo-google-fonts/dm-sans@0.4.2` and updated the lockfile. Root font registration directly requires only the three used TTF files, preserving bundled/offline font delivery. Native system controls retain their platform typography. Source and license: [Expo Google Fonts DM Sans](https://github.com/expo/google-fonts/tree/master/font-packages/dm-sans).
- Removed the repeated Daily activity and Daily macros headings. Edit goals and macro Edit/Details remain accessible controls. Total calories becomes the macro section heading with a centered 22px label and 44px value, separate unit and the existing unknown-data display/calculation/source details. Editing controls remain outside the accessible value group.
- Centered shared page/section titles, journal date controls and header/action arrangements. Related actions stack below centered section headings instead of competing for the same row. Record names inside multi-control exercise rows remain within their existing layout.
- Changed the page title to Training Journal. Reduced counters from 38px to 32px, labels to 12px and summary padding from 20px to 12px. Reduced journal tab padding and label size while retaining 48px button targets and selected/focus semantics.

The supplied screenshots were the current visual baseline; the local MyFitnessPal reference informed calorie hierarchy without adopting food/meal workflows. The typography assessment identified one existing family with three roles, a 28px page heading, 18/23px section headings, 13px supporting copy and 16px inputs. DM Sans retains these roles, with deliberate exceptions for the larger calorie total and smaller journal statistics. The Impeccable type detector returned no findings before and after migration; this does not establish visual quality or native accessibility.

## Verification and boundaries

See [the active pipeline](local-validation.json), [isolated locked install](clean-install-validation.json) and [preview checks](preview-validation.json) for actual final status. Validation includes both repository adapters, persisted disposable SQLite and migration rollback, routine/workout preservation, editor recovery, macro calculations and the dependency advisory gate. No user database was opened for these checks.

Final results: all **21 implementation checks**, the live advisory check and **web/iOS/Android exports** pass on Windows with Node 24.22.1. The isolated locked install passes with unchanged manifest/lock hashes. The refreshed [structured dependency audit](dependency-audit.json) reports zero findings. All 17 preview route/script checks pass. [Font delivery verification](font-delivery-validation.json) confirms exactly three exported TTF files, three registered/source font roles and six successful exact-byte responses across the development and built previews. The generated font asset URLs were inspected from the actual development JavaScript rather than guessed.

The initial migration check caught unintended identifier replacements. Timer functions and interval-reading property names were restored before the final regression run; the account provider's original baseline hash was independently verified. The final font audit checks font role aliases and delivery rather than relying on compilation alone.

No schema, user record, provider configuration, permission, remote font fetch or account behavior was intentionally changed. The added package contains font assets; install and isolated locked-install checks disabled lifecycle scripts. Font licensing is retained in the package. Existing foreground/background colors, reduced-motion behavior, source labels and unknown-versus-zero semantics remain.

The browser access host is unavailable. No rendered comparison of the new font, keyboard/reflow/200% text/320px/both-theme/reduced-motion acceptance, browser accessibility scan, native typography or assistive-technology conformance is claimed. A bundle and a delivered TTF do not establish rendered font selection. Native device/signing/content gates and release approval remain open.
