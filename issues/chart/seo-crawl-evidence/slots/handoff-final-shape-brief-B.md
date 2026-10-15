# Final-shape check, Slot B: seo-crawl-evidence handoff

A revised every leaf draft after your leaf review (F1-F17 in `slots/handoff-leaf-review-B.md`). Changed lines carry agreeing-slot tags.

Read:
- Drafts: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/handoff/seo-crawl-evidence/` (EPIC.md, three ISSUE.md files, five leaf folders with brief.md, design.md, readiness.yaml, state.yaml).
- New evidence, all 2026-10-13: `forks/schema-capture.md` (production layout and populated report proof), `forks/schema-values.md` (file mapping proof), `forks/page-speed-source.md` (field shapes and failures proof), `recordings/sd-controlled-2026-10-13/`, `rules/schema-value-rules.yaml`.
- Main code at origin/main as before.

Late mechanism changes to check:
1. Remote run layout `<run-id>\crawl\`, `profile\`, `provenance.json`; provenance downloads to the local run root; `moveIntoRaw` removed.
2. Skip-crawl staging and conflict refusal.
3. Ingest Run Artifacts table and triage evidence rule owned by crawl-run-binding; consumer leaves add rows.
4. Cross-leaf crawl serialization by a running-process check; instance-folder cleanup per crawl (pending operator Q3).
5. Collect status table, holds, per-API quota, pace and retries; ranking runs in whole-skill-crawl and reaches triage through ingest.
6. Schema-value forward file rule, capture gaps, rule file definitions.

Held: C's X18 (lab poor capped at warning) is kept as Taken 7a and recorded in page-speed-ranking design.

Write to `slots/handoff-final-shape-B.md`: only remaining disagreements with a defect an implementer would hit, each with evidence and the fix, or the single line `no disagreement`. Do not edit the drafts.
