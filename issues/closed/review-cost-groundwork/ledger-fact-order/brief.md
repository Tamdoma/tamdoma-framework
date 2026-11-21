# Brief: ledger-fact-order

## What

`factNames` in `.claude/hooks/tests/agent-ledger.test.ts` returns directory entries in sorted order, so the test no longer depends on the filesystem's readdir order.

## Why

On a host whose `/tmp` is tmpfs, "criterion 2: recording while the state lock is held > all five recorders save under a held lock" fails at agent-ledger.test.ts:211, which compares two entries in order (charting-proofs P2; also seen in fable-design-pins readiness.yaml). The fix is in the #729 change set (Tamdoma/tamdoma-framework#729).

## Done-criteria

1. Recording facts while the state lock is held saves all five recorders' facts in a result that does not depend on directory listing order: it passes on this host with `/tmp` on tmpfs, where it fails on main (red first, charting-proofs P2).
