# Leaf review C: triage-rule-table

F1. design.md:53 vs brief.md:13. The stated proof does not cover criterion 1's "every old severity and fixability value is unchanged for that pattern." The named deliberate break (blank or second fixability) stays green if a kept value is swapped, for example `auto-fixable` changed to `review-needed`. The old tables also do not align one to one, so preservation cannot be read off row shape alone.
Evidence: `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` Severity Table and Fixability Table sections (bundled patterns in `meta-description`, differently split patterns in `http-status`), read 2026-10-21.
Correction: in design.md Standing design, remove the claim that the static tests prove preservation, and name the real proof: the leaf report carries an old-to-new value table per pattern, checked against the base revision's two tables at review.

F2. design.md:61-62 vs brief.md:14. The binding dedupe rule (both sitemap-orphan and `inlinks` zero facts on one URL become one `sitemap-membership` item) has no instruction home. Design puts it in a table-row bullet and only rewords Process steps 2 and 3. Triage groups findings by category, so the model has no step that collapses across categories.
Evidence: `spider-findings-triage.md` Process section (step 1 groups by `category`; the only collapse step is the AMP step), read 2026-10-21.
Correction: in design.md Leaf architecture, add a named home: a Process collapse step next to the AMP step, plus a Validation line, stating the one-item rule for a URL carrying both facts.

F3. design.md:73 vs readiness.yaml:15 and readiness.yaml:17. Design allows re-capturing an existing recording "within the grant bound," but the grant's operations name only the edge-case bundle manifest and its case dir, and the 3-run bound is spent on that case (initial plus 2 re-records). A re-capture of any listed existing recording uses a different manifest and dest, so it is outside the approved operations.
Evidence: draft readiness.yaml grants block and design.md Consumers bullet, read 2026-10-21.
Correction: either state in design.md that the plan's confirmation is read-only and any needed re-capture stops for a new grant, or widen readiness.yaml operations and bounds now to name those manifests, dests, and extra runs.

F4. design.md:53. The capture sequence is missing a step the driver forces. The driver archives committed HEAD and refuses a dirty tree, so capturing from a dirty leaf worktree fails, and capturing before committing records the old instructions. Design says only to record "on the final instructions."
Evidence: `.claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts` header and `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` dirty-worktree refusal, plus the clean-worktree note in `issues/chart/spider-triage-rows/forks/live-proof.md` Charting proof, read 2026-10-21.
Correction: add the sequence to design.md Standing design: commit instructions and bundle first, then capture, then commit the recording and replay test; after an instruction repair, commit again before re-capturing.
