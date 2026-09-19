# Review A: docs-lookup-points

- Base: `a948138732f0c8d081eed63481e58aac7e474b2c` (AKROGON_BASE)
- Reviewed head: `462687177` (single commit, 16 files, clean worktree)
- Debate artifacts: none (`debate: no`; none expected)

## Verification evidence

- `bun test ./.claude/hooks/tests/skill-registry.test.ts ./.claude/hooks/tests/inject-context.test.ts` — 17 pass, 0 fail (rerun).
- `bun run hooks:parity` — 17 pass, 0 fail (rerun).
- `bun run contracts:verify` — `contracts: ok`; warns are pre-existing `test-audit-backlink-portfolio` malformed `outputs_written`, unrelated to this diff (rerun).
- `bun run hooks:selftest` — 1500 pass, 0 fail across 101 files (rerun).
- Checksums: `bun .claude/hooks/scripts/generate-checksums.ts` rerun; only `_generated` timestamp changed, all 218 file hashes match disk. Committed checksums are in sync (file restored after check).
- AREA.md check: no AREA.md in the reviewed diff — vacuous.
- `git status` clean; no `issues/` artifacts in the worktree.
- `.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt` exists, contains `4.54.0` (the `file:` version_source target).
- `dev-build-astro/SKILL.md` is 493 lines, under the 500-line scanner threshold; report's size-gate rationale for flow-style compaction confirmed.
- Live-run evidence under `implementation/evidence/` inspected via `summary.md`: direct run = 1 preload pass, 4 connector invocations, 0 on-demand; batch run = 0 invocations, 2 turns, reads limited to `work.items` paths; repair run = 1 lookup turn, 3 turns, output reflects the answer (`ClientRouter`); blocked run = 4 `DOCS_UNAVAILABLE`, continued past preload, no docs-caused halt; transcripts excerpt-stripped, fixture logs carry no fetched excerpt text.
- Connector contract `connectors/context7.md` has no `boundary` input — callers naming the boundary in prose matches the live contract; the plan's `boundary:` interface line is descriptive, not a contract requirement.

## Judgment against plan/design

- D1/D2 — `DocsEntry`, `SkillInfo.docs`, `parseDocs` (drops malformed entries, `installed|file|literal:.+` gate), `registry-docs-invalid` WARN, `docs: null` in the YAML-error fallback: all present. One WARN per skill on any drop rather than per-entry — same warn-and-null pattern as `argument-kind`; consistent with D2's intent.
- D3 — `_template/SKILL.md` commented `docs:` block: entry shape, three `version_source` forms, ≤5 cap, preload-once line. Present.
- D4 — `_principles.md` gains the three boundaries, name-the-boundary rule, preload-once/reuse, metadata-only logging; `README.md` gains the same rule beside the connector table. Present.
- D5 — `dev-build-astro` declares 4 `docs:` entries; `environment-check.md` Step 0 preloads once per entry with `installed:` resolution node_modules → declared spec → `ASTRO_BASELINE`; dependency-selection boundary named before skip-setup and on installed-vs-baseline drift; `plugin-dependency-setup.md` names `dependency-selection` at Step 5; `component-build.md` names `version-sensitive-api`/`erroring-pattern` at Steps 4/6. Present.
- D6 — `arch-create-analytics-config` declares gtm/ga4 `literal:` entries; `api/fetch-docs` moved before `planning/generate-desired-state` in routes `default`/`plan` and the Phase 4/6 block; `fetch-docs.md` Step 1 reads the declared list (fixed topics removed); output template is metadata-only. Present.
- D7 — `dev-cf-workers-deploy` declares the wrangler `file:` entry and names the `version-sensitive-api` boundary at `prep/emit-deploy-config`. Present.
- D8 — `inject-context.ts` `Frontmatter.docs`; batch mode emits `## Docs declarations` after libraries, before subroutines; `emitFm` is the parent's frontmatter in batch mode; direct mode unchanged. Present.
- D9 — `dev-assemble-batch` Work section: no preload, at most one lookup turn between read and write, `Turns:` reflects actual count, metadata-only logging. Present.
- D10 — live `claude -p` runs recorded; deviations (4 invocations batched in one Bash call; blocked-run log claimed one on-demand lookup the transcript doesn't show) are documented in report-5/summary and do not undermine criteria 5/7.
- D11 — checksums regenerated last; verified in sync.
- D12 — limitations recorded in the report.
- Design exclusions respected: `connectors/context7.md` and `kit/astro-baseline.mjs` untouched.
- Tests assert parsed structures and section presence, not prose wording; no mocks of the unit under test.

## Findings

### Fix

None.

### Nits

- N1 — `dev-assemble-batch/SKILL.md` says a lookup turn is allowed when "the preloaded parent evidence does not answer it". Workers receive `docs:` declarations only — evidence cannot cross a fork (locked design), so no preloaded evidence exists in the worker. The operative rule (at most one lookup turn) is unaffected; the wording could mislead a worker into expecting evidence that is not there.
- N2 — D1 and `_template` document "at most five entries per skill", but `parseDocs` does not enforce the cap. D2's drop conditions do not include it and no current skill exceeds it; a contract-vs-enforcement gap only.

## Verdict

`nits` — implementation matches the plan's decisions, criteria, and checklist; both findings are wording/contract gaps with no behavioral defect.

## Re-check after check.fix (round 1)

- Prior reviewed head: `462687177`. Repair head: `d7c6a662a` (`fix(docs-lookup-points): drop stale fetch-docs inputs manifest, checkable batch lookup trigger`).
- Scope: repair diff `462687177..d7c6a662a` only — 2 files, +3/-16.

### Repair diff judgment

- `dev-assemble-batch/SKILL.md` — N1 fixed: the lookup-turn condition now reads "the worker cannot answer it from the injected context (declarations, libraries, subroutine docs)", which matches the locked design (declarations cross the fork, evidence does not).
- `fetch-docs.md` — stale `inputs:` manifest (`container_type`, `tracking_spa_mode`, `consent_mode`) dropped; description and Input table now name `skill.docs`. Consistent with the declared-list preload the initial diff introduced; no remaining references to the removed inputs inside the subroutine.

### Earlier findings

- N1 — resolved by this repair.
- N2 — unchanged: `parseDocs` still does not enforce the documented ≤5 cap; remains a contract-gap nit.

### New findings from the repair

- N3 (nit) — `arch-create-analytics-config/SKILL.md` catalog row (:181) still lists `container_type, tracking_spa_mode, consent_mode` as `api/fetch-docs` key inputs after the repair dropped them from the subroutine. Doc-table staleness only; the subroutine reads `skill.docs` and functions correctly.

### Verification

- `bun run contracts:verify` — `contracts: ok`, same pre-existing warns (rerun after repair).
- `bun run hooks:parity` — 17 pass, 0 fail (rerun after repair).
- `git status` clean.

### Re-check verdict

`nits` — repair resolves N1, introduces no blocking defect; N2 and new N3 are doc-level nits.

## Merge rebase (slot A)

- Rebase target: `origin/main` `2c7dd8cfda732b9cfd41ccc2eb095c7c2ef7df1a` (`Bash guard repair: dotdot tokens and failed cd`).
- Prior reviewed head: `d7c6a662a`.
- Resolved head: `d842da121`.
- `git range-diff a948138732..d7c6a662a origin/main..d842da121`: `1: 462687177 ! 1: 486eeeb36`, `2: d7c6a662a ! 2: d842da121` — same patches; differences confined to `checksums.json` regeneration.
- Conflict: `.claude/hooks/checksums.json` only (upstream hook-tree changes). Resolved by regenerating against the rebased tree (`bun .claude/hooks/scripts/generate-checksums.ts`, 218 checksums).
- Post-rebase checks (`AKROGON_BASE=2c7dd8cfd`): `hooks:parity` 17/0, `contracts:verify` ok (pre-existing warns), `test_changed` ok, `hooks:selftest` 1528/0.
