# Implementation report: docs-lookup-points

Base: `a948138732f0c8d081eed63481e58aac7e474b2c` · Head: `462687177` on `docs-lookup-points` · Mode: subagents (5 sequential workers)

## Changed files and reasons

- `.claude/hooks/infrastructure/skill-registry.ts` — `DocsEntry` export, `SkillInfo.docs`, `parseDocs` (drops malformed entries, warn-and-null via `registry-docs-invalid`), `docs: null` in the YAML-error fallback (criterion 1, D1–D2).
- `.claude/hooks/tests/skill-registry.test.ts` — `test-docs-valid`/`test-docs-malformed` fixtures, `validDocs`/`malformedDocs` probe fields, negative-test assertions (criterion 1).
- `.claude/skills/_template/SKILL.md` — commented `docs:` block: entry shape, three `version_source` forms, ≤5 cap, preload-once line (criterion 1, D3).
- `.claude/skills/_shared/subroutines/connectors/_principles.md` — three decision boundaries as the only on-demand triggers, name-the-boundary rule, preload-once/reuse, log-metadata-only (criteria 2, 6; D4).
- `.claude/skills/_shared/subroutines/README.md` — same boundary rule beside the connector table (criterion 2).
- `.claude/skills/_shared/scripts/inject-context.ts` — `docs` on `Frontmatter`; batch mode emits `## Docs declarations` (parent entries verbatim) after libraries, before subroutines; direct mode unchanged (criterion 5, D8).
- `.claude/hooks/tests/inject-context.test.ts` — batch test: `dev-assemble-batch` emits the parent's 4 entries; `write-batch` emits none (criterion 5).
- `.claude/skills/dev-build-astro/SKILL.md` — `docs:` (4 entries, flow style — the file was exactly at the 500-line scanner threshold; `shared_inputs`/`unique_inputs`/`parallel_notes` compacted to flow/one-line to stay under, 493 lines) (criterion 3, D5).
- `subroutines/phases/environment-check.md` — Step 0 preload (one connector call per `docs:` entry, `installed:` resolution via node_modules → declared spec → `ASTRO_BASELINE`) + dependency-selection boundary before skip-setup and on installed-vs-baseline drift (criterion 3).
- `subroutines/phases/plugin-dependency-setup.md` — `dependency-selection` boundary at Step 5 (criterion 3).
- `subroutines/phases/component-build.md` — `version-sensitive-api`/`erroring-pattern` boundary at Steps 4/6 (criterion 3).
- `.claude/skills/dev-assemble-batch/SKILL.md` — no preload, at most one lookup turn between read and write turns, `Turns:` counts it, metadata-only logging (criterion 5, D9).
- `.claude/skills/arch-create-analytics-config/SKILL.md` — `docs:` (gtm/ga4 `literal:` versions); `api/fetch-docs` before `planning/generate-desired-state` in routes `default`/`plan`, catalog row, and Phase 4/6 block (criterion 4, D6).
- `subroutines/api/fetch-docs.md` — Step 1 reads the declared `docs:` list (fixed topics removed); output template metadata-only; excerpts never persisted (criteria 4, 6).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — `docs:` wrangler entry (`file:.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt`) + `version-sensitive-api` boundary sentence for `prep/emit-deploy-config` (criterion 4, D7).
- `.claude/hooks/checksums.json` — regenerated last (D11).

## Commands run

- `bun test ./.claude/hooks/tests/skill-registry.test.ts` — red 2/1 then green 3/0 (worker 1).
- `bun test ./.claude/hooks/tests/inject-context.test.ts` — red 13/1 then green 14/0 (worker 3).
- `bun run hooks:parity` — 17 pass, 0 fail (all workers + B).
- `bun run contracts:verify` — `contracts: ok` (pre-existing test-audit-backlink-portfolio warns only).
- `bun run hooks:selftest` — 1500 pass, 0 fail (B, after size-gate repair).
- `bun run hooks:typecheck` — clean (B).
- `bun .claude/hooks/scripts/scan-skill-shape.ts --json` — dev-build-astro `size: ok`, 493 lines, 0 violations.
- Live `claude -p` runs (worker 5, evidence under `implementation/evidence/`):
  - Direct `dev-build-astro` (`data-extraction-prep` route): one preload pass, 4 connector invocations (one per `docs:` entry), 0 on-demand; expected `ZERO_PAGES` halt after environment-check.
  - Batch `dev-assemble-batch`: 0 connector invocations, 2 turns, reads limited to `work.items` paths.
  - Repair `dev-assemble-batch` (`failing_checks` spec raising a version-sensitive question): exactly 1 lookup turn (astro 7.3.3), 3 turns, written output reflects the answer (ClientRouter).
  - Network-blocked (curl shim exit 6): 4 `DOCS_UNAVAILABLE` warnings, run continued past preload, no docs-caused halt.
  - All transcripts saved excerpt-stripped; fixture logs contain no fetched excerpt text.

Worker reports: `implementation/report-1.md` … `report-5.md`; transcripts: `implementation/evidence/*.jsonl` + `summary.md`.

## Known limitations

- Preload fetches every declared entry even when no boundary is reached (≤5 lookups/run, accepted — plan D12).
- `literal:` versions drift until bumped manually; `installed:` reads declared/installed version, not lockfile transitives (plan D12).
- Direct/batched preload ran as 4 procedure invocations inside one Bash call; counts verified via internal `run` calls and log metadata (report-5).
- The live `claude -p` run's checkpoint hooks committed the worktree mid-verification as `532873f86` (with a `Co-Authored-By` trailer) merged via `72d130997`; B reset both branches and recommitted cleanly as `462687177`. Same mechanism as lesson 2026-09-12 (hooks act on the live worktree during real runs).
- `CONTEXT7_API_KEY` absent from `.env` — optional; connector works unauthenticated (plan Operator actions).

## Repair round 1 (review-B F1, N1, N2)

Commit `d7c6a662a` on top of `462687177`.

- `fetch-docs.md` — removed the stale `inputs.required` block (`container_type`, `tracking_spa_mode`, `consent_mode` are derived in-run; as a route entry they were flatMapped into the effective handoff manifest and blocked every `default`/`plan` handoff with `Missing required input`). Frontmatter `description:` and `## Input` table updated to the declared `docs:` list (F1, N2).
- `dev-assemble-batch/SKILL.md` — lookup-turn trigger reworded to a checkable condition (boundary question unanswerable from injected context); dropped the "preloaded parent evidence" phrasing (N1).
- Verification: repro `validateHandoffSchema` on a minimal `arch-create-analytics-config` direct handoff → `[]` for the three inputs; `hooks:parity` 17/0, `contracts:verify` ok, `hooks:selftest` 1500/0. Worker report: `implementation/report-fix-1.md`.

## Unverified criteria

None. Criteria 1–7 verified by the commands and transcripts above.
