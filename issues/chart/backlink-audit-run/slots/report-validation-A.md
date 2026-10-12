# Report validation notes, Slot A

Read 2026-10-12 at main 1b8d3a437. Pick formed before reading B's notes. S = `.claude/skills/test-audit-backlink-portfolio/`.

## Pick: a real schema-enforcing runtime through the installed Claude Code CLI
Pass 2 needs one model call per report that returns `Pass2Verdict` (`S/subroutines/validation/anti-ai-smell.md:150-175`) with the schema enforced and fail-fast on invalid output (`:80-100`). Claude Code 2.1.296 on this machine has `claude -p --json-schema <schema> --output-format json --model <alias>` plus `--no-session-persistence`, `--tools` and `--bare` (skips hooks, so the nested call cannot trigger framework hooks) (`claude --help`, read 2026-10-12). A small script runs the call per report, parses the result once against the same schema, writes the two pass-2 notes and returns blocking findings for medium/high. Reason: delivers the contract as written; the HALT says only that no enforcing runtime exists (`:96`). Cost: two sonnet calls per analysis run on the operator's Claude login; `temperature: 0` cannot be set through the CLI, so that line is dropped and stated as a limit; a real call is a required probe before handoff, and tests replay its recorded answer (systemic 3a).

## Rejected
- Skip pass 2 with a warning (the local workaround in #226): a validator that is skipped must not read as passed.
- Replace pass 2 with the human review checkpoint: `backlink-review` is already approval-required, but the human then gets no pre-screen; viable if the operator prefers fewer model calls.
- Calling the Anthropic API directly: needs a separate API key and secret handling the framework does not have; the CLI already authenticates.

## Evidence
better-than-training: `anti-ai-smell.md:80-100,150-175,190-200`; installed CLI help, Claude Code 2.1.296, 2026-10-12. No framework script calls a model with a schema today (repo grep for `json-schema`, `structured_output`, SDK imports, 2026-10-12).

## Pitfalls
- Nested call runs framework hooks or tools: `--bare`, no tools, no session persistence; proof shows hook state unchanged.
- CLI flag drift: the probe records version; a missing flag or schema rejection fails with the CLI's error, never a pass.
- Invalid output treated as clean: invalid output is the existing blocking `pass-2-structured-output-invalid`.
- Cost surprise: two calls per run, stated in the review line; no retry loop.

## Questions not in the fork
- Should pass 2 also run where the harness is codex? The CLI is installed on this machine either way, but a client machine without `claude` would need the HALT to name the missing command.
