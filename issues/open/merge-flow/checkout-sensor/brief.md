# Brief: checkout-sensor

## What
A checkout guard wraps hooks:selftest. It fails when the run changed the content of a tracked file, added an untracked file (each path, not collapsed directories), or created anything under `.spec/` in the real checkout. A failed git read on the real checkout is an error, not a pass. The existing sentinel guard (`.claude/hooks/scripts/run-with-root-state-guard.ts`) and its callers framework:verify and hooks:verify keep their current behavior. (A,B,C)

## Why
Today the guard watches one sentinel, `.spec/orchestrator/state.md`, and only for absent→present. A test that writes any other checkout file passes unseen, and so does a child process whose env was built from scratch and lost the sandbox. The `.spec` red of 2026-10-10 was caught only by a fresh checkout. Consumes check-scratch's relocated scratch roots: once they are merged, selftest owns no legitimate checkout writes, so any write is a defect.

## Done-criteria
1. A selftest run that changes the content of a tracked file in the checkout fails, naming the path, also when that file was already modified before the run. (B)
2. A selftest run that creates an untracked, non-ignored file in the checkout fails, naming the path, also inside an already untracked directory. (B)
3. A selftest run that creates any file under `.spec/` in the checkout fails, naming the path. (C)
4. A selftest run that leaves the checkout unchanged passes the child's exit status through unchanged, and pre-existing changes it did not touch are not violations.
5. When git cannot read the checkout status, the run fails, naming the git command and its error.
