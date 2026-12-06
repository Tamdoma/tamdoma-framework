# lanes-timing: slot B (read only, no runs)

Timing checked in the logs: before core 746.8 s exit 0 (site-build-trim-area check-verify log:4960, 06:13Z), after core 2926.7 s exit 1 (check-after-verify-f1 log:4982, 09:34Z), `test:emdash-conversion` 59 files 746.78 s, serial 29 files 2703.13 s, satellite serial 223.51 s, dedicated retry 1712.33 s (check-serial-retry-f1 log:433). Ratio 3.92. Report rounding is off by 0.01 to 0.03 s (report.md:156-160).

## Q2: pick (d), a better (c). Operator's choice, because it corrects 1a.
- F1. The fork omits that the after core exited 1 and the serial script itself was red: spine timed out at 600 s inside `--parallel=1`, then passed on retry (report.md:230-237). One file at a time did not stop the flake. It was rescued by rerun, which is the pattern 1a exists to stop. So "(a) Flaky 1a holds" is true in wording only.
- F2. Why: the chain is still one of 17 parallel core members (worktree package.json:195). In-lane serial removes none of that load and keeps heavy tests under it 2 to 3 times longer.
- F3. emdash-c3 Taken (d) already moved every boot-flake fix into the owning test or helper under forced load. No named flake now depends on `--parallel=1`.
- (d): keep the leaf's structure (heavy and light split by script, one `--sequential` chain, one script per area, V3 keys unchanged). "One at a time" reads as one heavy area at a time. Inside an area, files run at the worker count the area had on main: emdash 4 (package.json:66), satellite 1 (package.json:137). Each file's cases still run one at a time. No per-file flake list, which (c) needs and which would rot.
- No hidden flakes stays covered by the C3 cause fixes plus the T1 count of first-run red and rescued red (flaky.md:32).
- Cost estimate, not measured: emdash heavy about 430 to 750 s, chain about 650 to 970 s, core about 0.9x to 1.3x of before. Measure with one run-check of the serial script alone, the route check-serial-retry-f1 already used.
- Mechanics: operator correction to 1a in flaky.md plus a "reads as" line in ISSUE.md (precedent ISSUE.md:20, merge-gate.md:24). No contract edit, no new slug. Writer changes one literal and its pin (plan.md:142,223) in check.fix.
- Rejected: (a) every merge pays about 36 min, at about 19 lands a day, and the 600 s spine budget stays red-prone until emdash-trim-area lands. (b) V3 is shadow-only and never skips an emdash edit. (c) needs a hand list.

## Q1: pick (a) for the record. Door's call, the operator already removed the cap.
- F3's repair asks for a 1600% cap that no longer exists (merge-gate.md:24). The pair did its job: it raised Q2.
- If Q2 is (d), the recorded after describes a shape that will not land. Then add the serial-script run-check to the table, and the door reads the new core time from the leaf's own land log (c as a follow-up, not a gate). (b) buys a number that changes no decision.

## Wrong facts
- W1. Fork :9 omits after exit 1 and the red serial member (F1).
- W2. Fork :9 "about 4x" is the contended figure. The uncontended floor is 1712 + 224 = 1936 s, 2.6x.
- W3. report.md:140 says "08:36 UTC". Host is CET, so it is 07:36Z, as merge-gate.md:24 says. report.md:139-142 still calls the removal unexplained.
- W4. Fork :9 quotes "parallelism and speed count" as the operator. It is a paraphrase (lean-tests/CHART.md:49). INTAKE.md:24 is about agents writing articles. INTAKE.md:61 ("fast and cheap" tests) is the fitting source.
