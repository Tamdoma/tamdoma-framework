# Review A: window-caller-identity

Base: `2eb1853642f01131b633efaa1c8d46a9b0d9360c` (`add issues`)
Reviewed head: `f2d68eccd` (`window-caller-identity: require agent_id for declared-output window writes`)
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected or present.

## Verification evidence

- `bun test ./.claude/hooks/tests/declared-output-window.test.ts` — 28 pass, 0 fail (rerun by A).
- `bun run hooks:typecheck` — pass (rerun by A).
- `AKROGON_BASE=2eb1853642f01131b633efaa1c8d46a9b0d9360c bun run hooks:parity` — 17 pass (rerun by A).
- `bun run contracts:verify` — ok; only pre-existing `test-audit-backlink-portfolio` fixture warnings (rerun by A).
- Checksums verified current: sha256 of all five changed hook files matches `checksums.json` (D8 satisfied).
- No `AREA.md` files in the diff; no area-path check required.
- `docs/reference-index.md` carries no entries for the changed files; workflow docs (`orchestrator.md`, `invoke-contract.md`, `handoff-schema.md`) already describe the window as authority for the forked skill's writes — consistent with the new rule, no stale pointers.

## Done-criteria check

1. **Live capture fixtures** — four fixtures under `.claude/hooks/tests/fixtures/window-caller-identity/`; worker-print (`aca62a587d02e3675`) and worker-interactive (`ac4151387db34ef94`) carry `agent_id`/`agent_type`; both main fixtures lack them. `tool_input.content` stripped. `implementation/live-run.md` documents both modes on Claude Code 2.1.276; halt gate passed. Met.
2. **Parse** — `hookStdinData` (`hook-logger.ts:154-155`) reads `agent_id`/`agentId` and `agent_type`/`agentType` via `firstString`, degrading absent/empty/malformed to `null` without throwing (D1). Met.
3. **Admission** — `validateWritePath` admits a skill-output Write only on non-empty `caller.agentId` AND `matchDeclaredOutputWindow`; `formatBlockMessage` emits `caller=<main|agent_id>` in meta and message before `owning_route=none`; header comment updated (D2, D3). Met.
4. **Tests** — caller-matrix test covers worker-inside admit, worker-outside block with `caller=worker-1`, main-inside block with `caller=main`, main-no-window block, orchestrator-owned allow; fixture parse test asserts worker identity and main `null` (D6). Edit lane carries `agent_id` through the same coercion (D7). Met.
5. **Blocking checks** — parity and contracts pass. Met.

Plan conformance: D4 capture wire sits after the `stdinResult.ok` guard before toolName routing, matching `pretool-skill.ts:38`; manual argv path defaults to main (fail-closed); D9 honored — presence check only, no dispatch-record matching; no changes to window coverage, TTL, or completion hooks.

## Findings

- **N1 (Nit)** — `main-print.json` fixture fidelity: `tool_input.file_path` ends in `.temp/mainFoiqJ1MXQkTG1iarVv9Wf` (the capture's `tool_use_id` suffix), not the `.temp/main-note.md` path `live-run.md` documents for that capture, and `content`/`tool_use_id` were dropped rather than stripped to `"stripped"` like the three sibling fixtures. Looks like a sloppy sanitization pass. The criterion-1 substance — a captured main-session Write with no `agent_id` — is intact, so this does not block.

## Reusable lesson candidate

For merge-time recording: a handoff `outputs.log_path` without a `YYYY-MM-DD-` filename prefix is blocked by the existing spec-path lane (`Malformed structured logs path`) — observed live in both modes; future live-run handoff fixtures should use prefixed log names.

## Verdict

`nits` — all five done-criteria met, blocking checks green, one cosmetic fixture-fidelity nit.

## Merge evidence (slot A)

- Rebase: `f2d68eccd` → `60020656d` onto `origin/main` `3576ca852` (`legal-source-embed`), clean, no conflicts. Prior `AKROGON_BASE` `2eb185364`; refreshed to `3576ca8522363041491ae3dbc309456a8237efbc`.
- `bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing `test-audit-backlink-portfolio` warnings only).
- `AKROGON_BASE=3576ca852… bun run hooks:parity` — 17 pass, 0 fail (test_changed).
- `bun run hooks:selftest` — 1540 pass, 0 fail, 101 files.
- Lesson recorded: `learnings/LESSONS.md` + `learnings/history/2026-09-19-handoff-log-path-date-prefix.md` in the registered checkout (uncommitted, for operator).
