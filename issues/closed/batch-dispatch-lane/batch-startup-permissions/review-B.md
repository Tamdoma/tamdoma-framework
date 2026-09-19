# Review B: batch-startup-permissions

Base: `819b4bc6f29fd3080161a20baa854c0e7fc02811` · Reviewed head: `e2f8bfe942e8273711cc2d0d5c186ab1d9646cb5`

## Diff inspected

Exactly three lines: `allowed-tools: [Read, Write]` → `[Read, Write, Bash]` at line 9 of `write-batch`, `arch-template-build-batch`, `design-compose-batch` SKILL.md. `meta-batch-slot-*` untouched; worktree clean; no `issues/` files on the branch. Matches plan D1 and the design's "edits only the three frontmatter lines" exclusion.

## Criteria check

1. **Line 9 = `[Read, Write, Bash]` in all three; meta unchanged** — verified by direct read and `git diff` (meta diff = 0 lines).
2. **`contracts:verify`, `hooks:parity`, `skills:scan` green, no new repo-wide rule** — I ran `hooks:parity` (17 pass) and `contracts:verify` (`contracts: ok`, pre-existing warnings) and `hooks:selftest` (1498 pass) myself this session; worker ran `skills:scan` (compliant=84, failures=0). No test or rule added.
3. **Report records version, pre-change prompt, post-change direct + pooled starts** — verified against evidence files: `pre-change-direct.jsonl` contains the verbatim `Shell command permission check failed ... requires approval` line and no `task_started`; `post-change-direct.jsonl` has `task_started` + `persisted-output` + `## Handoff` + `## Principles` (injected context reached the fork) with 0 denials; `post-change-pooled.jsonl` has `task_started` + rendered `# Write Batch (forked)` with 0 denials. Version 2.1.276 recorded.

## Method soundness

The isolated `CLAUDE_CONFIG_DIR` + stripped `Bash` allow-list is the correct rig: I confirmed during planning that the operator's global settings mask the defect (pre-change run passes under real config, fails under isolated). The `-p` denial message is the prompt's content ("requires approval"); the same message appears inline interactively — verified live on 2.1.276 during planning, so the evidence form is faithful.

## Findings

- **Nit 1 — Stale authoring guidance remains live.** `_template/SKILL.md` comment lines 133-135 and `parallel.md`:294 still teach `allowed-tools: [Read, Write]` for writer/composition batch skills — the guidance that produced this defect and will regenerate it for the next batch skill. The design correctly scoped it out of this leaf, and the report records it as a known limitation; flagged so the operator can chart a follow-up. Not a defect of this diff.

## Verdict

`nits` — implementation is correct, minimal, and fully verified; one documentation follow-up worth charting.
