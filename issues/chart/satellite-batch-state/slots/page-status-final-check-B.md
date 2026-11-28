# Final-shape check B: page-status (round of 2026-11-24)

Two problems. The other [corr] parts (pick C2, K4, K5, C1) say what they must and match the code. Paths are under `.claude/`.

## P1. K2 [corr C3] does not say where the field predicate lives

- The marker and the non-page type list are constants in `skills/_shared/libraries/page-evidence.ts`. That module compiles the evidence schema with Ajv at load.
- `skills/_shared/scripts/unit-outcomes.ts` loads it lazily on purpose: a type-only import at the top, a `require` in `evaluateUnits` only when the skill is `write-satellite-batch`, and a `require` in `domainCheck` only when page evidence is passed.
- `revisionsMatch` runs for every record on every `readOutcomes` call in every lane. If the predicate is exported from `page-evidence.ts`, `revisionsMatch` must load that module on every store read.
- Evidence: better-than-training, repo code and a measured run, 2026-11-24. Loading the module alone takes about 70 ms (empty `bun -e` 3 ms, `unit-outcomes.ts` alone 93 ms) and prints two lines to stderr: `unknown format "date" ignored in schema at path "#/$defs/claim_binding/properties/observed_at"`.
- Consequence if built there: every `batch-lane.ts sync`, `create`, `advance-phase.ts` close and completion hook in the website, landing and pitch lanes pays the load and writes those two lines to stderr. A missing or broken evidence schema file would also make every lane's store read throw.
- Correction: K2 adds "the field predicate is exported from a module with no load-time work. `page-evidence.ts` imports it, and `revisionsMatch` loads `page-evidence.ts` only after the predicate matched."

## P2. K7 [corr B D3, C2] "body edited, then real `assemble-page.ts`" refuses as written

- `skills/write-satellite-content/scripts/assemble-page.ts` compares the draft's `anchor_judgments_body_sha256` with the hash of the new final body and adds the finding `anchor_judgment_body_mismatch` when they differ. Findings stop the run before the page and evidence are written.
- The draft and the final evidence are the same file, `<site>/04-content/evidence/<slug>.json` (the layout comment at the top of the script). After the first assembly that file holds the hash of the old body.
- So a body edit followed by assembly fails unless the evidence draft is updated first. The review lane does this: `write-review-copy/subroutines/lanes/satellite.md` says to edit the body, update the evidence draft, then assemble.
- Evidence: better-than-training, repo code, 2026-11-24. `assemble-page.ts` (the anchor-judgment comparison and the layout comment).
- Consequence if built as written: the test's rewrite step exits with a finding, or the implementer swaps the real assembly for a hand-built pair and the criterion loses its producer side.
- Correction: K7 reads "two rewritten (body edited, evidence draft's `anchor_judgments_body_sha256` set to the new body hash, then real `assemble-page.ts`)". If the fixture bodies carry disclaimer sentences, `disclaimer_body_sha256` needs the same update.
