# Spec boundary

## Question
Q5 Does the update read or write the spec tree, and does it reconcile workspace state?

## Findings
(B) reconcile.ts:1121 writes workspace state, run-factory-update.ts:149,673 write reports under the spec administration logs, contradicting getting-started.md:109 and .gitignore:2. AACC report 2026-09-21: repaired 0, completed 2. skill-registry.ts:360-366 returns null for an unresolved skill name, so "resume fails loudly" is unverified (B rebuttal B6).

## Taken
Q5: "5a" (2026-09-21). Never reads or writes the spec tree. No report, no reconcile log. Old-workspace resume is observed once in the measurement leaf (T5) and recorded, not fixed. reconcile.ts, report writers and the spec paper-trail declaration leave the updater. Foreclosed: read-only doctor inside this issue.
