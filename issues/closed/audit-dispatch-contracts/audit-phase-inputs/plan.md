# Plan: audit-phase-inputs

## Scope (locked)

Remove the `handoff` input declaration from the nine phase subroutines and add a blocking contracts-verify rule that refuses `handoff` as a subroutine input key. `debate: no`; synthesis direct from brief, design, and live surfaces.

## Decisions

- D1 — Minimal declaration removal: delete only the `- key: handoff` entry from each file's `inputs.required`; keep the rest of `inputs` (sections, optional keys, variants) byte-identical. `inputs.required: []` is left where `handoff` was the sole required key (crawl, meta-create-skill). Never delete the `inputs:` block: `loadSubroutineInputs` (subroutine-registry.ts:168) returns `null` on absent `inputs` and `resolveEffectiveInputManifest` (validate-handoff-schema.ts:1330) then substitutes the whole skill manifest — a silent manifest change this leaf does not own.
- D2 — Route topology verified against live `SKILL.md` routes: setup→`setup`, crawl→`crawl`, planning→`default` (only `default` carries `phases/whole-skill-planning`), validation→`default` (same), meta-create-skill→`default`. Backlink: `setup|pull|analysis|review`. No planning/validation-named routes exist; tests use the routes that actually resolve each phase subroutine.
- D3 — The contracts rule is a new blocking finding class in `contracts-verify.ts`: `handoffInputDeclarations: string[]` on `ContractsReport`, collected by a new collector scanning every `*subroutines/*.md` (the existing `collectSubroutineConformanceWarnings` walker shape, `_template` excluded) for `key === 'handoff'` in `inputs.required`, `inputs.optional`, and `inputs.variants[].required`. `toExitCode` returns 1 when non-empty; `runCli` prints a `contracts: verify failed` block with one ` - <finding>` per entry. Finding message names file and key and the reason: `.claude/skills/<s>/subroutines/<p>.md declares 'handoff' in inputs.<section> — the dispatch envelope is not an input`. Warnings stay warnings: promoting `subroutineWarnings` would break `contracts` on 14 pre-existing `outputs_written` shape warnings in backlink files.
- D4 — Admission handoffs are direct-mode with `route` override (apply-change-routes.test.ts:106 shape): `$schema/id/skill/mode=direct/route/objective/inputs/outputs{log_path,deliverable_dir}/verified_inputs`. `verified_inputs` = every input key (path inputs require it via `validateVerifiedInputs`; extra keys are warnings only). `inputs.business_data_path: '.spec/shared/business/'` included for `test-*` skills (its absence is a warning; keeping it documents the orchestrator-carried input). No `inputs.handoff` anywhere — nested envelope refused.
- D5 — Path inputs are committed repo-relative fixtures: `ia_path` → `.claude/hooks/tests/fixtures/audit-phase-inputs/ia.md`; `manifest_path` (backlink) → `.claude/hooks/tests/fixtures/audit-phase-inputs/manifest.yaml`. `validatePathInput` requires existence at dispatch. `outputs.*` use `/.temp/...` — missing parent produces warnings only.
- D6 — Body rewording is bounded: the four backlink phase files carry `| handoff | object |` rows in "Required Inputs" tables (setup:66, pull:33, analysis:40, review:35). Remove the table row only; `handoff.inputs.*`/`handoff.outputs.*` envelope reads in step text stay (phases read the envelope; that is not a declaration). SEO/meta files need no body edits.
- D7 — Tests live in two new files under `.claude/hooks/tests/` (run by `hooks:selftest`, the blocking `selftest` check). `audit-phase-inputs.test.ts`: five admission cases, each asserts `resolveRouteEntries` returns the whole-skill phase and `validateHandoffSchema` returns `valid: true`. `handoff-input-contract.test.ts`: `verifyContracts` on a fixture tree whose subroutine declares `key: handoff` yields the finding (message names file and key) and `toExitCode === 1`; clean fixture tree yields none. New files avoid `Test-Change` trailer bookkeeping; if the contracts case is folded into `contracts-verify.test.ts` instead, the commit must carry a `Test-Change: <path> <source>` trailer.
- D8 — Conflict note for review: the backlink `setup` route also fails `output-parity-mismatch` on `seo/<site-slug>/backlink-pulls/<run_id>` outputs_written; that class is owned by `backlink-run-identity`/`seo-crawl-evidence` per the design's exclusions. Criterion 1 names only the five SEO/meta handoffs; this plan adds no backlink handoffs.

## Read-first

- `.claude/hooks/validation/validate-handoff-schema.ts` — lines 995-1033 (`Missing required input`), 1319-1340 (manifest merge + skill fallback), 1525-1580 (`validateRouteContracts`), 1695-1718 (`validateOutputPaths`), 1866-1902 (`valid` = zero errors; fit check skipped without `handoffPath`)
- `.claude/hooks/infrastructure/subroutine-registry.ts:140-190` — `loadSubroutineInputs` (absent `inputs` → `null` → skill-manifest fallback), `resolveRouteEntries`
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` — real boundary: `validateHandoffSchema(invocation.handoff, resolvedSkillName, ctx)`
- `.claude/workflow/scripts/contracts-verify.ts` — `validateSubroutineInputsShape` (150-215), `collectSubroutineConformanceWarnings` (250-278), `ContractsReport` (57-74), `verifyContracts` (1100-1160), `toExitCode`/`runCli` (1162-1225)
- `.claude/hooks/tests/contracts-verify.test.ts` — `setupFixture`/`baseTree`/`routedTree` helpers and the log-facts seeding trick
- `.claude/hooks/tests/apply-change-routes.test.ts` — handoff shape, `writeHandoff`, `resolveRouteEntries` + `validateHandoffSchema` pattern
- The nine phase files (D1) and their `SKILL.md` `routes:` maps
- `learnings/history/2026-10-08-foundation-example-route-drift.md` — prose/route drift precedent (docs stay consistent with the dispatch contract)

## Needed interfaces

- `resolveRouteEntries(skill, null, route)` → `{ route, entries }`
- `resolveEffectiveInputManifest(handoff, entries)` → `InputManifest`
- `validateHandoffSchema(handoff, skill, createHandoffValidationContext())` → `{ valid, errors, warnings }`
- `verifyContracts(root)` → `ContractsReport` (+ new `handoffInputDeclarations`); `toExitCode(report)` → `0|1`
- `extractFrontmatter(content)` — reused by the new collector, same as `validateSubroutineInputsShape`

## Waves

### Wave 1 (independent of each other; all land before checks go green)

- U1 — Remove `key: handoff` entries:
  `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-{setup,crawl,planning,validation}.md`,
  `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md`.
  Keep remaining inputs; leave `required: []` where `handoff` was sole required (crawl, meta-create-skill). No body edits needed.
- U2 — Remove `key: "handoff"` entries and the `| handoff | object |` table row:
  `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-{setup,pull,analysis,review}.md`.
- U3 — Blocking rule in `.claude/workflow/scripts/contracts-verify.ts`: `handoffInputDeclarations` field + collector + `toExitCode` + `runCli` output block (D3).

### Wave 2

- U4 — Proof fixtures: `.claude/hooks/tests/fixtures/audit-phase-inputs/{ia.md,manifest.yaml}` (tiny real files; must exist for `validatePathInput`). No dependency on U1-3; listed after them only so tests run green immediately at leaf end.

(Disjoint owned paths, no shared test resource: U1/U2/U3 share Wave 1.)

## Checklist

- [ ] Nine `key: handoff` entries removed; grep `key: *"?handoff"? *$` over `.claude/` returns zero
- [ ] Four backlink `| handoff |` table rows removed; no other body edits
- [ ] `ContractsReport.handoffInputDeclarations`, collector over `required|optional|variants[].required`, `toExitCode`, `runCli` failure block
- [ ] `.claude/hooks/tests/audit-phase-inputs.test.ts` — 5 admission cases (D2 routes, D4 shape)
- [ ] `.claude/hooks/tests/handoff-input-contract.test.ts` — tampered-tree refusal + clean-tree acceptance (D7)
- [ ] `.claude/hooks/tests/fixtures/audit-phase-inputs/{ia.md,manifest.yaml}`

## Done-criterion → proof map

| Criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (five handoffs admitted; refused on base) | `bun test ./.claude/hooks/tests/audit-phase-inputs.test.ts` (inside `selftest`) | missing entry removal, route drift, regression re-declaring `handoff` | seconds | any edit to the nine files, routes, or validator |
| 2a (checker refuses `handoff` input, names file+key) | `bun test ./.claude/hooks/tests/handoff-input-contract.test.ts` (inside `selftest`) | rule removed/renamed, section missed, message without reason | seconds | edits to contracts-verify collector or report |
| 2b (live tree accepts the nine post-removal) | `bun run contracts:verify` (inside `contracts` check) | a missed declaration or malformed frontmatter | seconds | edits to any subroutine frontmatter |

Recorded intended reds (base, `bun test` on the two new files, and `hooks:selftest`: 3672 pass / 8 fail — all eight are the new tests):
- `audit-phase-inputs.test.ts`: setup → `["Missing required input: handoff (Validated handoff-v1 object with scope=setup.)"]`; crawl → `scope=crawl and target_url.`; planning and validation (route `default`, merged manifest) → all four `Missing required input: handoff` errors; meta default → `skill creation inputs.`
- `handoff-input-contract.test.ts`: all three cases fail — `report.handoffInputDeclarations` is `undefined` (`toExitCode` has no field to consult).

## Verification

- `akrogon run-check --name selftest -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run hooks:selftest'"'"''`
- `akrogon run-check --name contracts -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run contracts:verify'"'"''`
- `akrogon run-check --name parity -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run hooks:parity'"'"''` (frontmatter edits can shift parity)
- Base-red reproduction for criterion 1 is already recorded in this plan's evidence: `route=setup/crawl` and meta `default` each fail solely `Missing required input: handoff`; `default` merges all four phase manifests and fails on all four.

## Human docs

No doc updates: no doc declares `key: handoff` (grep over `.claude/docs`, `.claude/guides`, `.claude/README.md`, `.claude/workflow` is empty). Body rows removed are inside the nine owned files, not separate docs.

## Known limitation (preserved, not fixed)

Backlink `setup` dispatches still fail `output-parity-mismatch` on `<site-slug>`/`<run_id>` outputs_written literals — owned by `backlink-run-identity`. The contracts rule will refuse *new* `handoff` input declarations repo-wide but does not gate `outputs_written` shape warnings (they stay warnings).
