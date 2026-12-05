# akrogon lean-review proposals L1-L7: merged (A, B, C, D)

Sources: slots/akrogon-review-{A,B,C,D}.md. Proposals: /home/ivan/Work/infra/akrogon/issues/chart/solo-leaf-implement/slots/lean-review-merged.md.

## Agreed facts

- M1: `issues/config.yaml` has `implement: subagents`; installed akrogon accepts `inline`; nothing in framework depends on leaf workers (framework `subagent*` hooks guard Claude Code client dispatches, not akrogon seats) (B, C, D).
- M2: last merge verify (`satellite-render-test-audit/implementation/check-verify-1796454253573-3835749.log`): `test:emdash-conversion` 611 s, `framework:core-lane-b` 459 s, `rest-c` 446 s, `rest-b` 387 s, `hooks:selftest` 218-221 s, `test:variant-parity` 186-188 s (inside rest-d), `test:sb-hero-first-paint` 179-180 s (B, C, D). With emdash skipped the wall is lane-b, about 8.2 minutes; skipping the other three saves no wall time (B).
- M3: `renderer-sweep-gate.ts` fails closed only on unset base, failed git diff and unreadable `runtimes.json`; scan notes (unresolved dynamic imports, spawned CLIs) never trigger (B, C, D). 22 of 38 emdash test files spawn processes (B).
- M4: failing case titles in `issues/verify-runs.jsonl` start 2026-11-12 (B, C, D). A history scan takes 6 s and flags 495 of 946 live test files, because every fix leaf writes a red-first reproduction (B); a repo-wide grep hits 808 (C).
- M5: `posttool-read.ts` only calls `refreshLease`, which `pretool-read.ts` already calls; lease writes are throttled to one a minute (B, C, D).
- M6: akrogon's A seat runs pi and leaf seats run pi and codex, so `.claude/settings.json` hooks never run in a leaf; this is by design, since those hooks control client walks in Claude Code (B, C, D).
- M7: deadline waits: `chain-timeout.test.ts` 14.5 s + 62.5 s; also "startLocalEmDash resolves a start slower than 30 s" 73.9 s and form-delivery "c2 … after the deadline" 15.4 s (B, C, D).
- M8: `launchTestBrowser` starts one Chromium per call; test-cost took "one browser per lane/file with a fresh context per case/route" on 2026-10-13 (`issues/chart/test-cost/forks/browser-cost.md`) (B); no record holds launch seconds (B, D).

## Placement

- P1 (L1): lean-tests, finding on cut-rule 2026-12-05 item 2 and the CHART pending step; operator question Q1 (A, B, C, D). The akrogon merge alone changes nothing in framework (B, C, D).
- P2 (L2): lean-tests, keep-or-change against the Destination "Full verify at merge stays"; operator question Q2 (A, B, C, D). Also against flaky 2 (emdash not parked out of verify) and the 2026-10-08 verify-speed decision "No dependency map or selector" (B).
- P3 (L3): finding in cut-rule; no question (A, B, C, D). Use: each area's delete list shows the flagged fix commits per file to the one reviewer; a flag is neither a keep reason (B: it would undo 1a, since regrowth 1a and signposts 3a keep reproductions as records) nor proof of no catch (D: no hit means unknown).
- P4 (L4): lean-walk-control intake; no question (A, B, C, D). Before cutting, test a competing session at the lease expiry boundary (D).
- P5 (L5): lean-walk-control intake; the gate list waits for N3 (A, B, C, D). C adds: dev-seat rules that must bind pi seats too (secrets, destructive operations, test tampering) as an N3 carry and an akrogon seed.
- P6 (L6): scope of the 4a lane-split leaf with the other deadline waits (M7): shorten, not delete (a 1a crash-and-kill keep reason), one planted break of tree cleanup and one of caller wiring; no question (A, B, C, D).
- P7 (L7): no pool now; the owning leaf measures launch time first (B, D). Place: finding in `forks/flaky.md` (B, D); C: defer to lean-astro-lane.

## Disagreements

- X1 · Q2 recommendation. B, D: keep full merge verify; the 4a split gives about 8 minutes on every merge, a gate only on some, and a gate on emdash needs a hand-kept path list the operator rejected. C: allow fail-closed path gating for the four suites with folder prefixes and shared/config fallbacks. D's alternative: one measured emdash selector trial in shadow mode.
- X2 · Q1 resume trigger. B: flip the key in the same step as `akrogon unpause`, once akrogon's `implement-seat-restart` and `inline-plan-steps` are merged; 4a's 60-minute cap is the only leaf-size rule. C: flip before unpausing. D: keep paused until the operator confirms; flip at re-handoff with smaller contracts; neither a YAML edit nor another repo's merge restarts anything on its own.
- X3 · P7 placement: flaky.md finding (B, D) or lean-astro-lane intake (C).

## Sources

- B: Every, Compound Engineering "CI coverage and efficiency", updated 2026-11-17: "an import graph alone cannot capture their dependencies"; replay of 50 commits selected full coverage for 31.
- C: arXiv 2611.34617, 2026-11-25, black-box test selection for agents: "Selecting a subset of tests can reduce testing costs".
- D: Jatz Distribution #126, merged 2026-11-20: fast selected feedback on PRs, full run as the required merge proof.

## After rebuttals

- Facts added (B): of 521 merged leaves since 2026-11-03, 6.0% touch `dev-build-emdash`, 54.9% touch emdash's real inputs, 13.6% touch none of the heavy inputs; a safe emdash gate skips at most 45% of merges. The emdash four-stage spine (`dev-build-emdash/test/spine.test.ts`, 101 s) runs inside `test:emdash-conversion`, so a gate on that script skips a Destination end-to-end proof unless the spine moves to an always-run script first.
- M3 corrected (B, D): a spawned script is not seen by the gate at all; notes are written only for non-literal dynamic imports and unreadable files; a readable runtime record missing the running Bun version also triggers.
- M1 narrowed (D): old audit contracts still require a second agent (site-build `brief.md` A3), so inline needs the replacement contracts, not a bypass.
- X1 converged (A, B, C, D): keep full merge verify. The 4a split gives about 8.2 minutes on every merge; a gate gives it on at most 45% and saves no wall time after the split. Accepted by all: one emdash selector trial in shadow, only after the split leaf lands and only if an emdash script is still the longest lane; it logs what it would skip beside the full run, which still decides the merge (B, C, D). History cannot answer it: 5 of 13 emdash-matched reds came from merges touching none of the listed inputs (B).
- X2 converged (A, B, C, D): one option: the operator confirms the release, and the flip to `implement: inline` lands on main before the first replacement leaf of the re-handoff is dispatched.
- X3 converged (A, B, C, D): P7 is a finding in `forks/flaky.md`; 21 files call `launchTestBrowser` across six areas; no cross-process pool; measure launch seconds after 1a and 4a land.
- P3 (B): the restored render cases stay by 1a's silent-wrong-result clause, not by the history scan.
- P5 (B, D): pi-seat rules are akrogon's, not N3's; a pi guard already runs (`~/.pi/agent/extensions/tamdoma-env-guard`); no seed is filed until an approved obligation and a reachable protected action are named (D).
- P6 (D): 4a approved splitting two lanes; shortening the deadline waits (chain-timeout, startLocalEmDash, form-delivery) is new scope shown at the re-handoff review, keeping each test's real failure.
