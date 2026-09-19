# Review B: window-caller-identity

Base: `2eb1853642f01131b633efaa1c8d46a9b0d9360c`
Reviewed head: `f2d68eccd` `window-caller-identity: require agent_id for declared-output window writes`

## Verification evidence

- Diff inspected in full: 10 files, +173/−50. Matches plan checklist order and design's literal interface.
- `bun run hooks:selftest` — 1540 pass, 0 fail (run by B post-commit).
- `bun run hooks:typecheck` — pass. `bun run hooks:parity` — 17 pass. `bun run contracts:verify` — ok.
- `checksums.json` — touched-file hashes verified against current content (all 5 match); remaining churn is generator walk-order noise.
- Fixtures verified: `worker-print.json`/`worker-interactive.json` carry `agent_id` + `agent_type`; `main-print.json`/`main-interactive.json` carry neither; `tool_input.content` stripped to `"stripped"`. `live-run.md` documents both modes on claude 2.1.276.
- No `AREA.md` in the diff — area check not applicable.

## Criteria check

1. Fixtures committed, both modes, `agent_id` present on worker / absent on main — pass.
2. `HookStdinData.agentId`/`agentType` nullable, parsed in `hookStdinData` via `firstString` — pass. Malformed degrades to `null` (fail-closed), consistent with plan D1.
3. Admission is `non-empty agentId && matchDeclaredOutputWindow`; message carries `caller=` and `windows=` — pass. Default `caller = { agentId: null }` keeps existing callers compiling and means main.
4. Test matrix covers worker-inside (lane + direct), worker-outside, main-inside, main-no-window, orchestrator-owned — pass. Lane-level `runWriteLane(..., 'test-agent-1')` exercises the real stdin→parse→admit path.
5. Parity + contracts green — pass.

## Findings

- **N1 (Nit)** — `validate-orchestrator-work.ts:~196` inline comment in `decideSkillOutputPath` still reads "hook input carries no caller identity." This leaf makes hook input carry caller identity; the line is now factually wrong and could mislead a future reader about the canonical-log carve-out's basis. One-line comment fix; no behavior impact.

## Verdict

`nits` — implementation satisfies all done-criteria; one stale comment.
