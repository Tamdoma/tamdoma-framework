# Brief 3 (repair): owner record written only by the bound daemon

## 1. Goal

Repair review finding F1 (plan D3 refinement): in `.claude/browser-core/scripts/cdp-core.mjs` of the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/in-repo-adapter`, the daemon owner record must be written only by the daemon that successfully binds its socket — inside the `server.listen` callback — never before `listen`. Also repair review A N1: the `stopDaemons` refusal message should name the recorded owner path when known.

## 2. Numbered acceptance criteria

1. In `runDaemon` (`cdp-core.mjs` ~:2237), the `writeFileSync(op, …)` call moves from before `server.listen(sp)` into the listen callback (`server.listen(sp, () => { writeFileSync(op, …) })` or `server.on('listening', …)`). Record content unchanged: `{adapter_path, pid, started_at}`, mode `0o600`.
2. `stopDaemons` refusal message includes the recorded owner path when known: e.g. `Error: Daemon for <id> is not owned by this adapter (foreign, owner: <path>), refusing to stop` and `(unowned)` when no record exists.
3. Existing tests still pass; `daemon-ownership.test.mjs` gains one case proving the record is written by the bound daemon: start a fake server on `sockPath(targetId)` first (occupying the port), then invoke the daemon-spawn path is NOT required — instead prove at the unit level that no owner file exists before listen completes is not directly testable; the acceptable evidence is that `runDaemon`'s write sits inside the listen callback (source-level assertion in `cdp-core-cli.test.mjs` or a comment-free structural test is NOT required — the existing suite plus the code placement is sufficient). Skip criterion 3's extra test if no clean seam exists; state that in the report.
4. `node --test tests/unit/` in `.claude/browser-core` is green.

## 3. Read-first list

- `.claude/browser-core/scripts/cdp-core.mjs` — :2230-2240 (`runDaemon` tail: `unlinkSync(sp)`, owner write, `server.listen`), :2355-2380 (`stopDaemons` refusal branch)
- `.claude/browser-core/tests/unit/daemon-ownership.test.mjs` — existing ownership tests
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `cdp-core.mjs`: move the owner-file `writeFileSync` into the `server.listen` completion callback in `runDaemon`; extend the `stopDaemons` refusal `stderr` line to include `, owner: <path>` when `readOwnerAdapterPath(targetId)` returns non-null.
- No interface changes; `daemonOwnership`, `readOwnerAdapterPath`, `ownerPath` already exist.

## 5. Do-not, reasons and exceptions

- Do not change the record schema, file name, mode, or deletion points — only the write timing and the stop message.
- Do not add client-side retry logic for the bind/write gap — the first client poll is ≥300ms after spawn (`DAEMON_CONNECT_DELAY`), which already covers the sub-millisecond gap; adding machinery for it is YAGNI.
- Do not touch `getOrStartTabDaemon`'s refusal semantics — foreign/unowned refusal stays immediate and non-retryable.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions exist because the repair is deliberately minimal — the defect is write timing, not the refusal model.

## 6. Ordered steps

1. Move the owner write into the listen callback in `runDaemon` → criterion 1.
2. Extend the `stopDaemons` refusal message with the owner path → criterion 2.
3. Run the changed-test command; paste green output → criterion 4.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/in-repo-adapter/.claude/browser-core && node --test tests/unit/
```

## 8. Done-when, evidence and report

Criteria 1, 2, 4 hold; criterion 3 either evidenced or explicitly waived with reason; green `node --test tests/unit/` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
