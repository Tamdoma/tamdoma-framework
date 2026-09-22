# Review B: content-weave-ban-inputs (check.review)

Blind review; peer review not read or awaited. `debate: no`, so missing debate artifacts are expected.

- Base: `e75bc9a61`
- Reviewed head: `92c08936e` (worktree clean, commit holds exactly the 7 planned files, none under `issues/`, no co-author)

## Findings

None. No Fix, no Nit.

## Checks performed

- Plan D1-D10 vs diff: map entries exact order (D1); `.claude/`-first branch with trailing slash via canonical `repoRoot()`, function exported, other rules untouched (D2); hardcoded-literal build/resolve pair, map entry, extended Usage, no existence check (D3); runbook row 10 verbatim, rows 8/11 byte-identical (D4); sync export with single union computation and `fragment = bannedWordSystemPrompt(tokens, [])`, patterns/threshold never read, CLI JSON contract, mirrored module guard (D5); all four halt strings exact (D6); subroutine steps invoke the CLI and state both live shapes, frontmatter byte-identical, `layout_plan_path` kept (D7); 3 appended wrapper tests with none modified, new `bun:test` file in the specified shape (D8).
- Design exclusions hold: no data-file change, no new operator input, no `per-site-dispatch.ts` change, no `layout_plan_path` removal.
- AC1-AC4 all satisfied; L1 open limitation honestly carried in the report.
- Tests vs criteria: real files and real subprocesses throughout, no mocks of units under test. The `MISSING_INPUT` doc assertion targets a fixed halt-code literal, allowed under the fixed-reference exception. Temp-root file mirroring in wrapper tests is sound (the copy throws if a shipped file is missing) and documented.
- Unchanged behavior pages opened and accurate: `kit/quickref.md` banned-path lines, SKILL.md Startup `MISSING_INPUT`, `preflight.md:60`, blueprint Phase Contracts rows referencing the map and wrapper. No AREA.md in the diff. Report makes no lesson claim.
- `biome check` on all 4 touched `.ts` files: exit 0, no diagnostics (quote style is not a defect).
- B's direct repair (non-object JSON guard + null-shape assertion) is a 2-line edge-case fix inside plan scope, committed in the reviewed head and covered by the rerun below.

## Verification evidence (rerun by reviewer at 92c08936e)

- `bun test ./.claude/skills/write-satellite-content/test/` → 5 pass, 0 fail, 2 files.
- `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts` → 17 pass, 0 fail.
- Live scenario: `content-weave-handoff-inputs net-review site-review` prints both absolute existing paths; fragment CLI on shipped files prints 70 sorted tokens starting `amplify impact...` with `delve`/`delve into` unioned.
- Report's `hooks:parity` (17 pass), `contracts:verify` (ok), `hooks:selftest` (1543 pass, 0 fail) accepted as run at this same head; not rerun.

## Verdict

`ready`
