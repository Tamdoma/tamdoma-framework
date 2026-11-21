# Dead legacy skill folders

## Question

Q1: Should the updater or the release remove or list skill folders a pre-release framework shipped and the release dropped (#783 folder half, #780 "the retired legacy skill stops being invocable")?

- O1 no updater or release change: exact-tuple removal stays the only removal; deleting a dead folder is the consumer owner's step.
- O2 ship a retired-name list and remove or preview by name.
- O3 updater preview line for every unowned skill folder.

### Carries

- Lock Q37 (issues/closed/update-ownership/file-ownership/design.md, Markerless rules); #255 retired rule and issues/closed/framework-update-clean/retired-file-removal/design.md (no maintained list); signpost 6a.

## Findings

slots/map-merged.md M5, M6, M8 and Fork 3; slots/map-rebuttal-B.md R4, R6; slots/map-rebuttal-D.md attention point 3.

- 2 of the 23 folders have a SKILL.md path in genesis b8026b2b44 and are kept as `unresolved-retired` (consumer blob differs); 21 never shipped on the release chain and produce no line. 18 of 21 names appear nowhere in main history (D). Across legacy consumers 125 folder names lack `argument-kind` (D).
- Deleting a whole `admin-fetchmerge/` folder also deletes the still-shipped `scripts/run-root-artifact-merge.ts` forward (B R6).

## Taken

A's pick under full autopilot, 2026-11-21, not operator words: O1 (A,B,D).

- Reason: a name list drifts and can delete or flag a consumer's own skill; no trusted record names the 21 folders (needs row N7: none exists); Q37 and the retired-file-removal design keep non-matching blobs.
- Not delivered, said in the #783 completion: the dead folders stay on disk and stay listed by the host as slash entries; after forks/registry-warning.md lands they are silent everywhere, since the scan WARN was the only output naming them. A leftover listing or owner delete step exists only if the operator takes forks/crossover-route.md 1b.
- Rejected: O2 (drift, wrong deletes), O3 (cannot tell dead from custom; removes nothing).
- Standing dissent: none.

Correction 2026-11-21, A (slots/leaf-review-B.md F2): "silent everywhere" is wrong. After forks/registry-warning.md lands, the folders no longer appear on unrelated dispatches or resolver runs; a dispatch of one is still refused by name (`handoff-schema.ts`), `skill-registry.ts selftest` still names them on request, and `framework:update --check` still previews the two historically shipped entry paths as `unresolved-retired`. The folders and the host's slash entries stay in place.
