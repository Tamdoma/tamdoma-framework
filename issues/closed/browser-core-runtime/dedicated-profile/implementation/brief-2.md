# Brief 2: docs, integration test, live verification

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/dedicated-profile`
All paths below are relative to that worktree. Brief 1 has landed: `getWsUrl` now auto-launches, `browser-pin.json` exists, `ProfileUnusableError` and `incompatible_override` exist.

## 1. Goal

Implement plan D8 (doc/message corrections outside cdp-core.mjs) and the rest of D10 (integration test + mandatory live run). Plan decisions D1-D7 are already in code.

## 2. Acceptance criteria

1. `browser-core.mjs` :303 `runEngine` comment no longer references the "Allow debugging?" modal.
2. `.claude/browser-core/SKILL.md` :113-114 — `CDP_PORT_FILE` and `--port` descriptions no longer say "checked before all profile paths"; they state discovery is bound to the owned dedicated-profile browser (foreign port file → `incompatible_override`; `--port` only pins the dedicated browser).
3. `.claude/skills/_shared/subroutines/connectors/browser-automation.md` :30 prerequisites bullet — the "Allow debugging?" sentence is replaced with the measured behavior: no approval dialog on `--remote-debugging-port`, no automation infobar without `--enable-automation`; enterprise policy disabling remote debugging is an error. Do NOT edit the `dev-cf-workers-setup` copy (it has no such claim).
4. `.claude/browser-core/tests/integration/launch.test.mjs` extended: after `launch`, `browser-pin.json` exists with `profile_dir` equal to the launched profile; new case (skipped when no binary): clean runtime dir, `list` with no prior `launch` auto-starts the browser and prints a page list.
4b. `.claude/browser-core/tests/integration/port-flag.test.mjs` updated: its two failing cases (`browser-core --port <N> list_tabs writes runtime DevToolsActivePort`, `cdp-core list connects via CDP_PORT_FILE when Chrome picks the port`) assert the old foreign-browser override behavior the plan removed. Rewrite them to assert the new contract: `--port`/`CDP_PORT_FILE` pointing at a foreign Chrome (user-data-dir ≠ dedicated profile) exits non-zero with `incompatible_override` in stderr and writes nothing to the runtime dir; a `--port` pointing at a browser launched on the dedicated profile still works.
5. Mandatory live run (criterion 5 of the leaf): with a fresh `BROWSER_CORE_RUNTIME_DIR` and no `launch`, run `node .claude/browser-core/scripts/browser-core.mjs list_tabs` — the dedicated browser must start automatically; then `open_tab`, `navigate <target> https://example.com`, `snapshot <target>` complete with zero clicks; a second `list_tabs` reuses the same instance (same port). Record the Chrome version (`google-chrome-stable --version`). If a personal Chrome is running, confirm its `/json/version` port list is unchanged. Kill the launched browser afterward (`process.kill(-pid)` group kill) and clean the temp runtime dir.

## 3. Read-first list

- `.claude/browser-core/scripts/browser-core.mjs` :295-315, :369-412
- `.claude/browser-core/SKILL.md` :108-120
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` :28-34
- `.claude/browser-core/tests/integration/launch.test.mjs` (existing real-browser pattern, env pinning, group kill)
- `.claude/browser-core/scripts/cdp-core.mjs` — `browser-pin.json` shape, `getWsUrl` attach-or-launch (post-brief-1 state)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `scripts/browser-core.mjs`: comment fix only.
- `SKILL.md`: two line edits.
- `browser-automation.md`: one sentence replacement.
- `tests/integration/launch.test.mjs`: pin assertion + auto-launch case. Pin file: `RUNTIME_DIR/browser-pin.json`, JSON `{profile_dir, port, host, adapter_path, ws_path}`.
- `tests/integration/port-flag.test.mjs`: the two cases named in 4b. The launched-Chrome helper already takes `userDataDir`; pass the dedicated profile dir for the positive case and a different dir for the negative case.
- Live run: use `BROWSER_CORE_RUNTIME_DIR=$(mktemp -d)`; `CDP_PROFILE_DIR` unset so default `<runtime>/browser-profile` is exercised.

## 5. Do-not, reasons and exceptions

- Do not edit `cdp-core.mjs` logic or unit tests — brief 1 owns them; a defect found there is a mismatch return with evidence.
- Do not restore foreign-browser attach in `port-flag.test.mjs` — the plan's locked exclusion deletes it; the tests must assert rejection.
- Do not edit `.claude/docs/browser-default.md` or the `dev-cf-workers-setup` connector copy — plan notes N1/N2: no Allow claim exists there.
- Do not weaken criteria or tests; return a mismatch with evidence instead. Exception: revised brief from B.

## 6. Ordered steps

1. Doc/comment edits (files 1-3).
2. Integration test additions + port-flag rewrite; run `cd .claude/browser-core && npm run test:integration`.
3. Live run per criterion 5; paste real command output including Chrome version.
4. Advisory size: ~5 files, under 24 turns.

## 7. Commands

Changed tests: `cd .claude/browser-core && npm test`
Framework check: `AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65 && bun run hooks:parity && bun run contracts:verify` (run from worktree root)

## 8. Done-when, evidence and report

Criteria 1-5 green; live-run transcript pasted (commands + output + Chrome version + reuse evidence); integration output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
