# Review A: variant-brief-planner

Base: `661df5789552efe4c667a80e4c3f3c1f42072e3c` · Reviewed head: `631b8a55026404f59b2f58ffbad9423f2245292e` · Phase: check.review (initial, blind). Debate: no — no positions/rebuttals exist, as expected.

## Verification evidence (rerun by this seat)

- `bun run test:variant-plan` → exit 0: 4 pass, 7 named failures, `[PASS]`. (C9-C13)
- `bun test ./.claude/hooks/tests/validate-handoff-schema-at-most-one.test.ts` → 4/4 pass. (C17)
- Exact C15 generator command → exit 0; 3 handoffs `fixture__mockups-r1-b{1,2,3}.json`, each `work.items` length 1, `output_path` = `<output_dir>/variant-NN-[slug].html`; `check-batch-reads.ts design-variant-batch <items>` → exit 0 ×3 (passthrough, no `batch.reads`). (C15)
- `bun run hooks:verify` → exit 0. `bun run hooks:parity` → exit 0. `bun run skills:scan` → compliant=82 failures=0. `bun run contracts:verify` → `contracts: ok` (pre-existing backlink-portfolio warnings). (C20)
- `bun run framework:verify` → exit 1 on 8 pre-existing biome errors; lint hits only `.claude/hooks/infrastructure/*`, zero overlap with diff files; identical at base per report. (C20 partial — see N1)
- C1 grep over the D1 set (planner, SKILL.md, contracts.md, quickref.md, assembler) → clean; `design-dna.md` and `industry-trends.md` confirmed deleted. (C1)
- `at_most_one` present in 9 manifests (SKILL.md, variant-planner, variant-assembler, page-assembler, page-builder, variant-builder, page-planner, whole-skill-page-mockups, whole-skill-mockup-refine); `exactly_one` remains only in `whole-skill-homepage-variants.md` (sibling-deleted) and `targeted/apply-change.md` (outside the nine). (C17)
- Blueprints: `7-10`/`variant-07` grep clean; 3 variants + `client_direction` input added in all three. (C18)
- `.temp/homepage-variant-process/variant-brief-planner/` holds `variant-plan.log`, `plans/` (4 passing), `handoffs/`; report names all three + exit codes. (C21)
- Planner rewrite verified against C2-C8, C14, C16: `client_direction` required + HALT, conflict HALT naming both, Step 4 per-job frame + sources, separate optional gap step, 3-brief schema, assignments/manifest/batch literals, asset copy + `.otf` HALT, reskin rules, self-check with both mandated examples.
- No AREA.md files in the diff; grounding index `docs/reference-index.md` names none of the touched files. No documented-behavior page contradicts the diff.
- `checksums.json` hash changes for `orchestrator-wrapper.test.ts`, `resolve-gate.test.ts`, `validate-handoff-schema.test.ts` are stale-pin corrections: those files are unchanged base→head. Disclosed in report.
- Stale-schema grep (`industry_research`, `dna_dimensions`, `variant_number`, `shared_context`): remaining hits are all in sibling-owned files (`variant-builder.md`, `whole-skill-homepage-variants.md`) or the unrelated page-flow `shared_context`. None owned by this leaf.

## Findings

### Nits

- N1: `framework:verify` does not exit 0 (8 pre-existing biome errors in untouched `infrastructure/` files, identical at base). C20's literal criterion is unmet, but the diff introduces zero diagnostics and fixing unrelated lint is out of scope. Report discloses it accurately.
- N2: Four `one_of` description strings still read "Provide exactly one reference site source" while their mode is now `at_most_one` (`page-assembler.md:32`, `whole-skill-mockup-refine.md:40`, `whole-skill-page-mockups.md:46`, `page-planner.md:23`). The plan scoped these files to the mode line only and sibling leaves own the bodies; the validator enforces the real rule. Stale wording, deferred by plan decision.
- N3: `SKILL.md:201` dispatch row still describes variant-builder as building "from a DNA assignment" with `variant_number` inputs. Row is outside the plan's owned SKILL.md line list; the subroutine it describes is sibling-owned and will be rewritten by isolated-variant-workers.

No Fix findings. Every done criterion is met or (C20) blocked only by a pre-existing, disclosed, out-of-scope cause.

## Verdict

`nits`

## Merge evidence (slot A)

- Rebase target: `origin/main` = `06b996bc17b0ddd745fafaa2834e5f62a76636be`
- Prior reviewed head: `631b8a55026404f59b2f58ffbad9423f2245292e`
- Resolved head: `13afca103` (one conflict: `package.json` `framework:verify:core` — kept both sides: upstream `test:font-delivery`/`test:font-inputs` + this leaf's `test:variant-plan`)
- `git range-diff 661df5789..631b8a550 origin/main..HEAD`: only regenerated artifacts (checksums.json, context-loading-coverage.md) and the package.json union differ; no semantic change.
- Post-rebase checks (AKROGON_BASE refreshed to `06b996bc1`):
  - `bun run hooks:parity` → exit 0 (17/17)
  - `bun run contracts:verify` → exit 0 (`contracts: ok`; pre-existing backlink-portfolio warnings)
  - `test_changed` (parity + contracts with AKROGON_BASE) → exit 0
  - `bun run hooks:selftest` → exit 0 (1578 pass, 0 fail)
