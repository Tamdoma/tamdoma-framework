# Checkpoint skip: notes, Slot A

Read 2026-10-12 at HEAD `23cd3d8c9`. Lean formed from source before B returned (remove SKIP or make it advance). After reading B I prefer making it advance, because the operator used SKIP in #229, so it is a wanted control.

## Q1
Pick: SKIP advances the phase once through approval's checked transition, recorded as `skipped`, never `approved`. It keeps the deliverable refusal approve has (`userprompt-controls.ts:150-160`) and STOP. Rejected: stay at checkpoint (the bug), alias to approve (false record), remove SKIP (operator uses it).
Evidence: `userprompt-controls.ts:204-219`, `hook-state-checkpoint.ts:450-457`, `checkpoint-gate.ts:69-71`, `posttool-core.ts:346-356`.

## Q2
Pick: no recovery in this change. Fixing SKIP stops new stuck states. The #229 consumer already worked around it by using the deliverables directly. Recovering old runs needs that consumer's original dispatch records, which nobody has supplied, so it would be its own chart if wanted.

## Q3 (from B)
A skipped review does not authorize approval-only actions such as backlink curated promotion (`backlink-portfolio-audit.md:132-136,190-193`).
