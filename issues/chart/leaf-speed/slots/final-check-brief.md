# Final-shape check: chained-units and test-changed-breadth (slots B and C)

Operator answers 2026-10-12, verbatim: `1a | 2a | 3a`

Questions as shown to the operator:
- chained-units (akrogon chart /home/ivan/Work/infra/akrogon/issues/chart/leaf-speed/forks/chained-units.md). 1a: when every unit in a leaf's plan depends on the previous one (a single chain), the seat builds the whole leaf itself with no workers; any parallel wave keeps workers. 1b keep today.
- test-changed-breadth (framework chart /home/ivan/Work/infra/tamdoma/framework/issues/chart/leaf-speed/forks/test-changed-breadth.md). Selector: /home/ivan/Work/infra/tamdoma/framework/.claude/workflow/scripts/run-test-changed.ts (any changed path outside every owned folder selects all leaf scripts). 2a: a checked skip list for paths no test reads (like the existing NON_CHANGE_PREFIXES) plus ownership entries mapping shared helpers to consuming scripts; anything still unknown selects all; each entry checked so it cannot silently hide a test. Merge keeps one full framework:verify. 2b skip all at leaf. 2c keep.
- 3a: debate no at handoff.

Task, both slots: one focused check. Return only disagreements with recording these answers (broken mechanism, missing material fact), with evidence. "No disagreement" is valid.

Extra task B: measure how often the selector would select all leaf scripts. Replay `selectScripts` from run-test-changed.ts (import it, current package.json scripts and test-changed-ownership.json) on the changed-path list of each framework leaf merged since 2026-10-01 (diff of the leaf's merged commits vs its base, from issues/log.jsonl heads or git history). Report n, how many select all, and the top changed paths that trigger it, grouped by folder. Mark low confidence where the base is guessed.

Extra task C: fresh count of random/flaky failures since 2026-10-10 12:00Z in framework: merge ejections and red check runs whose cause is a hook/selftest timeout, SIGTERM stall or a retry that passed unchanged. Sources: issues/merge-attempts.jsonl, issues/red-records.jsonl, closed leaf implementation/check-*.log, log.jsonl failure fields. Report count, leaves, test names and whether any happened after `hooks:selftest` got `--timeout=30000` (find that commit date with git log -S).

Read-only on all repos. Scratch under /tmp/claude-1000/-home-ivan-Work-infra-akrogon/cf0be9e3-21db-4a2f-9248-8cab8e0d5f5b/scratchpad/door/<slot>-work/. Under 400 words.

Write to exactly /home/ivan/Work/infra/tamdoma/framework/issues/chart/leaf-speed/slots/final-check-X.md with your slot letter for X.
