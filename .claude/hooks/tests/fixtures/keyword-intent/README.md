# keyword-intent recording

One real `arch-create-ia` e-commerce session (leaf keyword-intent, criterion 1). `keyword-intent.test.ts` replays it offline.

## Files

- `catalog.md`: synthetic business info (no client), seeded verbatim at `.spec/shared/business/business/info.md`. Its frontmatter `head_term` is what the test checks.
- `handoff.json`: the handoff sent verbatim (route `ecommerce`, mode `direct`, workspace `website`).
- `meta.json`: framework revision, date, Claude version, launch command, cwd, models, session id, transcript paths, cost.
- `result.json`: the `claude -p --output-format json` stdout.
- `transcript-child.jsonl`: the forked arch-create-ia child transcript.
- `output/`: the IA deliverable (`ia.md`, written as `architecture.md`) and its navigation companion, byte for byte as the session wrote them. Never hand-patched. No log: the handoff's undated `log_path` was refused by `validate-spec-path.ts` (logs need `[YYYY-MM-DD]-[task].md`), so the session wrote the IA but not the log.

## Capture

1. Commit every instruction change. Archive the committed HEAD into `.temp/keyword-intent/consumer` under the main checkout (`git archive HEAD -- . ':!issues' | tar -x`), rewrite the SKILL.md `inject-context.ts` path to the consumer, `git init`, `bun install --frozen-lockfile`.
2. Delete `.claude/hooks/tests/keyword-intent.test.ts` and this folder from the consumer so the session cannot read the expectations.
3. Seed `.spec` from `.claude/workflow/.spec-template`, `.spec/config.md` and both state files in direct mode with `workspace: website`, the catalog and the handoff. On a re-record, give the handoff a dated `log_path` so the log is written.
4. Free checks: `bun .claude/hooks/scripts/validate-handoff.ts arch-create-ia <handoff>` prints `VALID`; `inject-context.ts arch-create-ia <handoff> --page 1..3` exit 0.
5. Launch the command in `meta.json` `launch_command` (paid; needs operator approval). Unset the variables in `meta.json` `env_unset` so the skill's own model pin holds.

## Re-record trigger

Any change to `arch-create-ia/SKILL.md`, a file the e-commerce route loads (`kit/contracts.md`, `kit/quickref.md`, `kit/process-ecommerce.md`, `kit/architecture-template-ecommerce.md`, the ECOMMERCE subroutines and their libraries), or `catalog.md`.
