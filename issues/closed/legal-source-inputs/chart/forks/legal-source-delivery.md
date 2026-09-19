# Legal source delivery

## Question

### Q2 · How does operator-supplied legal text reach the legal-page writer?

The batch writer may read only declared keys and must not invent legal terms. Prep is the only step that reads the business folder. Either prep copies the text into the unit spec, or the manifest row declares the source file as a read key.

### Carries
- Lock (batch-read-inputs): workers read exactly the declared `batch.reads` keys; the batch-injected subroutine text names those keys.
- Lock (batch-dispatch-lane, R5): concrete per-unit file reads, the leaf owns injected subroutine text.

## Findings
- No `legal` discovery category (`_shared/business-data-discovery.md`), no source field in `units/legal-page.md`, no consumer under ~/Work carries `legal_source_path`; the reporter's fix (`legal_source_content` embedded) is the only observed working shape.
- `check-batch-reads.ts:74-86`: a declared key must exist on every row; `null` is skipped. A per-row optional key therefore forces prep to emit it on every non-legal row too.
- Unit specs already embed every other input verbatim (voice, usps, testimonials policy), so an embedded source block follows the existing spec contract.

## Taken
Operator 2026-09-19: "let's do it" accepting the recommended A.
Add a legal discovery category; prep copies the source text into the unit spec verbatim; the unit writes it verbatim when present and keeps standard content when absent; an empty source fails the unit. Debate: no. Foreclosed: a declared batch.reads key (B).
