# Report validation, merged notes

Merged 2026-10-12 from report-validation-A.md and report-validation-B.md. S = `.claude/skills/test-audit-backlink-portfolio/`.

## Agreed
- Pass 2 HALTs by design: no runtime enforces structured output, so every run stops at analysis (`S/subroutines/validation/anti-ai-smell.md:75-96`) (A,B).
- Mechanical pass 1 stays blocking (A,B).
- Skipping pass 2 with a warning is rejected: a skipped check must not read as passed (A,B).
- The shared humanizer kit already treats pass 2 as advisory; only this backlink validator makes it blocking (`anti-ai-smell.md:73,154-158`, `_shared/libraries/humanizer-contract/two-pass-audit.md:19-29`) (B).
- Installed Claude Code 2.1.296 has `claude -p --json-schema` (A,B). Official doc: code.claude.com/docs/en/cli-reference (B).
- No framework script calls a model with a schema today (A,B). The nearest precedent is `.claude/workflow/scripts/lib/session-trace.ts:161-172`, which launches `claude -p --output-format json --model --effort` without a schema (B).
- `backlink-review` is a manual human checkpoint before promotion (`.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md:25-29`). It becomes approval-required with SKIP refused only when the C5 leaf skip-advances-phase lands (`issues/open/phase-lifecycle/checkpoint-skip/skip-advances-phase/brief.md:4,16`) (A,B).
- The two note files are review evidence, not promoted pack files (blueprint `:154-163`) (B).
- A new path needs a real proof before handoff. Docs and `--help` are not proof (A,B).

## Disagreement: what replaces the HALT
- (A) Keep pass 2 blocking and supply the runtime: a script runs `claude -p --bare --json-schema <Pass2Verdict> --output-format json --model sonnet` per report, parses once, writes the two notes, and blocks on medium/high. Drops `temperature: 0`, which the CLI cannot set. Costs two Sonnet calls per run. Rebuttal: `--bare` never reads the OAuth login, only `ANTHROPIC_API_KEY` or an apiKeyHelper (`claude --help` 2.1.296, code.claude.com/docs/en/headless, 2026-10-12), so this route needs an API key as a new need. The token budget `report_word_count + 900` (`anti-ai-smell.md:80`) is also unbound by the CLI (B).
- (B) Make pass 2 advisory: the analysis agent writes located notes for both reports, including an explicit "no concerns" when clean, and the operator reads them at backlink-review before approving. Missing notes still fail analysis. No extra model process.
- (B) against A: a well-formed severity is not a correct severity, and approval already exists, so A adds a second gate for a subjective judgment. The Agent SDK docs note retries and results with missing structured output, so the CLI's internal retries may not match the first-invalid fail-fast policy.
- (A) against B: the notes come from the same agent that wrote the reports, so they are not independent. B states this itself (B Q2).

## Pitfalls
- Stale declarations keep the old HALT alive: change the validator, skill table, analysis exit and blueprint together (B).
- Empty note file counts as review: require content for both reports, never exact headings (B).
- Reports change after notes: re-run mechanical checks and refresh notes before approval (B).
- Nested `claude -p` triggers framework hooks: `--bare`, no tools, no session persistence (A).
- Invalid output read as clean: stays the blocking `pass-2-structured-output-invalid` (A).

## Questions not in the fork
- Must the reviewer be independent of the report writer, or is the operator's approval enough independence? (B Q2)
- If the runtime is chosen, what happens on a machine without `claude`? (A)
