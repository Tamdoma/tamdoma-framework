# Fork notes: fold-shape, slot A (written before reading B or C)

## Q1 pick: a (positional + fork, fork writes the plan file under user/mini-blueprint/)
- Reason: the only option that keeps typed `/admin-mini-blueprint`, the W3/H-A fork pin and a plan on disk with shared hooks unchanged (signposts 2b, 3a).
- Cost: the typed fork's reply goes straight to the operator and the main session takes no turn (probe P2), so the runbook starts on the operator's next message: one extra reply before approval. Approval needs an operator reply anyway.
- Rejected b: a second hand-off of the whole YAML from fork reply to main write; adds a transfer the probe shows is not needed (fork Write admitted). c: refuses the command the operator types (#937 observation). d: contracts-verify `collectSkillFrontmatterFindings` refuses `effort` without fork, so W3/H-A cannot hold (2b). e: 3a, a supported shape holds the outcome.
- Evidence:
  - better-than-training, free probe 2026-11-27 (P1): `isSkillOutputPath`, `validateLogRoute`, `validateSpecPath` on `.spec/user/mini-blueprint/<stamp>-<slug>.md` and `.spec/workspaces/website/user/mini-blueprint/...`: all allowed; on `.spec/administration/logs/admin-mini-blueprint/...` with no dispatch: skill-output blocked, log-route `log-facts-context-missing`.
  - better-than-training, paid probe 2026-11-27 (P2): `akrogon run-check --name typed-fork-probe --holder <chart>/direct -- claude -p '/probe-fork Plan "geo pages" redesign' --model claude-haiku-5-5 --permission-mode acceptEdits --setting-sources project`, Claude Code 2.1.332, $0.0023: subagent transcript `isSidechain: true`, model claude-haiku-5-5 from frontmatter, `output_config.effort: high`, Write admitted, file holds the quotes verbatim; parent `num_turns: 0`, `local_command: custom`, result is the fork's reply.
- Pitfalls: walk not entered after the fork (removed by the fork's reply naming the plan path and telling the operator what to reply, and the runbook `## Scope` naming the plan-file trigger); repeat request overwrites a plan (removed by a per-walk name with UTC seconds); typed text as path (fork writes only the fixed folder with a normalized slug; a fixture test runs the real judges on hostile slugs).
- Missing question: none.

## Q2 pick: fold into SKILL.md, delete kit/quickref.md
- One plan-shape source; a positional skill cannot inject kit pages (`skill-shape-contract.md` Step 0); avoids taking the consumer-only `admin-mini-blueprint/kit/quickref.md` path (update-consumer-path Off route); drops the stale `deliverable_path` examples (mini-blueprint-path Off route).

## Q3 pick: rename the key in both maps
- One home for the pin; the operator's W3/H-A answer was about the planner's work, which now lives under the new name; a new basis kind adds a code branch and tests for no gain.

## Q4 pick: delete
- Signpost 1a: delete what removal makes redundant; B map F3 shows no other user.
