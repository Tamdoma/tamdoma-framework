# Chart: suite-test-isolation

## Destination

In a plain one-process `bun test` over the satellite test directories, a test file that changes `CLAUDE_PROJECT_DIR` no longer leaks its temporary project root into later files: pool-parity restores the variable it sets, and `repo-paths` re-resolves the repo root whenever `CLAUDE_PROJECT_DIR` differs from the value its cached root was resolved under. The 7 blueprint failures (#577) and the 3 between-test schema ENOENT errors (#578) are gone; `--isolate` stays the repo's runner contract.

Map: slots/map-merged.md. Destination repo: framework.

Route: lifecycle

## Forks taken

- [Signposts](forks/signposts.md): session signposts, A's picks 1a 2a 3a 4a 5a 6a 7a (verbatim copy; original in ended-child-launches).
- [Runner contract and fix scope](forks/runner-contract.md): A's picks 1d 2a: keep `--isolate`; pool-parity calls `project.cleanup()`; root cache keyed to `CLAUDE_PROJECT_DIR`, `claudeDir` follows, override keeps precedence; schema resolver unchanged.

## Open forks

## Fog

## Off route

- #579 (variant-parity fixed waits under load): different mechanism, not handed; recorded only.
- Font-gate browser failures seen in one plain four-dir run (not in the two later runs): load-dependent, not in the intake; out of handed scope.
- `artifact-contracts.test.ts` "write-network-link-plan copy is gone": red on main under `--isolate` alone because `git grep` matches tracked `issues/` history; not in the intake; recorded only.
- chdir-only root switches (no env change) and other root-derived module caches (for example `paths.ts` `cachedWorkspace`): not keyed by this change; stated limits, no report.

## Pending steps

none

## Mode record

- mode 2026-11-08T17:23:24Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fa8c0b54-9f73-4d6a-a762-eb275b6eaad4.jsonl: changed list, operator door pane t3k 2026-11-08T17:23Z verbatim: "There's a new flaky test issue inside, put it into your pipeline as well. Autopilot mode." Interpreted as Tamdoma/tamdoma-framework#577 and #578 (both filed 2026-11-08T15:09Z from the same suite command; #578 is the 3 between-test errors in #577's run), chart suite-test-isolation, taken after photo-sourcing-lane
- mode 2026-11-08T17:32:53Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fa8c0b54-9f73-4d6a-a762-eb275b6eaad4.jsonl: handover 2026-11-08T17:32:53Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-test-isolation/door-reset.log: handed suite-test-isolation (#577, #578; next), ended-child-launches (#567; waiting on operator grant approval for proof p2, forks taken, leaf drafted under slots/draft/), fork-tool-boundary (#568; waiting on operator grant approval for proof p1 and human-only prerequisite H1 cookie choice for proof p3, forks taken, readiness drafted under slots/draft/), shopify-go-live-email (#571; waiting on operator yes to close #571 as not planned, owner fork taken 1a, no leaf); link-plan-drift handed off 2026-11-08 (5 leaves); astro-output-gates handed off 2026-11-08 (2 leaves: raster-image-gate #569, social-preview-card #570); cross-network-design handed off 2026-11-08 (1 leaf: network-design-draw #575); photo-sourcing-lane handed off 2026-11-08 (1 leaf: photo-relevance-review, #576 kept open for its generation part); consultants B codex gpt-6.1-sol high t8z fw-slot-b (door-created; restart on chart entry); signposts issues/chart/ended-child-launches/forks/signposts.md; instructions operator door pane t3k 2026-11-08T12:22Z, verbatim: "w-framework herdr tab is the watcher so nudge it when you're done." Scope: when the autopilot pass ends (every handed chart handed off, closed or waiting), A sends one nudge to the watcher terminal in the herdr tab named w-framework naming the handed-off leaves and the waits
- mode 2026-11-08T17:33:58Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5982b798-2feb-4f10-a9a8-463a5d5f6886.jsonl: continue autopilot (handover 2026-11-08T17:32:53Z)

## Autopilot

- breach: none
- switch-on: INTAKE.md "Source: operator door pane t3k 2026-11-08"
- signposts: A — original at issues/chart/ended-child-launches/forks/signposts.md
- route: lifecycle
- consultant: B codex gpt-6.1-sol high, door-created, restarted on chart entry (t8z -> t96); all five exchanges collected (map, fork notes, rebuttal, round-2 notes and rebuttal, leaf review); no loss.
- handed off: framework repo-root-follows-env (issues/open/suite-test-isolation/repo-root-follows-env), sources #577 #578
- main step: lesson case appended to learnings/history/2026-09-28-operator-photos-repo-root-cache.md (match, no new line; report URLs #577 #578 linked); uncommitted, for the operator
- recorded only: seed Tamdoma/tamdoma-framework#579 (variant-parity fixed waits, different mechanism); `artifact-contracts.test.ts` link-plan history-scan red on main under `--isolate`; browser font-gate fails seen in one plain run
- usage: chart suite-test-isolation - operator wait 35.9 min, operator turns 1; A=74075, B=40412 output (USAGE.md, outcome done)
- friction: in round 2 one hc wait woke on a B message before its return file existed; the next wake collected it

Handed off 2026-11-08
