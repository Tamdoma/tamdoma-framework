# Merged map: update-dropped-paths (#1065)

Skipped batch (one consultant return, no relabelling): B t69q, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-14T18-29-56-234Z_a23dedbe-47a2-4d45-a812-9ccf61d9890f.jsonl, 2026-12-14T18:42:40Z. Points tagged A (door note slots/map-A.md) and B (slots/map-B.md).

## Cause

- [A,B] planUpdate's retired loop (run-factory-update.ts:488-505) skips HEAD paths absent from shipped history (:494) and keeps them silently; previously shipped paths with other blobs go to unresolved-retired. Shared by marker and markerless runs, and by reruns after stamping (B: :1240-1243, :1320-1342).
- [A,B] The silent keep is intended for consumer-authored files (#255; fixtures retired-unresolved, retired-consumer-preview, markerless-consumer-authored). Those fixtures use paths outside RELEASE_DROPS (shared/*.md, consumer-only/note.md), so a drop-list rule does not change them.
- [B] Measured: the reported pair e47a8577eb -> f8ffd00413 plans 10 unresolved and 37 silent leftovers, all under literal drops. Removing only the 37 silent ones still leaves 5 diagnostics from the 10 unresolved (manual-phase-close.test.ts, run-satellite-live-replay.ts). Removing all 47 leaves 0. So the outcome needs both classes handled for drop-list paths.
- [B] One plan drives --check and apply: a planned `remove` already enters dirty and clash checks, prints under --check and runs through the existing checkout and commit (:1122-1148, :1172-1219, :1277-1296). No second removal loop.
- [A] RELEASE_DROPS (release-build.ts:24) is the single definition; it mixes framework dev paths with consumer dirs (`learnings`, unprotected; `issues`, reserved at :18) and the glob `**/*.test.*`.

## Options

- O1 [A] Remove HEAD paths under RELEASE_DROPS literals (excluding consumer dirs and the glob) whether never shipped or shipped with another blob, after --check shows them. Cost: an exclusion for consumer dirs inside the drop list.
- O2 [A] Split a named dev-only list out of RELEASE_DROPS that release-build and the updater both read. Cost: one more exported constant; removes drift between two readings.
- O3 [B] Publication attests exact dropped file identities in release metadata; the updater removes only exact matches. Cost: release metadata volume and churn, a second provenance store, disclosure of excluded names.
- O4 [B] Subtree identity attestation. Cost: one extra file invalidates a subtree.
- O5 [B] Stop loudly with the affected paths when no safe proof exists. Cost: the clean-install outcome stays unmet.
- O6 [A] Glob test leftovers (43 main `*.test.*` outside literal drops): leave, or list as unresolved; never remove by name.

## Pitfalls

- [A,B] Deleting `learnings/` or consumer tests by drop name: exclude consumer dirs and the glob.
- [B] Treating stripped hashes as shipped tuples would authorize overlaps at :456 and fail cat-file at :1090-1114: keep drop removal separate from the shipped set.
- [B] A direct import of release-build.ts from the updater pulls consumer-exclusions.ts from outside the handed-over scripts directory (:29, :864-903, release-build.ts:14); release-runner fixture checks isolated execution.
- [A,B] Proof: fixture harness (fixture-harness.ts:335-379) with one new fixture; no restored heavy tests (756891afe2 removed them).

## A's current leaning

O2 with O1's scope: a dev-only list owned once, every HEAD path under it removed after --check shows it, consumer dirs and the glob outside it. Ground against O3: getting-started.md:96 says framework paths are never edited in a consumer, and lock 3a takes the drop list as the definition of dev-only; O3 adds a second provenance store for a case the docs rule out. O5 rejected by lock 2a unless the cause cannot be removed small.

## Not carried

- O3 [B]: extra moving part (release metadata) for consumer edits under framework dev paths, which getting-started.md:96 rules out; lock 3a.
- O4 [B]: same ground as O3, plus partial-cleanup fragility.
- O5 [B]: lock 2a; the cause is removable in a small change.
- B's Q2 O4/O5 proof lifetime: moot under a name rule that applies on every run.
- A's tsconfig include removal: not needed for the outcome.

## Open questions

- How the updater reads the dev-only list without importing outside its handed-over scripts directory.
- Whether `.claude/hooks/tests/fixtures` and other fixture/recording dirs in CONSUMER_EXCLUDED_DIRS count as dev-only (A: yes, framework-authored).

## Positions differ

- Authority to remove: name under the drop list (A, lock 3a) vs exact attested identity (B).

## Rebuttal: map-rebuttal (2026-12-14T18:44:03Z)

Skipped batch: B t69q, same session as above. Return slots/map-rebuttal-B.md.

- Leaning (name authority): B defends identity over name. Outcome: carried in part. The removal set becomes paths reserved in full for the framework, consumer additions included, which is B's own stated withdrawal condition. getting-started.md:96 rules out edits, not new siblings, so the reservation must be stated to consumers. O3 stays as an option in fork removal-set.
- O1 ambiguous roots (fix-A-report.md R:38, integrations/tests R:78, release workflow R:27, recording dirs X:9-19): carried. Each root needs an exclusivity ground before it joins the reserved set.
- O1 rerun bypass (U:477-484 vs U:488-501): carried as moot under full reservation: a reserved path is removed regardless of bytes on every run, which the reservation states.
- O2 placement: carried. A self-contained constant beside U, consumed by R, so U never imports R or X (U:29, U:864-903; release-strip.fixtures.ts:154-155 must stage it).
- C4 correction (glob appended only on default publication, R:273-278): carried.
- O6: carried. Exact shipped glob matches are already removed via shipped identity; glob-only names stay untouched.
- Lifetime: carried as a cost in fork removal-set: adding a root to the reserved set later reserves it retroactively in every consumer.
- P2: carried. Extend retired-leftover.fixtures.ts or markerless-pre-adoption-untouched.fixtures.ts, no new fixture file.
- C1, C2 fixtures, C3, O4, O5, TS includes, P1: no disagreement.
