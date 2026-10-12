# Report validation

## Question
Q1. Supply a real schema-enforcing model runtime for anti-ai-smell pass 2, or replace the blocking pass with an operator or agent review contract?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a (writer outputs paired with readers on one shared schema, checked before merge), 3a (fakes of pinned outside tools replay recorded real answers; what a recording cannot prove gets a real test at its owning chart), 4a (check what exists outside the route before any real change)


## Findings
- Pass 2 HALTs by design while no structured-output runtime exists `anti-ai-smell.md:85-93`, `:198`; documented, not a regression (A,B).
- A warning labelled skipped must not pass as a validator (B). Proof: an acceptable report passes and a real blocking finding reaches the phase outcome (B).
- Slots: [A](../slots/report-validation-A.md), [B](../slots/report-validation-B.md), [merged](../slots/report-validation-merged.md), [B rebuttal](../slots/report-validation-rebuttal-B.md).
- `claude -p --bare` never reads the OAuth login, only `ANTHROPIC_API_KEY` or an apiKeyHelper (`claude --help` 2.1.296, code.claude.com/docs/en/headless, 2026-10-12), so a blocking model runtime would need a new API key (B, confirmed A).

## Taken
Operator 2026-10-12: "1a" (after two plain restatements).
1. 1a: pass 2 stops being a blocking model verdict. The analysis agent reviews both final reports and writes the existing `pass-2-note-team.md` and `pass-2-note-client.md` in the run folder, each with located concerns and suggested rewrites, or an explicit no-concerns conclusion. Severity is advisory. Missing or empty notes fail analysis. Mechanical pass 1 and source-citation validation stay blocking. The operator reads the notes with the reports at backlink-review before approving. The `Pass2Verdict` schema, Sonnet/temperature contract, runtime HALT and medium/high gate are removed together from the validator, skill table, analysis exit contract and blueprint, with no skip branch left behind. Notes are not promoted. If a report changes before approval, mechanical checks rerun and its notes are refreshed. Proof: a clean report pair reaches review with notes, a mechanical defect refuses completion, missing notes refuse completion. Approval-required status at backlink-review comes from phase-lifecycle skip-advances-phase, not this chart. Rejected: 1b Sonnet runtime via `claude -p --json-schema` (new API key, two paid calls, no temperature or token budget), 1c separate reviewer agent (no contract requires independence).
