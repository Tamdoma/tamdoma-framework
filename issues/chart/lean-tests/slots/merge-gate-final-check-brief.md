# Final-shape check brief: lean-tests, fork merge-gate (slots B, C, D)

You hold your earlier merge-gate notes and rebuttal. The operator answered "go" to a smaller merge test set plus a full run on main. Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/merge-gate-final-shape.md` and check it against the code: akrogon `/home/ivan/Work/infra/akrogon/src/verify.ts` (`greenRun`, `resolvedOnMain`, `decideSlow`, `knownRedReceipt`, the base-compare path), `land.ts`, framework `issues/config.yaml`, `package.json`, `.claude/hooks/scripts/run-verify-stages.ts`, `.github/workflows/release-branch.yml`. No akrogon changes.

Answer only:
1. Does any part of the shape fail as written? Name the code that makes it fail and the fix.
2. Does the switching rule in item 1 (full run on shared wiring, unset base, empty or failed diff) still break akrogon receipt reuse, main-red clearing or slow alerts? If yes, what fixed command or rule avoids it?
3. Is anything missing that a leaf writer would need (selection rule, timer owner, lock check, ref name)?
4. Your verdict: agree, or agree with named changes, or object (say why).

Edit no file except your return file. Under 400 words. Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/merge-gate-final-<your slot letter>.md`, then run `hc send t4vv "done <your slot letter>: <absolute return path>"`.
