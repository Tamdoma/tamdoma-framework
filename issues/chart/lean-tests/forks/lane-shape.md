# Verify lane shape for the V3 input cache

## Question

1. Do `verify-lane-split` and `verify-collapse` (both unstarted, `plan.synthesis`) change so the operator-chosen V3 input cache (verify-input-cache, skip a lane whose declared inputs are unchanged since a green run) can skip areas on their own?
   - (a) Supersede both under fresh slugs: heavy tests (browser, server, build) sit in one serial lane per area (emdash, satellite-network, site-build, ...), the serial lanes run one after another so flaky 1a still holds, each lane a named `package.json` script; `bun test` roots grouped by area rather than a few folder roots; `hooks:selftest` split into pure `.claude/hooks/` unit tests and the hook tests that read skills, workflow or workspaces.
   - (b) Keep both as handed off; V3 re-splits lanes later inside its own leaves.
   - (c) Supersede only `verify-collapse` (area serial lanes, area roots); leave `verify-lane-split` and the hooks split as they are.
2. Which leaf owns the `hooks:selftest` split: the new lane-split leaf, the new collapse leaf, or a hook trim-area leaf (`hook-cli-trim-area`, `hook-lane-trim-area`)?

### Carries

- Intake: akrogon door t57w, 2026-12-05, /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-input-cache/slots/to-framework-door.md ("information; your leaves, your call"), from its consultants (verify-fixture-builds/slots/map-merged.md, map-rebuttal-B.md, -C.md).
- Operator 2026-12-05: merge-gate "q2 - drop the plan, go with the plan that's coming from the akrogon charting agent", "ok, yeah, let's go with v3", "scrap your plan and clean it up".
- Locks: flaky 1a (surviving browser, server and build tests run one at a time); wiring 1a and 3a with the T2 correction; cut-rule 2026-12-05 (4a corrected: no cap, lane split kept); contracts are not edited after handoff (supersede under fresh slugs).
- `verify-lane-split` is held with `akrogon stop` by the door (2026-12-05 22:4x) until this fork is taken; the watch t1xw is told.
- `verify-lane-split/design.md` still names the akrogon-review 2a shadow selector trial, removed 2026-12-05 (merge-gate Taken cleanup).

## Findings

- t57w facts (B, C there): one serial group is one cache key, so an edit in any area re-runs every heavy test; `hooks:selftest` is about 24% of measured test time (1,655 of 6,799 test-seconds) and its inputs changed in 397 of 398 lands since 11-14, so as one lane it never skips.
- `framework:verify:core` today starts 15 lanes in parallel, `hooks:selftest` first and `test:emdash-conversion` 14th (`package.json:195`); `hooks:selftest` runs `bun test --isolate --parallel=8` over `./.claude/hooks/tests` with four ignores (`package.json:8`).

## Taken
- Taken 2026-12-05 by A (semi-autopilot; operator chose V3: "ok, yeah, let's go with v3"), after notes, merge and rebuttals (slots/lane-shape-B.md, -C.md, -D.md, -merged.md, -rebuttal-B.md, -C.md, -D.md) and the akrogon door's answers (t57w 2026-12-05: "V3 keys each direct child of the parallel core stage, and each direct child of the one '--sequential' member inside core (one nested level)"; "At about 1% pure-hook share, a hooks split is not worth it").
  - Q1 (a): supersede both. `verify-area-lanes` replaces `verify-lane-split`; `verify-area-collapse` replaces `verify-collapse` and is blocked by `verify-area-lanes`. Heavy tests (browser, server, build) sit in one named script per area, one test at a time inside it (flaky 1a), the area scripts chained in one `--sequential` member inside the parallel `framework:verify:core`, beside the light area roots (B R3, C: a top-level stage would add its time to core's and never run when core is red). Light tests sit in `./` folder-prefix area roots; no computed file lists (`rerun-named-failures.ts` `covers`). Custom runners join their area's lane. Wall time: before and after recorded end to end under the V1 quota, the 6-minute target named, no "lower" gate (B R1, C, D). The akrogon-review 2a shadow selector trial is gone. Reason: one serial group or one runner list is one V3 key that re-runs on 38% of lands before shared inputs (B), so V3 could not skip heavy areas on their own; both leaves are unstarted, so superseding costs no work.
  - Q2: nobody splits `hooks:selftest`; it stays one never-skipping member with its checkout guard and exclusions (B, C and D after rebuttal; t57w). Reason: the pure-hook subset is 27 to 40 files, about 5 s of 377 s recorded file time.
  - Dissent: D wanted the lane-split leaf to own a hooks classification (withdrawn in rebuttal); C asked for the heavy stage at top level (posed as an open question, settled by B R3).
