# Residue triage recording layout

Date: 2026-10-08
Leaf: residue-triage
Finding: review-B.md N1, deferred Nit

Case: the recorded triage proof contains the required location, effect, recommendation, evidence and uncertainty. Its checker also requires exact Markdown section headings and field labels.

Evidence: `.claude/workflow/scripts/lib/residue-triage-replay.ts:78-101` splits on `## ` and extracts case-sensitive `Location:`, `Effect:`, `Recommendation:`, `Evidence:` and `Uncertainty:` labels. The committed real recording passes. No real report meeting the content contract has failed solely because of its layout, so this remains a Nit.

Mechanism: a prose parser can turn one successful model recording's presentation into an unintended acceptance contract.

Learning: mechanically validate literal commands, fixed references and structured state. Judge model prose by its substantive content. Promote this concern to a Fix only with a real content-valid recording rejected solely by its presentation.

## 2026-10-18 — forms-capture-cases, B F1

Case: the Formspark wiring capture's finalize reader inferred a numeric-exit table contract from one successful recording. Real first-form-status and marker sessions emitted `Gate | Result | Output`, `gate | result`, and bullet-point gate facts. The reader reported missing evidence despite recorded PASS/FAIL facts and omitted named failures. A table-column repair still missed the prose report, discovered during live verification.

Evidence: forms-capture-cases `review-B.md` re-check and second check.repair entries. Retained source outputs are under `issues/open/forms-wiring/forms-capture-cases/forms-capture-cases/implementation/evidence/` and `evidence/repair2/`. Logs `check-recheck-b-evidence-evaluation-1792287488661-783876.log` and `check-repair2-b-bullet-red-1792289148289-1661250.log` reproduce the concrete failures. Commit `e10463d43` reads result facts without requiring a table; `check-repair-final-retained-replay-1792289199267-1692132.log` proves named failures are recovered from all four saved form-case reports.

Learning: one real recording does not establish a presentation contract. Follow the declared output facts, inspect independent live outputs, and exercise the actual report reader before accepting a format-sensitive repair. This is a judgment lesson, not a fixed syntactic rule to seed mechanically. The existing active lesson stays because the original residue-triage reader and other prose consumers remain outside this leaf's repair scope.

Transferred 2026-11-25 to /home/ivan/.akrogon/releases/4325f9ce566c5d8588f84b7a214422e1dffe62a0/skills/chart-issues/assets/standing-design.md § Standing design lines "A script decides only what has one right answer" (its closing "never on model wording") at release 4325f9ce566c5d8588f84b7a214422e1dffe62a0, approved by Ivan Juras
