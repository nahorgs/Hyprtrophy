---
name: HypertrophyIQ
description: A frosted health dashboard with readable metrics and maroon workout actions.
colors:
  primary: "#800000"
  photo-pressed: "#681F30"
  rail-selected: "#381016"
  canvas-light: "#EBECF0"
  canvas-dark: "#252329"
  text-light: "#19171C"
  text-dark: "#FFFFFF"
  muted-light: "#67616D"
  muted-dark: "#DED9E3"
  surface-light: "#F4F4F6"
  surface-dark: "#1C1C1E"
  hover-light: "#FAFAFC"
  hover-dark: "#2C2C2E"
  line-light: "#E5E5E5"
  line-dark: "#5A525F"
  edge-light: "#858585"
  edge-dark: "#A49AAE"
  accent-dark: "#FFA6B2"
  soft-light: "#FFF0F1"
  soft-dark: "#290C12"
  track-light: "#E8E8E8"
  track-dark: "#303030"
  movement-light: "#A51D3D"
  movement-dark: "#FF647F"
  energy-light: "#A43F00"
  energy-dark: "#FFB56B"
  training-light: "#0047AB"
  training-dark: "#9FBAFF"
  protein-light: "#800000"
  protein-dark: "#FFA6B2"
  carbohydrate-light: "#845900"
  carbohydrate-dark: "#E9BC5F"
  fat-light: "#167344"
  fat-dark: "#70D9A2"
  white: "#FFFFFF"
  card-light: "#F4F4F7"
  card-dark: "#353139"
  glass-light: "rgba(255,255,255,0.36)"
  glass-dark: "rgba(40,36,44,0.84)"
  navigation-light: "rgba(242,242,247,0.78)"
  navigation-dark: "rgba(40,36,44,0.90)"
  opaque-glass-light: "#F0F0F4"
  opaque-glass-dark: "#39353D"
  glass-edge-light: "rgba(255,255,255,0.94)"
  glass-edge-dark: "rgba(255,255,255,0.22)"
typography:
  page-title:
    fontFamily: "DM Sans"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: "36px"
    letterSpacing: "-0.5px"
  greeting:
    fontFamily: "DM Sans"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: "36px"
    letterSpacing: "-0.8px"
  section-prominent:
    fontFamily: "DM Sans"
    fontSize: "23px"
    fontWeight: 700
    lineHeight: "30px"
    letterSpacing: "-0.5px"
  section:
    fontFamily: "DM Sans"
    fontSize: "18px"
    fontWeight: 600
    letterSpacing: "-0.3px"
  body:
    fontFamily: "DM Sans"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "19px"
  button-label:
    fontFamily: "DM Sans"
    fontSize: "14px"
    fontWeight: 700
  input:
    fontFamily: "DM Sans"
    fontSize: "16px"
    fontWeight: 400
  energy-hero:
    fontFamily: "DM Sans"
    fontSize: "56px"
    fontWeight: 600
    lineHeight: "68px"
    letterSpacing: "-1.8px"
  calories:
    fontFamily: "DM Sans"
    fontSize: "44px"
    fontWeight: 600
    lineHeight: "56px"
    letterSpacing: "-0.8px"
  summary-value:
    fontFamily: "DM Sans"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: "39px"
    letterSpacing: "-0.7px"
rounded:
  button: "12px"
  compact-button: "10px"
  weekday: "16px"
  nav-item: "18px"
  inset-group: "20px"
  dock: "34px"
  calorie-panel: "24px"
  summary-strip: "28px"
  hero-panel: "32px"
  app-frame: "36px"
spacing:
  tight: "4px"
  related: "8px"
  group: "12px"
  section: "16px"
  inset: "18px"
  panel: "20px"
  desktop-gutter: "32px"
  metrics: "14px"
  mobile-sections: "22px"
  hero-inset: "24px"
  desktop-inset: "28px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    typography: "{typography.button-label}"
    rounded: "{rounded.button}"
    padding: "11px 14px"
  button-outline:
    backgroundColor: "{colors.card-light}"
    textColor: "{colors.primary}"
    typography: "{typography.button-label}"
    rounded: "{rounded.button}"
    padding: "11px 14px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.primary}"
    typography: "{typography.button-label}"
    rounded: "{rounded.button}"
    padding: "11px 14px"
  field:
    backgroundColor: "{colors.canvas-light}"
    textColor: "{colors.text-light}"
    typography: "{typography.input}"
    rounded: "{rounded.button}"
    padding: "12px 14px"
  energy-panel:
    backgroundColor: "{colors.glass-light}"
    textColor: "{colors.text-light}"
    rounded: "{rounded.hero-panel}"
    padding: "{spacing.hero-inset}"
  energy-panel-dark:
    backgroundColor: "{colors.glass-dark}"
    textColor: "{colors.text-dark}"
    rounded: "{rounded.hero-panel}"
    padding: "{spacing.hero-inset}"
  summary-strip:
    backgroundColor: "{colors.glass-light}"
    rounded: "{rounded.summary-strip}"
  inset-group:
    backgroundColor: "{colors.glass-light}"
    rounded: "{rounded.inset-group}"
    padding: "{spacing.inset}"
  dock:
    backgroundColor: "{colors.navigation-light}"
    rounded: "{rounded.dock}"
    padding: "12px 8px"
  dock-add:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    rounded: "{rounded.hero-panel}"
    size: "64px"
  calorie-summary:
    backgroundColor: "{colors.glass-light}"
    textColor: "{colors.text-light}"
    typography: "{typography.calories}"
    rounded: "{rounded.calorie-panel}"
    padding: "{spacing.panel}"
  date-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    rounded: "{rounded.weekday}"
---

# Design System: HypertrophyIQ

## Apple Health history and connection candidate — November 21 follow-up

The explicit HealthKit action supports a selected-day refresh and bounded 30-day or 365-day history import ending on the selected date. It asks for read access once per run, saves each completed date independently, reports progress, permits pausing between dates and skips already saved history dates on retry. A selected-day refresh merges present fields over saved fields, so a missing or revoked type does not erase previous readings. Empty provider results remain unknown, since HealthKit does not reveal read-denial status. Settings shows locally saved date count, last check, a route to import, permission-management instructions and confirmed local import removal without deleting manual logs. The reader requests activity, steps, distance, workout duration, heart rate, resting and walking heart rate, HRV, asleep time, stand minutes, exercise minutes, flights and blood oxygen. Stand and exercise time explicitly request minutes; blood oxygen and HRV are converted from HealthKit units. Latest heart, HRV and oxygen values retain sample time and source name when supplied. Activity offers 7/30/90-day imported-day averages with coverage, and keeps history visible when the selected date is empty. These are descriptive trends, not a readiness or medical score. The iPhone import remains read-only. The proposed Watch target saves strength workouts to Apple Health; direct Watch set logging, live phone control, cloud Health sync and signed-device acceptance remain separate gated work.

## Apple Health import candidate — November 21

Activity offers a dated, explicit Apple Health import on an installed iPhone build. It reads steps, walking/running distance, active energy and workout duration, plus heart rate, resting heart rate, HRV, sleep duration, stand minutes, flights climbed and blood oxygen when present. It saves a local snapshot keyed by account and day. Home and Activity use the same activity snapshot; Activity has separate Apple Health cards for the additional values and seven-day imported-day averages with coverage counts. A manual activity value wins for its field, with the source disclosure naming both when they contribute. Empty or inaccessible provider reads do not create a record; old imports remain when a retry is incomplete. Stand minutes are standing duration, never relabeled stand hours; sleep excludes in-bed/awake and overlapping stage intervals. Values are descriptive, not diagnostic. The existing frosted hierarchy, maroon action identity, selected date, goals and reduced-motion behavior remain. The supplied Apple Health screenshots informed card labels and hierarchy without copying their interface. This is an isolated review candidate; native appearance and device behavior are pending.

## November 14 release data decision

Only real or manually recorded daily readings and saved targets appear in version one. An empty date shows unknown values and a clear entry path; it never receives the former Apple Health/MyFitnessPal examples or example goals. The sample-provenance instructions preserved in historical sections below are superseded. Accounts are required for version one, but local workout and profile records stay on device unless a separate, tested sync flow is approved. The account row itself must be persisted and read back under owner-only database access. These decisions change data truth and release scope, not the glass composition or maroon identity.

## Overview

This reference glass system, recorded November 13, 2026, takes precedence over the complete earlier system and historical notes preserved below. The user chose to merge the new design and preserve earlier notes. Their explicit request to follow `glassmorphism layout.jpg` and `home page setting.jpg` supersedes the earlier pure white/black canvas and centered Home composition. See [the direction contract](docs/GLASS-REFERENCE-BRIEF.md).

Milky gray daylight and smoky graphite at night support a continuous frosted dashboard. Broad curves, luminous edges and diffuse shadows connect the energy chart, joined supporting metrics, photographic workout action and navigation. Maroon remains the action identity; DM Sans remains the only custom family. This records implemented source behavior, with rendered and native acceptance still pending.

**Key Characteristics:**

- One wide Energy Burned chart and a joined Steps / Training Time strip.
- Blank logo space and profile/settings, then a wider quiet date above the left-aligned greeting.
- Full-width workout action before metrics, broad glass silhouettes, narrow icon rail and substantial mobile dock.
- Retained local workout photograph, readable values, explicit units and honest source details.
- Local logging, drafts, history, recovery and saved data remain product requirements.

Sources: `apps/mobile/src/ui.tsx`, `glass.tsx`, `daily-overview.tsx`, `calendar.tsx`, `imported-metrics.tsx`, `theme.tsx`, `motion.tsx`, `metric-visuals.tsx`, `journal.tsx`, `apps/mobile/app/_layout.tsx` and `apps/mobile/app/index.tsx`. Frontmatter owns primitive tokens; the sidecar carries blur, shadows, responsive conditions, motion and light-theme component specimens. Additional status/badge roles remain in the runtime theme; this does not replace that object exhaustively.

## Colors

### Primary

Maroon fills the HI mark, primary buttons, Add controls and selected dates in both themes with white foregrounds. Shared primary fills stay maroon on hover/press; the photographic workout action alone uses `photo-pressed`. Selected desktop navigation uses `rail-selected`; dark-theme links and focus outlines use `accent-dark`.

### Neutral

Paired canvas and card tokens form milky gray and smoky graphite foundations. Shared glass uses the translucent `glass` pair, white edges and directional sheen; navigation uses its denser `navigation` pair. Reduce Transparency uses `opaque-glass` and omits the backdrop/sheen. Android currently keeps this opaque fallback because the implementation has no equivalent reduced-transparency event there.

Current contrast-related source adjustments include light energy/carbohydrate and lighter dark muted, accent, energy and training roles. Their tokens describe source values; composited state contrast still requires rendered verification. Neutral metric materials support category marks rather than saturated full-card fills.

### Semantic accents

Movement identifies Steps, energy identifies Energy Burned, and training identifies duration. Protein, carbohydrate and fat remain supporting health roles. Labels, symbols, units and values accompany color. Complete macro grams calculate Calories Consumed; missing readings stay unknown. Success, warning, error and badge colors remain separate runtime roles.

**The Readable Material Rule.** Keep dense neutral support beneath meaningful text and charts; transparency yields to the opaque fallback when requested.

## Typography

DM Sans is locally bundled as Regular, SemiBold and Bold through `expo-font` (`DMSans`, `DMSansSemiBold`, `DMSansBold`), with offline loading and the existing system fallback while loading. No separate display or mono family is introduced.

The hierarchy is contextual: Energy Burned is 56px/68px SemiBold; joined metric values are 30px/39px SemiBold; Calories Consumed is 44px/56px SemiBold. Home's greeting is 28px/36px SemiBold and left aligned. Below 350px at font scale up to 1.3, it uses 24px/31px and the workout label uses 20px/26px with tighter action insets; enlarged accessibility text retains its scaling and flexible wrapping. Shared page titles remain centered at 28px/36px Bold; section headings remain centered at 18px SemiBold, with the existing prominent 23px/30px Bold variant. The full-width photo action otherwise uses 22px Bold on both mobile and desktop. Body copy is 13px/19px, fields 16px, buttons 14px Bold. Do not make a contextual hero size universal.

Use tabular figures where implemented, scalable text and wrapping value/unit rows. Authored multiword labels use title capitalization; preserve units, acronyms, names, saved exercise/routine values and explanatory sentences.

**The Readable Value Rule.** Keep value, unit, goal and source understandable without chart, ring, color or photograph.

## Layout

The app sits inside a continuous 36px frame. Mobile has an 8px outer margin; desktop places 28px padding on the SafeAreaView and gives the frame 100% width, zero margin and a 1540px maximum. Desktop begins at width at least 960px with font scale below 1.4. Its icon rail is 76px wide with 12px margins and a 28px radius. Desktop content caps at 1330px with 32px horizontal / 28px top padding and 24px gaps. Ordinary mobile content caps at 680px with 18px padding, 26px top padding and 22px gaps. Detail content caps at 850px.

Home reserves a blank logo area at top left (minimum 80px wide / 44px high) with profile/settings at right. A quiet, left-aligned date control sits directly above the greeting with zero welcome-group gap. The shared quiet date control has a 220px minimum width, 48px minimum height and 20px/28px DM Sans SemiBold label. Its text starts at the same content gutter as the greeting and cards: no negative margin, centered label or leading inset. A 16px chevron and 10px gap make disclosure clear. Activity, Nutrition and Workouts use the same treatment. The rolling seven-day strip spans three days before and after the selected date and centers that selected cell without animated scrolling, including in horizontally overflowing layouts. Week cells retain 58px minimum height and 44px minimum width (48px on Android); future dates remain disabled.

The full-width photographic Log/Resume Workout action precedes every metric on mobile and desktop. Below it, desktop uses equal activity and nutrition columns separated by 24px: energy plus the joined Steps / Training Time strip on the left, Calories Consumed and macros on the right. Mobile stacks activity before nutrition. Training Log follows the complete metrics row at full width. This later user refinement supersedes the earlier energy-left/photo-right composition.

Energy uses 24px padding. The joined strip has two centered flexible controls with 200px minimum height, 16px padding and 7px gaps; font scale above 1.3 stacks it and changes the divider direction. Supporting macros stack below 350px width or above font scale 1.3. Missing interval data keeps a 112px message area rather than fabricated history.

The mobile dock is 96% wide, capped at 580px, with 12px vertical / 8px horizontal padding and a 64px central Add disc. It floats 8px above the bottom when font scale is at most 1.3; measured dock height determines content padding and web scroll padding. Add uses the central slot only at widths at least 300px and font scale at most 1.3; otherwise it becomes a full button and navigation can wrap. At larger text scales the dock returns to normal flow. Keep 44–48px minimum controls and let minimum heights grow with content.

## Elevation & Depth

Layer a soft SVG mauve/wine field, translucent neutral base, luminous border, directional sheen and diffuse shadow. Web content uses `blur(18px)`; navigation uses `blur(28px) saturate(115%)`. Native uses tonal material without a live blur layer. Reduce Transparency omits backdrop/sheen and removes glass blur/shadow, using the opaque fallback. Native optical blur has not been tested or introduced.

### Shadow Vocabulary

- Light glass: `inset 0 1px 0 rgba(255,255,255,1), 0 20px 44px rgba(42,35,53,0.10)`.
- Dark glass: `inset 0 1px 0 rgba(255,255,255,0.10), 0 20px 44px rgba(0,0,0,0.12)`.
- Photo action: `inset 0 1px 0 rgba(255,255,255,0.25), 0 16px 36px rgba(65,0,15,0.14)`.
- Add disc: `inset 0 1px 0 rgba(255,255,255,0.28), 0 6px 16px rgba(70,0,12,0.18)`.

These are observed roles, not an invented elevation scale. The retained workout photograph is 70% opaque with a 25% black shade over maroon/plum, clipped internally so focus stays outside the wrapper. No new shipping raster was introduced for this redesign.

Existing scroll cascade stays fully opaque, reversible, viewport driven and bounded to 8px translation. Reduce Motion, invalid measurements and oversized content return static content; modal fade yields to no animation. No animated form height is prescribed. Tab content alone uses an interruptible directional 10px horizontal slide to rest over 220ms with `cubic-bezier(0.16,1,0.3,1)` and opacity 0.94 to 1 over 180ms; navigation chrome stays anchored. First/same-tab focus and Reduce Motion are static; blur/interruption stops animation and resets offset/opacity. Native stack animations for main tab routes are disabled; detail-route fade remains subject to Reduce Motion. These are source behaviors awaiting runtime verification.

## Shapes

Use continuous curves where supported: frame 36px; dock 34px; energy/photo panels 32px; summary strip/desktop rail 28px; calorie summaries/ordinary metric tiles 24px; exercise insets 20px; navigation items 18px; weekdays/macros 16px; shared buttons/fields 12px. Add is 64px square with 32px radius. Energy disclosure is 52px square with 26px radius. Avoid turning every surface into one repeated card shape.

## Components

### Buttons and fields

Shared buttons retain 48px minimum height/width, 11px vertical / 14px horizontal padding, 12px corners and maroon primary fills. Outlined controls use theme edges; selected/hovered secondary controls use soft fill. Disabled buttons expose state and use 0.55 opacity. Web focus uses 2px accent outlines with 2px offset (3px on photo/energy actions). Fields keep visible labels, 50px minimum height, 16px text, error associations and recoverable focus. These source details do not verify native assistive behavior.

### Calendar and navigation

Weekday chips use glass at rest and maroon/white when selected. Preserve full spoken dates, selected/disabled states, future-date disabling, month/year navigation and full historical calendar access. The rolling week is centered on selection rather than a fixed Sunday-start week. Dock/rail share navigation glass. Overview, Activity, Nutrition and Workouts retain their routes and states. Add opens the existing dated entry sheet; Settings and Profile remain available. The narrow rail uses symbols with accessible names.

### Energy and joined activity strip

Energy Burned is a wide interactive glass panel with a muted 18px/26px label, 56px value, baseline 23px kcal unit, circular disclosure, 112px interval trace and goal/remainder row. Traces accept 2–48 finite nonnegative readings; otherwise show no-readings text. The trace is decorative and opens Activity's interval data alternative. Steps and Training Time each include a 68px decorative goal ring; Activity Reading uses 64px rings and macro cells use 60px rings. These rings clamp visual progress at 100% while textual amounts remain accurate; missing values/targets render an empty track. Their calls currently remain present at enlarged font scales, while containers stack. Steps retains distance and spoken units; missing distance stays unrecorded. Training Time remains minutes, not an Apple Exercise/Stand-ring claim. Source details remain expandable.

### Photo workout action

Retain `assets/images/workout-background.png`, its existing source/provenance record and decorative treatment. Both mobile and desktop use a flexible 148px minimum height, 28px vertical / 26px horizontal padding and 22px Bold action text. It occupies the full content width before metrics. The former 400px desktop photo column and session pill are superseded. The entire action opens/resumes the workout flow; its focus wrapper stays unclipped.

### Supporting nutrition and history

Calories Consumed is calculated from complete macro grams at 4/4/9, with optional user goals, honest unavailable states and source disclosures. Home makes the entire Calories Consumed summary a button to Nutrition with the selected date, retaining a spoken summary, visible disclosure, neutral hover/press fill with accent border, and 2px focus outline at 3px offset. Nutrition keeps its existing Details and goal/macros editing controls. Calories uses a 68px ring at font scale at most 1.3, otherwise its existing goal bar; this is separate from macro-cell stacking. Calorie surfaces/metric tiles use glass; exercise insets use their 20px material. Retain History/Trends/Routines, manual entry, drafts, editable history, error recovery and local persistence. Meal timelines, meal chat and food generation remain outside scope.

### Verification boundary

This records the implemented source system. Earlier `.impeccable/review` PNGs predate this redesign and remain historical evidence. Fresh rendered comparison is pending after a browser URL-confidence stop; current screenshot files were unavailable to this documentation pass. Earlier browser results do not accept this composition. The final source passed all 22 implementation checks, the live dependency audit and web/iOS/Android exports on November 13 at 21:36:51 UTC, including the latest static corrections and follow-up interaction/layout/motion/date changes. See `docs/local-validation.json` and `docs/PIPELINE-STATUS.md`. Both-theme small/desktop rendering, enlarged text/zoom, complete keyboard/modal traversal, actual reduced motion/transparency, native runtime and VoiceOver/TalkBack remain acceptance work. This Windows host has no accessible iOS Simulator. Exports/computed contrast do not establish native accessibility or release approval.

## Do's and Don'ts

### Do:

- **Do** follow the pinned references for material, silhouette, hierarchy and navigation proportions, preserving maroon identity.
- **Do** retain DM Sans, readable values/units, truthful missing data and source details.
- **Do** put the full-width workout action before all metrics, pair activity/nutrition on desktop and keep Training Log below the whole metrics row.
- **Do** provide the implemented opaque fallback and preserve essential controls at larger text scales.
- **Do** preserve logging, saved data, drafts, editing, retries and date context.
- **Do** compare fresh renders against references and record actual platform/theme/settings tested.

### Don't:

- **Don't** restore the superseded pure white/black canvas or centered Home greeting.
- **Don't** copy reference branding or replace this composition with identical generic metric tiles.
- **Don't** invent goals, interval history, provider integration or muscle-growth claims.
- **Don't** canonize the generic Title component's optional uppercase eyebrow style; it remains an uncanonized craft-floor risk.
- **Don't** treat old screenshots, source inspection, exports or automated checks as finished visual/native/accessibility review or release approval.

# Historical system snapshots — preserved

Everything below retains the earlier system and original notes. Earlier visual rules and acceptance statements describe their recorded version only. Current rules above win wherever they conflict; technical workflow/data requirements remain in force.

## Previous extracted tokens

```yaml
name: HypertrophyIQ
description: Compact health metrics and workout logging with a restrained maroon identity.
colors:
  primary: "#800000"
  photo-pressed: "#681F30"
  rail-selected: "#381016"
  canvas-light: "#FFFFFF"
  canvas-dark: "#000000"
  text-light: "#171717"
  text-dark: "#FFFFFF"
  muted-light: "#646464"
  muted-dark: "#B5B5B5"
  surface-light: "#F4F4F6"
  surface-dark: "#1C1C1E"
  hover-light: "#FAFAFC"
  hover-dark: "#2C2C2E"
  line-light: "#E5E5E5"
  line-dark: "#303030"
  edge-light: "#858585"
  edge-dark: "#808080"
  accent-dark: "#FF8A9B"
  soft-light: "#FFF0F1"
  soft-dark: "#290C12"
  track-light: "#E8E8E8"
  track-dark: "#303030"
  movement-light: "#A51D3D"
  movement-dark: "#FF647F"
  energy-light: "#BF4B00"
  energy-dark: "#FF941F"
  training-light: "#0047AB"
  training-dark: "#6598FF"
  protein-light: "#800000"
  protein-dark: "#FF8A9B"
  carbohydrate-light: "#946600"
  carbohydrate-dark: "#E9BC5F"
  fat-light: "#167344"
  fat-dark: "#70D9A2"
typography:
  page-title:
    fontFamily: "DM Sans"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: "36px"
    letterSpacing: "-0.5px"
  greeting:
    fontFamily: "DM Sans"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: "31px"
    letterSpacing: "-0.6px"
  section-prominent:
    fontFamily: "DM Sans"
    fontSize: "23px"
    fontWeight: 700
    lineHeight: "30px"
    letterSpacing: "-0.5px"
  section:
    fontFamily: "DM Sans"
    fontSize: "18px"
    fontWeight: 600
    letterSpacing: "-0.3px"
  body:
    fontFamily: "DM Sans"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "19px"
  button-label:
    fontFamily: "DM Sans"
    fontSize: "14px"
    fontWeight: 700
  input:
    fontFamily: "DM Sans"
    fontSize: "16px"
    fontWeight: 400
  metric:
    fontFamily: "DM Sans"
    fontSize: "36px"
    fontWeight: 600
    lineHeight: "43px"
    letterSpacing: "-1px"
  calories:
    fontFamily: "DM Sans"
    fontSize: "44px"
    fontWeight: 600
    lineHeight: "56px"
    letterSpacing: "-0.8px"
rounded:
  button: "12px"
  compact-button: "10px"
  weekday: "16px"
  nav-item: "18px"
  panel: "20px"
  dock: "24px"
spacing:
  tight: "4px"
  related: "8px"
  group: "12px"
  section: "16px"
  inset: "18px"
  panel: "20px"
  desktop-gutter: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.canvas-light}"
    typography: "{typography.button-label}"
    rounded: "{rounded.button}"
    padding: "11px 14px"
  button-outline:
    backgroundColor: "{colors.canvas-light}"
    textColor: "{colors.primary}"
    typography: "{typography.button-label}"
    rounded: "{rounded.button}"
    padding: "11px 14px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.primary}"
    typography: "{typography.button-label}"
    rounded: "{rounded.button}"
    padding: "11px 14px"
  field:
    backgroundColor: "{colors.canvas-light}"
    textColor: "{colors.text-light}"
    typography: "{typography.input}"
    rounded: "{rounded.button}"
    padding: "12px 14px"
  overview-metric:
    backgroundColor: "{colors.surface-light}"
    textColor: "{colors.text-light}"
    rounded: "{rounded.panel}"
    padding: "{spacing.inset}"
  overview-metric-hover:
    backgroundColor: "{colors.hover-light}"
  overview-metric-dark:
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.text-dark}"
    rounded: "{rounded.panel}"
    padding: "{spacing.inset}"
  overview-metric-dark-hover:
    backgroundColor: "{colors.hover-dark}"
  inset-group:
    backgroundColor: "{colors.surface-light}"
    rounded: "{rounded.panel}"
    padding: "{spacing.inset}"
  dock:
    backgroundColor: "{colors.surface-light}"
    rounded: "{rounded.dock}"
    padding: "5px 6px"
  date-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.canvas-light}"
    rounded: "{rounded.weekday}"
```

## Previous system and original decision history


# Design System: HypertrophyIQ

## Overview

This current system, recorded November 13, 2026, takes precedence over every historical note preserved below. Frontmatter is normative for extracted values; `apps/mobile/src/ui.tsx` owns runtime theme values. Component examples in the sidecar demonstrate the light theme unless explicitly named dark.

HypertrophyIQ is compact, minimalist and calm. White and black canvases frame readable health metrics and fast workout entry. Maroon anchors identity, date selection and primary actions; neutral panels and restrained category accents give the figures room to lead. Page and section headings remain centered.

This is a merge of implemented decisions, not a replacement visual world. No new named metaphor or palette has been invented. The current refinement removes the earlier Home welcome wash and category-filled metric tiles. It preserves the bundled workout photograph, one DM Sans family, manual entry, saved records and existing motion behavior.

**Key Characteristics:**
- Compact spacing and centered headings.
- Neutral metric surfaces with semantic accents and explicit units.
- One strong photograph-backed workout action.
- Honest missing data, goals and source disclosure.
- Flexible controls and redundant visuals that yield to readable content.

Sources: `apps/mobile/src/ui.tsx`, `app/index.tsx`, `src/calendar.tsx`, `src/daily-overview.tsx`, `src/imported-metrics.tsx`, `src/metric-visuals.tsx` and `app/history.tsx` (all under `apps/mobile`). See [current reference comparison and acceptance evidence](docs/REFERENCE-UI-2026-11-13.md), [product direction](PRODUCT.md) and [security/accessibility requirements](docs/SECURITY-ACCESSIBILITY.md).

## Colors

### Primary

Maroon (`primary`) fills the HI mark, primary Add controls, selected dates and the workout action in both themes, with white foregrounds. Shared primary buttons retain their maroon fill on hover/press. The photograph-backed workout action alone uses the existing plum pressed treatment. Dark-theme text links, focus outlines and unfilled interactive accents use `accent-dark`; a fill token is not a blanket text-color assignment. Desktop selected navigation uses `rail-selected` with white text.

### Neutral

Use the paired `canvas`, `text`, `muted`, `surface`, `hover`, `line`, `edge` and `track` tokens for each theme. Canvas and ordinary cards stay pure white or black. Inset groups, overview metrics, macro cells, calorie summaries and the mobile dock use neutral surfaces. Overview and Activity metric hover/press states use the paired neutral hover surface and category-colored border feedback. The retained `soft` pair supports selection and secondary controls, rather than a Home background wash.

### Semantic accents

Movement, energy and training identify steps, Energy Burned and training duration. Protein, carbohydrate and fat retain distinct accents. Labels, icons, values and units carry meaning alongside color. Energy Burned uses a flame; Calories Consumed uses the existing energy/bolt symbol and is calculated from complete macro totals. Success, warning, error and secondary badge colors remain separate runtime roles in `ui.tsx`; do not repurpose those as new brand colors.

**The Neutral Metric Rule.** Keep metric backgrounds neutral. Use category color for informative marks, labels, progress and interaction feedback.

## Typography

DM Sans is the single custom family, bundled as Regular, SemiBold and Bold through `expo-font` (`DMSans`, `DMSansSemiBold`, `DMSansBold`). Preserve offline loading and the existing system fallback while fonts load. No serif display face is part of the system.

The frontmatter records shared page, greeting, section, body, button, input and overview-value roles. Center page and section headings. Overview metric values use the `metric` role with baseline units; calorie totals use `calories`. Other observed roles remain contextual: photo-action label (22px Bold), photo support (13px/19px), metric label (15px SemiBold), Activity figures (30px SemiBold), journal figures (32px SemiBold), macro figures (28px SemiBold), and journal tabs (13px Bold). Do not turn a contextual size into a universal display rule.

Use tabular figures where implemented, scalable text, flexible value rows and wrapping. Authored multiword labels use title capitalization; preserve units, acronyms, user names, stored exercise/routine values and explanatory sentences.

**The Readable Value Rule.** Keep value, unit, goal and source understandable without the ring, color or chart.

## Layout

Mobile content has horizontal gutters and section gaps using `spacing.section`, a maximum width of 600px, and tighter related groups. Desktop layout starts at width at least 960px with font scale below 1.4: a 220px navigation rail, content maximum of 1210px and 32px horizontal padding. Detail pages cap at 850px. Home's desktop dashboard stretches two columns with a 28px gap and aligns source footers at the bottom; Training Log follows the complete dashboard row.

Home groups its greeting, compact date control and week strip tightly. The date control uses a 14px label with the existing 48px minimum button target; week buttons have a 58px minimum height and 44px minimum width. Horizontal week scrolling preserves access. The greeting stays centered with its decorative time-of-day symbol; no AmbientSurface wash wraps this welcome area.

Activity Summary contains three full-width rows, in order: Energy Burned, Steps, Training Time. Each has a 132px minimum height, panel corners, inset padding and 16px separation. Distance belongs with Steps and remains explicitly unrecorded when absent; never infer it from steps.

Below 350px or above font scale 1.3, overview rings/interval strips are hidden and macro cells stack. Values, goals, actions and accessible descriptions remain. The calorie number, unit and Details row can wrap, preserving the Nutrition layout at 320px. The compact mobile Add item is used only at widths at least 300px and font scale at most 1.3; otherwise Add Entry becomes a full button and navigation can wrap.

The mobile dock is 96% wide, capped at 550px. Main actions retain their existing 44–48px minimum interaction areas; the 40px Add disc sits inside a minimum 48px navigation control. Minimum heights must grow when text wraps.

## Elevation & Depth

The extracted shared surfaces are flat: neutral tone, separators, whitespace and alignment establish depth. No shadow scale is defined in these components, so the sidecar invents none. The workout photograph remains at 70% opacity with a 25% black shade over its maroon/plum fill. Its clipping is internal so the outer focus outline remains visible. Modal overlays retain their implemented opaque/translucent treatments; do not infer new glass materials from this documentation.

The existing scroll cascade is fully opaque, reversible and driven by viewport position, bounded to 8px translation. Reduce Motion returns static content; oversized or invalid measured ranges also remain static. There is no new timed entrance sequence or animated form height. Actual native motion behavior still requires device verification.

## Shapes

Use the extracted corner roles: shared buttons/fields, compact buttons, weekday tiles, navigation items, panels and dock. Neutral exercise groups use panel corners and inset padding. Home metric cards and calorie summaries share the panel silhouette; macro cells use weekday-sized corners and compact internal padding. The workout action shares panel corners and has a flexible 112px minimum height. Its local image and shade clip independently of the interactive wrapper. Preserve continuous curves where React Native supports them.

## Components

### Buttons, fields and date controls

Shared buttons are compact and centered, with a 48px minimum height/width. Outlined buttons use the theme edge; quiet buttons omit the resting fill/border. Selected and secondary hover states use the theme soft treatment. Disabled states retain explicit accessibility state and existing opacity. Web focus uses a visible 2px accent outline with the existing offsets. Fields retain visible labels, a 50px minimum height, theme-aware border and text, error association, focus treatment and recoverable errors. Do not infer native screen-reader acceptance from these implementation details.

Date chips and selected weekday/calendar cells use maroon with white text. Keep full spoken dates, selected/disabled states, month/year navigation and future-date disabling. Compact presentation must retain the full calendar route to historical dates.

### Cards and exercise groups

Ordinary cards and long lists use divider-led alignment. Inset exercise groups use the neutral panel treatment with 18px padding and 20px corners. Keep all set entry, editing, retry and draft behavior intact. Summary styling never changes data persistence or save semantics.

### Overview metrics and visual summaries

Each neutral overview row contains its semantic icon/label, large value, baseline unit, goal caption and disclosure. A valid goal may have a redundant 64px ring; steps use the actual existing interval array when supplied. `IntervalBars` validates at most 48 finite, nonnegative samples and never synthesizes history. Its 108px by 54px strip is decorative because the parent owns the spoken summary. Rings clamp fill at 100% while text retains the actual above-target amount. Missing readings and absent goals stay explicit rather than becoming zero or invented targets.

### Calories and nutrition

Home uses a summary-only calorie ring when editing controls are absent and the layout permits it. Nutrition keeps its value/Details baseline with a goal bar and Edit Target/Set Target controls; essential editing controls never compete with a decorative ring. Ring eligibility is specifically `!stackMacros && !onOpen && !onSaveMacros`. Below the compact threshold, the summary also uses a bar. Keep Calories Consumed, calculated-macro disclosure, goal/remaining text and expandable source details. Nutrient selection shows remaining grams, above-target grams or absent data/target honestly. Daily macros remain supporting health metrics; meal timelines, meal chat and food generation stay out of scope.

### Navigation and progress

The mobile dock has a neutral shell and rounded selected items. Overview, Activity, Nutrition and Workouts retain their destinations and selected state; desktop uses the existing rail. Training Journal keeps History/Trends/Routines, compact summary figures and 48px tab controls. Activity detail bars use a 136px plotting area; weekly trend tracks are 12px high. Preserve textual dates, units, summaries and empty/error states alongside charts.

### Verification boundary

The [current evidence record](docs/REFERENCE-UI-2026-11-13.md) owns exact checks and captures. Reported current validation includes 22 implementation checks and web/iOS/Android exports; Chrome on Windows was inspected at 320px/390px in both themes and 1440px in both themes. An isolated workout was created with 8 reps at 135lb, saved, finished and reloaded, then its historical set edited to 9 reps. These are browser and automated results. Native runtime, VoiceOver, largest Dynamic Type and actual device Reduce Motion acceptance remain pending; this Windows host has no accessible iOS Simulator. No schema, authentication or data-model change belongs to this refinement.

## Do's and Don'ts

### Do:
- **Do** preserve maroon fills, DM Sans and centered page/section headings.
- **Do** use neutral metric panels with semantic accents, explicit units and honest source details.
- **Do** let labels, values and actions wrap before retaining a decorative ring or interval strip.
- **Do** keep manual logging, drafts, editing, error recovery and saved data intact.
- **Do** compare rendered light/dark screens against the supplied references and record the actual platform tested.

### Don't:
- **Don't** restore the superseded Home welcome wash or category-filled metric cards from the historical notes.
- **Don't** move Nutrition editing controls into the Home calorie summary.
- **Don't** invent goals, readings, interval history, integration status or muscle-growth claims.
- **Don't** replace the established typography or palette, fabricate shadow/tonal scales, or copy reference branding.
- **Don't** treat web checks, exports or computed contrast as native accessibility or release approval.

# Historical design notes — preserved verbatim

Everything after this marker is historical context. Its entire original text is retained by the user's merge decision. Earlier font choices, wash/tint directions, metric arrangements, labels and dimensions are superseded by the current canonical system above wherever they conflict. Historical pending/pass statements describe their own recorded checks and must not be read as the latest acceptance state.

---

# HypertrophyIQ interface system

User direction: one cohesive, compact interface, dark red identity, white and black canvases. This records decisions, not native verification.

Latest Home/Activity follow-up: calorie Details and Edit Target/Set Target appear only on Nutrition; Home keeps summary/progress and source disclosure. Activity rows use 16px gaps and individual card cascade. A decorative sunrise (05:00–11:59), sun (12:00–16:59) or crescent (17:00–04:59) sits right of the greeting, with theme-aware gold/blue colors and no assistive focus. Scroll translation is bounded to 8px. See [evidence and pending acceptance](docs/HOME-ACTIVITY-POLISH-2026-11-13.md); this supersedes earlier Home action placement and motion magnitude below.

November 13 brand-fill follow-up: HI mark, primary Add Entry/Add controls, selected weekday/date tile, tracking-date chip and selected calendar-popup cell use the shared #800000 maroon in both themes, with white foreground text/icons. Primary button/Add fills no longer switch to plum on hover/press. Theme-aware focus rings remain distinct for visibility. This does not remap all dark-theme text links to low-contrast maroon.

Latest dashboard refinement, November 13: the supplied softly layered finance reference informs a warm maroon/mauve welcome wash, subtle metric borders and continuous spacing, while retaining this app's health/workout identity. Keep 16px spacing between the workout action and dashboard sections, matching 30px header lines and 10px separator padding for Activity Summary and Calories Consumed. The latter replaces Total calories; Energy Burned replaces Active energy/Active calories in visible metric labels. Put Details/Edit in the same baseline row as the calorie value and kcal unit. Stretch desktop columns and anchor both About These Readings controls to the bottom; place Training Log below the complete dashboard row. This supersedes earlier names/layout notes below. See [implementation and exact visual/motion evidence](docs/DASHBOARD-CASCADE-2026-11-13.md).

Authored multiword field, action and section labels use title capitalization. Preserve units, acronyms, stored exercise/routine/profile values and ordinary explanatory sentences. Scroll cascade is driven directly by viewport position, reversible in either direction, bounded to 8px translation, fully opaque and static with Reduce Motion. It never hides content or animates form height. There is no new per-page timed entrance sequence.

Latest typography/layout refinement, November 13: DM Sans supersedes the earlier Inter direction at the user's request. Page and section headings are centered. Remove the redundant Daily activity and Daily macros headings. Total calories has a centered 22px label and 44px value; Training Journal uses title capitalization. Its summary figures are 32px with 12px labels and 12px vertical padding. The History/Trends/Routines strip has 13px labels and reduced padding while retaining 48px button targets. See [scope and actual acceptance evidence](docs/TYPOGRAPHY-2026-11-13.md).

November 12 reference-led refinement: [Mobile UI board](https://www.pinterest.com/nahorgs/mobile-ui/), all 24 pins reviewed. The user authorized a font change; Inter now replaces the earlier Manrope direction. Use compact capsule dates, soft semantic activity panels, neutral inset exercise/macro groups, one strong maroon workout action and consistent rounded controls. Retain divider-led settings and lists. See [the audit, evidence and future workflow suggestions](docs/UI-REFINEMENT-2026-11-12.md). Current rendered and native acceptance remain pending.

Use locally bundled DM Sans Regular, SemiBold and Bold from @expo-google-fonts/dm-sans throughout custom app text. Register only the three used TTF files through expo-font; retain offline loading and system fallback while fonts load. No serif display face. Page headings are 28px, section headings 18px, supporting copy 13px and input text 16px. Use tabular figures, scalable text and wrapping. Main content has 16px horizontal gutters and 16px section gaps, with tighter 8-12px spacing inside related groups; controls retain 44–48px minimum targets. Use dividers and alignment for long-form settings and lists; use soft 12-16px inset surfaces for tappable metrics and exercise groups.

`apps/mobile/src/ui.tsx` owns theme values. Canvas and card are #FFFFFF in light mode and #000000 in dark mode. Gray serves secondary text, separators and unfilled tracks. Maroon #800000 anchors the brand and primary actions; dark-mode interactive text uses #FF8A9B for legibility. Movement, energy, training, protein, carbohydrate and fat have named roles with separate light/dark values. Success, warning and error are separate roles. Labels, units and accessible descriptions accompany color. All 11 named text/icon roles were calculated above 4.5:1 against their canvas; full accessibility testing remains separate.

The local MyFitnessPal iOS 36 reference informs totals and goals. [Apple Fitness summary](https://support.apple.com/en-euro/guide/iphone/iph4c34a8a95/ios) informs activity drill-down and hierarchy. [MyFitnessPal nutrient dashboard](https://support.myfitnesspal.com/hc/en-us/articles/360032272532-Customize-your-Nutrient-Dashboard-with-MyFitnessPal-Premium) informs grouped macros. Preserve our identity and keep withdrawn meal features out of scope. Training duration does not stand in for Apple's Exercise ring or Stand hours.

Goal bars clamp visual fill at 100%; amounts and above-target detail remain accurate. Missing readings remain unknown; no target means no invented target. Nutrient selection reveals remaining grams or the amount above target. Example provenance lives in expandable “About these readings” text without repetitive sample badges.

The overview greets the user by time of day and saved name. Rohan is the starter name; other fields begin blank. Profile is available from the header initial and Settings. Its versioned local record is separate from workouts, goals, macros and appearance. It is not a remote account or recommendation engine. Explain local storage and collect no credentials.

## Overview and profile refinements

Center the full-width time-based greeting and calendar selection. End the greeting with an exclamation. The featured steps value is 42px; Log workout is 19px bold and Activity summary is 21px bold. Profile height offers cm and ft/in; weight offers kg and lb. Store canonical cm/kg values and persist display units without conversion on unit switches. Birth dates display DD-MM-YYYY with ISO storage. iOS uses native SwiftUI wheel controls; web provides scrollable selection lists. Cancel must keep the original value, and Done without changing a measurement must preserve its precision.

Latest metric refinement: group greeting/date/week navigation tightly; calendar label 16px, workout action 22px bold, activity heading 23px bold and steps figure 38px. Use a bicep for protein, golden-brown bread for carbohydrates and green avocado for fat; active energy is orange and training duration cobalt blue. Both macro modules show total calories calculated from complete macro grams at 4/4/9, with missing totals explicitly unavailable.

Activity summary layout: full-width Active energy, then equal-width Steps and Training time. All three metrics use the same numeric/icon scale. Activity summary uses the shared prominent heading style (23px DM Sans Bold). The macro section begins with the enlarged Total calories summary.

Steps includes a compact distance-traveled line in Overview and Activity, with the same value repeated in step details. Settings → Distance units offers Miles (mi) and Kilometers (km), independent of workout weight units. Keep canonical meters intact and convert only for display; missing distance is unrecorded, never inferred from steps. Current distance is illustrative with the existing source disclosure. Include distance and fully spoken units in the Steps control's accessible name.

Activity's metric section does not repeat a Daily activity heading below its page title. Steps and Active calories share plain semantic icons, 30px DM Sans SemiBold figures, separated baseline units and a flexible value area that aligns their progress tracks and goal captions despite the extra distance line. Training time has the same progress treatment, full width below the pair in Activity and alongside Steps in Overview. Its minutes target is editable under Activity → Edit goals. Unknown targets show an empty track and No daily goal set; existing saved goals do not acquire a default target. The source-disclosed preview target is illustrative.

November 13 photo/tint refinement: the Overview Log workout / Resume workout action has a 128px minimum height and a locally bundled decorative gym photograph at 70% opacity over the existing maroon/plum surface, with a 25% black shade for white-text contrast. This supersedes the initial 38% photo opacity at the user's request. The image is clipped independently so the action's focus outline remains outside the card. Its height can grow with larger text. Daily activity uses the same movementSoft, energySoft and trainingSoft category surfaces as Activity summary in both themes. Keep the tints during hover/press, using the semantic border for feedback rather than fading the metric text. Active calories/Active energy use the flame symbol; macro-derived Total calories uses a lightning bolt. Rendered and native acceptance remain separate from computed contrast checks and platform exports.
