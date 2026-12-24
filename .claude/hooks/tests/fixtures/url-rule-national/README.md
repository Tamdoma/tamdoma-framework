# url-rule national recording

One real `arch-create-ia` national-brand session over a synthetic national B2B business (leaf url-rule, criterion 6). `url-rule.test.ts` replays it offline through the arch-create-ia tree parser (`ia-tree.ts` `parseIaRows`) and maps the stamped page plan of its tree with `map-unit-types.ts` `mapEntries`.

## Files

- `info.md`: synthetic business records (no client): solutions with features, one feature that wants its own page, industries and a resource hub. Seeded verbatim at `.spec/shared/business/business/info.md`.
- `handoff.json`: the handoff sent verbatim (route `national-brand`, mode `direct`, workspace `website`, dated `log_path`).
- `meta.json`: framework revision, date, Claude version, launch command, cwd, models, session id, transcript paths, cost.
- `result.json`: the `claude -p --output-format json` stdout.
- `transcript-child.jsonl`: the forked arch-create-ia child transcript.
- `output/`: the IA deliverable (`ia.md`) and its navigation companion, byte for byte as the session wrote them, plus the log when written. Never hand-patched.

## Capture

1. Commit every instruction change. Archive the committed HEAD into `.temp/url-rule-national/consumer` under the main checkout (`git archive HEAD -- . ':!issues' | tar -x`), rewrite the SKILL.md `inject-context.ts` path to the consumer, `git init`, `bun install --frozen-lockfile`.
2. Delete `.claude/hooks/tests/url-rule.test.ts` and this folder from the consumer so the session cannot read the expectations.
3. Seed `.spec` from `.claude/workflow/.spec-template`, `.spec/config.md` and both state files in direct mode with `workspace: website`, `info.md` and the handoff at `/.spec/workspaces/website/orchestrator/handoffs/url-rule-national.json`.
4. Free checks: `bun .claude/hooks/scripts/validate-handoff.ts arch-create-ia <handoff>` prints `VALID`; `inject-context.ts arch-create-ia <handoff> --page 1..3` exit 0 and the pages carry `## URL Rule`.
5. Launch (the committed run used `claude-opus-5-5`; its receipt is in `meta.json`) `claude -p --output-format json --model claude-opus-5-6 --effort medium "Invoke the Skill tool with skill \"arch-create-ia\" and args \"/.spec/workspaces/website/orchestrator/handoffs/url-rule-national.json\". Then stop." --allowedTools Skill` from the consumer root (paid; needs operator approval), with the variables in `../keyword-intent/meta.json` `env_unset` unset so the skill's own model pin holds. Copy the outputs here and write `meta.json`.

## Re-record trigger

Any change to `arch-create-ia/SKILL.md`, a file the national-brand route loads (`kit/contracts.md`, `kit/quickref.md`, `kit/process-national.md`, `kit/architecture-template-b2b.md`, `kit/architecture-template-b2c.md`, the national-brand subroutines `detection/business-scope`, `detection/business-model`, `mapping/solution-hierarchy`, `mapping/industry-verticals`, `mapping/content-hub`, `structure/url-design`, `output/site-tree-diagram` and their libraries `content-hub-guide.md`, `national-keyword-guide.md`, `industry-page-guide.md`), or `info.md`.
