# HypertrophyIQ
<!-- impeccable:product-schema 1 -->

## Platform
ios. iPhone is the primary experience; retain the existing responsive web preview and shared platform support.

## Stack
Existing Expo / React Native app in apps/mobile. Preserve the stack unless a concrete capability warrants a separately evaluated native implementation.

## Purpose and workflows
Primary focus: health metrics, workout metrics, fast workout logging, and tracking growth over time. Include editable workout history, daily steps with distance traveled, active calories, workout duration and user-defined goals. Settings provides a saved miles/kilometers distance preference. Full calendar access supports historical entries. Offline persistence matters. Existing daily macro totals are supporting health metrics, not a meal diary.

## Confirmed direction
Minimalist, premium, carefully crafted interfaces; maroon #800000 identity with conventional predominantly white/light and black/dark themes. Accessible interactions and readable data take priority over decorative effects.

## Product priorities

Latest refinements: exactly white and black canvases, one Manrope type family, compact spacing and a time-based greeting. Activity patterns reference Apple Health/Fitness; macro totals and goals reference MyFitnessPal. Include an editable local profile initially named Rohan, with optional personal and training details. See DESIGN.md for implemented decisions.
1. Clear daily health and activity overview with progress toward personal goals.
2. Fast workout entry, exercise lookup with manual fallback, sets, reps and weight, and reliable editing of previous sessions.
3. Useful progress history: strength, training volume, consistency and changes over time, grounded in actual logged data.
4. Fluid, accessible navigation between summary metrics, session details and historical trends.

The user explicitly withdrew the meal-focused expansion. Meal timelines, meal chat, food imagery and meal image generation are outside the product direction.

## Constraints
Apple Health and MyFitnessPal examples remain explicitly identified as illustrative readings in expandable source details until real integrations exist. Repeated sample badges are removed at the user's request. Preserve manual entry and editing. Distinguish measured values from calculated trends; do not infer muscle growth from lifted weight alone.

## Validation and release
See docs/PIPELINE-STATUS.md. The user reports an iPhone 17 Pro Max with iOS 26.6.2; this is not independently verified. Apple Developer, App Store Connect and Expo accounts are not yet available. Native runtime validation and signing remain separate release gates.
