# Design direction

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

Follow ../DESIGN.md: one Manrope family, compact spacing, a time-based personal greeting, Apple Health/Fitness-inspired metric hierarchy and MyFitnessPal-inspired macro targets. Screen canvases are pure white/black; dark red is the baseline identity, with semantic category colors adapted per theme. No repeated sample badges; illustrative readings remain identified in expandable source details. A local editable profile starts with Rohan's name and leaves other optional fields blank.
