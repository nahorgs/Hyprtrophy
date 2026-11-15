# HypertrophyIQ
<!-- impeccable:product-schema 1 -->

## Platform
ios

iPhone is the primary experience; retain the existing responsive web preview and shared platform support.

## Stack
Existing Expo / React Native app in apps/mobile. Preserve the stack unless a concrete capability warrants a separately evaluated native implementation.

## Purpose and workflows
Primary focus: health metrics, workout metrics, fast workout logging, and tracking growth over time. Include editable workout history, daily steps with distance traveled, active calories labeled Energy Burned, workout duration and user-defined goals. Calories Consumed is calculated from complete daily macro totals and has an optional user-defined calorie target. Settings provides a saved miles/kilometers distance preference. Full calendar access supports historical entries. Offline persistence matters. Existing daily macro totals are supporting health metrics, not a meal diary.

## Confirmed direction

November 14 first-release decisions: accounts are required in version one, and daily activity/macro readings must be real or manually recorded. The former illustrative Apple Health/MyFitnessPal values and example goals are removed from runtime display. Account creation must write and read an owner-scoped database record before sign-in is considered complete; local workout/profile data is not silently uploaded. Actual provider setup, database deployment, deletion, Apple revocation and iPhone tests remain release gates.

November 13 glass-reference follow-up supersedes the earlier flat white/black treatment: use the supplied frosted dashboards, a soft gray light canvas and smoky dark canvas, one DM Sans family and maroon actions. Reserve future-logo space, keep the wider quiet date control close to the greeting, center the rolling week on the selected day, place Log/Resume Workout above metrics, use circular activity/nutrition progress, make Home Calories Consumed open Nutrition for that date, and keep tab motion brief with a static Reduce Motion path. These are implemented directions; final runtime/rendered acceptance is pending in docs/GLASS-UI-2026-11-13.md. The older appearance notes below are historical where they conflict.
Minimalist, premium, carefully crafted interfaces; maroon #800000 identity with conventional predominantly white/light and black/dark themes. Accessible interactions and readable data take priority over decorative effects.

## Product priorities

Latest refinements: exactly white and black canvases, one DM Sans type family, compact spacing and a time-based greeting. Center page and section headings, avoid redundant Daily activity/Daily macros headings, and emphasize Calories Consumed. Activity patterns reference Apple Health/Fitness; macro totals and goals reference MyFitnessPal. Include an editable local profile initially named Rohan, with optional personal and training details. See DESIGN.md for implemented decisions.
1. Clear daily health and activity overview with progress toward personal goals.
2. Fast workout entry, exercise lookup with manual fallback, sets, reps and weight, and reliable editing of previous sessions.
3. Useful progress history: strength, training volume, consistency and changes over time, grounded in actual logged data.
4. Fluid, accessible navigation between summary metrics, session details and historical trends.

The user explicitly withdrew the meal-focused expansion. Meal timelines, meal chat, food imagery and meal image generation are outside the product direction.

## Constraints
The earlier illustrative-reading policy is superseded: unsaved dates show no activity or macro values, and goals appear only when saved. Preserve manual entry and editing. Real provider imports require separate implementation, consent and verification before use. Distinguish measured values from calculated trends; do not infer muscle growth from lifted weight alone.

## Validation and release
See docs/PIPELINE-STATUS.md. The user reports an iPhone 17 Pro Max with iOS 26.6.2; this is not independently verified. Apple Developer, App Store Connect and Expo accounts are not yet available. Native runtime validation and signing remain separate release gates.
