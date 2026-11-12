# HypertrophyIQ interface system

User direction: one cohesive, compact interface, dark red identity, white and black canvases. This records decisions, not native verification.

Use locally bundled Manrope Regular, SemiBold and Bold throughout. No serif display face. Page headings are 28px, section headings 18px, supporting copy 13px and input text 16px. Use tabular figures, scalable text and wrapping. Main content has 16px horizontal gutters and 10px section gaps; controls retain 44–48px minimum targets. Use dividers and alignment rather than enclosing every section in a rounded card.

`apps/mobile/src/ui.tsx` owns theme values. Canvas and card are #FFFFFF in light mode and #000000 in dark mode. Gray serves secondary text, separators and unfilled tracks. Maroon #800000 anchors the brand and primary actions; dark-mode interactive text uses #FF8A9B for legibility. Movement, energy, training, protein, carbohydrate and fat have named roles with separate light/dark values. Success, warning and error are separate roles. Labels, units and accessible descriptions accompany color. All 11 named text/icon roles were calculated above 4.5:1 against their canvas; full accessibility testing remains separate.

The local MyFitnessPal iOS 36 reference informs totals and goals. [Apple Fitness summary](https://support.apple.com/en-euro/guide/iphone/iph4c34a8a95/ios) informs activity drill-down and hierarchy. [MyFitnessPal nutrient dashboard](https://support.myfitnesspal.com/hc/en-us/articles/360032272532-Customize-your-Nutrient-Dashboard-with-MyFitnessPal-Premium) informs grouped macros. Preserve our identity and keep withdrawn meal features out of scope. Training duration does not stand in for Apple's Exercise ring or Stand hours.

Goal bars clamp visual fill at 100%; amounts and above-target detail remain accurate. Missing readings remain unknown; no target means no invented target. Nutrient selection reveals remaining grams or the amount above target. Example provenance lives in expandable “About these readings” text without repetitive sample badges.

The overview greets the user by time of day and saved name. Rohan is the starter name; other fields begin blank. Profile is available from the header initial and Settings. Its versioned local record is separate from workouts, goals, macros and appearance. It is not a remote account or recommendation engine. Explain local storage and collect no credentials.

## Overview and profile refinements

Center the full-width time-based greeting and calendar selection. End the greeting with an exclamation. The featured steps value is 42px; Log workout is 19px bold and Activity summary is 21px bold. Profile height offers cm and ft/in; weight offers kg and lb. Store canonical cm/kg values and persist display units without conversion on unit switches. Birth dates display DD-MM-YYYY with ISO storage. iOS uses native SwiftUI wheel controls; web provides scrollable selection lists. Cancel must keep the original value, and Done without changing a measurement must preserve its precision.

Latest metric refinement: group greeting/date/week navigation tightly; calendar label 16px, workout action 22px bold, activity heading 23px bold and steps figure 38px. Use a bicep for protein, golden-brown bread for carbohydrates and green avocado for fat; active energy is orange and training duration cobalt blue. Both macro modules show total calories calculated from complete macro grams at 4/4/9, with missing totals explicitly unavailable.

Activity summary layout: full-width Active energy, then equal-width Steps and Training time. All three metrics use the same numeric/icon scale. Activity summary and Daily macros use the shared prominent heading style (23px Manrope Bold).

Steps includes a compact distance-traveled line in Overview and Activity, with the same value repeated in step details. Settings → Distance units offers Miles (mi) and Kilometers (km), independent of workout weight units. Keep canonical meters intact and convert only for display; missing distance is unrecorded, never inferred from steps. Current distance is illustrative with the existing source disclosure. Include distance and fully spoken units in the Steps control's accessible name.

Activity's metric section is named Daily activity. Steps and Active calories share plain semantic icons, 30px Manrope SemiBold figures, separated baseline units and a flexible value area that aligns their progress tracks and goal captions despite the extra distance line. Training time has the same progress treatment, full width below the pair in Activity and alongside Steps in Overview. Its minutes target is editable under Activity → Edit goals. Unknown targets show an empty track and No daily goal set; existing saved goals do not acquire a default target. The source-disclosed preview target is illustrative.
