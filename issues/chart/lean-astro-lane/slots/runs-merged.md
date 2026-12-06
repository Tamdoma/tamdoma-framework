# Runs fork, merged (A, B, C, D), 2026-12-06

Sources: slots/runs-A.md, runs-B.md, runs-C.md, runs-D.md. Tags name the slots. Slot cites are `file:line` in slots/. A is the door's own note, not a decision. Repo cites were opened by the merger.

## Q1 Built-output gates bind `build-verify` only

- Agreed: drop the `page-assembly-finalize` binding and that route's `phases/build-verify` and `phases/post-build-gate` entries. `declare-forms.ts` reads no build. The cost is a defect found one phase later (A,B,C,D).
- Agreed: `default` stays bound beside `build-verify` while the route exists (B,C,D). A is silent.
- Agreed: one build ends the E3 forms and CSP prose conflict. `build-entry.ts` passes `--forms` to the CSP compile (C runs-C.md:37, D runs-D.md:46), and `page-assembly-finalize.md:65` becomes true (B runs-B.md:19).
- Probes named: a later phase reading the finalize build, `rebuild.md:32,42` and the redirect extension (B runs-B.md:38, C runs-C.md:46). Pinned tests (B,C,D). Advance skips route-bound gates today, `advance-phase.ts:950` (B runs-B.md:42).
- Contradictions: none.

## Q2 EmDash gates

- Agreed: rebind to `convert`, run the shared executor, run before export, fail on a missing kept script (A,B,C,D).
- Differ `run-gates.ts`: keep a thin wrapper of about 40-60 lines for spine and standalone tests (C runs-C.md:65-68). Wrapper, deleted if both callers can take the shared exit code (B runs-B.md:54). Thin adapter only if needed, with parser, skip and spawner removed (D runs-D.md:52). Thin or gone (A).
- Differ `default` binding: bind `convert` and `default`, because emdash `default` is `convert` then `import` (B runs-B.md:53, :85). A, C, D name `convert` only. Repo: `dev-build-emdash/SKILL.md:71-73` confirms B's route fact.
- Differ export guard: `export.ts` refuses when the last gate step record is not exit 0 (B runs-B.md:84). A passing evaluation is a condition before export, with one invocation for direct and walked runs (D runs-D.md:52, :55). Step 6 before step 7, GateRun records reused at advance (C runs-C.md:64, :85). Probe a missing script and a planted P11 leak (A).
- Differ how "once" is reached: the same-attempt skip at the skill's last `recheck-completion.ts` step (B runs-B.md:56). GateRun currency across export (C runs-C.md:85). Walk control owns it, no new cache (D runs-D.md:55-56).
- F1 `spine.ts` role. B: `spine.ts` calls the step, a reason to keep a wrapper (runs-B.md:54). C: spine Stage 1 runs with no hook state, so the wrapper must stay (runs-C.md:65). D: `spine.ts` is test ordering, not a production caller (runs-D.md:54). Repo: `dev-build-emdash/scripts/spine.ts:1-15` runs the convert scripts on a scratch copy of the kit fixture, and `:205-207` runs `run-gates.ts`. Its callers are `test/spine.test.ts`, other tests and `package.json:67` (`spine:emdash`). All three statements are true. D is right that no production path calls it, which weakens the B and C reason for a wrapper.
- Open, raised by B and C only: other emdash routes that change a built site run no gate (`targeted/apply-change`, `content-fix-apply`, `add-offer-*`, `upgrade`) (runs-B.md:90, runs-C.md:91).

## Q3 Gate scripts called only from skill text

- Agreed: no stop callable only from prose. Fidelity facts register on `component-build`. Prose calls and their pinning tests change in the same leaf (A,B,C,D).
- Differ pre-page architecture: register checks 8, 14, 15, 19, 20, 22 on `page-assembly-prep` so they fail before the page fan-out (C runs-C.md:104, :116). Register one entry only if the stops Q4 table leaves a source check worth it, expected 14, 15, 20, 22 (B runs-B.md:98). Remove the call, survivors run only in the final gate (D runs-D.md:60). Register on route or delete (A).
- Differ fidelity on `default`: also register on `default` (C runs-C.md:107). Check the equivalent point on the whole build, not twice (D runs-D.md:60). A and B silent.
- Differ `verify-mockup-prefix.js`: follows `build-mockup`, and as a direct tool it stops no walk (B runs-B.md:102). If kept, add a `build-mockup` route and register it (C runs-C.md:111). Keep only on a demonstrated prefix-publish caller (D runs-D.md:60). A silent.
- Further prose-only stops named: `check-extracted-entries.js --coverage-log` (B), `site-media-publisher.ts check` (B, C), emdash launch checks as a stated exception (B) (runs-B.md:131, runs-C.md:143).
- Contradictions: none.

## Q4 Worker fix-rerun loop

- Agreed: advance stays the authority. The "repeat until" line at `dev-build-astro/SKILL.md:478` changes in this chart (A,B,C,D).
- Differ: one authoritative run, keep "fix and rerun" with no number (A, runs-A.md:9). One worker run as the last step, bound by the existing 2-round repair rule (B runs-B.md:135-139). Delete the worker rule, a failing gate refuses advance (D runs-D.md:68). Cap of 3 ending in a recorded failed state, upstream defects stop after round 1 (C runs-C.md:151, :180).
- F2 is there a round cap today. C: no cap, a worker can burn arbitrary rounds (runs-C.md:154). B: the framework allows at most 2 repair rounds per check per artifact, shared by skill and orchestrator (runs-B.md:138). Repo: `_shared/common-boilerplate.md:237` states the 2-round rule. `_shared/scripts/gate-repairs.ts:500` counts it only for orchestrator stagings. `SKILL.md:478` has no number. B is right that a rule exists. C is right that nothing enforces it on the worker's own reruns, which B concedes (runs-B.md:160).
- F3 source for 3. C cites Addy Osmani and the Claude Code team, claude.dev, November 2026 (runs-C.md:155, :175). B searched for the Anthropic post the map cited and found none, one search (runs-B.md:145). B cites Reichmann et al., arXiv 2607.05197: gains flatten after 3 to 4 iterations and budgets need a stated reason (runs-B.md:155). The merger did not open either source. C also reads `standing-design.md:12` ("process bounds (rounds, waves, retries, timeouts) hold") as licence for a cap. The line exists. It names no number.
- C cost argument, unanswered by any slot: a cold `build-verify` dispatch is 177,090 characters, so a respawn per trivial fix is costly (runs-C.md:174). B rejects advance-only on the same ground (runs-B.md:146).

## For rebuttal

- B: (1) Q2, does a fixture-only `spine.ts` justify keeping a wrapper? (2) Q3, conditional registration against C's six early checks and D's none. (3) Q4, why `SKILL.md` should not cite the 2-round rule by number.
- C: (1) Q4, a cap of 3 beside the 2-round rule at `common-boilerplate.md:237`. Give the exact quote and URL for the Osmani post. (2) Q2, bind emdash `default` as well as `convert`? (3) Q3, survivors run at `page-assembly-prep` and again at `build-verify`, against D's one run.
- D: (1) Q4, every trivial fix becomes a new dispatch (C runs-C.md:165, B runs-B.md:146). (2) Q3, losing the early architecture fail before the page fan-out (C). (3) Q2, bind emdash `default`?
