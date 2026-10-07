# log-facts brief (Round 22, forks log-template + deliverable-list)

Framework HEAD 09f8b8047, 2026-10-06. Write your view blind to issues/chart/log-contract/slots/log-facts-B.md. Do not read log-facts-A.md.

## Intake
issues/chart/log-contract/INTAKE.md (#130 deliverable bullets misparsed, checkpoint silently skipped; #136 batch template lacks ## Summary/Coverage, 4 of 5 batches halted; #142 composition-slot-audit Route value and Summary conflict with the hook), with its Agent findings.

## Questions
Q1 (forks/log-template.md): Which facts do scripts read from a skill log, and how does every skill learn to write them so templates cannot drift from the hook?
Q2 (forks/deliverable-list.md): Where does deliverable verification get its list of deliverables, and how does a blocked verification reach the operator?

## Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected. Operator global rule: strict format only where text runs literally (commands, numbers, fixed references). Operator 2026-10-06 (bash-capabilities Round 21/21b): remove guards current models do not need.
- HEAD: .claude/hooks/validation/validate-log-route.ts:1-140 (Route forms, ## Summary required, exactly one Coverage line, must be last), infrastructure/log-coverage.ts:14-35, posttool/skill-completion.ts:152 (residue blocks advance), :390-445 (blocked disposition commits nothing, WARN only), infrastructure/deliverable-verification.ts:36-110 (bullet parsing under ## Deliverables Created, deliverable_dir scan), validation/validate-handoff-schema.ts:267-330 (route outputs_written contracts, deliverable_dir parity). _shared/scripts/context-build.ts (worker render). 24 skill files carry ## Summary, 16 carry Deliverables Created, 54 mention Coverage:.
- LESSONS 2026-09-18: stale authoring guidance regenerates defects.

## Ask
Inspect HEAD. For each question give 2-3 options, one recommended, with what each breaks later. Name which current hook rules check function and which check form. Say whether the deliverable list can come from declared outputs (route outputs_written, handoff outputs) instead of log prose, and what a visible blocked verification looks like to an operator who typed A. Cite file:line.
