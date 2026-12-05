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
