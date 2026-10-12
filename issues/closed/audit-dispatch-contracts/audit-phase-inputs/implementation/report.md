# Implementation report: audit-phase-inputs

Base: `23cd3d8c949af473e4149891b251131ce530754b` (origin/main, unchanged by refresh — rebase was a no-op)
Head: `2e5b2aaf3`

## Commits (lane order)

1. `dcb3bdd01` test(audit-phase-inputs): admission and contracts proof (plan.synthesis; intended reds recorded in plan.md)
2. `883efc707` worker U1: remove `key: handoff` from 4 technical SEO + 1 meta-create-skill phase files
3. `c6ee8cef3` worker U2: remove `key: "handoff"` + `| handoff |` table rows from 4 backlink phase files
4. `aa00b42f7` worker U3: `handoffInputDeclarations` blocking rule in contracts-verify.ts
5. `2e5b2aaf3` A correction: drop stale `handoff` expectations in validate-handoff-schema.test.ts (Test-Change trailer)

## Changed files and reasons

- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-{setup,crawl,planning,validation}.md` — removed envelope-as-input declaration (D1)
- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` — same
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-{setup,pull,analysis,review}.md` — declaration + `| handoff |` table row removed (D6)
- `.claude/workflow/scripts/contracts-verify.ts` — `handoffInputDeclarations` field, collector over `required|optional|variants[].required` with exact `key === 'handoff'`, `toExitCode` blocks, `runCli` failure block (D3)
- `.claude/hooks/tests/audit-phase-inputs.test.ts`, `handoff-input-contract.test.ts`, `fixtures/audit-phase-inputs/{ia.md,manifest.yaml}` — planned proofs
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — removed 9 stale `KNOWN_OBJECT_INPUT_DEFECTS` `:handoff` entries; `LEAF_DECLARED_INPUTS` rows updated (whole-skill-planning `required: ['scope']`, whole-skill-validation `optional` only). Cited source: the leaf's own design decision 1a; real output showed stale-list and declared-keys failures.

## Worker returns

- U1 commit `2011037167d4d943504f28b97b484a96a3220965` → cherry-picked `883efc707`; parity + contracts green on worktree.
- U2 commit `07537be04cbd9116d786bf2169caa2efbba3f6f6` → `c6ee8cef3`; same.
- U3 commit `392f32f76a861f60bcde4f4a58dd03c51288061c` → `aa00b42f7`; its `contracts:verify` exited 1 listing exactly the nine live declarations (expected mid-wave signal); `handoff-input-contract.test.ts` 3/3 pass on its worktree.

## Commands run and results

| Command | Commit | Result |
|---|---|---|
| `akrogon run-check --name test_changed` (parity + contracts:verify) | after each pick, and final `2e5b2aaf3` | exit 0; `contracts: ok` with only pre-existing `outputs_written` warnings |
| `akrogon run-check --name selftest` (`bun run hooks:selftest`) | `2e5b2aaf3` | exit 0 — 3680 pass / 0 fail |
| `akrogon run-check --name test` (parity + contracts) | `2e5b2aaf3` | exit 0 |
| `akrogon run-check --name cheap` (`framework:verify:cheap`) | `2e5b2aaf3` | exit 0 |

`selftest` wall time ~82 s (seconds→minutes class), cheap ~5 s, test ~30 s.

## Done-criteria proof

- Criterion 1: `bun test .claude/hooks/tests/audit-phase-inputs.test.ts` — 5/5 pass on head (selftest run). Base refusal proven at plan.synthesis: each handoff failed with `Missing required input: handoff` on `dcb3bdd01~` parent.
- Criterion 2: `bun test .claude/hooks/tests/handoff-input-contract.test.ts` — 3/3 pass: fixture subroutine with `key: handoff` (required and optional sections) produces named findings and `toExitCode 1`; clean fixture produces none. Live tree: `contracts:verify` exits 0 after the nine removals (acceptance half).

## Repairs

- One expectation correction (commit `2e5b2aaf3`): two tests in `validate-handoff-schema.test.ts` encoded the removed declarations; corrected under the cited-expectation rule. No other repairs; no retries or base comparisons needed — both reds traced directly to the leaf diff.

## Known limitations

- Backlink `setup` route dispatches still fail `output-parity-mismatch` on `seo/<site-slug>/backlink-pulls/<run_id>` outputs_written literals — owned by `backlink-run-identity`, noted in plan.md D8.
- `subroutineWarnings` remain non-blocking; the new rule is additive (D3).

## Unverified criteria

None — both done-criteria green on head.
