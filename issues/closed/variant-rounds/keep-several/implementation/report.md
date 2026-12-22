# Implementation report: keep-several

## Base and head

- Base (`AKROGON_BASE` from `akrogon config`): `fa2290bd4a02fa314c0579711e16bad0a8f5811d`
- Refresh: fetched `origin` before the first step and again before the final verify. `origin/main` was 0 commits ahead of the leaf branch both times, so no rebase moved the branch and the base is unchanged. No refresh moved the branch; prior head at pass start was `ceff36b281` (the planning test commit), new head is below.
- Committed head: `1273ca03f5ddd1a007b607408efa6a96dfa56053`
  - `7e4acec9cf` feat(keep-several): keep several planned variants and publish the live set without a pick
  - `1273ca03f5` test(keep-several): record the test census reason for the kept steps
  - before them: `ceff36b281` test(keep-several): add several-keep and fresh-entry steps, red before implementation (planning seat)

## Gap decisions applied

- D1: applied `issues/chart/variant-rounds/slots/charting-diff.patch` minus its `resolve.ts` and `verify-refine-fixtures.ts` parts (six code files, clean apply).
- D2: a refused several-select names the resolved absolute path.
- D3: the kept-round steps page is `.claude/workflow/protocols/kept-variants-round.md`.
- D4: criterion 5 text scope is the connector skill (excluding tests, fixtures and recordings), `variant-assembler.md`, and the four blueprints.
- D5: the kept step for criteria 1 to 3 sits in the selection writer tests (committed by the planning seat, red before this implementation).

## Changed files and reasons

Code (the proven charting-diff parts):

- `.claude/workflow/scripts/select-mockup.ts`: `select` takes several paths. One stays the pick. Several must be distinct files the variant plan names (refused by resolved path, state unchanged); they retire the rest, log the operator's words, and record no pick.
- `.claude/skills/_shared/scripts/active-set.ts`: with no recorded pick, the live set is the declared plan minus `retired_designs`.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`: fresh blueprint entry clears `retired_designs` with the other selection fields.
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts`: the page set follows the pick, not the round number. Round 1 or no pick stages the live variants; a pick after round 1 stages `final.html` plus extra pages, and a missing `final.html` stages nothing.
- `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts`: the round>1 gallery-derived evidence branch now also requires a recorded pick; otherwise the accepted-summary check on current bytes applies. The evidence rule reads the recorded pick, never staged file names.
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts`: the empty-set message names `final.html` for a round after a recorded pick. It runs before the stager, so its message is the one that stops that round.

Docs (criterion 5):

- `.claude/workflow/protocols/kept-variants-round.md` (new): the one page holding the eight steps of a kept round, run while `lens-client-review` waits.
- `.claude/skills/dev-lens-connector/SKILL.md` and `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`: the publish set and the evidence rule follow the recorded pick. No-pick now means the live set, not the full declared plan; a later round publishes `final.html` only with a recorded pick, and a missing `final.html` stops the round naming the file.
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`: the no-pick checks ask for the live set (count and variant numbers minus retired designs).
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`: `chosen_variant_path` follows the recorded pick or a published `final.html`, never the round number; Step 4 sends an id seen in an earlier round's `round-NNN/annotations.json` snapshot with no earlier applied entry for the same fingerprint to `needs_operator`.
- All four blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`): the `lens-client-review` checkpoint relays keep-these as a third answer and points to the kept-rounds page instead of spawning refine; the selection paragraph gives several paths their meaning (distinct planned files, rest retired, words logged, no pick, refused by name otherwise) and no-pick as the live set; refine inputs and the review-to-refine handoff take the recorded pick after kept rounds and `final.html` only when the active round published it; blueprint re-entry clears `retired_designs`; loop re-entry and the publish purpose/variants_dir lines no longer say a later round always takes the refined canon.

Test census:

- `.claude/test-growth/keep-several.md` (new): reason file for the +73 `.claude/hooks` test lines from the planning seat's kept steps. The first `akrogon verify` on `7e4acec9cf` was red on this gate alone (`test-census: .claude/hooks: test census rose +73 line(s) since fa2290bd4a with no reason file under .claude/test-growth/ in this diff`); this file clears it.

No test file was changed by this pass. The two kept steps were committed red by the planning seat (`ceff36b281`).

## Proofs

Proof order: cheap proofs ran first (the two kept steps and a typecheck while landing), then the recorded run, then `akrogon verify` on the committed head. The recorded run's inputs (select, active-set, gallery, staging, evidence, freshness scripts and `round.sh`) did not change after its green run; the only later commit added the census reason file, which is not an input to any criterion proof, so earlier green proofs stand.

### C1 to C3: recorded run

Command (through `akrogon run-check`, scratch folder created by `mktemp -d` in the seat shell under `$TMPDIR`):

```bash
bash /home/ivan/Work/infra/tamdoma/framework/issues/chart/variant-rounds/slots/round.sh /home/ivan/.akrogon/worktrees/framework/keep-several <scratch>
```

Ran on the working tree carrying commit `7e4acec9cf` content (before the census-reason commit; no proof input changed after).

Result: `check criteria-round: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/variant-rounds/keep-several/implementation/check-criteria-round-1797435221087-1209376.log`

Decisive lines (round.sh has no `set -e`, so the lines, not the exit code, carry the proof):

- Refusals name the resolved path and leave the state unchanged: `SELECT_MOCKUP_ARTIFACT_UNPLANNED: .../other/variant-01-x.html is repeated or not in the variant plan; keep distinct planned variants` followed by `state unchanged`, and the same for the repeated `./variant-03-x.html` spelling.
- `select-mockup: kept .../variant-01-x.html, .../variant-03-x.html, .../variant-04-x.html (sha256 null, source planned)` — several kept, no pick.
- Edited, not re-audited: `evidence: HALT: REVIEW_EVIDENCE_STALE: staged set differs from reviewed evidence: variant-01-x.html sha256 ... differs from summary ...` (round 2 refused on stale bytes).
- Re-audited: `round 2 ok: index.html variant-01-x.html variant-03-x.html variant-04-x.html "review": "accepted"` — exactly the three kept variants.
- One pick of a kept variant: `select-mockup: selected .../variant-03-x.html (sha256 ..., source planned)` and the refine-freshness line `"review": "accepted"` — the pick passes the freshness check against the last kept round's review.
- Pick recorded, `final.html` missing: `gallery: No variant HTML files found in ...; a round after a recorded pick publishes final.html` — the round stops naming the file. With `final.html` written, `round 3 ok: final.html index.html "review": "none (refine round)"`.
- Two kept again with the old `final.html` still in the folder: `round 4 ok: index.html variant-01-x.html variant-03-x.html "review": "accepted"` — the old refined page is not published with no pick.
- Old refined staging folder with no pick: `old refined staging: HALT: REVIEW_EVIDENCE_STALE: staged set contains no variant HTML` — a staged refined page does not pass the evidence check.
- Final state: `selected_artifact_path: null`, `selected_artifact_hash: null`, three `selection_log` rows with the operator's words, `retired_designs` listing variants 02, 04 and 05.

Before (base, quoted in the planning red log `check-criteria-red-1797435139444-1203353.log`): several-select was a usage error, round 2 stopped at the gallery, and round 4 published the old `final.html`.

### C1 kept step

Command: `akrogon run-check --name kept-selection-step -- bun test ./.claude/hooks/tests/selection-fields.test.ts -t 'keeping several planned variants'`

Result: `check kept-selection-step: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/variant-rounds/keep-several/implementation/check-kept-selection-step-1797435241918-1210705.log` (1 pass, 21 expect() calls). Ran on `7e4acec9cf` content.

The case drives the real writer: repeated and copy-in-another-folder paths refused by name with the state unchanged, several kept with the rest retired and no pick recorded, round 2 staging exactly the kept set while an old `final.html` sits in the folder, the evidence check accepting that set, and a later single pick still recording its path and hash.

### C4 kept step

Command: `akrogon run-check --name kept-fresh-entry-step -- bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts -t 're-entry clears the mockup selection'`

Result: `check kept-fresh-entry-step: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/variant-rounds/keep-several/implementation/check-kept-fresh-entry-step-1797435242149-1210892.log` (1 pass, 13 expect() calls). Ran on `7e4acec9cf` content.

The case seeds `retired_designs` at blueprint entry and expects it cleared with the other selection fields while route fields survive.

### C5: reviewing seat's reading

No test form holds for this criterion (plan proof form). Evidence is the D4-scope grep read in context on the final head: greps for `full declared plan`, `refined canon (loop rounds)`, `audited variant set (round 1)`, `loop rounds publish` and round-number `chosen_variant_path` derivations over the connector skill (excluding tests, fixtures and recordings), `variant-assembler.md` and the four blueprints return no remaining always-`final.html` or full-plan claim. Each blueprint checkpoint points to `.claude/workflow/protocols/kept-variants-round.md` (one pointer per blueprint). The refine Step 4 earlier-snapshot line is at `whole-skill-mockup-refine.md` Step 4. Rerun trigger: any edit to a D4-scope doc after implement, judged on the final head.

### Checks

- `bun run hooks:typecheck` on the working tree at `7e4acec9cf` content: exit 0, no output.
- `akrogon verify` on `7e4acec9cf`: red, exit 1, wall time 11s. Sole violation: test-census (+73 lines, no reason file; see above). Receipt: `check-cheap-1797435263528-1211550.log` (`verify cheap: 1`, `verify leaf 7e4acec9cf...: red`).
- `akrogon verify` on `1273ca03f5ddd1a007b607408efa6a96dfa56053`: green, exit 0, wall time 11s. Receipt: `check-cheap-1797435293666-1213122.log` (`verify cheap: 0`, setup `check-setup-1797435284893-1213122.log` exit 0, `verify leaf 1273ca03f5...: green`). `advisory` failures: none configured.
- No `merge_checks` command was run by this seat; the land run's `akrogon verify --attempt <id>` is their only runner.

## Known limitations

- None known. No live Lens call and no model run were made, per the design.
- `round.sh` has no `set -e`; its proof is the decisive lines quoted above, per the plan.
