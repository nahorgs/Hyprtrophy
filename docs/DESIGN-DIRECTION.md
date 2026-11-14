# Design direction

November 14 release policy: show only recorded manual or verified real readings and saved goals. Empty dates stay empty; no Apple Health/MyFitnessPal examples or example targets appear. Accounts are required for version one, while local logging remains available during network outages. Earlier sample disclosure and optional-account notes below are historical where they conflict.

Latest user direction, November 13: the two supplied glass dashboard photographs supersede the earlier flat-canvas treatment. Follow [the current glass brief](GLASS-REFERENCE-BRIEF.md) and merged DESIGN.md. Keep Log/Resume Workout above metrics, reserve a future-logo space, align the wider shared quiet date selector closely with the greeting, center the rolling week on the selected day, use circular activity/nutrition progress, route the selectable Home calorie summary to Nutrition for that date, and keep tab transitions brief and interruptible with a static Reduce Motion path. See [implementation and pending validation](GLASS-UI-2026-11-13.md).

November 13 Home/Activity follow-up: keep calorie Details and target editing on Nutrition only. Use consistent 16px Activity row gaps and a fully opaque, reversible 8px scroll cascade with static Reduce Motion behavior. Place a theme-aware gold sunrise/sun or cool-blue crescent immediately right of the greeting, driven by the same local-clock period as its text. Preserve authored title capitalization, user values, units and the maroon reference direction. See [implementation and acceptance evidence](HOME-ACTIVITY-POLISH-2026-11-13.md).

User-approved brief, recorded November 11, 2026. This describes intended work, not a claim that the redesign is implemented.

Primary visual references: `<local-user-home>/OneDrive/Desktop/Muscle App/UI References`. Inspect relevant source images during design work; this user-supplied folder takes priority over the historical reference index.

- Calm, minimalist and editorial. Strong typography, deliberate whitespace and consistent alignment; avoid generic dashboard clutter, arbitrary gradients and decorative metrics.
- Maroon anchors actions and identity. Neutral light/dark surfaces dominate. Restrained category accents help distinguish macros and movement without relying on color alone.
- Health overview: prioritize readable daily metrics, personal goals and clear source labels. Let users move from a summary into its history without losing the selected date.
- Workout logging: keep exercise selection, set entry and editing quick and predictable. Preserve drafts and make save status clear.
- Progress: show strength, volume and consistency trends with meaningful time ranges, units and accessible chart summaries. Distinguish no data from zero and avoid unsupported growth claims.
- Meal catalogs, meal chat and generated food imagery are out of scope following the user's correction.
- Motion: interruptible, restrained springs and spatial continuity. Respect Reduce Motion and Reduce Transparency. Glass belongs primarily on transient navigation surfaces; maintain readable opaque fallbacks.
- Custom shaders and native components are options when they improve the experience and can be profiled on target hardware. They are not requirements for every transition.
- Accessibility: meaningful labels, scalable text, adequate contrast, generous touch targets, keyboard handling and screen-reader order. Do not make gestures the only route to actions.
- Review every changed flow at small iPhone and large sizes, light/dark and empty/populated/error states. Check content behind safe areas, keyboards and bottom navigation. Measure performance before adding expensive effects.

Use supplied references for hierarchy, spacing, metric visualization and interaction patterns, not copied branding or meal features. Current screenshots in apps/mobile/docs/ui are implementation evidence, not a ceiling for the redesign.

## Latest interface direction

November 13: use the user-supplied soft dashboard reference for the welcome wash, restrained surfaces and continuous spacing. Visible metrics are Energy Burned and Calories Consumed. Calories Consumed includes a user-defined calorie target/progress bar. Match the dashboard header rows, use soft separators, keep Details beside the kcal/value row and align the source controls along the bottom of stretched desktop columns. Title-capitalize authored labels, preserving user data and units. Scroll-linked cascade follows position in either direction and disables with Reduce Motion. See DESIGN.md and DASHBOARD-CASCADE-2026-11-13.md for implementation and acceptance boundaries.

Follow ../DESIGN.md: one DM Sans family, compact spacing, centered page/section headings, a time-based personal greeting, Apple Health/Fitness-inspired metric hierarchy and MyFitnessPal-inspired macro targets. Total calories takes the place of the redundant Daily macros heading; Activity does not repeat Daily activity below its page title. Screen canvases are pure white/black; dark red is the baseline identity, with semantic category colors adapted per theme. Saved manual readings identify their source; empty dates do not borrow sample values. A local editable profile starts with Rohan's name for development and leaves other optional fields blank.
