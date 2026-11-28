# Leaf review, slot C: technical-seo-loop

Disagreements only. `seo-fix-finalize` and `seo-schema-required` are buildable and provable as written (omitted).

---

## 1. `seo-audit-paths`

### 1a. Contradiction between `Owned:` (`design.md:25`) / Taken 2a and `Open for the plan:` (`design.md:28`) on `seo-spider-preflight`
- **File:** `seo-audit-paths/seo-audit-paths/design.md`
- **Line to change (`:28`):**
  > `- Open for the plan: whether seo-spider-preflight also needs a bind line (the draft for setup was not observed); add it only if a setup draft reports the same missing key.`
- **Replacement:** Remove `:28` and add `### seo-spider-preflight` to `:29` `Exclusions:` (staying strictly inside Taken 2a's two bind lines for crawl and analysis), **or** if setup is meant to be bound too, add `### seo-spider-preflight` to `design.md:25` `Owned:` and `brief.md:5,13`.
- **Fact (`read`):** Running `draft({ skillName: 'test-audit-technical-seo', mode: 'blueprint', blueprint: 'seo/technical-seo-audit', phase: 'seo-spider-preflight', workspace: 'seo', ... })` via `.claude/hooks/infrastructure/handoff-resolver.ts` returns `missing_fields: ["outputs.deliverable_dir"]` (because `test-audit-technical-seo/SKILL.md:10` is `output-type: artifact` and `validate-handoff-schema.ts:1130-1140` `getRequiredOutputKeys` requires `outputs.deliverable_dir` on every phase). As written, the implementer is told to add a bind line to `seo-spider-preflight` if setup reports the missing key — which it does — directly contradicting `design.md:25` (`Owned:` names only `### seo-spider-crawl` and `### seo-analysis`) and `brief.md:5` / `forks/audit-deliverable-dir.md:7` (`Add two bind lines`).

---

## 2. `pagespeed-cause`

### 2a. Missing owned file: `integrations/pagespeed/shared.ts`
- **File:** `pagespeed-cause/pagespeed-cause/design.md`
- **Line to change (`:30`):**
  > `- Owned: integrations/pagespeed/commands/collect.ts (opportunity map) and integrations/tests/pagespeed.test.ts; .claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts and test/rank-pagespeed.test.ts; test/ingest-spider-findings.test.ts (one case); subroutines/validation/spider-findings-triage.md pagespeed rows and the process step that reads them.`
- **Replacement:** Add `integrations/pagespeed/shared.ts` (`LabOpportunity` optional URL field) beside `integrations/pagespeed/commands/collect.ts` in `Owned:`.
- **Fact (`read`):** `integrations/pagespeed/commands/collect.ts:10,228` types `opportunities: LabOpportunity[]` imported from `integrations/pagespeed/shared.ts:26-29` (`export interface LabOpportunity { id: string; savings_ms: number; }`). Adding an optional URL array to returned opportunities in `collect.ts` without updating `LabOpportunity` in `shared.ts` breaks TypeScript typechecking.

### 2b. Broken data flow between `brief.md:8` (`rank-pagespeed.ts`) and `brief.md:9` (`spider-findings-triage.md`) for slow-sample opportunities/URLs
- **File:** `pagespeed-cause/pagespeed-cause/brief.md` (and matching line in `design.md:30`)
- **Lines to change (`brief.md:8,18`):**
  > `- .claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts adds each lab slot's LCP low and high across samples from pagespeed-samples.json, each with its band, as optional fields; ingest-spider-findings.ts already copies the slot whole.`
  > `2. rank-pagespeed writes each lab slot's LCP low, high and their bands from the samples file, and a run folder without the samples file or without the new collect field still ranks as today. Proof: cases in test-audit-technical-seo/test/rank-pagespeed.test.ts (a two-band spread, a one-band spread, the old fixture unchanged).`
- **Replacement:**
  > `- .claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts adds each lab slot's LCP low and high across samples from pagespeed-samples.json, each with its band, plus when low and high fall in different bands the opportunities (with URLs) seen on the slot's poor/slow-band samples, as optional fields; ingest-spider-findings.ts already copies the slot whole.`
  > `2. rank-pagespeed writes each lab slot's LCP low, high and their bands from the samples file, and for a multi-band slot carries the slow-band samples' opportunities and URLs; a run folder without the samples file or without the new collect field still ranks as today. Proof: cases in test-audit-technical-seo/test/rank-pagespeed.test.ts (a two-band spread where the median sample is fast and only slow samples carry an opportunity URL, a one-band spread, the old fixture unchanged).`
- **Fact (`read`):** `integrations/pagespeed/commands/collect.ts:599` + `shared.ts:351-361` project ONLY the median-LCP sample into `pagespeed.json`. When a bimodal URL has 3 fast samples (zero `unused-javascript`, as in `#929` `INTAKE.md:141`) and 2 slow samples (carrying `unused-javascript` with `gtm.js`), the median sample is fast and holds none of the slow samples' opportunities/URLs. Meanwhile `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:55` restricts triage to `findings.json`, CSV exports, and JSON files in ingest's Run Artifacts table (`spider-findings-ingest.md:183-186` lists only `pagespeed-ranked.json` and `schema-values.json`, NOT `pagespeed-samples.json`). Without `rank-pagespeed.ts` carrying slow-sample opportunities/URLs into the ranked slot, triage has no path to satisfy `brief.md:9` (`"the finding names the opportunities and URLs seen on its slow samples"`).

---

## 3. `meta-row-change`

### 3a. Done-criterion 1 (`brief.md:13`) cannot pass as written (omits `outputs.deliverable_dir`)
- **File:** `meta-row-change/meta-row-change/brief.md`
- **Line to change (`:13`):**
  > `1. A resolver draft of test-audit-technical-seo on route apply-change with only meta_mapping_path and an objective reports nothing missing. Proof: a case beside the existing direct-mode drafts in .claude/hooks/tests/handoff-resolver.test.ts.`
- **Replacement:**
  > `1. A resolver draft of test-audit-technical-seo on route apply-change with meta_mapping_path, an objective, and outputs.deliverable_dir (no page_plan_path, wireframes_path, business_data_path, or scope) reports nothing missing. Proof: a case beside the existing direct-mode drafts in .claude/hooks/tests/handoff-resolver.test.ts.`
- **Fact (`read`):** `test-audit-technical-seo/SKILL.md:10` sets `output-type: artifact`. `.claude/hooks/validation/validate-handoff-schema.ts:1130-1140` (`getRequiredOutputKeys`) and `.claude/hooks/infrastructure/handoff-resolver.ts:1232-1243` mark `outputs.deliverable_dir` as `MISSING` on every non-`log` skill draft unless supplied in the overlay. Verified live by running `draft({ skillName: 'write-content', mode: 'direct', workspace: 'website', fileExists: () => true, userOverlay: { route: 'apply-change', objective: 'fix', inputs: { content_path: '/.spec/workspaces/website/deliverables/writing/pages/p/a.md' } } })` — it returns `missing_fields: ["outputs.deliverable_dir"]`. Existing direct-mode tests in `.claude/hooks/tests/handoff-resolver.test.ts:246` pass `outputs.deliverable_dir` for the same reason.

### 3b. Undefined `## Summary` format and contradiction with byte-identity when `## Summary` is absent (`brief.md:5,14`)
- **File:** `meta-row-change/meta-row-change/brief.md`
- **Lines to change (`:5,14`):**
  > `The script rewrites the Quick Reference cell, the matching Page-by-Page block cell with its character count, and the summary (through test-verify/scripts/meta-plan-summary.js); it fails naming the route on an unknown route and leaves every other byte unchanged.`
  > `2. Over a fixture meta-mapping.md, the script changes the named route's title, description or H1 in the Quick Reference row and the Page-by-Page block (count updated) and regenerates the summary; every other byte of the file is unchanged; an unknown route exits non-zero naming it and leaves the file unchanged; parseMetaMapping reads the new values back. Proof: the script's own test.`
- **Replacement:**
  > `The script rewrites the Quick Reference cell, the matching Page-by-Page block cell with its character count when that block exists, and the ## Summary table (formatted from test-verify/scripts/meta-plan-summary.js plan_violations using the 5-row table shape in kit/meta-mapping-template.md) when a ## Summary section exists; it fails naming the route on an unknown route and leaves every other byte unchanged.`
  > `2. Over fixture meta-mapping.md files (one carrying ## Summary and one matching kit/planning-meta-mapping-template.md without ## Summary), the script changes the named route's title, description or H1 in the Quick Reference row and the Page-by-Page block (count updated) and refreshes ## Summary only when present; every other byte of the file is unchanged; an unknown route exits non-zero naming it and leaves the file unchanged; parseMetaMapping reads the new values back. Proof: the script's own test.`
- **Fact (`read`):**
  1. `.claude/skills/test-verify/scripts/meta-plan-summary.js:76-80` emits JSON (`{ plan, plan_violations, rendered }`), NOT markdown; only `.claude/skills/test-audit-technical-seo/kit/meta-mapping-template.md:22-30` defines a markdown `## Summary` table.
  2. `.claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md:1-98` and all 5 planning `meta-mapping.md` fixtures under `.claude/hooks/tests/fixtures/` (`composition-spine/live/meta-mapping.md`, `client-voice-spine/website/inputs/**/meta-mapping.md`) have NO `## Summary` section at all. Unconditionally inserting `## Summary` into files that lack it would contradict `"leaves every other byte unchanged"`.

### 3c. Missing owned files/sections in `design.md:41` and broken `check-seo-plan.ts` assumption in `design.md:21`
- **File:** `meta-row-change/meta-row-change/design.md`
- **Lines to change (`:41,45`):**
  > `- Owned: .claude/skills/test-audit-technical-seo/SKILL.md routes map (one route line); new subroutines/targeted/apply-change.md wrapper (precedent: skills/write-content/subroutines/targeted/apply-change.md, 46 lines); new row-edit script and its test under the skill; one case in .claude/hooks/tests/handoff-resolver.test.ts; the context-loading registration the coverage check names.`
  > `- Open for the plan: the script's input shape (argument list or a small JSON file of edits); where the write guard's outputs.deliverable_dir window places the mapping for the forked worker (the mapping's own folder).`
- **Replacement:**
  > `- Owned: .claude/skills/test-audit-technical-seo/SKILL.md (routes map, context_loading.targets.subroutines, and ## Subroutines table); new subroutines/targeted/apply-change.md wrapper (precedent: skills/write-content/subroutines/targeted/apply-change.md, 46 lines); new row-edit script and its test under the skill; one case in .claude/hooks/tests/handoff-resolver.test.ts; .claude/hooks/tests/context-loading-coverage.md (updated for the new subroutine).`
  > `- Open for the plan: the script's input shape (argument list or a small JSON file of edits); where the write guard's outputs.deliverable_dir window places the mapping for the forked worker (the mapping's own folder); how the optional page_plan_path keyword check runs on title edits — check-seo-plan.ts requires all four flags (--plan, --wireframes, --business, --deliverables), so either check the edited route's keyword in page-plan.yaml directly or run check-seo-plan.ts only when all three inputs are supplied.`
- **Fact (`read`):**
  1. Adding a subroutine to `test-audit-technical-seo/SKILL.md` requires editing `context_loading.targets.subroutines` (`:268`), `routes:` (`:336`), `## Subroutines` (`:382`), AND `.claude/hooks/tests/context-loading-coverage.md:94` (verified in `.claude/hooks/tests/scan-context-loading.ts:50`).
  2. `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts:202-209` exits 2 unless ALL FOUR flags (`--plan`, `--wireframes`, `--business`, `--deliverables`) are passed. Calling `check-seo-plan.ts` when only `page_plan_path` is supplied (as `design.md:21` implies) will always exit 2.
