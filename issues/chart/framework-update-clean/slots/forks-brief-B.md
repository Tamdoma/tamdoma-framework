# framework-update-clean fork notes (slot B)

Write your own independent notes on the four forks below. Read only. Do not edit any repo file.

Repo /home/ivan/Work/infra/tamdoma/framework, HEAD ef896529d. Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-update-clean/INTAKE.md (the `## Source:` blocks for #255, #250, #249 and #283, and the operator's autopilot note). Do not open this chart's `forks/` folder or any `slots/` file other than sysmap-merged.md. They hold A's draft.

Chart destination: framework:update installs only files meant for consumers and removes retired framework files, on first adoption and on repos that already carry the installed-release marker, so no stale framework rule blocks a Skill call after an update.

Operator note, verbatim (2026-10-17): "Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)"

Cross-chart rules you agreed in the systems map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-update-clean/slots/sysmap-merged.md under `## Cross-chart rules` and the rebuttal outcome at its end. Related: the `new-rules-pilot` branch (read with `git show new-rules-pilot:<path>` or `git ls-tree`, never check it out).

## Fork: stray-rule-files

### Stray rule files

#### Question
Q1: When the enforcement `rules/` folder holds a file that is not a registered rule, does the engine keep refusing every Skill call, or does it load only the registered rules and never load the stray file?
- Keep the current refusal: any unregistered file in `rules/` blocks every Skill call until someone deletes it.
- Load each registered rule from its own file (`rules/<id>.ts`). A file outside the registry is never loaded or run. A registered rule that is missing or fails to load still blocks every Skill call, and the framework's own tests refuse a shipped rule file that is not registered.

##### Carries
- Closed lock: `issues/closed/hook-rule-load-integrity/mandatory-rule-loading/design.md` lines 5-6, operator 2026-09-13: "fail closed (A). A load failure, a missing registered rule, or an unexpected file makes `loadRules` throw; the existing pretool catch turns that into a block whose message names the file and the error. The refusal returns to the calling agent as a tool error, the phase is not stopped, and the agent repairs the rule and retries without the operator."
- Lock (agent-latitude): "expected items, found none" fails.
- Related: [retired files](retired-files.md).

## Fork: retired-files

### Retired files

#### Question
Q1: How does framework:update remove retired framework files?
- Markerless repos retire files from shipped release tuples, and repos already stamped get a one-time repair pass, amending the closed decision (B,C).
- Keep the closed decision: first adoption removes nothing retired, and retired files stay until removed by hand.

##### Carries
- Lock: [legacy-update-adoption first-adoption](../../legacy-update-adoption/forks/first-adoption.md) line 21 forecloses "trusting main history".
- Closed lock: issues/closed/framework-update-snapshot/chart/forks/ownership.md line 17, "First adoption without a marker removes nothing retired."
- #283: about 40 stale framework files stayed in a consumer after updating to release `25048091e`, four of them retired enforcement rules. Whether that consumer had the installed-release marker is unknown (B rebuttal R4).
- Related: [stray rule files](stray-rule-files.md).

## Fork: release-workflow

### Release workflow

#### Question
Q1: Does the release snapshot stop shipping `.github/workflows/release-branch.yml`, amending the closed lock "Foreclosed: producer strip list beyond issues/"?
- Remove only release-branch.yml (B,C).
- Keep shipping it, and consumer pushes keep failing without the workflow token scope.

##### Carries
- Closed lock: issues/closed/framework-update-snapshot/chart/forks/ownership.md line 10, ".github/ ship" and "Foreclosed: producer strip list beyond issues/".

## Fork: lens-pull-asset

### Lens pull-asset

#### Question
Q1: What happens to #249, the missing lens pull-asset command?
- Close it as not a framework defect (A).
- Hold it until the consumer supplies the source of commit 76b36b75f (B).
- Write pull-asset in the framework (C).

##### Carries
None.

## Return
For each fork, five parts:
1. Your pick, with the reason and its cost.
2. Each rejected option, with why.
3. Evidence: tier (operator material, practitioner, primary doc or code, model knowledge), source as path:line or URL, and date.
4. Pitfalls over the work's lifetime, each with what removes it.
5. Extra questions the fork misses, if any.

Write to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-update-clean/slots/forks-B.md

## Limits
- Never open, print, grep or list `.env` or `.env.*` files. Use `--exclude='.env*'` on any grep.
- Do not read `.spec/orchestrator`.
- Do not touch the akrogon worktrees, processes or panes.
- Make no outside calls and no commits.
