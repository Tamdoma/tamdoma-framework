# Fork notes brief: split (slot B)

Slot B, chart `satellite-frozen-content-repair`. Work alone; do not read `forks/` or other `slots/` files except those named here. Reading rule: process text by named section with bounded output, content you hold read at most once; code under discussion may be read in full.

## Intake

`/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-frozen-content-repair/INTAKE.md`.

## Question

Q1. How are #362, #368 and #369 handed off (one leaf each as standalone issues, an epic, or merged leaves), and is there any actual dependency between them? Only an actual dependency (one leaf consumes another's output) orders work, never file overlap.

### Carries (locks)

- #368: `verify-network.ts` calls the shared `findBodyH1s` (`.claude/shared/satellite-markdown/body-h1.ts`) and maps `body_h1` to the existing paragraph repair; the renderer halt text in `site-dist.ts` names that route.
- #369: `photo-gate.ts` `keep` refuses when an inline-placed page's body hash differs from the recorded `_content_hashes`, naming the pages and the `done --placements` route. No fuzzy remap, no hash refresh into false evidence.
- #362 (taken this chart): a dedicated opener writes a pre-deploy update cycle (entry per never-deployed site, typed baseline `deployed | none`, candidates from the eligibility intersection, append on repeat), reusing the existing choice → swap repair → finalize loop entered at `--at content-review`; a binding criterion proves a one-page swap in real order reaches `applied`.
- Note: #362's swap rewrites body links, so #369's `keep` refusal will also fire on swapped pages holding inline photos.

## Return

Blind notes with five parts (pick with reason and cost; rejected options; evidence with tier/source/date; pitfalls with what removes each; questions the fork does not ask) to exactly `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-frozen-content-repair/slots/split-B.md`. Keep it short.
