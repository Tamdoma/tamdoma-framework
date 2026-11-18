# Data format map (slot A)

Evidence: Haiku inventory 2026-11-16 (facts below cite its reads), read-scope Taken, current leaf briefs.

## Findings
- F1 Business records already have one pattern: fixed YAML files under `.spec/shared/business/facts/` (gbp-profiles, services, market, trust), named in one constants block (`admin-add-business-records/scripts/business-facts.ts:50-53`), hand-written parsers that refuse unknown keys (`:77-88`, `:120-184`) and a check script (`check-business-facts.ts`). No schema library (no valibot). Keyword research uses the same hand-written shape style (`keyword-research.ts` *_SHAPE).
- F2 Research data is spread over per-skill files with their own names: groups.yaml, plan.yaml, phrases.yaml (keyword), reads/*.json + report (competition), page plan YAML (IA), wireframes/briefs/<stem>.yaml and evidence cards (wireframe), meta-mapping.md (SEO). Each defines its own fields.
- F3 The same facts live in several places: service identity (group slug vs record offering vs page slug), head term (phrases.yaml, page plan, brief), volume (keyword answers, grouped_volume in phrases, read report), required/banned sections (evidence cards, brief yaml, borrowed bans planned at finalize).
- F4 Hand fixes have one existing pattern: the keyword targeted route with pinned `head_terms` re-runs one office and merges. Other phases have none, so a hand edit is overwritten by the next run.

## Material forks
- Q1 Layout: one fixed research folder per project with fixed file names (like facts/), vs keep per-skill files. Pick: fixed folder `.spec/shared/research/` with named files, constants in one shared module (F1 pattern).
- Q2 Join key: one service key used by every file (record offering slug), so groups, keywords, reads, pages and sections join without name matching. Pick: the offering slug from facts/services.yaml.
- Q3 Volume: stored once, in the keyword file, per term per place; other files reference term + place, never copy. Pick: once.
- Q4 Required and banned sections: one file per page template (or per page) listing section ids, each with its source (read evidence, borrowed, client fact) and counts. Pick: per template, with per-page exceptions listed in the same file.
- Q5 Hand edits: edit in place and reruns preserve marked edits, vs a separate overrides file the scripts apply last. Pick: separate overrides file per research file (generalizes pinned head_terms; reruns never overwrite).
- Q6 Format: YAML for anything a person edits; raw provider answers stay JSON as saved. Pick: that.
- Q7 Version: `format_version` at the top of each file plus one check script over the whole folder. Pick: yes.

## Risks
- R1 keyword-research-skill is merged and Buffalo outputs exist; a format change needs a migration of saved runs and re-recorded fixtures.
- R2 keyword-intent-geo is in planning now; building it before this settles means a second change.
- R3 competition-read-skill has saved Buffalo reads in the old shape; keep raw reads, convert only the summary.
- R4 Overrides can go stale when the generated data changes under them; the check script must flag an override whose target no longer exists.

## Contracts that change
keyword-intent-geo, competition-read-skill, ia-skill-revamp, ia-page-detail-drop, wireframe-evidence, wireframe-skill-revamp, seo-planning-narrow; possibly a small prerequisite leaf for the shared format module + check script.
