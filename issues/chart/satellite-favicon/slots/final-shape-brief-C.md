# Slot C: final-shape check, satellite-favicon

A revised every leaf draft after the leaf reviews (`slots/leaf-review-B.md`, `slots/leaf-review-C.md`). Changed lines carry agreeing-slot tags. This is your one final-shape check.

Read:
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/handoff/satellite-favicon/ISSUE.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/handoff/satellite-favicon/favicon-render/brief.md and design.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/handoff/satellite-favicon/favicon-audit/brief.md and design.md

Main changes: the whole favicon is host-side (bundle only emits a constant link, bootstrap and photo gate unchanged), the recipe is frozen in the record and redrawn and compared on re-render, the letter is a glyph path from a committed Liberation Sans Bold via fontkitten (no fontconfig), a two-phase plan and commit, criterion 1 uses `render-fixture-run.ts` (B F1 is carried as a held disagreement), and the audit redraws the PNG, checks every page, adds a freshness hash, guards 0.3.0 and checks presence before any payload read.

Report only a late mechanism or contract change that is still wrong or missing, with file:line evidence and a concrete fix. Restatements are not needed. If nothing is wrong, write "No change." Write your answer to:
/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-favicon/slots/final-shape-C.md
