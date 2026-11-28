# How the planner folds into admin-mini-blueprint

## Question

Q1. Which runtime shape does the one skill `admin-mini-blueprint` take, where does the approved plan live on disk, and how does the main session enter `.claude/workflow/orchestrator/mini-blueprint-plan.md` after planning?
- a. `argument-kind: positional` + `context: fork` (opus, effort high); the fork writes the plan file under `.spec/[workspaces/<ws>/]user/mini-blueprint/` and replies with its path; the main session walks per the runbook.
- b. positional + fork, read-only; the fork replies with the plan and the main session writes the plan file before approval.
- c. `argument-kind: handoff` + fork (the planner renamed); keeps the log lane, typed `/admin-mini-blueprint` is refused.
- d. positional inline (main session plans).
- e. change a shared hook (log-route or typed-entry) so one shape holds both contracts.

Q2. The planner's `kit/quickref.md`: fold its non-redundant content into `admin-mini-blueprint/SKILL.md` and delete it, or move it to `admin-mini-blueprint/kit/quickref.md`?

Q3. Operator effort pin W3/H-A in `.claude/workflow/scripts/contracts-verify.ts` (`EFFORT_ORACLE`, `OPERATOR_2026_09_23`): rename the key to `admin-mini-blueprint` in both maps, or keep the 2026-09-23 map frozen and add a new basis?

Q4. The inline dispatching-entry shape named in `.claude/workflow/skill-shape-contract.md` `### The lane frontmatter field` has `admin-mini-blueprint` as its only user: delete that text, or keep it?

### Carries

- Lock: seed decision #937, forks/seed-937.md.
- Lock: signposts, forks/signposts.md `## Taken` (2b: W3/H-A, typed-handoff refusal and plan-on-disk crash resume stand; A's #585 pick superseded. 3a: supported shapes, shared hooks unchanged unless none holds the outcome. 4a, 5a, 6a).
- Related: issues/chart/dispatch-contract/forks/typed-entry.md (superseded pick a; rejected b), issues/chart/dispatch-records/forks/typed-skill-entry.md, issues/chart/mini-blueprint-path/CHART.md.
- Opening maps: slots/map-A.md, slots/map-B.md, slots/map-C.md.

## Findings

Blind notes slots/fold-shape-{A,B,C}.md, merged slots/fold-shape-merged.md, rebuttals slots/fold-shape-rebuttal-{B,C}.md, final shape slots/fold-shape-final.md, checks slots/fold-shape-final-check-{B,C}.md.

### Charting proofs

- P1 (free, 2026-11-27, A; also run by B and C): `bun -e` calling `isSkillOutputPath`, `validateLogRoute`, `validateSpecPath` at framework HEAD 0c64f00456, identity: local repo hooks. `.spec/user/mini-blueprint/2026-11-27t150000z-geo-pages-redesign.md` and `.spec/workspaces/website/user/mini-blueprint/...`: all allowed ("Valid user file path"). `.spec/administration/logs/admin-mini-blueprint/2026-11-27-x.md` with no dispatch: skill-output blocked, log-route `log-facts-context-missing`. C: the workspace path is refused with no active workspace or a different one. Cleanup: none (read-only). Limits: function calls, not the full PreToolUse pipeline in a live session.
- P2 (paid, standing grant 2026-11-23 3b, budget `timeout 300`, one session): `akrogon run-check --name typed-fork-probe --holder <chart>/direct -- sh -c "cd <scratch> && timeout 300 claude -p '/probe-fork Plan \"geo pages\" redesign' --model claude-haiku-5-5 --output-format json --permission-mode acceptEdits --setting-sources project"`, Claude Code 2.1.332, logged-in claude account, scratch project with one positional fork skill (haiku, effort high, Write). Log: direct/check-typed-fork-probe-1795792958428-519593.log. Result: child transcript `isSidechain: true`, model from frontmatter, `output_config.effort: high`, Write admitted, file held the quotes verbatim; parent `num_turns: 0`, `local_command: custom`, the fork's reply went straight to the user. Cost $0.0023. Cleanup: scratch project in the session scratchpad only. Limits: print mode; haiku stands in for opus; interactive not observed. A first attempt with `--dangerously-skip-permissions` was refused by the harness classifier and re-expressed with `--permission-mode acceptEdits`.
- P3 (paid, same grant, budget `timeout 300` x2): `akrogon run-check --name typed-fork-next-turn-probe ...` typed fork then `claude -p --resume <session>` asking without tools for the plan path and request: answered `.spec/user/mini-blueprint/probe-plan.md` and `Plan "faq" page`, `num_turns` 1. Cleanup: scratch only. Limits: print mode.
- Write tool create-only (better-than-training, Claude Code Write tool description read 2026-11-27): "Overwriting an existing file you haven't Read will fail." A fresh fork that never Reads a plan file cannot overwrite it. Limits: tool contract as documented, not separately probed.

## Taken

A's pick, 2026-11-27, under full autopilot (not operator words): Q1 a, Q2 fold, Q3 rename, Q4 delete, as in slots/fold-shape-final.md with these corrections from the final-shape check:
- [C2 corrected, B] file name `<YYYY-MM-DD>-<slug>.md` from the date in the fork's context (a fork with no Bash has no clock); the fork Globs the folder and takes the first free `-<n>`; Write is create-only for an unread file, so a lost race fails the Write and the fork takes the next `-<n>` (C). Edits and pasted replacements use the same rule.
- [C6, C] the folded scheduling example gives `route: default` to every phase targeting a routed skill (`test-audit-deliverable` declares `routes.default`; `mini-blueprint-plan.md` `## Route Resolution`).

Reason: signpost 2b and 3a. Option a is the only shape that keeps typed `/admin-mini-blueprint`, the W3/H-A fork pin and a plan on disk with shared hooks unchanged; the plan is on disk when the fork exits (P2), and the main session sees the handback on the operator's next message (P3). Signpost 1a decides Q2-Q4.

Rejected: b (B's first pick, withdrawn in rebuttal: nothing on disk until the main session writes, extra transfer); c (typed command refused); d (inline effort pin refused by contracts-verify T45); e (signpost 3a).

Binding pitfall removers, carried into the leaf:
1. The handback label is `Plan: <path>`, never `Log:` (C).
2. The fork picks the folder from `.spec/orchestrator/state.md` `workspace:` (B).
3. Approval binds to the exact parsed plan file; an edit or pasted replacement is a new file, reparsed, presented and freshly approved before the first phase handoff; resume uses the exact path from the handback or the approval record and asks and re-approves when either cannot be established, never picking the newest file (C).
4. The fork asks for a missing essential detail instead of guessing (B,C).
5. Hostile typed text (quotes, newlines, `../`, `Plan_V2 New FAQ`) is tested against the real path judges for both folders (A,B,C).
6. `resume-round-trip-example.md` shows planning before the `phases:` block (B).

Named limits: interactive continuation of the parent after the typed fork is not observed (P2, P3 are print mode); the design works either way. Opus at high effort on the real skill is inferred from haiku-high in P2.

Standing dissent: none. C's request for an interactive probe is met by the design not depending on it.

Correction 2026-11-27 (A under full autopilot, from slot C leaf review F5): C6 read "`route: default` to every phase targeting a routed skill". The retired quickref already names valid focused routes (`write-content` `apply-change` twice, `design-create-mockup` `targeted`), and `default` would swap them for writer prep and the whole mockup flow. C6 now reads: the folded example keeps its focused routes and adds `route: default` to the two `test-audit-deliverable` phases that lack a route.

```text
a
/admin-mini-blueprint "add a pricing page"
  -> fork (opus, high) plans
  -> writes .spec/[workspaces/<ws>/]user/mini-blueprint/<date>-<slug>.md
  -> replies "Plan: <path>" + "reply to start approval"
operator replies
  -> main session parses the file, presents, waits
  -> approval -> phase handoffs per the runbook
```
