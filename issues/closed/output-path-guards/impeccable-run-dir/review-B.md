# Review B: impeccable-run-dir

Base: 819b4bc6f29fd3080161a20baa854c0e7fc02811
Reviewed head: 66e50b4446588cac63c5ddadb082b383cd219f88

## Verification evidence

- `bun run test:audit-design-impeccable` — 25 PASS (worker output, spot-verified).
- `bun test ./.claude/hooks/tests/validate-spec-path.test.ts ./.claude/hooks/tests/declared-output-window.test.ts` — 29 pass.
- `bun run hooks:parity` — 17 pass; `bun run contracts:verify` — ok; `bun run hooks:selftest` — 1500 pass.
- Harness evidence in `implementation/report.md`: run A wrote the pair at `mockups-impeccable-audit-2026-09-18-1/` with `Run directory:` in the log; run B (read-only parent) ended `VALIDATION_BLOCKED` with no embedded JSON. Verified the artifacts and both logs on disk in the harness temp project.
- `grep -rn run_root .claude/skills/test-audit-design-impeccable/` — clean.
- No AREA.md files in the diff; no area check owed.

## Findings

### Fix

- F1 — `kit/handoff.example.json` sets `inputs.phase_handoff_path` to `/.spec/workspaces/<workspace>/handoffs/mockups.json`. The spec-path lane accepts handoffs only under `orchestrator/handoffs/` (`validate-spec-path.ts:250-251`, workspace and root twins), so the canonical example teaches a path the validator rejects. Done-criterion 1 requires a canonical handoff example; an example carrying an invalid path fails that criterion. Correct path: `/.spec/workspaces/<workspace>/orchestrator/handoffs/mockups.json`.

### Nits

- N1 — `allocate-run-dir.ts` and `resolve-run-dir.ts` are not in the `skills:typecheck` file list, so they compile only under bun at runtime. Consistent with the existing list's coverage gaps; noted in the report.
- N2 — `validate-spec-path.test.ts` afterAll now busts `require.cache` for `.claude/hooks` and `_shared` modules to fix a pre-existing cross-file temp-root leak. Reasonable, but it is test-harness behavior change beyond the leaf's stated scope; acceptable as it repairs a real isolation bug the new combined run exposed.

## Verdict

fix — F1 is a concrete defect in a deliverable file.
