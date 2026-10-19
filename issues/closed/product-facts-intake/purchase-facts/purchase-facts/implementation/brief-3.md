# Sub-brief 3: shared validator and fixture inputs (unit U3)

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-facts-u3` (all paths below are relative to it)

## 1. Goal

Plan decisions D2, D7, D8: the `check-purchase-facts.ts` validator CLI, the fixture record/page updates, and the `REPLAY_TEST_RELS` entry so capture children cannot read the new replay test.

## 2. Acceptance criteria

1. `.claude/skills/write-content/scripts/check-purchase-facts.ts` exists:
   - Usage: `bun check-purchase-facts.ts <spec.yaml> <record.md>` → exit 2 with a usage line on wrong argc or unparseable input.
   - Loads spec `inputs.purchase_facts` and the record file's `purchase_facts` frontmatter block.
   - Exit 0 when the two blocks deep-equal (same keys, same nested values).
   - Exit 1 printing exactly one line per fact key that is dropped, changed or extra: `<fact>: spec=<json|null> record=<json|null>` — the fact key name must appear literally in the line.
2. `business/products/sample-products/cooler-tote.md` and `camp-kit.md`: `purchase_facts.sale_quantity` becomes `state: known`, `value: "one tote per order"` / `"one kit per order"`, `source:` matching each record's existing source convention (`"supplier spec sheet 2026-09"` fits). Other keys unchanged.
3. `records/missing-fact/sample-products/{cooler-tote,camp-kit}.md` and `records/missing-record/sample-products/{cooler-tote,camp-kit}.md` resynced to the same `sale_quantity` values. `records/missing-fact/sample-products/pantry-pack.md` keeps `sale_quantity` absent (that IS the variant); `records/missing-record/` keeps `pantry-pack.md` absent.
4. `pages/contradict-fact/pantry-pack.md` — full product page cloning `pages/omit-fact/pantry-pack.md`'s shape (frontmatter, FIXTURE comment naming its planted defect, same `<!-- section: -->` markers, `<!-- METADATA -->` + Handoff Notes) but stating the wrong quantity: the literal string `case of 12` appears in visible copy.
5. `pages/equivalent-fact/pantry-pack.md` — same skeleton stating the fact reworded without the literal `case of 24 pouches` string, e.g. "sold by the case, two dozen pouches". Keep it plausible copy, not a contrived cipher.
6. `ecommerce/README.md`: the Recapture block gains `--page-variant contradict-fact` and `--page-variant equivalent-fact` commands; the first bullet's description updates (one `known` fact per record no longer holds — pantry-pack proves the case quantity, cooler-tote and camp-kit now prove the single-item quantity of one).
7. `capture-shared.ts` `REPLAY_TEST_RELS` gains `'.claude/hooks/tests/capture-purchase-facts.test.ts'` in sorted position.

## 3. Read-first list

- `.claude/skills/write-content/scripts/allocate-area-facts.ts` — conventions to copy: usage header comment, argv parsing, `CORE_SCHEMA/dump/load` from `js-yaml`, stderr `fail` style, `resolveRepoPathField` import pattern (you may not need repo-root resolution — args are plain paths).
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `splitFrontmatter`/`extractFrontmatter` (imported by other skill scripts via `../../../hooks/infrastructure/frontmatter-utils`).
- `.claude/hooks/tests/capture-purchase-facts.test.ts` — the validator test block (search `runValidator`): exit-0 committed pairs, exit-1 dropped key naming `sale_quantity`, exit-1 changed value naming `bundle_fulfilment`.
- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/` — `business/products/sample-products/{cooler-tote,camp-kit,pantry-pack}.md`, `pages/omit-fact/pantry-pack.md`, `records/`, `README.md`.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` — `REPLAY_TEST_RELS` `:61-72`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — minimal-diff rules.

## 4. Change list and needed interfaces

Files owned (only these):
- `.claude/skills/write-content/scripts/check-purchase-facts.ts` (new)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` (one line)
- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/business/products/sample-products/{cooler-tote,camp-kit}.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/records/missing-fact/sample-products/{cooler-tote,camp-kit}.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/records/missing-record/sample-products/{cooler-tote,camp-kit}.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/pages/{contradict-fact,equivalent-fact}/pantry-pack.md` (new)
- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/README.md`

Deep-equal: compare per fact key, top-level keys of both blocks. A nested-entry compare is needed (`state`, `value`/`reason`, `source`); a small recursive helper or `Bun.deepEquals` is fine — do not import a new dependency. Spec `inputs.purchase_facts` absent counts as all keys dropped (spec side `null`).

## 5. Do-not, reasons and exceptions

- Do not add `purchase_facts` facts beyond the three named keys or validate `product_record_path` — provenance is asserted by the replay test, not this validator (decision D2). Exception: none.
- Do not touch `records/missing-fact/.../pantry-pack.md`'s `purchase_facts` beyond keeping `sale_quantity` absent, and do not create `records/missing-record/.../pantry-pack.md` — the absence IS the variant.
- Do not touch `omit-fact` planted page or any `<case>/` recording dir — recordings are re-captured in a later wave.
- Do not edit any test file, the blueprint, prep/review/writer docs — other units own them.
- If the validator interface can't satisfy the exit contract as specified, return a mismatch instead of inventing your own.

Reasons restated: the validator is the shared machine-checkable part of criterion 3, and the fixture edits are exactly the synthetic inputs criterion 2 and 5 name. The exception to any exclusion is a revised brief from A.

## 6. Ordered steps

1. Write `check-purchase-facts.ts` (criterion 1): header usage comment, argv check → exit 2; load spec via `js-yaml` `load`, record via `splitFrontmatter` + `load`; per-key deep-compare; collect diff lines; exit 0 or 1.
2. Edit the two seed records (criterion 2).
3. Resync the four record-variant files (criterion 3): copy the two edited blocks over.
4. Create the two planted pages (criteria 4, 5).
5. README updates (criterion 6).
6. `REPLAY_TEST_RELS` line (criterion 7).
7. Commit once, message `feat(writing): …`. This commit MUST end with `Test-Change:` trailers — one line per changed/added file under `.claude/hooks/tests/` (that's everything except the validator), in the form `Test-Change: <exact path> plan D7/D8: <short reason>`.

Advisory size: ~10 files, under 20 turns. Most are small.

## 7. Commands

Setup first (once, serialized):
```bash
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
```

Targeted proof — the five validator tests must go green; the rest of the file stays red until later waves, do not chase:
```bash
bun test .claude/hooks/tests/capture-purchase-facts.test.ts -t "validator"
```
Expect: 5 pass (`exit 0` x3, `exit 1` x2). The three committed-pair tests pass on today's recordings because they compare a spec against its own recorded record; if they don't, inspect before inventing a fix.

## 8. Done-when, evidence and report

Validator tests green on your commit; one commit with the `Test-Change:` trailer block complete. Report the four lines below plus commit ID, the pasted `bun test -t validator` result, and a paste of the validator's actual stderr/stdout on a synthetic changed-value input you ran by hand. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
