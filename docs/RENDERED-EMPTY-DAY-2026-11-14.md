# Rendered empty-day check — November 14, 2026

Chrome DevTools rendered the running Expo web app in a disposable browser profile with exact CSS viewports of 320 × 932 and 430 × 932. Light and dark color schemes and reduced-motion emulation were exercised. Screenshots are local generated artifacts under `apps/mobile/.expo/visual-check/`: `home-light-320.png`, `home-dark-430.png`, `activity-dark-430.png` and `nutrition-light-430.png`. They are excluded from the reviewed source upload.

Observed in the screenshots and extracted page text:

- Empty Home shows a dash, “No interval readings for this date” and “No daily goal set,” with no illustrative imported value.
- Activity shows dashes and “No daily goal set” for Steps, Energy Burned and Training Time, with Log Activity and Edit Goals visible.
- Nutrition shows no calorie or macro reading or target; Details and Set Target remain visible.
- The 320px Home and all 430px screens have `document.documentElement.scrollWidth` equal to the emulated viewport width. The 320px bottom navigation and primary workout action remain visible.
- Extracted text from all four screens contains none of the removed Apple Health/MyFitnessPal sample labels or the former sample step value.

In a separate fresh browser profile, the rendered Activity screen opened the manual editor. Entering `-2` Steps showed the nonnegative whole-number error and focused Steps. Entering 1,234 Steps and 45 kcal saved the reading to that profile's local storage; the values were displayed again after a full page reload. The Edit Activity flow showed a removal confirmation, and confirmed removal cleared the displayed value. The local screenshot `activity-editor-light-430.png` shows the editor in its light theme. The first probe checked too soon after reload; a bounded wait for the screen to hydrate passed and the saved storage value was observed before reload. This test did not use the user's browser profile or personal data.

In another fresh profile, the Nutrition Details editor showed all three manual macro fields. Entering `-2` Protein displayed a nonnegative-number error and focused Protein. Entering 30 g protein, 40 g carbs and 10 g fat saved, displayed the calculated 370 kcal total and survived a full reload. The local screenshot `nutrition-editor-light-430.png` shows the editor. This test also used only disposable browser storage.

This is a web rendering and two manual-entry flow checks with clean temporary profiles. It does not prove browser keyboard/screen-reader behavior, persistence after browser or device restart, native layout, Dynamic Type, VoiceOver, or a signed iPhone build. The development greeting still says “Rohan”; production first-run uses a blank name and the exported production scripts contained no `Rohan` string in the limited byte scan. A full account, feature-flow and accessibility pass remains open.
