# Worker brief R6 — label-expectations: seed-order options with independent catalog defaults (check.fix round 4, final F8)

## 1. Task

Repair `.claude/skills/dev-build-emdash/scripts/lib/label-expectations.ts` only. One defect, red-proven by the committed case `ordered custom kinds follow composition order and uncomposed page data contributes nothing` in `acceptance-labels.test.ts` (never edit any test).

Replace `appendDataKindOptions` (the `src/data/pages/*.json` scan) entirely. Final derivation rule for `selectOptions`:

1. First two values: `[catalog["kind-standard"] ?? humanizeLabel("kind-standard"), catalog["kind-landing"] ?? humanizeLabel("kind-landing")]` — independent of the seed, as today.
2. Then the seed's own `kind.validation.options` entries from index 2 onward, verbatim, in seed order. Include only string values; a non-string extra is malformed conversion outside this checker's scope (skip with a comment).
3. Delete the data-file scan, its helpers, and any now-unused imports. The existing zero/empty-options seed validations (`LABEL_EXPECTATIONS_NO_OPTIONS`) stay. A seed with exactly two options yields exactly the two catalog values (no extras) — unchanged behavior for synthetic projects.

Rationale to encode in the doc comment (condensed, not verbatim): conversion's custom-page selection and ordering live only in the composition input, which acceptance never sees; the seed validation is conversion's emitted selection and order, so the derivation reads it. Independence is preserved where it is achievable: the two catalog defaults come from the kit catalogs, so a legitimate catalog edit desynchronizes the derivation from the admin's verbatim rendering of the stale seed and the acceptance comparison fails — the drift class this checker exists for. Producer-emission corruption is out of scope here and covered by build-seed's own suite.

## 2. Owned paths

- `.claude/skills/dev-build-emdash/scripts/lib/label-expectations.ts` — the only file you edit.

## 3. Read first

- The current file; `scripts/build-seed.ts:326–337` (producer emission); the red case at the bottom of `test/acceptance-labels.test.ts` (read-only); plan.md's round-4 implementation note in `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane/plan.md`.

## 4. Constraints

- No test edits. No other files. One returned commit. No git stash. Update the doc comment. All 8 suite cases must pass, including the smaller-schema synthetic (no options assertions) and the external-input posebna case.

## 5. Verify (targeted, via akrogon run-check)

After `bun install --frozen-lockfile --backend=copyfile`:

`akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane --name r6-acceptance-labels -- bun test --isolate --timeout=300000 ./.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts`

All 8 green. Cite the printed `check r6-acceptance-labels: <exit> <path>` line. Red after a correct derivation = mismatch, never a test edit.

## 6. Report

Fill section 8: what was deleted, before/after behavior for the ordering case, commit id, check line.

## 7. Commit

One commit citing review-B round-3 F8. No Test-Change trailer.

## 8. Worker report (fill before returning)

- **Deleted**: `appendDataKindOptions` (the `src/data/pages/*.json` scan: readdir, per-file JSON parse, top-level `kind` extraction, dedupe-push), its whole doc-comment block, and the stale derivation comment above the `selectOptions` construction. No imports became unused (`readdirSync`/`readFileSync`/`existsSync`/`isRecord` all survive in `detectWorkingLang`/`readSeedDoc`).
- **Replacement**: `selectOptions` = `[catalog["kind-standard"] ?? humanizeLabel(...), catalog["kind-landing"] ?? humanizeLabel(...)]` then the seed kind field's `validation.options` entries from index 2 onward verbatim in seed order, non-strings skipped with comment. Zero/empty-options validations unchanged; exactly-two-options seeds still yield exactly the two catalog values. Header doc comment updated with the round-4 rationale.
- **Before/after (ordering case)**: before, the scan appended `src/data/pages/*.json` kinds in sorted-filename order for every file, so the ordering case derived `[standardna, odredišna, Kontakt, Novosti, Početna]` (home.json < homenews.json reverses composition order, and uncomposed contact.json contributed) while the seed and the wanted value are `[standardna, odredišna, Novosti, Početna]` — red. After, the derivation echoes the seed emission order from index 2: `[standardna, odredišna, Novosti, Početna]`, matching; the uncomposed contact page never entered the seed, so it contributes nothing — green.
- **Commit**: `0161c2c3ac` — fix(emdash): read kind options from seed validation after catalog-first defaults (review-B round-3 F8). One commit, one file, no test edits.
- **Check line**: `check r6-acceptance-labels: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane/implementation/check-r6-acceptance-labels-1796186387154-341218.log` — all 8 cases pass (including the smaller-schema synthetic and the external-input posebna case); `bun run hooks:typecheck` clean.
