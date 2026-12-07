# o1-B (blind)

O1, with one change. O2 alone leaves the same work.

Risks (`OD` = `.claude/hooks/tests/verify-on-demand.txt` on origin/main):
- R1 `OD:27` is `dev-build-astro/scripts/verify-variant-parity.ts`, the bound `parity` gate (`.claude/skills/dev-build-astro/verification-gates.json:437`). Deleting it removes a product gate.
- R2 `OD:99` `run-fixture-network.ts` is imported by a product script (`.claude/workflow/scripts/capture-chain-evidence.ts:44`). `OD:57` `renderer-sweep-gate.ts` and `OD:9-15,101` also sit under product `scripts/` folders.
- R3 The kept list is a floor, not the full only-catcher set (`issues/open/lean-tests/test-trim/cut-heavy-astro-deploy/design.md:263`). Fast cases in mixed files die with the file.

Change: the script deletes a listed path only when no file outside tests imports, spawns or names it. It commits that caller table. Paths with a caller go to the small leaf, which strips only the heavy mode.

Seats: stop all 4 before the commit. Replacements already written move to the small leaf. The two satellite trim leaves rebase, and retire if nothing is left.
