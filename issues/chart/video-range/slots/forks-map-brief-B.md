# Slot B: blind fork map, video-range (autopilot)

Map independently. Do not read `forks-map-A.md` until A merges.

Intake: `issues/chart/video-range/INTAKE.md` (#266). Open fork: `forks/media-delivery.md`. Fog: whether Workers static assets answer Range with no Worker in front. Locks and related in the fork's Carries. Cross-chart rules: `issues/chart/framework-update-clean/slots/sysmap-merged.md`. Repo at origin/main 481c0bf0f.

Systems lens: what sensor should have caught 200-instead-of-206 before a client saw it (deploy verify, go-live checks)? Is the target "every media file answers Range" right, or only media types a browser seeks?

Questions:
1. Fog: can it be settled read-only, with a public anonymous Range GET against an already-live review-off (assets-only, no Worker) site of ours? Name candidate sites from the repo or fleet records if you find any. Do not run any request yourself.
2. If native assets honor Range: is the fix only in the review wrapper (`dev-cf-workers-deploy/kit/lens-review-worker.mjs:30-33`)? Smallest correct change, and does the wrapper's ASSETS.fetch drop Range or does the binding ignore it?
3. If native assets ignore Range: media origin (R2) vs narrow Worker after go-live reusing form-uploads' capability. Cost, moving parts, what breaks later.
4. Sensor: which existing verify step should gain a Range check (cite file:line), so a regression fails before handoff?
5. Leaf split, proofs needed, grants needed.

Cite path:line for every claim. Read-only. Write to `issues/chart/video-range/slots/forks-map-B.md`. Do not edit repo files. No `.env*` (use `--exclude='.env*'`), skip `.spec/orchestrator`.
