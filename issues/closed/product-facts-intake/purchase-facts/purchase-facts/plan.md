# Plan: purchase-facts

Debate is off (`debate: "no"` in state.yaml): this synthesis works directly from brief.md and design.md.

## Decisions

- **D1 Spec field names.** Product unit specs carry `inputs.purchase_facts` (the record's `purchase_facts` frontmatter block, copied verbatim — the field name the missing-fact recording shows prep already reaching for) and `inputs.product_record_path` (the record reference, spec-path form `/.spec/shared/business/products/sample-products/<slug>.md`, the `legal_source_path` precedent). The `null` depth convention is unchanged: `purchase_facts` is never a depth field.
- **D2 Validator location.** `.claude/skills/write-content/scripts/check-purchase-facts.ts`, one shared CLI next to `allocate-area-facts.ts` (the only scripts dir write-content owns). Usage: `check-purchase-facts.ts <spec.yaml> <record.md>`; exit 0 when `inputs.purchase_facts` deep-equals the record frontmatter `purchase_facts`; exit 1 printing one line per fact key that is dropped or changed (naming key, spec value, record value); exit 2 on usage. It compares the fact block only — `product_record_path` provenance is asserted by the replay test, not by the validator, because recorded spec paths are consumer-internal. Prep calls it per product unit after writing the spec; a nonzero exit writes that spec `status: failed`, `reason: PURCHASE_FACT_MISMATCH`, and the unit joins PREP-FAILED UNITS.
- **D3 Stop semantics (criterion 2).** Reuses the `LEGAL_SOURCE_EMPTY` convention: the product's spec is written with `status: failed` and a reason naming product, fact and question — `PRODUCT_RECORD_MISSING <product>: <question>` (no record file) and `PURCHASE_FACT_MISSING <product> <fact>: <question>` (record present, fact key absent or a `known` entry without a value). The spec stays in `_batch-assignments.candidate.yaml` and the manifest so it is visibly logged; Step 7's existing `PREP-FAILED UNITS` block lists it. `not_applicable` with a reason passes; a `known` entry requires `value` and `source`. No new manifest/skip machinery: the writer's fail-fast on a prep-failed spec already stops the product's writing.
- **D4 Writer contract.** `inputs.purchase_facts` and `inputs.product_record_path` join the product-page required-fields check; a missing or null block fails `Missing inputs.purchase_facts` before any read. Every `known` fact is stated in the visible copy before `<!-- METADATA -->` in the writer's own words (no verbatim requirement — the writer brief owns style). `not_applicable` entries are record-internal: never surfaced as copy claims.
- **D5 Review lane.** `lanes/website.md` line 9 already reads each unit's spec for `area_facts`; it now also reads `inputs.purchase_facts` as the product page's fact authority. A new process step: for each product page, compare every `known` fact against the visible copy (before `<!-- METADATA -->`) by meaning — an omitted fact is a `record`-lens edit inserting the record's `value` wording, a contradicting passage is a `record`-lens edit corrected to the record's `value`, equivalent wording passes untouched. `not_applicable` entries require nothing.
- **D6 Blueprint edits (three sites).** (a) Phase 1 Required information: per-product records gain the `purchase_facts` block with all three facts, asked as guided questions for every product the run will write — with the rules "an absent fact is unknown, never not applicable", "a single item is a known quantity of one" and "shelf-stable does not prove no handling" (design census + unknown rules). (b) The Phase 0 folder comment documents the record shape. (c) A finished-store note documents the source-first update: edit the product record under `business/products/` first, then selected-page rewrite (parallel.md §Selected-page rewrite: `rewrite_unit_ids` prep → `batch-lane.ts rewrite` → `sync`) for exactly the affected product pages. No backfill requirement.
- **D7 Fixture edits.** Base records `cooler-tote.md` and `camp-kit.md` flip `sale_quantity` to `state: known` with order-quantity values (`"one tote per order"`, `"one kit per order"`) so criterion 2's "single item records quantity one" is exercised by the good run; `not_applicable` coverage stays on other keys. `records/missing-record/` and `records/missing-fact/` trees are resynced to the same values. New page variants `pages/contradict-fact/pantry-pack.md` (states a wrong quantity) and `pages/equivalent-fact/pantry-pack.md` (states the quantity reworded). `ecommerce/README.md` gains the two recapture commands.
- **D8 Replay assertions.** New test file `.claude/hooks/tests/capture-purchase-facts.test.ts` proves criteria 1-6 against committed recordings and the real validator CLI; it joins `hooks:selftest` automatically (bun test globs `.claude/hooks/tests`). `REPLAY_TEST_RELS` in `capture-shared.ts` gains the file so capture children cannot read it.
- **D9 Recordings.** All five live cases re-record at this leaf's head (standing design: re-record after this leaf's prompt changes), plus one new case: `good`, `missing-record`, `missing-fact`, `omit-fact`, `contradict-fact`, `equivalent-fact`. `--page-variant` is free-form, so no driver change is needed for the two new variants. `meta.json` already records revision, date and command.
- **D10 Verdict semantics.** `verdict.md` keeps verbatim containment. `equivalent-fact` honestly reports `absent` for the reworded fact while the review pass is proven by unchanged `after` and an `## Edits` table with no `pantry-pack.md` row. The test asserts the verdict string `present` only where the record `value` is expected verbatim (good, omit-fact after review, contradict-fact after review).
- **D11 No merge_checks additions.** Criterion 8 is satisfied by the test file's inclusion in `hooks:selftest` inside `framework:verify`; the plan adds nothing beyond the brief's `checks`.

## Open-for-the-plan answers

- **Validator's location:** `.claude/skills/write-content/scripts/check-purchase-facts.ts` (D2).
- **Unit spec field name:** `inputs.purchase_facts` plus `inputs.product_record_path` (D1).

## Read-first paths

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — ecommerce spec template `:558-611`, `status: failed` precedent `:296`, PREP-FAILED UNITS `:799`, Step 2 ecommerce read list `:185-187`, Step 6.5 exclusions.
- `.claude/skills/write-content/subroutines/units/product-page.md` — required-fields check `:104-119`, forbidden reads (`Product catalog`), METADATA step `:316`.
- `.claude/skills/write-content/kit/contracts.md` — required spec fields `:60-96`, `LEGAL_SOURCE_EMPTY` precedent `:227`, product inputs.
- `.claude/skills/write-review-copy/subroutines/lanes/website.md` — facts source line 9, steps 5-6 records checks.
- `.claude/skills/write-review-copy/SKILL.md` — Step 4 record lens `:116-128`, `## Edits` log shape `:164`.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — folder structure `:602-620`, Phase 1 info gathering `:636-666`, finished-store section location.
- `.claude/workflow/orchestrator/parallel.md` — §Selected-page rewrite `:99-109`.
- `.claude/skills/write-content/scripts/allocate-area-facts.ts` — script conventions (argv, fail, repo-root resolution) for the validator.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` — `runEcommerce`, `factVerdict`/`verdictMarkdown` `:833-866`, `--page-variant` free-form `:271`, prep-only gate `:932`.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` — `REPLAY_TEST_RELS` `:61-72`.
- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/` — `business/products/`, `records/`, `pages/`, `README.md`, `good/verdict.md`.
- `.claude/hooks/tests/capture-ecommerce.test.ts` — layout assertions already covering recording existence; `ecommerceCaseDir` usage.
- `learnings/LESSONS.md` — `capture-child-reads-replay-test` (satisfied via D8's REPLAY_TEST_RELS entry); `prose-coupled guide tests` (assert contract elements, not whole paragraphs, in D8).

## Needed interfaces

`check-purchase-facts.ts` (new, only script the leaf adds):

```ts
// usage: bun check-purchase-facts.ts <spec.yaml> <record.md>
// exit 0: spec inputs.purchase_facts deep-equals record frontmatter purchase_facts
// exit 1: one line per dropped/changed fact key: "<fact>: spec=<…> record=<…>"
// exit 2: usage / unparseable input
```

Unit spec additions (inside `inputs`, ecommerce product template):

```yaml
inputs:
  purchase_facts:
    sale_quantity:    { state: known|not_applicable, value|reason, source? }
    storage_handling: { state: known|not_applicable, value|reason, source? }
    bundle_fulfilment:{ state: known|not_applicable, value|reason, source? }
  product_record_path: "/.spec/shared/business/products/sample-products/<slug>.md"
```

No changes to `runEcommerce`, `factVerdict`, `verdictMarkdown`, or `check-review-edit.ts`.

## Checklist by wave

### Wave 0 (this seat, at plan commit)
- [x] `.claude/hooks/tests/capture-purchase-facts.test.ts` — new file, committed red before product code.

### Wave 1

- **U1** Prep-side contracts. Owns `.claude/workspaces/website/blueprints/ecommerce-website.md` and `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`. Changes: D6 (three blueprint sites) and the prep product-record admission (D3), `purchase_facts`/`product_record_path` in the ecommerce template + contracts cross-ref (D1), validator call per product unit (D2).
- **U2** Consumer-side contracts. Owns `.claude/skills/write-content/subroutines/units/product-page.md`, `.claude/skills/write-content/kit/contracts.md`, `.claude/skills/write-review-copy/subroutines/lanes/website.md`. Changes: D4 required fields + writer obligation, contracts product-page inputs + prep-failure line (D1/D3), lane fact check (D5).
- **U3** Validator + fixture inputs. Owns `.claude/skills/write-content/scripts/check-purchase-facts.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` (REPLAY_TEST_RELS +1 line), `ecommerce/business/products/sample-products/{cooler-tote,camp-kit}.md`, `ecommerce/records/{missing-record,missing-fact}/`, `ecommerce/pages/{contradict-fact,equivalent-fact}/`, `ecommerce/README.md` (D7/D8).

All three own disjoint paths and share no test resource → one wave of three. U3's validator is imported by nothing in wave 1 (prep docs it; the wave-0 test imports it only at run time via spawnSync), so no intra-wave ordering is needed.

### Wave 2 (live runs, each in its own detached worktree at committed lane HEAD)

- **U4** Full cases A. Owns `ecommerce/good/` and `ecommerce/omit-fact/`. Commands:
  `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce`
  `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant omit-fact`
- **U5** Full cases B. Owns `ecommerce/contradict-fact/` and `ecommerce/equivalent-fact/`. Commands: same `--case ecommerce` with `--page-variant contradict-fact` and `--page-variant equivalent-fact`.
- **U6** Prep-only cases. Owns `ecommerce/missing-record/` and `ecommerce/missing-fact/`. Commands: `--records missing-record --prep-only` and `--records missing-fact --prep-only`.

Prerequisite: wave 1 landed (createReplayConsumer archives HEAD). Each unit commits only its `ecommerce/<case>/` dirs. Disjoint owned paths, no shared test resource → one wave of three.

## Criteria → proof

| # | Criterion | Proof | Command | Size | Rerun trigger |
|---|-----------|-------|---------|------|---------------|
| 1 | Info-gathering names the three facts for every product page | Test asserts `ecommerce-website.md` carries `sale_quantity`, `storage_handling`, `bundle_fulfilment` and the census rule in the info-gathering section; `good` spec artifacts carry `purchase_facts` for all three products | `bun test ./.claude/hooks/tests/capture-purchase-facts.test.ts` | seconds | blueprint or recording change |
| 2 | Prep stops product, names product/fact/question; not_applicable and single-quantity pass | `missing-record`/`missing-fact` specs: `pantry-pack.yaml` `status: failed` with named reason; the two other product specs `status: pending` with `sale_quantity` `known`/`not_applicable` values intact; prep `return.txt` names the stop | same test file | seconds | recording change |
| 3 | Spec carries block + record ref; validator refuses drop/change | Test asserts each good product spec's `inputs.purchase_facts` deep-equals its `artifacts/business` record and `product_record_path` names it; real CLI `check-purchase-facts.ts` exit 0 on committed pairs, exit 1 naming the fact on synthetic dropped/changed specs | same test file | seconds | validator or recording change |
| 4 | Known facts in visible copy before METADATA, writer's words | `good/verdict.md` every `known` row `present`; `review/after` pages contain each `value` before `<!-- METADATA -->`; `diff.txt` shows no removal of those lines | same test file | seconds | recording change |
| 5 | Review flags omission/contradiction, passes equivalent wording | `omit-fact` + `contradict-fact`: `log.md` `## Edits` has `pantry-pack.md` rows, `before` equals the planted file, `after` contains the record value; `equivalent-fact`: `before` equals planted, `after` equals `before`, no `pantry-pack.md` edit row | same test file | seconds | recording or planted file change |
| 6 | Blueprint states source-first update for finished stores | Test asserts `ecommerce-website.md` carries the source-first update line (record edit before `rewrite_unit_ids`/selected-page rewrite) | same test file | seconds | blueprint change |
| 7 | Real runs recorded with revision, date, command | Criteria 2-5 rows above run on the committed recordings; `meta.json` + `verdict.md` revision/date/command already asserted by `capture-ecommerce.test.ts` | `bun test ./.claude/hooks/tests/capture-ecommerce.test.ts` + the new file | seconds | any recapture |
| 8 | Normal verification replays the chain, no live model | New test file runs under `hooks:selftest` (inside `framework:verify`); all assertions are recording/contract reads, no `claude` spawn | `bun run hooks:selftest` (or the new file alone) | minutes (suite) / seconds (file) | never for content; file runs every verify |

Recorded red at plan time: `check criterion-tests: 1` — 9 pass, 17 fail on the committed test file `capture-purchase-facts.test.ts` (8b9cbd52): `check-purchase-facts.ts` does not exist, specs carry no `product_record_path` and carry raw record `purchase_facts` without the stop semantics, `ecommerce/contradict-fact/` and `ecommerce/equivalent-fact/` recordings are absent, and the blueprint names no purchase fact (log `implementation/check-criterion-tests-1792315270208-1628067.log`).

Live-run commands (wave 2, `claude -p` launches per readiness proofs):

```bash
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant omit-fact
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant contradict-fact
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant equivalent-fact
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --records missing-record --prep-only
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --records missing-fact --prep-only
```

## Doc line

Affected docs: `ecommerce-website.md` (U1, three sites — it is the blueprint, not adjacent documentation), `extract-unit-specs.md`, `product-page.md`, `kit/contracts.md`, `lanes/website.md` (all contract docs the leaf changes), `ecommerce/README.md` (two recapture commands + single-item quantity note). `check-purchase-facts.ts` header usage comment. No agent doc or other doc is affected.

## Restart boundaries

Each `--case` invocation is one restart boundary (purchase-capture convention): a failure keeps `failure-<case>-<ts>/` under the printed evidence root and leaves the committed recording untouched; the case reruns from scratch, there is no `--from` resume.

## Known limitation

`verdict.md` compares verbatim `value` text, so a reworded fact reports `absent` even when review correctly passes it (equivalent-fact proves this honest gap, D10). The lane check remains the criterion-5 sensor; the verdict table is evidence, not a gate.

## Implementation notes

2026-10-18: the committed criterion test asserts the record `value` string verbatim in page copy (case-sensitive, matching verdictMarkdown's containment) and exit-1 output naming the differing fact key. The doc texts in U1, U2 and U5 therefore instruct: each `known` entry's `value` is stated verbatim in visible copy before `<!-- METADATA -->` (sentence framing stays the writer's — this refines D4, never a reword); review's record-lens repair inserts or corrects to the verbatim `value` (refines D5); equivalent wording is left untouched, which keeps `equivalent-fact`'s honest `absent` verdict (D10).

2026-10-18 check.repair (review-B F2): the verbatim writer rule is reversed back to D4's own-words contract — every `known` fact is stated before `<!-- METADATA -->` in the writer's own words with the `value` meaning preserved. Criterion-4 proof is corrected to match: a known fact is stated when the written page carries the `value` verbatim (folded, whitespace-normalized) or the review lane confirmed coverage by inserting no record value the page lacked; the verdict row only has to exist, since `absent` honestly reports an equivalent-wording pass (D10). The four full-chain captures re-record under the corrected rule.

2026-10-18 check.repair round 2 (review-B F2): the no-insertion proxy passed a double omission (writer omits, review misses). The criterion-4 proof is corrected again to affirmative evidence on the writer output itself: every content token of the `known` `value` must appear word-exact (case-folded) in the written page before `<!-- METADATA -->`. Verbatim and token-equivalent wording both count; an omitted fact fails regardless of what the review did. The equivalent-fact planted page proves the check accepts live-judged equivalent wording.
