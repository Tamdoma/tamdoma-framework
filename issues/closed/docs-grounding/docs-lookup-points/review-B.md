# Review B: docs-lookup-points

Base: `a948138732f0c8d081eed63481e58aac7e474b2c` · Reviewed head: `462687177` on `docs-lookup-points`

## Verification evidence

- `bun run hooks:parity` — 17 pass, 0 fail (B ran post-commit).
- `bun run contracts:verify` — `contracts: ok` (pre-existing warns only).
- `bun run hooks:selftest` — 1500 pass, 0 fail (B ran post-commit).
- `bun run hooks:typecheck` — clean.
- `scan-skill-shape --json` — dev-build-astro `size: ok` at 493 lines, 0 violations.
- Live-run evidence under `implementation/evidence/` reviewed: direct preload 4 calls, batch 0 lookups/2 turns, repair 1 lookup turn/3 turns, blocked run `DOCS_UNAVAILABLE` + no halt; transcripts excerpt-stripped.
- Reproduced F1: `validateHandoffSchema` on a minimal `arch-create-analytics-config` direct handoff → `Missing required input: container_type`, `tracking_spa_mode`, `consent_mode`.

## Findings

- **F1 (Fix)** — criterion 4 / broken contract. Adding `api/fetch-docs` to routes `default`/`plan` makes its `inputs.required` (`container_type`, `tracking_spa_mode`, `consent_mode`) part of the effective handoff manifest via `resolveEffectiveInputManifest` flatMap (`validate-handoff-schema.ts:1178-1197`, enforced at :1605-1610). Those inputs are derived in-run by `decisions/container-type` and `prep/analyze-requirements`; no handoff carries them, so every `default`/`plan` handoff for this skill now fails `handoff-schema-invalid`. At base the subroutine ran inside the Phase 6 process block and was never a route entry, so the manifest was dormant. The reorder is required by the criterion; the repair is removing the stale `inputs.required` block from `fetch-docs.md` (the declared-list change already made those inputs dead — the subroutine reads `skill.docs`, not `container_type`/`tracking_spa_mode`/`consent_mode`).
- **N1 (Nit)** — `dev-assemble-batch/SKILL.md` lookup-turn condition says "the preloaded parent evidence does not answer it", but workers receive `docs:` declarations, not evidence; the condition is uncheckable as written. The operative rule (at most one lookup turn on a boundary question from turn-1 content) is correct and the live repair run behaved correctly.
- **N2 (Nit)** — `fetch-docs.md` frontmatter description still reads "Retrieves GTM dataLayer docs, consent mode docs, and SPA tracking docs", stale after the declared-list change; the `## Input` table also still lists the removed inputs.

## Verdict

`fix` — F1 is a reproducible blocking defect introduced by the diff.
