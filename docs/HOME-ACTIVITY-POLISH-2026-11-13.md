# Home and Activity refinement

November 13, 2026. Continued the supplied visual reference within the existing Expo app, DM Sans typography, maroon identity and local records. This follow-up supersedes the earlier Home Details/Edit Target placement and 12px cascade limit.

Home keeps Calories Consumed, progress, macros and source disclosure, without Details, Edit Target or Set Target actions. Nutrition retains Details (opens the existing macro editor) and Edit Target/Set Target (opens the existing goals editor). The selected date and existing records are preserved.

The greeting has a decorative 30px symbol on its right: sunrise from 05:00–11:59, full sun from 12:00–16:59, crescent from 17:00–04:59. The greeting and symbol share one local-clock period function; the existing minute refresh updates both. Sun colors are warm gold and the moon is cool blue, adapted for each theme. The glyph takes no pointer or assistive focus; the adjacent greeting conveys the period. No location or weather permission is needed. The text can wrap while the glyph remains beside it.

Activity now uses consistent 16px row/section gaps, fixing the touching metric rows in the supplied screenshot. Its interactive cards participate individually in the shared cascade. Scroll-linked translation is now bounded to 8px in either direction, fully opaque and static with Reduce Motion. Authored multiword labels retain title capitalization; stored user names and unit symbols are unchanged.

## Evidence

- All 22 implementation checks, live advisory check and web/iOS/Android exports pass in [the active report](local-validation.json). No dependency was added. Dashboard regression additionally checks all 24 greeting hours, theme glyph colors, Home action absence and Nutrition editor/target actions. Existing adapter persistence, SQLite reopen, editor failure/retry and motion/static tests remain passing.
- All 17 route/script HTTP checks, six exact-byte font responses and development/static photo responses pass after export. The Impeccable deterministic detector returned no findings.
- [Greeting color calculations](greeting-contrast-validation.json) cover 18 icon/background endpoint pairs at 3:1 or better in both themes. Existing 18 welcome-wash and 26 metric/photo calculations also pass. Calculations are not accessibility conformance.
- Actual Windows embedded web observation at 430px in dark theme: Home sunrise beside the greeting; Home action absence in accessibility state; Activity card rows separated after scrolling down and back up; Nutrition Details and Edit Target present; returned to Home. No data was entered, saved or cleared. Screenshot and accessibility state were inspected through Computer Use.

Remaining acceptance: controlled 320px and desktop layouts, rendered light theme and all time-period states, large text/keyboard, native assistive traversal, device scroll performance and rendered Reduce Motion. Down/up navigation was exercised, but smoothness has not been measured. Web exports do not prove native behavior; no release or milestone approval is inferred.

No schema, authorization, network destination or permission changed. The source/data-integrity and existing repository checks pass; no complete security audit is claimed. Preview services remain available at development port 8099, the [phone viewer](http://127.0.0.1:8101/) and active static port 8114.
