# Review A: opus-effort-pins

Base: `661df5789552efe4c667a80e4c3f3c1f42072e3c`. Reviewed head: `2909ae1a9`. Debate: no (no positions/rebuttals expected). Diff: 89 modified + 4 new files, all under `.claude/`; no `issues/` paths; worktree clean.

## Verification evidence

- `bun run contracts:verify` → `contracts: ok` (23 pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, untouched by this leaf).
- `bun run hooks:parity` → 17 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/contracts-verify.test.ts` → 45 pass (T30-T44 cover all 13 named findings plus both passing edges).
- `bun test --isolate ./.claude/hooks/tests/skill-effort-pins.test.ts` → 4 pass (pin table, nested exclusion, byte-identical regeneration).
- `bun test --isolate ./.claude/hooks/tests/check-slot-scratch-run.test.ts` → 9 pass.
- `bun run hooks:selftest` → 1574 pass, 0 fail, 103 files.
- `bun run hooks:typecheck` → clean.
- Live pins counted on disk: 83 top-level `SKILL.md`, all `claude-opus-5-5`; efforts 6 high / 10 low / 67 medium, matching the design table exactly (high: admin-design-mini-blueprint, arch-create-ia, arch-create-wireframe, test-audit-journey-strategy, test-audit-technical-seo, write-draft-landing-copy; low: 5 W2-A + 3 S-A + 2 retired notices).
- `_template/SKILL.md` → `claude-opus-5-5` / `medium`, comments kept. `make-batch-slots.sh` heredoc carries the pins; all 5 slots regenerated identically. 3 `meta-create-skill` scaffolds at `claude-opus-5-5` / `medium`. 10 `batch:` workers all medium, equal to slot pins.
- Scratch artifact `.temp/opus-effort-pins/slot-scratch-run.json`: `pass: true`, 5 assistant entries all `claude-opus-5-5` / `medium`, host 2.1.280, contrasting sonnet/high session `ca598c68`. `.temp/` is gitignored; nothing stray committed.
- AREA.md surfaces: no AREA.md in the diff. All paths named by `.claude/skills/AREA.md`, `.claude/workflow/AREA.md`, `.claude/hooks/AREA.md` exist. No documented behavior changed.
- Oracle code read against D1-D5/D11/S1-S2: rules match; `verifyContracts` override param is test-only and backward compatible; existing `model pinned without effort` rule untouched.

## Findings

### Nits

- N1: `bun run lint` exits 1 repo-wide. All 8 errors are in files this diff never touched (e.g. `hooks/index.ts`, `posttool-taskstop-skill.ts`, `content-weaver-contract.ts`); the 6 TS files this leaf touched lint clean. Pre-existing at base, so criterion 8's lint leg is unmet through no defect of this leaf. `lint` is not in the akrogon `checks` list, so it does not block.
- N2: `docs/reference-index.md` says "81 skills" while 83 top-level `SKILL.md` files exist. Stale at base (base also had 83); this diff changed no skill count. Doc/index authorship left to B.

### Fixes

None.

## Verdict

`nits` — all 8 acceptance criteria verified in substance; the only unmet literal criterion (lint) is pre-existing base failure outside this leaf's scope.

## Merge evidence (slot A, 2026-09-23)

- Worktree clean before merge; no outstanding changes to commit.
- Fetched origin; `origin/main` had advanced to `84efe5c80` (satellite-generator-opus). Rebased `2909ae1a9` onto it cleanly, no conflicts. Resolved head: `e0deac18a`. Sibling touched zero `SKILL.md` files; pin state unchanged (`write-satellite-content` still `claude-opus-5-5` / `low`).
- Post-rebase `AKROGON_BASE`: `84efe5c802071a7a0e2f4c122ccb676855fd169b`.
- Checks on rebased head: `bun run hooks:parity` 17/0, `bun run contracts:verify` `contracts: ok`, `test_changed` legs green, `bun run hooks:selftest` 1574 pass / 0 fail.
- Push: `git push origin HEAD:main` → `84efe5c80..e0deac18a`, fast-forward. Verified `e0deac18a` is ancestor of `origin/main`.
- `akrogon phase opus-effort-pins merged --slot A` → `moved merged` (no "issue complete"; parent `opus-effort-tiers` still open, no broadcast).
- Learnings: no new entry. Both nits match existing lessons (2026-09-13 criterion-names-red-baseline-check; 2026-09-12 derived-list-duplication-in-docs).
