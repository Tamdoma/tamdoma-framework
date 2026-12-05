# Final-shape check: re-opened cut rule (slots B, C and D)

You are a consultant seat for the chart-issues door (A). Your slot letter is in the prompt that pointed you here. One focused check, under 500 words.

## Operator reply, 2026-12-05, verbatim

"1a | 2 - In fact, stop everything until I merge something in Akrogon that I'm charting right now, which has to do with removing the subagents from and separating leaves into even smaller sections. Don't do it yourself; tell the watcher to do it. | 3a - let's go through them as well. I want to trim as much as possible, and keep only the important deterministic stuff inside. I also hope we are building a rule set on how the tests have to be done in this agentic era. Remember, we only need deterministic code where it's really, really important, not for small details because and not for something that the agents can think about and decide. | 4a - but we still need to be thorough and delete all of the redundancies."

Round options as presented: slots/reopen-cut-merged.md `## After rebuttals`; 1a = B's keep test (silent wrong result reaching a deliverable or outside effect), 2a = stop the three running audits and re-brief, 3a = one 60-minute whole-file pass over the 176 non-emdash files of the merged satellite areas, 4a = 60-minute cap per leaf, one leaf splits the two slowest lanes toward 6 minutes measured before and after, no count target.

## Proposed final shape ([NEW] marks a correction the operator's words add)

- **1a.** A test stays only with a named keep reason: lint, types, schemas, `contracts:verify`; protection negatives (untouched until N3); money and spend, data loss, outside service contracts, crash and recovery, races, migrations; kept end-to-end spines; step-bench files; walk-control replays; the renderer sweep; the exact case that caught a regression (found from failing case titles in `issues/verify-runs.jsonl`). Any other case stays only if its wrong result is silent and reaches a deliverable or an outside system. [NEW] A small detail, or anything an agent can judge and decide, is not a keep reason even when silent ("deterministic code where it's really, really important"). Whole files with no keep reason go; kept files are trimmed per case, no dossier. No planted defect and no second agent outside risk areas; one reviewer reads each area's delete list; risk-area deletes keep one plant, and the risk set is trimmed only after N3.
- **4a.** 60-minute cap per leaf; one small leaf splits `test:emdash-conversion` and `test:satellite-network`, benchmarked on the same host; no file-count target, counts reported. [NEW] Thorough: every redundant case also goes (a case whose wrong result a kept test already catches, shown by the reviewer's read, no plant outside risk areas). A leaf that hits its cap lists its unjudged files for a follow-up small leaf; unjudged files are not kept by default. N2 "No speed goal" is replaced by this.
- **2.** [NEW] Every framework leaf is held (the watch carries it out, not the door) until the operator says the akrogon change removing subagents and splitting leaves smaller has merged. Running seats keep committed, verified work. After that merge, the three stopped audits and the three planned ones (hook-cli, hook-lane, shared-workflow) are re-briefed under 1a and 4a, in the smaller leaf shape that change brings.
- **3a.** [NEW] "go through them as well": the merged satellite plan, chain and render areas (176 files) get the 1a pass; emdash's 96 files wait for N1 (lock 2a).
- **Rule set.** [NEW] The 1a keep test and the deterministic-only line are added as a dated operator decision to Tamdoma/akrogon#187 (SD1, the core proof rule, open), so akrogon's lifecycle rules carry them for every repo.

## Check

1. Conflicts with locks or taken answers (forks/*.md Taken, signposts 4a and eleventh-message correction, cut-rule 2a, N1, N3, step-bench constraint)?
2. Wrong facts or attributions in the shape?
3. The [NEW] cap line: does "unjudged files go to a follow-up leaf, not kept by default" match "thorough"? Better wording?
4. Mechanism: how a handed-off chart's leaves in implement and plan.synthesis get re-briefed under akrogon (command or record, with path), and whether the second pass and the lane-split leaf are new leaves handed off from this chart.

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/final-shape-reopen-<your slot letter>.md`, then run `hc send t4vv "done <your slot letter>: <return path>"`.
