# HypertrophyIQ

Local-first Expo fitness app: workout logging, activity and macro goals, progress history and an editable profile. HypertrophyIQ is a working repository name and can be renamed independently of the application identity.

## Start

Use Node 24. From `apps/mobile`, run `npm ci`, then `npm run live:app`. In another terminal run `npm run live:viewer` and open http://127.0.0.1:8101/. On Windows, after installing dependencies, double-click `Launch HypertrophyIQ.cmd` to start both services and open the viewer.

## Documentation

- PRODUCT.md and DESIGN.md: product and interface direction.
- docs/plans/: complete iPhone and RAG Markdown specifications, including earlier references.
- docs/PIPELINE-STATUS.md: verification and release gates.
- docs/SECURITY-ACCESSIBILITY.md: implementation requirements.
- apps/mobile/README.md and research/README.md: development and evidence-prototype instructions.

## Status

This is a development snapshot, not a release. Daily readings come from manual records; live health and nutrition imports are not connected. Version-one accounts are required but remain disabled until the real backend, deletion and device gates pass. The research corpus is synthetic. Native-device, signing, accessibility and independent review gates remain open. See docs/PIPELINE-STATUS.md and timestamped validation reports for current results and pending checks; an earlier passing report does not validate later edits. Installed dependencies and generated bundles are excluded, while the lockfile and audit evidence are retained.

No live account credentials or personal workout/profile records belong in Git. See UPLOAD-REVIEW.md for exclusions.
