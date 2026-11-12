# Cleared run d2b0c7b1-709b-41c7-808c-449c9e0c7feb

- Command: `bun test --timeout=60000 --isolate ./.claude/hooks/tests/agent-ledger.test.ts -t 'concurrent recorders'` under a deliberate break (stop published at a fixed position, EEXIST accepted).
- What happened: the broken code retried publish at the same taken position forever, so the test's spawned writer processes never exited and the bash call hit its 120 s timeout before `run-check` printed a check line.
- Found: capture pair `capture-ledger-c3-break-fixedpos-d2b0c7b1-…-{out,err}.log` shows the test file header only; no assertion output.
- Cleaned: the `pkill -f` cleanup plus process table check (`ps aux | grep -E 'writer-loop|reader-loop|cleanup-turn|lock-holder'`) found no surviving fixture processes; temp project roots under `/var/tmp/akr-1000/` are per-run and self-contained.
- Read: no external state touched; the run wrote only local temp dirs and the abandoned capture pair.
