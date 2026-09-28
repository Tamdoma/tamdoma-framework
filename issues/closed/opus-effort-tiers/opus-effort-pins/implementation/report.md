# Implementation report: opus-effort-pins (slot B)

Base: `661df5789`. Head: `2909ae1a9`. Branch `opus-effort-pins`, clean. 89 modified + 4 new files, all under `.claude/`. No `issues/` paths on the branch.

## Changed files and reasons

- `.claude/skills/_shared/scripts/make-batch-slots.sh`: heredoc now writes `model: claude-opus-5-5` / `effort: medium` (plan D6).
- `.claude/skills/meta-batch-slot-{1..5}/SKILL.md`: regenerated with the script, +2 lines each, never hand-edited.
- `.claude/skills/_template/SKILL.md`: model to `claude-opus-5-5`, effort and comments kept.
- 75 live `SKILL.md` files: model to `claude-opus-5-5`; 6 to high, 8 live to low, rest medium (plan D7).
- `admin-apply-framework-update/SKILL.md`, `admin-schema-sync/SKILL.md`: gained `claude-opus-5-5` / `low` retired-notice pins.
- `meta-create-skill` scaffolds (`kit/skill-template.md`, `kit/partitioned-skill-template.md`, `whole-skill-default.md`): now `claude-opus-5-5` / `medium` (plan D8).
- `.claude/workflow/scripts/contracts-verify.ts`: effort oracle (16 entries), frozen operator list, `collectEffortOracleFindings`, `isSlotSkillName`, test-only `overrides` param on `verifyContracts` (plan D1-D5, D11, S1-S2). Existing rules untouched.
- `.claude/hooks/tests/contracts-verify.test.ts`: T30-T44 oracle fixtures (13 failing, 2 passing); `run()` passes an empty oracle so T01-T29 stay coverage-only.
- `.claude/hooks/tests/skill-effort-pins.test.ts` (new): pin-table test with embedded design table, nested-exclusion test, regeneration test.
- `.claude/workflow/scripts/run-slot-scratch.ts` (new): scratch runner writing the run receipt.
- `.claude/workflow/scripts/check-slot-scratch-run.ts` (new): pure `checkSlotScratchRun` plus CLI writing the artifact.
- `.claude/hooks/tests/check-slot-scratch-run.test.ts` (new): 9 checker fixtures.

## Commands run with results

- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok` (23 pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, untouched by this leaf).
- `bun test --isolate ./.claude/hooks/tests/contracts-verify.test.ts`: 45 pass, 0 fail (red shown first: T30 failed before the oracle landed).
- `bun test --isolate ./.claude/hooks/tests/skill-effort-pins.test.ts`: 4 pass, 0 fail (red shown first on a wrong-pin fixture).
- `bun test --isolate ./.claude/hooks/tests/check-slot-scratch-run.test.ts`: 9 pass, 0 fail.
- `bun run hooks:selftest`: 1574 pass, 0 fail across 103 files.
- `bun run hooks:typecheck`: clean.
- `bun run lint`: fails at base too (verified via `git stash`: base exits 1 with pre-existing errors elsewhere). The 6 TS files this leaf touched pass `biome lint` with exit 0 (warnings/infos only). No new lint errors.
- Pin counts: 83 `model: claude-opus-5-5` lines; efforts 6 high / 10 low / 67 medium.
- Live scratch: `run-slot-scratch.ts --consumer .temp/opus-effort-pins-live` (sonnet/high session `ca598c68-…`), then `check-slot-scratch-run.ts --receipt … --child <receipt child path>` exits 0. Artifact `.temp/opus-effort-pins/slot-scratch-run.json`: `pass: true`, 5 assistant entries all `claude-opus-5-5` / `medium`, `host_version 2.1.280`. Receipt at `.temp/opus-effort-pins/run-receipt.json`. Both gitignored, uncommitted.

## Worker notes folded in

- Brief 3 M1: brief wrote `OPERATOR_2026-09-23` (invalid TS identifier); worker used `OPERATOR_2026_09_23` per the design doc. Accepted.
- Brief 3 M2: a non-oracle non-medium pin emits both `effort-mismatch` and `non-medium-without-basis`. All 13 named strings fire as specified. Accepted.
- Brief 5: consumer needed `git init` plus `integrations/`/`shared/` copies beyond "copy `.claude/`" for the copied slot and hooks to function. Scratch-only, nothing committed.

## Known limitations

- A non-empty `paired_check` record passes only the mechanical check; W4-A content stays a review judgment (plan open limitation).
- `--child` not equal to the receipt path maps to `unrelated-child`; no dedicated code.
- Regen test needs `git`, `bash`, `jq` on PATH.

## Unverified criteria

None. All 8 brief criteria verified. Repo-wide `bun run lint` is red at base (pre-existing); this leaf adds no new lint errors.
