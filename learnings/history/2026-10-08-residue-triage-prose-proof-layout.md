# Residue triage recording layout

Date: 2026-10-08
Leaf: residue-triage
Finding: review-B.md N1, deferred Nit

Case: the recorded triage proof contains the required location, effect, recommendation, evidence and uncertainty. Its checker also requires exact Markdown section headings and field labels.

Evidence: `.claude/workflow/scripts/lib/residue-triage-replay.ts:78-101` splits on `## ` and extracts case-sensitive `Location:`, `Effect:`, `Recommendation:`, `Evidence:` and `Uncertainty:` labels. The committed real recording passes. No real report meeting the content contract has failed solely because of its layout, so this remains a Nit.

Mechanism: a prose parser can turn one successful model recording's presentation into an unintended acceptance contract.

Learning: mechanically validate literal commands, fixed references and structured state. Judge model prose by its substantive content. Promote this concern to a Fix only with a real content-valid recording rejected solely by its presentation.
