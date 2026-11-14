# Faded workout photo and Daily activity tints

Audit optimization follow-up: the app now loads a local quality-88 JPEG derivative of the same generated photo, retaining 2172 × 724 dimensions and existing opacity/shade treatment. Delivery bytes fall from 1,824,605 to 156,720; the PNG is preserved as its source. See [remediation and verification limits](audits/2026-11-13/REMEDIATION.md) and [calculated asset evidence](audits/2026-11-13/photo-optimization.json). Older PNG delivery checks below describe the earlier snapshot.

November 13, 2026. The user requested a workout photo where Log workout appears, allowing a larger card, and low-opacity color backgrounds on Daily activity tiles. The user clarified that the photo should look faded.

The Overview workout action now has a 128px minimum height, up from 68px, and a locally bundled workout photograph at 70% opacity over its existing maroon/plum background. The user's follow-up request for more opacity supersedes the initial 38% setting. A 25% black shade over the photograph protects white-text contrast while retaining more image detail and less maroon wash. Text and icons remain opaque. Log workout and Resume workout keep the same handlers and disabled/error behavior. The card grows with content rather than imposing a fixed height. The photo is decorative, noninteractive and excluded from assistive navigation; an explicit accessible name remains on the action. Image clipping stays inside the button, preserving its outer focus outline. If the image cannot render, the underlying action color and label remain.

After the user reported the photo was not visible, inspection of React Native Web's Image implementation showed that it inserts the source's intrinsic width/height before the supplied style. Absolute edges alone leave those dimensions in place, allowing the wrapper to crop the large image's dark edge. The image explicitly uses 100% width and height with cover sizing so the photograph fits the card. Visual confirmation of the latest opacity remains pending.

Daily activity now uses the existing movementSoft (rose), energySoft (orange) and trainingSoft (blue) surfaces for Steps, Active calories and Training time. These match the Overview category tints in both themes. Hover/pressed/expanded states retain the tint and use the semantic border; text is not faded. Existing data, goal bars, source disclosure, selected-date behavior and detail expansion are unchanged.

The follow-up also distinguishes calorie symbols: activity-derived Active calories/Active energy retains the flame; macro-derived Total calories uses a lightning bolt (`bolt` on iOS and Android). Shared NutritionPanel use makes this consistent in Overview and Nutrition. Visible and accessible metric names, values and calculations remain unchanged. The existing Icon wrapper keeps these symbols decorative.

## Verification and limits

- The final active pipeline result is [local-validation.json](local-validation.json): all 21 implementation checks, the live advisory check and web/iOS/Android exports pass after the explicit photo sizing fix. These are Windows local tests and bundles, not installed-device results.
- [Photo delivery verification](workout-photo-delivery.json) confirms both the actual development-bundle asset URI and built-preview asset serve the exact bundled PNG bytes with HTTP 200. The [17 preview route/script checks](preview-validation.json) also pass after export completed. The static preview briefly returned 404 while its export directory was being replaced; the post-build check passed. HTTP delivery does not establish image layout or visual acceptance.
- [Computed contrast checks](workout-photo-contrast.json) pass 26 pairs/bounds: text, icons and focus accents on both theme tints, plus white 22px bold workout text/icons against the brightest possible image pixel at the configured opacity in default and pressed states. These calculations do not prove focus visibility, reflow or assistive-technology conformance.
- The first TypeScript run caught a removed React Native StyleSheet property. The photo's clipping container now uses explicit absolute edges, and the final validation rerun covers that fix.
- No storage schema, write path, account/provider, permission or dependency change was introduced. No user records or preferences were reset. Existing disposable-store checks cover persistence; no new user-data mutation was performed for this visual refinement.
- Browser access was unavailable, and native Chrome control stopped because it could not confirm the current browser URL. No rendered screenshot, 320px/large-text/both-theme/reduced-motion/keyboard check, browser accessibility scan or native runtime result is claimed. Release approval remains false.

## Asset provenance

Asset: [workout-background.png](../apps/mobile/assets/images/workout-background.png), 2172 × 724 pixels, 1,824,605 bytes. Created with the built-in image generation tool, then copied into app assets. It is a generated editorial image, not a user workout photograph or evidence of measured activity. No stock-image service or remote runtime image host is used.

Final generation prompt:

> Create a photorealistic-natural editorial workout photograph used as a faded background in a small horizontal 'Log workout' card in a premium fitness app. Wide landscape composition approximately 3:1. Close-up of an adult athlete's hands gripping a black dumbbell beside a weight bench, with realistic anatomy and textured dark gym equipment. Athlete and recognizable dumbbell occupy the right half; the left half has calm darker softly defocused gym space for white interface text. Cropped torso and hands only, no face. Muted monochrome charcoal with very restrained warm burgundy undertones, soft natural side lighting, low contrast, understated and authentic, no dramatic bodybuilding pose. No text, lettering, logos, brand marks, watermarks, borders, or UI. This is just the photographic asset, not a mockup.

Recovery is limited to reverting the two UI source changes and removing the unused decorative asset; data recovery or schema rollback is not required. The SDK 58 upgrade and its dependency backup are separate from this refinement.
