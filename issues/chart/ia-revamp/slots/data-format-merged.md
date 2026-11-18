# Data format: merged map (A, B, C, D), 2026-11-16

Sources: slots/data-format-map-{A,B,C,D}.md.

## Findings
- M1 Research data is per-phase YAML under `deliverables/architecture/{keywords,competition,ia,...}` with script-declared shapes; raw DataForSEO answers are JSON (A,B,C,D).
- M2 The same fact is copied in many places: head term in up to 8 (D F21), service named `service`/`slug`/`offering/<x>` (D F23), office as folder vs city slug (D F22), page as phrases key vs IA route vs stem+route-key (D F24, C O3).
- M3 Per-term volume lives only in raw answer JSON today; phrases.yaml holds the head term's volume only (B,C,D).
- M4 Required/prohibited have three vocabularies: `[consensus]/[avoid]`, `must_include/banned_topics`, the operator's "required/prohibited sections" (D F25). A ban is per topic, not per whole section (B,C).
- M5 Keyword and read parsers let unknown keys pass silently; business records refuse them (D F26).
- M6 Hand edits to generated files are lost on rerun; the keyword and read skills forbid them (B,D). An accepted pin exists only as a handoff input and is lost on a full rerun (C R4, D).
- M7 Buffalo has only an old IA tree (113 pages, one keyword per page, no volume) and town lists that disagree (26 vs 28) (B,D).

## Forks and merged picks
- G1 Layout: per-phase files at fixed paths, one owner each, joined by keys, each fact stored once; no single project file, no generated index (A,B,C,D).
- G2 Keys: service = record file name, office = office folder, page = IA route after IA, read = read id; one field name each, stored on every entry that needs them; page plan entries carry service, office, read (D); before IA the existing page key, bridged by the page plan (C). Never build a URL from the service key (D).
- G3 Volume: each term in phrases.yaml carries `{term, volume, provider}`; null and 0 differ; a script fills it from raw answers each build so it cannot drift; raw JSON stays the provider record; page plan stores no volume (B,C,D; A "once").
- G4 Required and prohibited: required = section in the stem list plus required topics per section; prohibited = topic per page, each item `{topic, reason (punished|not_offered), counts, reads, borrowed}` (B,C,D). Naming: operator words `required` / `prohibited` (D) vs keep `must_include` / `banned_topics` (B,C).
- G5 Fixes: sources vs derived. Fixes go into sources (business records, raw answers, saved reads, model answers); scripts rebuild derived files at $0 (C,D). Durable operator decisions (pinned head term per service and office, client-side prohibitions, operator-required sections) go in `facts/services.yaml` beside aliases (C,D). A: separate overrides file per research file. B: existing targeted routes.
- G6 Versions: `version` integer on each cross-phase YAML, parsers refuse unsupported with the migration name (A,B,C) vs no version, strict parse refuses old shape with a rebuild hint, sources only gain optional fields (D).
- G7 Old evidence: keep every read file, `report.yaml` names the current ones, readers never scan `reads/`; add `built` date to phrases.yaml and report.yaml (C; B agrees on keeping).
- G8 Strict keys: every research parser refuses unknown keys like business records do (D).
- G9 Open shapes this fork settles: IA marks keyed by read + position; evidence files in their own folder under deliverables/architecture/, YAML, raw content-parsing JSON kept (C,D).
- G10 keyword-intent-geo waits for this decision before building (B,C; D only for G2 and G5).

## Contracts that change
keyword-intent-geo (G2, G3, G5, G6, G8; pins read from facts/services.yaml, which also carries the merged business-facts change), competition-read-skill (G2, G6, G7), ia-skill-revamp and ia-page-detail-drop (G2, G9), wireframe-evidence (G9, G4), wireframe-skill-revamp (G4, G5), seo-planning-narrow and wireframe-readers-move (key names only).
