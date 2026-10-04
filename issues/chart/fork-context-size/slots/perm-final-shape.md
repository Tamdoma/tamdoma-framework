# Final-shape check: page-line permission (34b)

Read slots/proof-34b-2-C.md. Operator chose 34b: "I don't want to do it on a per skill basis, that's just crazy. They all need to be able to do it all the time."

Proposed shape for the leaf:
- Add `"Bash(bun:*)"` to `permissions.allow` in the framework's `.claude/settings.json`. Framework-owned file, shipped to consumers by admin-factory-update (`test/replay-consumer.ts:436,561` treat it as owned).
- No per-skill `allowed-tools` change.
- Static check in hooks:verify: framework settings contain the rule, and every page line starts with `bun ` so the rule covers it.
- Live check reason word for a refused page line names the missing settings rule and workspace trust.
- Acceptance runs use a trusted consumer with the shipped settings.

Reply disagreements only, with evidence, to the path in your prompt. One line if you agree.
