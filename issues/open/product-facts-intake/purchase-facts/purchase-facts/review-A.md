# Review A: purchase-facts

- Base: `8f3ea42a1c5bba03a5996e399f6876c90ef6105e`
- Reviewed head: `6483f3dfb`
- Debate: `no` — judged against plan.md (+ implementation notes), brief.md done-criteria, design.md exclusions, implementation/report.md.

## Verification evidence

- `akrogon verify` green on `66dba0cf0` (receipt head); `bun test ./.claude/hooks/tests/capture-purchase-facts.test.ts` 26/26 on `66dba0cf0` → `check pf-criterion-rebased: 0` (`implementation/check-pf-criterion-rebased-1792318691715-3520126.log`).
- All six live captures recorded at leaf heads with `meta.json` revision/date/command; the two superseded pairs re-recorded after in-branch fixes (`829fd521d`, `f6e07aacd`).
- Doc diff read whole: blueprint (3 sites), `extract-unit-specs.md` (Step 2.9), `product-page.md`, `contracts.md`, `lanes/website.md` step 7, validator CLI, `capture-shared.ts` `REPLAY_TEST_RELS`, `capture-website.ts` `factVerdict` case-fold.
- No `AREA.md` files in the diff; the doc line in plan.md lists no agent doc beyond the edited contract docs.

## Judgments against plan and criteria

- D1–D11 all land as decided. The two `Open for the plan` answers hold: validator at `write-content/scripts/check-purchase-facts.ts`, spec fields `inputs.purchase_facts`/`inputs.product_record_path`.
- Criteria 1–6 proven by the 26 green tests on committed recordings; criterion 7 by `meta.json`s; criterion 8 by the verify receipt.
- `factVerdict` case-fold (departing plan D10's literal "verbatim containment") is recorded in plan.md `## Implementation notes` and matches the locked design's "judged by meaning, not wording"; `equivalent-fact` still reports `absent` for reworded wording, so the sensor's strictness is preserved.
- The omit-fact review's fact-duplicate deletions on cooler-tote/camp-kit are the lane's step-4 repeat rule, not fact removal — the `value` statements survive once each.
- Report records commands, check lines, wall time and limitations; worker returns folded in. No skipped or filtered planned test.

## Fixes

None.

## Nits

- N1 `plan.md` `## Implementation notes` says the criterion test asserts `value` "verbatim ... (case-sensitive)". `829fd521d` then folded case in the assertion and the sensor, so the note describes the pre-fix state. Reproduction: read the note next to `capture-website.ts:838`. Deferred: `report.md` and the code state the current semantics correctly; plan notes are dated history, not the reviewed surface. Promoting evidence: a consumer that reads plan.md as the contract rather than the code.
- N2 `omit-fact/meta.json` `source_revision` names `a2190ef3d`, an amended-away intermediate commit unreachable from HEAD. Deferred: the bytes are the run's output, `capture-ecommerce.test.ts` only asserts a 40-hex revision string, and criterion 7 is still satisfied. Promoting evidence: a consumer resolving the recorded revision against the branch.
- N3 `omit-fact/verdict.md` was produced by the pre-case-fold sensor (`439b0360e`), so its `absent` rows on sibling products reflect the old strictness, not the shipped sensor. Deferred: the tested criterion-5 outcome (pantry `sale_quantity` repaired to `present`, value in `after`) is unaffected; refreshing it costs one full live capture for a cosmetic row. Promoting evidence: any test asserting `absent`/`present` on the omit-fact sibling rows.

## Verdict

`nits` — every done-criterion has green proof on the reviewed head; the three Nits carry no today-consequence.
