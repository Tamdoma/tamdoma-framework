# cleared-21afcb6d-c3d8-4dda-b265-44e36140e55d

Run `after-verify-capped` (run id 21afcb6d-c3d8-4dda-b265-44e36140e55d) was
stopped externally by the watch (operator-approved) at 2026-12-06 ~15:55 UTC,
about 69 minutes in, because machine load exceeded 150 on 32 cores and its
wall time would not be a fair measure. It printed no `check:` line.

Capture pair read: `capture-after-verify-capped-21afcb6d-…-out.log` /
`-err.log`. The run had completed the cheap stage and was inside core
(rest-a e2e-emdash-kit, rest-b factory-update in flight) when killed.

Discovery for this run (2026-12-06 15:56 UTC):
- `systemctl --user list-units --type=scope` — no scope unit matching the
  run id or name remains; the scope is fully gone.
- `ps` sweep for `run-verify-stages` and `framework:verify` — the only
  matches are other leaves' independent cheap runs (n1-released-trim-area,
  akrogon-lafa2f631bb68); nothing belongs to this run.
- `/sys/fs/cgroup/user.slice/user-1000.slice/user@1000.service/akrogon.slice/akrogon-land.slice/`
  holds no `21afcb6d` scope directory.
- No stray test browsers: the only chrome/chromium processes are the
  desktop's own (claude native host, discord, codex extension host), none
  spawned by this run.
- No outside writes to clean: the run is read-only verify work; nothing in
  its completed portion (cheap plus partial core) creates external state.
  Authenticated absence read: nothing to authenticate against — the leaf
  has no grants and no outside-service operations; local absence verified
  as above.

Nothing left to clean. The measurement is incomplete evidence and will be
re-run once machine load is under 32 per the operator-approved instruction.
