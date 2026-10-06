# Implementation report — write-content-contradictions

Base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76` (= AKROGON_BASE) → head: `e30978a5f90c63074206a8970aa057c5f7968b5d` on `write-content-contradictions`. 37 commits, one per true row (R24 got two: producer + consumer completion).

## What was done

Scanned all 37 files under `.claude/skills/write-content/` (11,163 lines) in three slices, merged with dedup plus a cross-slice claims diff → 65 candidate rows (36 true / 21 unsure / 8 look-alike). Evidence pass decided 22 true rows (8 code, 14 consumer); judge picked all 36 blind; second agent accepted every no-evidence pick (14 policy rows, `k4-policy:`), rejected none, computed judge blind score **18/22** on evidenced rows, confirmed both stale-fact rows verbatim. 36 true rows fixed; 0 ties (`k4-tie:` unused).

## Done-criteria evidence

**DC1 — scan record:** full candidate table is embedded below as the "Scan record" section (verbatim `scan.md`, 65 rows: both sides quoted with file:line, class, provenance, same-case note). Per-true-row deciding evidence: `implementation/evidence.md` (embedded verbatim below). Judge picks: `implementation/judge-picks.md`. Second-agent acceptances + blind score + per-row basis/prefix: `implementation/decisions.md` (embedded verbatim below).

**DC2 — every true row fixed in its own commit, only chosen side remains:** commit list per row below (`git log` subject ↔ row id, verified 36/36). Losing-side greps at head return nothing for all named losing texts: `units_per_agent_per_round: 5`/`# 5`, `min(total_units`, `functional-pages/`, `guide-pages/`, `core-pages/pricing`, `Semantic Embeddings`, `Definition Nugget`, `Step Na`, `inputs.brand.`, `press-release units also load` — all zero matches inside `.claude/skills/write-content/`. Winning sides present (`Citation Nugget` 8× blueprint + 1× SKILL.md).

**DC3 — look-alike/unsure change nothing; outside-side rows are seeds:** `git diff --name-only e612d10ee..HEAD` = 28 files, all under `.claude/skills/write-content/`; zero outside. Unsure/look-alike rows untouched (R22, R25-R31, R36-R39, R46, R48, R51, R53-R65 non-true subset).

## Changed files and reasons

28 files, all `.claude/skills/write-content/**`: SKILL.md (R4-R8, R12, R33, R34), kit/contracts|quickref|templates.md (R2,R4,R10,R11,R13,R18-R21,R23,R32), prep/extract-unit-specs.md + init-manifest.md (R1-R4,R10,R14-R16,R23,R24,R35,R50), non-unit subroutines (R5 annotations, R11, R23), libraries (R12,R17,R40), units/** (R8,R11,R23,R24,R41-R45,R47,R49,R52). Reasons: per row in the Scan record + Decisions sections.

## Commands run (with results)

| Command | When | Result | Log |
|---|---|---|---|
| `bun install` (worktree, 599 pkgs) | base prep, each worker | ok | — |
| `bun run hooks:parity` | base + head | exit 0 both (17 pass/0 fail) | base-parity.log, head-parity.log |
| `bun run contracts:verify` | base + head | exit 0 both (`contracts: ok`; pre-existing `test-audit-backlink-portfolio` warnings unchanged) | base-contracts.log, head-contracts.log |
| `bun run hooks:selftest` | base + head | exit 0 both (2196 pass/0 fail, ~119s) | base-selftest.log, head-selftest.log |
| `bun test --isolate` parallel-execution-mandate + inject-context (D9 targeted) | u9 (frontmatter-adjacent SKILL.md edits) | 53 pass/0 fail | worker report |
| losing-side greps (DC2), `git diff --name-only` (DC3) | head | clean / 28 in-skill files | this report |

Logs under `$TMPDIR` = `/tmp/akrogon-1000/write-content-contra-2c7bdf006033/`. Wall time: selftest ~2 min at base and head; parity/contracts seconds; worker waves ~25 min each.

## Test/fixture/byte-stable changes

None. No test, fixture, or code file changed; no `Test-Change:` trailer needed. Byte-stable skill text (templates skeletons, quoted strings) changed only inside row-named replacements (R20, R21); the K4 two-direction proof did not apply since no test pins that prose (verified: `pins.md` live-readers table).

## Seed candidates (rows with a side outside the skill — recorded, not fixed)

- R1: `_shared/scripts/repairs-envelope.ts:42-50` default 8 (read-only evidence).
- R12: `_shared/libraries/seo-conversion-manual.md:33` keeps the losing label "Definition Nugget".
- R18, R32, R45: `test-audit-deliverable/libraries/rules/writing.md` unconditional rules used as consumer evidence — if the audit's scoping is itself the defect, those rows re-open as out-of-skill seeds.
- R40: winning side is the contract `rule_id` names in `_shared/libraries/humanizer-contract/INDEX.md` (read-only).
- R30/R46/R54 (`excluded-surface`, non-true): IA Page Type mapping table + local-business trigger — owned by siblings `pagetype-forms` / `local-coverage-trigger`; no edit made here.

## K11 kept-text list

Unused-looking text retained per D8: `libraries/press-release/INDEX.md` library entry (R34 — kept; only the stale "units load it" claim removed), R41 resource-page pillar/spoke body branches keyed on now-optional `inputs.resource_type`, R25 nullable `target_word_count` ambiguity (unsure, unchanged), R3 `rounds:` block in the staged-candidate example (extract-unit-specs.md:806-817 — retained under the retention rule after F2; comment records it is schema-external and unread by batch-lane).

## Known limitations

- Judge blind score 18/22; the 4 disagreements (R8, R17, R18, R32) are recorded per-row in decisions.md — per the locked fork a low score is a recorded gap, not a blocker.
- R33's evidence rests on the declared `content_research_path` contract rather than an executed route order (weakest consumer evidence; noted in evidence.md).
- R24 needed two commits (F1 producer + u12 consumer) — an assignment miss caught in A's seam review; row-lines.md documents both.
- 14 policy rows carry `k4-policy:` commits — tagged, revertable per the locked shape.

## Unverified criteria

None after check.fix: F2 / R3 reconciled under the retention rule (see dated entry below).

---

# Scan record (implementation/scan.md, verbatim)

# scan.md — unified candidate table (merged slices A + B + C)

Leaf: write-content-contradictions. Base: e612d10ee. Path root: `.claude/skills/write-content/`.
Rows renumbered R1..Rn. Dedup applied: same proposition across slices merges to one row carrying every occurrence's `file:line`. `slices:` lists source row ids (e.g. A1, B1); `slices: cross` marks conflicts the claims diff found that no slice reported.
Quotes re-verified against live text at the cited file:line on e612d10ee during this merge. Where a slice cite drifted a line or two the canonical line is used below; all quoted tokens below were confirmed live.

## Summary

| class | count |
|---|---|
| true | 36 |
| unsure | 21 |
| look-alike | 8 |
| **total** | **65** |

Sources: A1-A34, B1-B27, C1-C27 + 4 non-numbered C look-alike/record entries. Merged to 65 rows R1-R65 (two new cross-slice rows R50, R56; several multi-slice merges).

---

## R1 — units_per_agent_per_round: 5 vs 8

- kind: contradiction | class: **true** | provenance: same-file (inside extract-unit-specs) + cross-file | slices: A1, B1, C17
- Side 5: `extract-unit-specs.md:729` — `  units_per_agent_per_round: 5  # Context window safety limit` (and :737 `units_per_agent_per_round = config.units_per_agent_per_round  # 5`); step 8.1 declared default `parallel_max: 5` + `units_per_agent_per_round: 5` (:727-729).
- Side 8: `SKILL.md:175` — `    units_per_agent_per_round: 8  # Context window safety limit per round`; `kit/contracts.md:415` — `  units_per_agent_per_round: 8  # Context window safety limit`; `extract-unit-specs.md:789` — `  units_per_agent_per_round: 8` (candidate YAML example).
- Same case: one config key, the context-window cap on units per agent per round, applied in the same Step 8 batching flow.
- Outside evidence (read-only, seed): `.claude/skills/_shared/scripts/repairs-envelope.ts:42-50` — `resolveUnitsPerBatch` = units_per_batch, else config.units_per_agent_per_round, else 8.

## R2 — total_batches formula: min(total_units, parallel_max) vs ceil(total_units / units_per_agent_per_round)

- kind: contradiction | class: **true** | provenance: cross-file | slices: A2, B2, C16
- Side min: `kit/contracts.md:366` — `  total_batches: number      # Computed: min(total_units, parallel_max)`; same at `:417`; `kit/contracts.md:433` — `1. **Compute batch count:** `min(total_units, parallel_max)``; `subroutines/prep/init-manifest.md:79` — `  total_batches: [M]           # min(total_units, parallel_max)`.
- Side ceil: `extract-unit-specs.md:740` — `total_batches = ceil(total_units / units_per_agent_per_round)` (:739 `# Batch count from units and batch size only (no pool-size cap)`); exercised example `extract-unit-specs.md:791` `  total_batches: 7` for `total_units: 50` (:790).
- Same case: the total_batches value written into the same manifest/_batch-assignments batching block. 50 units → min gives 5, ceil gives 7.
- Evidence: `batch-lane.ts` `loadDeclaredBatches` caps each batch at `resolveUnitsPerBatch` (per-worker chunk), not lane count; ceil semantics match the code.

## R3 — _batch-assignments.yaml carries a `rounds:` block the schema does not declare

- kind: contradiction | class: **true** | provenance: cross-file | slices: A3
- Side A (schema has no `rounds` key): `kit/contracts.md:411-428` schema carries only `config:` and `batches:`.
- Side B: `extract-unit-specs.md:812-815` emits `rounds:\n  - round_number: 1\n    batch_ids: [1, 2, 3, 4, 5, 6, 7]\n    units_in_round: 50` — internally inconsistent too: 7 batch_ids under `parallel_max: 5` (:788), `units_in_round: 50` exceeds the implied per-round capacity (5 agents × 8 = 40).
- Same case: schema vs emitted content of the same _batch-assignments(.candidate).yaml. Code: `batch-lane.ts` consumes only `assignments.batches`; no reader for `rounds` found in _shared scripts.

## R4 — who writes per-unit status to manifest.yaml

- kind: contradiction | class: **true** | provenance: cross-file (and same-file inside contracts.md) | slices: A4, B3, B4, C5
- Side A (writer touches manifest): `kit/contracts.md:57` — `3. **DO** set `status: failed` + `reason: "Missing [field]"` in manifest`; `kit/contracts.md:36` — `| Run manifest | Status tracking | Yes |` (allowed-reads table, no dispatch qualifier); `subroutines/prep/init-manifest.md:219` — `- Unit writers update manifest after completing each page`; `SKILL.md:235-250` catalog tail "Updated manifest entry" on every units/* row (e.g. :235, :238, :243).
- Side B (writer never touches manifest; orchestrator syncs): `SKILL.md:351` — `- The writer never touches the manifest. After the round the orchestrator runs `bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest_path>`, which marks a unit complete when its page file exists and pending otherwise`; `kit/contracts.md:235` — `| (manifest) | 0 | Orchestrator syncs from disk after the round |` (same file's own budget table); every units/*.md — `Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)` (e.g. `units/buying-guide.md:448`), allowed-reads row `| Run manifest (direct dispatch only) | Status tracking |` (e.g. `units/service-page.md:77`), failure-mode `status: failed` writes qualified "direct dispatch only" (e.g. `units/service-page.md:95`, `core-pricing.md:368-370`).
- Same case: for a batch-dispatched unit the contract lists the run manifest as a required read and mandates `status: failed` writes to it, while SKILL.md, the same contract's own budget table, and all 16 unit files forbid batch workers touching it. "Direct dispatch only" qualifies writes in the unit files; contracts.md:36's required read has no qualifier while :235 budgets zero manifest ops — the contradiction holds for batch workers even if "direct dispatch" is a separate mode.

## R5 — subroutine-table step numbers vs actual Process steps (stale)

- kind: stale-fact | class: **true** | provenance: cross-file (catalog cites subroutine files' own claims) | slices: A5, B17
- Side A (invoke at named Step N): `subroutines/conversion/cta-vectorization.md:9` `Invoke during Step 8 of write-content`; `subroutines/research/competitor-analysis.md:9` `Invoke during Step 4 of write-content`; `subroutines/research/entity-extraction.md:55` `Invoke during Steps 5-6 of write-content`; `subroutines/seo/blueprint-application.md:9` `Invoke during Step 7 of write-content`; echoed into SKILL.md catalog — `SKILL.md:223` (Step 8), `:227` (Step 4), `:228` (Steps 5-6), `:230` (Step 7), `:231` `Invoke during the Paragraph Validation Pass step (Step Na) of each unit writer subroutine` ("Step Na" placeholder never filled); `subroutines/structure/paragraph-validation.md:9` repeats the `Step Na` line verbatim.
- Side B: `SKILL.md:296-390` defines only Step 0, 0.5, 0.7, and Steps 1-5 (Input Validation, Load Kit Context, Dispatch, Apply Draft-Time Writing Contracts, Write Execution Log). Step 4 exists but denotes a different phase; Steps 5-8 do not exist; `Step 0.7` (SKILL.md:229, page-section-intelligence) survives because Process still names it.
- Same case: each cite claims the same subroutine's dispatch point inside the same skill's Process.

## R6 — commerce-functional output directory: commerce-functional/ vs functional-pages/

- kind: contradiction | class: **true** | provenance: cross-file (also inside SKILL.md) | slices: A6, B7, C3
- Side functional-pages: `SKILL.md:428` — `|-- functional-pages/[slug].md # E-commerce`.
- Side commerce-functional: `SKILL.md:238` — `Page file at `[output_path]/commerce-functional/[unit_id].md``; `kit/contracts.md:644` — `└── commerce-functional/[slug].md  # Ecommerce`; `extract-unit-specs.md:623` — `commerce-functional/` in the canonical-dir list; `subroutines/prep/init-manifest.md:136` — `- `[output_path]/commerce-functional/``; `subroutines/units/commerce-functional.md:408` — `Write to `[output_path]/commerce-functional/[unit_id].md`` (also :416).
- Same case: directory holding commerce-functional pages under [output_path]. Also incompatible with SKILL.md:185 `output_path_pattern` under any reading (R9).

## R7 — buying-guide output directory: buying-guides/ vs guide-pages/

- kind: contradiction | class: **true** | provenance: cross-file | slices: A7, B6, C2
- Side guide-pages: `SKILL.md:426` — `|-- guide-pages/[slug].md      # E-commerce`.
- Side buying-guides: `SKILL.md:235` — `Page file at `[output_path]/buying-guides/[unit_id].md``; `kit/contracts.md:642` — `├── buying-guides/[slug].md        # Ecommerce`; `extract-unit-specs.md:623` — `buying-guides/`; `subroutines/prep/init-manifest.md:134` — `- `[output_path]/buying-guides/``; `subroutines/units/buying-guide.md:423` — `Write to `[output_path]/buying-guides/[unit_id].md`` (also :431).
- Same case: directory receiving buying-guide pages.

## R8 — core-pricing output directory: core-pages/pricing.md vs pricing-pages/

- kind: contradiction | class: **true** | provenance: cross-file | slices: A8, B8, C1
- Side core-pages: `SKILL.md:243` — `Page file at `[output_path]/core-pages/pricing.md` - Updated manifest entry`; `subroutines/units/core-pricing.md:366` — `Write to `[output_path]/core-pages/pricing.md`` (also :374).
- Side pricing-pages: `kit/contracts.md:639` — `├── pricing-pages/[slug].md        # National`; `extract-unit-specs.md:623` — `pricing-pages/` for `core-pricing`; `subroutines/prep/init-manifest.md:129` — `- `[output_path]/pricing-pages/``.
- Same case: where the pricing page file lands. `SKILL.md:429` `|-- core-pages/[slug].md       # All scopes` could host pricing.md (consistent with side A); the SKILL output tree names no pricing-pages dir. Functional impact: manifest/sync resolves `output_dir` + unit `path`; a writer emitting to the wrong directory leaves the manifest unit pending.

## R9 — output_path_pattern cannot generate real dirs

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: A9
- Side A: `SKILL.md:185` — `output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/[content-type]-pages/[slug].md"`.
- Side B: actual dirs `contracts.md:630-644`, `extract-unit-specs.md:623` include `buying-guides/` and `commerce-functional/` — not `[content-type]-pages` for any token; `pricing-pages` for unit_type core-pricing matches only if the token is the page type, not the unit_type.
- Same case: shape of the deliverable path. Unsure: the pattern may intend "page-type segment" loosely; it cannot generate at least two real directories.

## R10 — page_type frontmatter enum vs template values

- kind: contradiction | class: **true** | provenance: cross-file | slices: A10
- Side enum: `kit/contracts.md:273` — `page_type: "[type]"          # Required: service | location | core | legal`.
- Side emitted values: `templates.md` `page_type: solution` (:438), `page_type: industry` (:531), `page_type: resource` (:599), `page_type: product` (:669), `page_type: category` (:744), `page_type: buying-guide` (:784), `page_type: comparison` (:849) — seven values outside the four-value enum. Shared-context comment `extract-unit-specs.md:101` lists `(service, location, core, legal)` — same four-value vocabulary.
- Same case: legal values of the artifact's frontmatter page_type field.

## R11 — principle 2 name: Vector Space & Semantic Clustering vs Embeddings

- kind: contradiction | class: **true** | provenance: cross-file | slices: A11
- Side Clustering: `SKILL.md:361` — `2. Vector Space & Semantic Clustering`; canonical `libraries/seo-conversion-blueprint.md:48` — `## 2. Vector Space & Semantic Clustering` and summary :543.
- Side Embeddings: `kit/contracts.md:483` — `| 2. Vector Space & Semantic Embeddings | "[Quoted example]" |` (required evidence table); `kit/quickref.md:81` — `### 2. Vector Space & Semantic Embeddings`; `kit/templates.md:102` — `| 2. Vector Space & Semantic Embeddings | "[quote]" |`; `subroutines/seo/blueprint-application.md:29` — `| 2 | **Vector Space & Semantic Embeddings** | Use semantic neighbors plus 1 "Bursty" entity per 5 standard keywords |` (merge-added occurrence).
- Same case: required label of principle 2 in the mandatory 12-row SEO evidence table vs the principle list/blueprint.

## R12 — principle 8 name: Definition Nugget vs Citation Nugget

- kind: contradiction | class: **true** | provenance: cross-file | slices: A12, B14
- Side Definition Nugget: `SKILL.md:367` — `8. Definition Nugget`; `libraries/seo-conversion-blueprint.md:249` — `## 8. Definition Nugget (For AI Overviews)` and summary :549.
- Side Citation Nugget: `kit/contracts.md:489` — `| 8. Citation Nugget | "[Quoted example]" |`; `kit/quickref.md:111` — `### 8. Citation Nugget (One Per Page)`; `kit/templates.md:108` — `| 8. Citation Nugget | "[quote]" |`; `subroutines/seo/blueprint-application.md:32` — `| 8 | **Citation Nugget** | ONE per page for primary term only (40-60 words, factual) |`; unit checklists `Exactly 1 Citation Nugget` (`service-page.md:355`, `industry-page.md:392`, `solution-page.md:421`, `case-study-page.md:382`); `SKILL.md:486` `citation nuggets on every H2` uses the same label.
- Same case: name of principle 8 as it appears in the mandatory evidence table and principle lists.

## R13 — minor label drift: principles 4, 6, 9, 12

- kind: contradiction | class: **true** | provenance: cross-file | slices: A13
- Side full names: `SKILL.md:363,365,368,371` — `4. Trojan Horse Strategy`, `6. Russian Doll Logic`, `9. Double Duty Rule`, `12. Paragraph Structure & Readability`; blueprint headings `:117` `## 4. The "Trojan Horse" Strategy`, `:201` `## 6. Russian Doll Logic`, `:289` `## 9. The Double Duty Rule`, `:386` `## 12. Paragraph Structure & Readability`; summary table :547-553.
- Side short names in the required evidence-table rows: `kit/contracts.md:485,487,490,493` — `4. Trojan Horse`, `6. Russian Doll`, `9. Double Duty`, `12. Paragraph Structure`; `kit/templates.md:104,106,109,112` same; `kit/quickref.md` mixes — 4 keeps `Strategy` (:91), 6 keeps `Logic` (:101), 9 drops `Rule` (:116 `### 9. Double Duty`), 12 keeps full (:131).
- Same case: same numbered rows of the same 12-principle table carry different labels. Suffix drops, not vocabulary clashes — recorded separately per slice A; the judge may still weigh byte-stable evidence-table impact.

## R14 — inputs.seo.keywords shape: flat list vs {primary, secondary} map

- kind: contradiction | class: **true** | provenance: cross-file (and same-file inside extract-unit-specs) | slices: A14, B9, C10
- Side flat: `kit/contracts.md:74` — `    keywords: [string]       # Target keywords`; `extract-unit-specs.md:152` builds it flat `"keywords": [row.primary_kw] + row.secondary_kws` — the same file's own pipeline disagrees with its templates.
- Side map: `extract-unit-specs.md:300-302` — `    keywords:\n      primary: "[primary keyword]"\n      secondary: ["[kw1]", "[kw2]"]` (identical at :393-395, :504-507 in all three scope templates).
- Same case: type of the same field inputs.seo.keywords every unit writer consumes.

## R15 — inputs.sections values: kebab-case wireframe IDs vs Title-Case display strings

- kind: contradiction | class: **true** | provenance: same-file (inside extract-unit-specs) + cross-file | slices: A15, B12, C15, C23
- Side kebab: `extract-unit-specs.md:166` — `sections = wireframe_file.parse_sections_list()  # Ordered list of kebab-case IDs` (example :170-172 `["hero", "service-intro", "process-steps", "benefits", "faq", "cta-banner"]`); wireframes "the SINGLE authoritative source for section names and order" (:162); `kit/contracts.md:294` — `{id}` is `the kebab-case section identifier from the wireframe`; units hardcode kebab markers (`service-page.md:190` `<!-- section: hero -->`, `:224` `<!-- section: process-steps -->`) and validate "All required sections present" (`service-page.md:376`).
- Side Title-Case: `extract-unit-specs.md:332-337` — `  sections:\n    - "Hero Section"\n    - "Service Intro Section"\n    - "Process Section"\n    - "Benefits Section"\n    - "FAQ Section"`; :417-420 `"Hero Section"/"Solution Overview Section"/"Features Section"`; :517-520 `"Product Title"/"Product Description Section"/"Specifications Table Section"`.
- Same case: what strings populate inputs.sections[] in generated specs. Title-Case display strings cannot serve as `<!-- section: {id} -->` values.
- note: B12/C15/C23 classed unsure (templates may be illustrative placeholders; two uses of "sections" possible); A15 classed true — disagreement carried for the judge/evidence pass. Related row: R21 (templates' `### X Section` headings vs marker contract).

## R16 — extract Step 8.6 writes a manifest it says does not exist

- kind: contradiction | class: **true** | provenance: same-file | slices: A16
- Side A: `extract-unit-specs.md:820` — `Update the manifest at `[output_path]/manifest.yaml` to include batching metadata:` (Step 8.6, writes batching block + per-unit batch fields :822-832).
- Side B: `extract-unit-specs.md:873` — `_batch-assignments.candidate.yaml` left for the `prep/init-manifest` `batch-lane.ts fit` check (not run here — the manifest does not exist yet)`; :784 — `prep/init-manifest` runs the `batch-lane.ts fit` check on it after the manifest is written`; `SKILL.md:347-348` order: init-manifest creates the manifest after extract.
- Same case: Step 8.6 mutates a manifest the same file says is not created until prep/init-manifest runs after it.

## R17 — citation nugget required on every page vs blueprint's skip-on-about/hero

- kind: contradiction | class: **true** | provenance: cross-file | slices: A17 (+ claims-diff occurrences)
- Side every page: `kit/quickref.md:146` — `| Citation Nugget | Exactly 1 per page | Add or remove as needed |` under "Quick Checks (Run Always)"; `quickref.md:179` — `ONE citation nugget for primary term only.`; `subroutines/seo/blueprint-application.md:32` — `| 8 | **Citation Nugget** | ONE per page for primary term only (40-60 words, factual) |` and its own check :77 `Citation Nugget appears exactly once (40-60 words)`; unit checklists `Exactly 1 Citation Nugget` (`service-page.md:355`, `industry-page.md:392`, `solution-page.md:421`, `case-study-page.md:382`).
- Side scoped: `libraries/seo-conversion-blueprint.md:549` — `Write one 40-60 word factual definition for the primary term after the main H2. Use on service/location pages; skip on about pages and hero sections.` — explicitly skips about pages, yet core-about's evidence step requires all 12 principles (`core-about.md:165-167`, which includes principle 8 nugget evidence under side A of R12).
- Same case: whether the nugget is mandatory on every page (e.g. an about page). Cross-slice note: the blueprint scope claim was captured in slice-B claims (C-L3) and the unit evidence requirement in slice-C claims (CL-51/CL-8) — merged here; no slice reported the cross-file conflict between them.

## R18 — location in first 100 words: unconditional vs local/relevant scope

- kind: contradiction | class: **true** | provenance: cross-file | slices: A18
- Side unconditional: `kit/quickref.md:144` — `| Geo in first 100 words | Location mentioned | Add location reference |` under "Quick Checks (Run Always)"; `SKILL.md:484` — `Strong content: Location in first 100 words, ...` (unconditional quality bar).
- Side scoped: `kit/contracts.md:591` — `- Location in first 100 words of relevant pages` under "#### Local Scope" — local scope only, softened to relevant pages.
- Same case: a national or ecommerce page gets opposite verdicts under the two rules.

## R19 — seo-conversion-blueprint: injected at spawn vs conditional on-demand load

- kind: contradiction | class: **true** | provenance: cross-file (and same-file inside quickref) | slices: A19
- Side injected: `SKILL.md:337-339` — `Required write-time libraries are injected at spawn time: - `libraries/seo-conversion-blueprint.md``; frontmatter `context_loading` units/* targets all list the blueprint (:153-168); `kit/contracts.md:25` — `Libraries are injected automatically by `context_loading``; `quickref.md:18` — `Libraries are injected at spawn time per the `context_loading` bindings`.
- Side on-demand: `quickref.md:63-68` — `Load `libraries/seo-conversion-blueprint.md` when: ... Otherwise, use quickref principles below (no full load needed).`; `quickref.md:274` — `**Default behavior:** Use quickref only. Full library is on-demand.`
- Same case: whether the unit writer must Read the blueprint or receives it injected — quickref:18 and :274 contradict within one file.

## R20 — quickref mini-templates violate the page contract

- kind: contradiction | class: **true** | provenance: cross-file | slices: A20
- Side contract: `contracts.md:284-288` requires `<!-- section: {id} -->` markers + `<!-- METADATA -->`; `contracts.md:269-277` requires frontmatter fields `created, skill, status, business, page_type, slug, route, target_location (service/location)`; `templates.md:10-20` shows the full conformant frontmatter for the same page type.
- Side quickref sketches: `quickref.md:198-202` frontmatter = `page_type: service / slug: [service-slug] / route: /services/[service-slug]/` only; `quickref.md:197-232` and `:236-262` contain zero `<!-- section: -->` markers and zero `<!-- METADATA -->` delimiters.
- Same case: required shape of an emitted page file. note (contract-over-example, D4): quickref mini-templates are abbreviated sketches — recorded for the judge.

## R21 — `### X Section` heading labels vs marker contract (templates.md)

- kind: contradiction | class: **true** | provenance: cross-file + same-file (templates.md mixes both forms) | slices: A21 (C slice recorded the same proposition as a context-only look-alike-table line)
- Side markers: `contracts.md:284` — `**Section markers** — `<!-- section: {id} -->` before each section`; `contracts.md:294` marker on own line before the hero H1 or the section's H2; `contracts.md:323` H2 = `Section headings (one per `<!-- section: -->` block)`; `templates.md:399` repeats the marker rule.
- Side literal H3 labels (templates.md emitted text, no markers): `:140` `### Hero Section`, `:150` `### Location Intro Section`, `:162` `### Services Available Section`, `:176` `### Why [Location] Trusts Us Section`, `:226` `### Hero Section`, `:236` `### Services Overview Section`, `:250` `### Why Choose Us Section`, `:260` `### Service Area Section`, plus the same pattern at `:445,453,465,475,483,493,502,538,546,554,562,570,606,612,620,628,636,676,684,695,704,713,751,791,797,805,817,856,862,873,885`, and `:67` `### Benefits Section`, `:81` `### FAQ Section` inside the service template that otherwise uses markers (:24,:34,:49).
- Same case: how a section boundary is expressed in emitted markdown — either the markers are missing or the H3s are literal rendered labels; both violate contracts.md.

## R22 — inputs.sections null for core-homepage vs wireframes-only authority

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: A22
- Side A: `contracts.md:83` — `  sections: [string] | null   # Required: from IA + content research (null for core-homepage)` — null expected for homepage (matches `core-homepage.md:97` `inputs.sections`: Sections list (null — homepage uses hardcoded structure below)).
- Side B: `extract-unit-specs.md:162` wireframes are `the SINGLE authoritative source for section names and order` and :175 prep HALTs `MISSING_INPUT: wireframes_path` if absent — no homepage exception.
- Same case: whether sections are sourced per-wireframe unconditionally or nulled for core-homepage. Either direction needs evidence (whether homepage wireframes exist) → unsure. Related: R23 (sections provenance) and R15 (sections value shape).

## R23 — inputs.sections provenance: "IA + content research" vs wireframes-only

- kind: contradiction | class: **true** | provenance: cross-file (and same-file contracts.md :83 vs :584) | slices: C11
- Side A: `kit/contracts.md:83` — `  sections: [string] | null   # Required: from IA + content research (null for core-homepage)`; 11 unit files repeat `inputs.sections`: Required sections list (from IA + content research) (e.g. `service-page.md:119`, `commerce-functional.md:115`, `resource-page.md:113`).
- Side B: `extract-unit-specs.md:162` — `# Wireframes are the SINGLE authoritative source for section names and order`; :175 halt on missing wireframes; `kit/contracts.md:584` — `**Section lists come from the wireframe deliverable**, not from this file.`
- Same case: the declared source of the same inputs.sections field — contracts:83 contradicts contracts:584 within the same file, and the 11-unit repetition disagrees with prep's single-authority rule. The null-for-homepage nuance is R22.

## R24 — business.* vs brand.* for all-scope and national/ecommerce units

- kind: contradiction | class: **true** | provenance: cross-file | slices: A23 (unsure), B10 (true), C27 (unsure)
- Side A (business.* required): `contracts.md:209` legal-page required inputs `seo.title`, `business.name`, `business_address`, `contact_email`, `effective_date` (all scopes); `contracts.md:254` hero H1 map core-homepage/about/contact -> `inputs.business.name`; unit required lists `core-about.md:93` `inputs.business.name`, `core-contact.md:92`, `legal-page.md:90`; `contracts.md:104` pins `business.type: PLB | SAB` inside the local block.
- Side B (brand.* emitted): `extract-unit-specs.md:379` — `For national pages (solution, industry, resource, case-study, pricing), use `inputs.brand.*` (not `inputs.business.*`)` — the parenthetical excludes core-*, leaving national core specs unconstrained; national template emits `brand:` `name: "[Brand Name]"` (:399), ecommerce template `name: "[Store/Brand Name]"` (:511), neither emits `business:`; :597 says all three scope templates get the legal fields added to the same shape.
- Same case: which inputs block a national/ecommerce legal-page or core-* spec carries. A national/ecommerce legal-page or about/contact/homepage spec cannot satisfy side A because side B's templates emit no `business:` block.
- note: A23 and C27 classed unsure (templates scope-keyed; whether prep also emits business.* for core units in national/ecommerce projects is not stated anywhere); B10 classed true on the legal-page instance — kept true per merge rule; disagreement noted for the judge. Folded in: extract emits `team.people`/`business.usps` only inside the local template (:305-312) — core-about/core-homepage require them at every scope (see R56).

## R25 — target_word_count: nullable vs optional

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: A24
- Side A: `contracts.md:277` — `target_word_count: [number]  # Optional: from competitor analysis` — Optional means omit.
- Side B: every templates.md frontmatter `target_word_count: [number|null]` (:19, :135, :221); extract templates emit `target_word_count: [number|null]` (:357, :478, :581).
- Same case: a consumer distinguishing absent vs null sees different documents. note: three emit occurrences vs one contract line.

## R26 — business_type vocabulary: SKILL enum vs extract's source vocabulary

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: A25 (unsure), B24 (look-alike)
- Side A: `SKILL.md:35` — `values: [PLB, SAB, B2B, B2C, ECOMMERCE]` for input business_type.
- Side B: `extract-unit-specs.md:122-129` — source business types `(B2B/B2C/B2B2C/D2C)` national, `(B2C/DTC/Marketplace/B2B Commerce)` ecommerce — six labels the handoff enum cannot express.
- Same case: if extract's type list feeds the spec's `business.type` field, its values exceed the input contract.
- note: B24's look-alike argument (A is the handoff enum; B enumerates raw source values before mapping onto the enum — a mapping layer could exist) is recorded; kept unsure since no mapping rule is evidenced.

## R27 — process-steps template is not an ordered list

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: A26
- Side A: `contracts.md:341` and `templates.md:301` — `H3 plus numbered ordered list -> `process-steps``; `contracts.md:342` — `The extractor verifies the emitted pattern against the composition role`.
- Side B: `templates.md:53-63` service-template process-steps section — `### [Step Name]` for step 1 then `**2. [Step Name]**` / `**3. [Step Name]**` — bold paragraphs, not a markdown ordered list; internally non-uniform.
- Same case: required emitted pattern for the process-steps role. Unsure: whether the extractor's check accepts bold-numbered steps needs verifier evidence.

## R28 — SKILL variants declare unit inputs for 6 of 16 unit types

- kind: contradiction | class: **unsure** | provenance: same-file | slices: A27
- Side A: `SKILL.md:51-123` `variants:` declare unit_spec_path/manifest_path/unit_id only for `units/service-page`, `units/location-page`, `units/core-homepage`, `units/core-about`, `units/core-contact`, `units/legal-page`.
- Side B: the subroutine table advertises 10 more unit subroutines (:235-250) all keyed on `unit_spec_path, output_path, manifest_path, unit_id, route`; `contracts.md:370` 16-value unit_type enum.
- Same case: read as exhaustive, the variants leave 10 dispatched unit types without declared required inputs; read as illustrative, no contradiction → unsure.

## R29 — quickref "Unit Type" middle column matches no enum

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: A28
- Side A: `quickref.md:26-58` header `Page Type → Unit Type → Subroutine` with values `core, service, location, legal, solution, industry, resource, case-study, pricing, product, category, guide, comparison, functional`.
- Side B: `contracts.md:370` unit_type enum (`core-homepage … commerce-functional`) — `pricing`, `guide`, `functional`, `core` are not unit_types; `contracts.md:273` page_type enum (service|location|core|legal) — the listed left-column values aren't all page_types either.
- Same case: the middle column matches no declared vocabulary; "family" is a plausible intent → unsure.

## R30 — quickref decision tree omits aliases the mapping table maps (excluded-surface)

- kind: contradiction | class: **unsure** | provenance: excluded-surface | slices: A29
- Side A: `quickref.md:30-58` decision tree maps only `resource-*`, `comparison-*`, `buying-guide-*`, `cart/checkout/*`.
- Side B (excluded surface, quoted for record): `extract-unit-specs.md:614,619-621` — `| resource-*, blog-* | resource-page`, `| buying-guide-*, guide-* | buying-guide`, `| comparison-*, vs-* | comparison-page`, `| cart, checkout, account, wishlist, order-* | commerce-functional`.
- Same case: a `blog-*`, `guide-*`, `vs-*`, `account`, `wishlist`, or `order-*` page has a defined subroutine in the table and no branch in quickref. "80/20 guidance" (quickref.md:10) makes omissions plausibly intentional → unsure.

## R31 — manifest status transitions vs sync behavior

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: B5
- Side A: `contracts.md:380-385` transitions — `pending→in_progress (unit writer starts)`, `in_progress→complete (writer succeeds)`, `in_progress→failed (writer fails)`, `failed→in_progress (retry)`.
- Side B: `subroutines/finalize/sync-manifest.md:40` — `The script ... sets each unit's `status:` to `complete` when its `<output_dir>/<path>` file exists and `pending` otherwise` — performs pending→complete and failed→pending, neither in the table; the table's writer-driven transitions presuppose a writer that touches the manifest (R4).
- Same case: which status changes may occur on a manifest unit during execution. Unsure: the table's actor scope ("unit writer") may intentionally exclude orchestrator-driven sync.

## R32 — CTA location requirement: unconditional vs local-only

- kind: contradiction | class: **true** | provenance: cross-file | slices: B15
- Side A: `subroutines/conversion/cta-vectorization.md:17` — `| `location` | string | Yes | Primary location for this page |` and :81 `- [ ] All CTAs include location reference`; invoked "for every CTA in the content" (:9); `quickref.md:148` `CTA vectorized | Contains service + location` (merge-added occurrence).
- Side B: `contracts.md:537` — `- MUST include location keyword for local pages` (scoped to local, with separate national/ecommerce requirements at :539-540).
- Same case: the subroutine runs for every CTA on every page type; on a national or ecommerce page side A demands a location input and a location reference side B does not require and may not exist.

## R33 — default route places page-section-intelligence after extract-unit-specs, which optionally consumes its output

- kind: contradiction | class: **true** | provenance: cross-file | slices: B16
- Side A: `SKILL.md:200` — default route `[prep/extract-unit-specs, prep/init-manifest, research/competitor-analysis, research/entity-extraction, research/page-section-intelligence, seo/blueprint-application, structure/paragraph-validation, conversion/cta-vectorization]` — psi fifth, executed after extract-unit-specs.
- Side B: `SKILL.md:322-324` — Step 0.7 page-section-intelligence runs before Input Validation (Step 1); `page-section-intelligence.md:57` — `Invoke during Step 0.7 of write-content, after Business Data Discovery (Step 0.5) and before Input Validation (Step 1).`; extract consumes its output via optional input `content_research_path` (:31-32, :77).
- Same case: position of the same subroutine in the default/whole-skill execution order relative to extract-unit-specs and input validation. Under the declared order, content_research_path can never be populated when specs are generated.

## R34 — press-release units do not exist in the unit model

- kind: stale-fact | class: **true** | provenance: same-file | slices: B18
- Side A: `SKILL.md:341` — `- Press-release units also load `libraries/press-release/INDEX.md``; frontmatter `libraries.optional: - libraries/press-release/INDEX.md` (:134).
- Side B (in-skill fact): `contracts.md:370` unit_type enum has no press-release type; the subroutine catalog lists no units/press-* entry (:235-250); no context_loading target loads press-release/INDEX.md for any unit (SKILL.md:141-167).
- Same case: the sentence asserts a unit class that loads the library; nothing in-skill instantiates it. Library file itself exists and is kept per D8 — only the "units load it" claim is stale.

## R35 — business_data_path required for all units vs mandatory only for 8 content types

- kind: contradiction | class: **true** | provenance: cross-file | slices: B19
- Side A: `extract-unit-specs.md:13-14` — `business_data_path` is a required input (unconditional), restated :69.
- Side B: `SKILL.md:312` — `For in-scope content types (`homepage`, `about`, `service-page`, `location-page`, `solution-page`, `industry-page`, `case-study-page`, `resource-page`), `business_data_path` is mandatory.` — implies non-mandatory for the remaining unit types (contact, legal-page, core-pricing, all ecommerce types).
- Same case: for a unit whose type is outside B's list (legal-page, product-page, …), A requires the input and B does not; the prep step cannot both halt for it missing and accept its absence.

## R36 — entity-extraction frontmatter inputs vs body inputs

- kind: contradiction | class: **unsure** | provenance: same-file | slices: B20
- Side A: `subroutines/research/entity-extraction.md:6-14` frontmatter required: output_path, ia_path, wireframes_path.
- Side B: `entity-extraction.md:61-64` body input table: `locations` (required), `services` (required), `user_files_path` (optional); the frontmatter-required trio does not appear.
- Same case: two declarations of the required input set for one subroutine. Unsure: no confirmed consumer reads subroutine frontmatter inputs (inject-context/context-build consume routes and context_loading only; the shape scanner validates field shape, not body agreement).

## R37 — page-section-intelligence frontmatter inputs vs body inputs

- kind: contradiction | class: **unsure** | provenance: same-file | slices: B21
- Side A: `subroutines/research/page-section-intelligence.md:6-14` frontmatter required: output_path, ia_path, wireframes_path.
- Side B: `page-section-intelligence.md:61-70` body requires `business_type`, `page_types`, `ia_pages`; the frontmatter-required trio does not appear.
- Same case: same as R36.

## R38 — missing-sections/violations frontmatter vs body and catalog inputs

- kind: contradiction | class: **unsure** | provenance: same-file (catalog mirror cross-file) | slices: B22
- Side A: `targeted/missing-sections.md:6-20` and `targeted/violations.md:6-20` frontmatter requires output_path, ia_path, wireframes_path, path, spec_path.
- Side B: same files' bodies (:50-55) operate on `path`, `spec_path`, `output_path`, `repair` — `repair` is absent from frontmatter and ia_path/wireframes_path are unused; `SKILL.md:233-234` catalog lists `path, spec_path, output_path, repair`.
- Same case: two declarations of each repair subroutine's input contract. Unsure on the same no-confirmed-consumer ground as R36.

## R39 — manifest schema omissions and the output_dir key

- kind: stale-fact / contradiction (schema drift) | class: **unsure** | provenance: cross-file | slices: B23
- Side A: `kit/contracts.md:355-377` manifest schema lists top-level fields project, created, skill, status, total_units, updated, batching; unit entry fields unit_id, unit_type, path, route, status, batch_id, batch_sequence.
- Side B: `subroutines/prep/init-manifest.md:66` — `blueprint: "[blueprint name from handoff.blueprint]"` (validated required at :206); unit entries carry `spec_path` (:83) and `title` (:85); `subroutines/finalize/sync-manifest.md:40` — script "resolves the output directory from the manifest's `output_dir:` key", a key neither schema nor init-manifest writes.
- Same case: one document defines the manifest schema; others emit or consume fields it does not name. Unsure: the schema does not declare itself closed — extra fields may be tolerated extensions.

## R40 — humanizer rules cited by number vs contract's named rule_ids

- kind: wrong-fact | class: **true** | provenance: cross-file (outside side evidence only) | slices: B13
- Side A: `libraries/humanizer-seo-reconciliation.md` — :17 "Humanizer rule 10", :23 "Humanizer rules 1 and 7", :29 "Humanizer rule 28", :35 "Humanizer rule 8", :41 "Humanizer rule 26", :47 "Humanizer rule 14". File declares it binds `humanizer-contract@2.5.1` (:3).
- Side B (outside fact): `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md:5-17` — the bound contract's rule table is keyed by string `rule_id` (chatbot-artifacts, knowledge-cutoff, em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells, filler-substitutions, voice-and-rhythm); 11 rules, no numbering.
- Same case: both name the rule set of the same bound contract. Even under sequential numbering the cited numbers mis-map (position 10 = filler-substitutions, not rule-of-three phrasing; there is no 14th, 26th or 28th rule).

## R41 — resource-page required fields never produced by prep

- kind: contradiction | class: **true** | provenance: cross-file | slices: C6
- Side A: `units/resource-page.md:146-148` required `inputs.resource_type`, `inputs.topic`, `inputs.key_takeaways` (:135 `inputs.resource_type` is either "pillar" or "spoke"; also `pillar_ref`/`spoke_refs` conditional).
- Side B: `extract-unit-specs.md:465` emits only `resource_topic: "[render-ready display label]"` for resource units; `contracts.md:148` spec field is `resource_topic: string`. grep verified: no `resource_type`, `key_takeaways`, `pillar_ref`, `spoke_refs` in extract-unit-specs.md.
- Same case: prep emits only resource_topic; the unit fails every generated spec with "Missing inputs.resource_type". Prep-produced specs are the only intended input to units.

## R42 — core-contact required fields never produced

- kind: contradiction | class: **true** | provenance: cross-file | slices: C7
- Side A: `units/core-contact.md:94,97,98` required `inputs.phone`, `inputs.hours`, `inputs.service_area` (and `inputs.email` :95).
- Side B: no phone/email/hours/service_area field exists in contracts.md spec fields or extract templates (nearest: `contact_email` legal-only `contracts.md:209,218`; `location_details.phone` location-page-only `contracts.md:113`). grep verified.
- Same case: prep cannot emit the fields; every generated contact spec fails the unit's missing-field check. Contact pages get them from nowhere — no shared read is permitted.

## R43 — core-about required fields never produced

- kind: contradiction | class: **true** | provenance: cross-file | slices: C8
- Side A: `units/core-about.md:97-98` required `inputs.company_history`, `inputs.team_info` (required inputs :89-99).
- Side B: neither field exists in contracts.md spec fields or extract templates (nearest: `team.people` emitted at extract :305-312). grep verified: no `company_history`/`team_info` in extract.
- Same case: prep has no field to populate them; the unit's required-input check cannot pass on generated specs. core-about also requires `inputs.business.name` (:93) — the scope problem is R24.

## R44 — core-homepage required field never produced

- kind: contradiction | class: **true** | provenance: cross-file | slices: C9
- Side A: `units/core-homepage.md:99` `inputs.services`: All services offered (required).
- Side B: no `services` field exists in contracts.md spec fields or extract templates (`location_details.services` is location-page-only, `contracts.md:119`; spec emits business/brand blocks only). grep verified: `services` in extract appears only inside `location_details` (:362-366) and comments.
- Same case: prose-required for the homepage writer but unproducible by prep.

## R45 — brand re-anchoring cadence: every 3 sentences vs every 3 sections

- kind: contradiction | class: **true** | provenance: cross-file | slices: C12
- Side A: `SKILL.md:484` — `brand re-anchoring every 3 sentences` (unconditional "Strong content" bar); `service-page.md:354` — `- [ ] Brand re-anchored every 3 sentences`; `blueprint-application.md:29` — `Re-anchor to brand every 3 sentences using Synonym Ladder` (merge-added occurrence).
- Side B: `industry-page.md:392` and `solution-page.md:421` — `- [ ] Brand re-anchored every 3 sections`; `case-study-page.md:382` — `- [ ] Brand re-anchored in each major section`.
- Same case: SKILL's quality bar is stated unconditionally for all pages yet per-type checklists enforce looser cadences for the same dimension — a solution page satisfying its own checklist can fail the skill's stated bar. note (C12): if SKILL's line is read as local-pages-only, reclass look-alike.
- Related look-alike family: blueprint `:189` `RESET to a Hard Anchor after any emotional sequence of 3+ sentences` is a conditional trigger compatible with the stricter cadence — not a separate row (B25 reasoning folded in).

## R46 — legal-page unit_id "disclaimer" has no producer mapping (excluded-surface)

- kind: contradiction | class: **unsure** | provenance: excluded-surface | slices: C13
- Side A: `units/legal-page.md:88` — `- `unit_id`: "privacy" | "terms" | "disclaimer"`; :129 `- `disclaimer`: General disclaimer, liability limitations`.
- Side B (excluded surface): `extract-unit-specs.md:611` — `| privacy, terms | legal-page | units/legal-page | All |` — disclaimer absent from every row of the mapping table.
- Same case: the unit accepts and branches on a "disclaimer" unit_id that Step 4 can never emit — intended forward coverage or dead branch; dead text stays per D8. Mapping-table side is the sibling leaf's excluded surface (pagetype-forms).

## R47 — required-field list vs required-check drift (per file)

- kind: contradiction | class: **true** | provenance: same-file | slices: C14
- The Input section declares "all required unless noted" while the Step 1 required check omits fields the prose marks required:
  - `service-page.md`: seo.keywords (:115), business.type (:116), business.usps (:117), team.people (:118) prose-required vs check :141-149.
  - `case-study-page.md`: seo.keywords (:111), customer_description (:119) prose-required vs check :143-154.
  - `core-pricing.md`: seo.keywords (:111) prose-required vs check :138-147.
  - `industry-page.md`: brand.usps (:113) prose-required vs check :139-150.
  - `solution-page.md`: brand.usps (:116) prose-required vs check :142-153.
- Same case: within one file the prose declares the field required while the enforcement list silently drops it — a missing field either fails the unit or it does not; the file asserts both. Fields are emitted by prep, so no runtime failure today; the documents disagree on the unit's contract.

## R48 — commerce-functional seo.keywords not required vs common-spec requirement

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: C18
- Side A: `contracts.md:71-74` common spec requires `keywords: [string]` inside `seo` marked `# Required: from meta-mapping.md`.
- Side B: `commerce-functional.md:110-147` Input list and required check contain only seo.title/description; `legal-page.md:88-97` likewise requires only seo.title (no keywords).
- Same case: the contract's common block makes keywords required for every unit type; two units never require it. May be deliberate per-type relaxation ("noindex or thin SEO", commerce-functional.md:433) — reclass look-alike if a per-type override is accepted.

## R49 — legal-page + commerce-functional evidence requirements relaxed vs contract "ALL 12"

- kind: contradiction | class: **true** | provenance: cross-file | slices: C19
- Side A: `contracts.md:500` — `- ALL 12 principles MUST have evidence` with `## SEO Principles Applied` required in every page (`contracts.md:292`, SKILL page-format list); fixed 2-column table `contracts.md:473-497`.
- Side B: `legal-page.md:164-166` — `Apply principles where applicable (entity anchoring, technical hygiene).` — no 12-row mandate; `commerce-functional.md:381` — `**Note:** Not all 12 principles apply equally to functional pages. Mark inapplicable principles as "N/A -- functional page". Principles 3, 5, 10, 11, and 12 should always have evidence.` — and the commerce-functional table adds an `Applicable?` column (:361-379) vs the fixed contract template.
- Same case: the skill's contract requires the full 12-row evidence table on every page; two unit files permit partial tables / different table shape for pages they produce.

## R50 — legal-page required inputs never produced (business_address / contact_email / effective_date)

- kind: contradiction | class: **true** | provenance: cross-file | slices: **cross** (no slice reported it; claims diff between extract/contracts claims (B) and unit claims (C))
- Side A: `contracts.md:209,214-218` legal-page required inputs `seo.title`, `business.name`, `business_address`, `contact_email`, `effective_date` (all scopes); `legal-page.md:90-94` same required list.
- Side B: no extract template emits any of `business_address`, `contact_email`, `effective_date` — grep over extract-unit-specs.md returns 0 occurrences; extract adds only `legal_source`/`legal_source_path` for legal-page units (:597), and `business.name` only inside the local template (:306).
- Same case: a generated legal-page spec can never satisfy the unit's/contract's required fields — every legal-page unit fails its Step 1 check. Sibling of R41-R44 but for the all-scopes legal unit; recorded separately because the fields are absent in all three scope templates, not just the national/ecommerce brand block.

## R51 — H1 canonical-source map does not cover 8 unit types

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: C20
- Side A: `contracts.md:254` — `Hero H1 canonical sources: `service-page` -> `inputs.primary_service`; `location-page` -> `inputs.primary_location`; `solution-page` -> `solution_name`; `industry-page` -> `industry_name`; `resource-page` -> `resource_topic`; `core-homepage` -> `inputs.business.name`; `core-about` -> `inputs.business.name`; `core-contact` -> `inputs.business.name`.`
- Side B: units whose render-ready rules defer to "the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract" but have no H1 mapping: core-pricing (:188), buying-guide (:200), comparison-page, category-page, product-page, case-study-page, commerce-functional, legal-page.
- Same case: each unit defers its hero H1 source to a contract lookup that lacks an entry for 8 of 16 unit types (e.g. core-pricing's hero is "[Value Proposition Headline]" but no canonical source is defined). Gap vs contradiction unclear → unsure.

## R52 — service-page failure reason hardcodes "Missing inputs.seo.title"

- kind: wrong-fact | class: **true** | provenance: same-file | slices: C21
- Side A: `service-page.md:95` — `2. **DO** update manifest (direct dispatch only): `status: failed`, `reason: "Missing inputs.seo.title"`` — hardcodes the seo.title reason for any missing field.
- Side B: `service-page.md:152` — `1. Update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`` — generic wording; the contract template (`contracts.md:57`) also uses "Missing [field]".
- Same case: a missing primary_service reports the wrong field name; the file's two rules give different reason strings for the same failure.

## R53 — internal_links required in spec but absent from core-about and legal-page units

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: C22
- Side A: `contracts.md:84` — `  internal_links:            # Required: from IA` (common fields, all unit types); extract emits internal_links in all three templates (:345, :423, :523).
- Side B: `units/core-about.md` and `units/legal-page.md` never list or use `inputs.internal_links` (no occurrence in either file; core-contact.md:99 and core-homepage.md:100 do list it).
- Same case: the common spec schema makes internal_links mandatory for every unit type; two unit files neither consume nor require it — spec-schema over-reach or unit gap → unsure.

## R54 — commerce-functional unit_id list vs IA slug space (excluded-surface)

- kind: contradiction | class: **unsure** | provenance: excluded-surface | slices: C24
- Side A: `units/commerce-functional.md:109` — `- `unit_id`: Functional page identifier -- one of: "cart", "checkout", "account", "wishlist", "order-tracking"`.
- Side B (excluded surface): `extract-unit-specs.md:620` — `| cart, checkout, account, wishlist, order-* | commerce-functional | units/commerce-functional | Ecommerce |`.
- Same case: prep can map slugs like `order-history` to the unit; the unit's own doc restricts unit_id to five fixed ids — specs for "order-*" pages produce unit_ids the unit's doc calls invalid (though only page_function is actually validated). Mapping-table side is the sibling leaf's excluded surface.

## R55 — unit frontmatter omits unit_id vs SKILL variants (informational)

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: C25
- Side A: `SKILL.md:58-132` inputs.variants add `manifest_path`, `unit_id`, `unit_spec_path` for six units (service-page, location-page, core-homepage, core-about, core-contact, legal-page).
- Side B: unit frontmatter `inputs.required` lists output_path, ia_path, wireframes_path, unit_spec_path, manifest_path but never unit_id (e.g. `service-page.md:9-30`; the unit reads unit_id from the spec).
- Same case: SKILL advertises unit_id as a required dispatch input; the unit file never declares it — could be an aggregator-level input the unit does not consume → unsure.

## R56 — SKILL catalog input pins for core-*/legal units disagree with unit-file inputs

- kind: contradiction | class: **unsure** | provenance: cross-file | slices: **cross** (claims diff: SKILL.md catalog rows vs unit-file input claims — no slice reported it)
- Side A: `SKILL.md:240-242` catalog input pins — core-about: `unit_id, inputs.seo.title, inputs.seo.description, inputs.business.name, inputs.business.usps`; core-contact: `unit_id, inputs.seo.title, inputs.seo.description, inputs.business.name, inputs.sections`; core-homepage: `unit_id, inputs.seo.title, inputs.seo.description, inputs.business.name, inputs.business.usps`; legal-page: `unit_id, inputs.seo.title, inputs.business.name, inputs.business_address, inputs.contact_email`.
- Side B: unit-file required lists differ — core-about also requires team.people, sections, company_history, team_info (:89-99); core-contact also requires phone, email, hours, service_area, internal_links (:89-99); core-homepage also requires team.people, sections, primary_location, services, internal_links (:91-102); legal-page also requires effective_date (:90-94) — the catalog pins are a strict subset and, for core-about/core-homepage, omit team.people/sections/internal_links the units require; the catalog also uses a different input convention than every other units/* row (dispatch inputs `unit_spec_path, output_path, manifest_path, unit_id, route`).
- Same case: two declarations of what each unit consumes. Unsure: the catalog column may be a dispatch-input summary rather than a full contract — but the convention mismatch itself is the drift.

## R57 — commerce-functional noindex claim unsupported

- kind: stale-fact | class: **unsure** | provenance: cross-file | slices: C26
- Side A: `units/commerce-functional.md:166` — `these pages are noindex or thin SEO -- focus on conversion and trust, not keyword density`; :433 — `These pages are noindex or thin SEO`.
- Side B: no statement anywhere assigns noindex to these routes (no claim found in contracts/templates/SKILL).
- Same case: the unit asserts an SEO deployment fact no other surface confirms or supplies; unverifiable from the repo → unsure.

## R58 — 5 pages per wave vs units_per_agent_per_round 8 — look-alike

- kind: — | class: **look-alike** | provenance: same-file | slices: A30
- `SKILL.md:198` `Recommended: 5 pages per wave for optimal performance.` vs `SKILL.md:175` `units_per_agent_per_round: 8`. Different quantities: 5/wave is the concurrent-agent recommendation (matches `parallel_max: 5`, :183); units_per_agent_per_round is the per-agent chunk cap inside a wave.

## R59 — paragraph-validation in default route vs per-unit pass — look-alike

- kind: — | class: **look-alike** | provenance: cross-file | slices: A31
- `SKILL.md:200` default route includes `structure/paragraph-validation`; `contracts.md:463` every unit subroutine MUST apply it with `fix_mode: true`. Whole-skill route execution vs unit-writer inline execution are different invocation modes; :469 `The batch writer inherits it through inline execution` reconciles the two.

## R60 — paragraph word limit 45 vs ~45 — look-alike

- kind: — | class: **look-alike** | provenance: cross-file | slices: A32 (+ claims-diff occurrences)
- `contracts.md:454` `Hard limits (45 words, max 1 long sentence, max 3 sentences)` vs `quickref.md:133,156` `Max ~45 words per paragraph` and units' `No paragraph > 45 words` (e.g. `buying-guide.md:417`, `commerce-functional.md:433`, `core-pricing.md:360`). The authoritative source blueprint §12.1 (:399) itself says `~45 words`; contracts drops the tilde. Cosmetic normalization only.

## R61 — spec field `batch.sequence` vs manifest `batch_sequence` — look-alike

- kind: — | class: **look-alike** | provenance: cross-file | slices: A33
- `contracts.md:375` `    batch_sequence: number   # Required: sequence within batch (0-based)` (manifest schema) vs `extract-unit-specs.md:760-763,776-777` spec `batch: { batch_id, sequence }` 0-based. Different containers (spec batch.sequence vs manifest batch_sequence), both 0-based; names differ by container convention.

## R62 — SKILL "Every page includes" short list vs full contract — look-alike

- kind: — | class: **look-alike** | provenance: cross-file | slices: A34
- `SKILL.md:439-444` "Every page includes: frontmatter page_type/slug/route, required sections, METADATA, SEO table, Handoff Notes" vs `contracts.md:269-288` fuller contract. "Includes" is non-exhaustive; SKILL delegates detail to templates (:439 `See `kit/templates.md` for skeletons.`).

## R63 — "first N words" thresholds (50 vs 100) — look-alike

- kind: — | class: **look-alike** | provenance: cross-file | slices: C-lookalike-table row 1
- category-page.md:362 (50), location-page.md:280 (50), product-page.md:441 (50) vs service-page.md:353 (100) etc.; SKILL.md:484 / contracts.md:591 (100). Different entities per page type (category name vs product name vs location); per-type stricter rule vs general default — not the same case.

## R64 — internal-link minimums (2/3/4/5+) — look-alike

- kind: — | class: **look-alike** | provenance: cross-file | slices: C-lookalike-table row 2
- service-page.md:292 (≥2), location-page.md:245 (≥3), buying-guide.md:351 (≥4), resource-page.md:312 (min 3 spoke / 5+ pillar) vs contract minimums (≥2 local, contracts.md:593; ≥2 national, :598; ≥3 product links in buying guides, :607). Per-type stricter rules satisfying the floor.

## R65 — buying-guide template shows 2 picks vs unit requires 3 — look-alike

- kind: — | class: **look-alike** | provenance: cross-file | slices: C-lookalike-table row 5
- templates.md:808-809 vs buying-guide.md:137. Skeleton is illustrative; the contract (top_picks Min 3, contracts.md:182) and unit agree.

---

## Non-rows recorded (folded or consistent, not numbered)

- `extract-unit-specs.md:465` resource_topic is the only resource field emitted → folded into R41.
- `output_path_pattern` `[content-type]-pages` mismatch is inside R6-R8 evidence rather than a separate row (the concrete dir names are the real sides).
- contracts.md:235 "(manifest) 0" vs SKILL.md:351 counted inside R4.
- Paragraph-validation "medium 16-20 / long 21+" aligns with blueprint 21+ long-sentence trigger — consistent.
- `legal-page.md:166` "Apply principles where applicable" folded into R49.
- templates.md SEO-table elision (:193-198 "| ... | ... |" rows) — template abbreviation, not a proposition conflict; noted under R49's table-shape side.
- product-page step numbering gap (14→16, :421-427) — stylistic, non-candidate.
- Fallback ranges / caps / defaults (claims-B C-R6..R9, C-P4, C-PR1-6, C-J1-4) have no competing in-skill side — claims only.
- competitor-content-metrics.js output `summary.avgWordCount` (:109-116) matches competitor-analysis.md:56 — consistent.
- section-shape-contract.ts maps markdown table → `card-grid` (:54-58) — contracts.md:338 consistent.
- sync-manifest / init-manifest commands match real batch-lane.ts subcommands fit/sync — consistent.
- competitor-analysis script invocation matches the script's real CLI (--urls flag, --help usage text) — consistent.
- `batch-lane.ts` really does read `envelope.output_dir` (:79) — the sync-manifest claim is code-true; the gap is that nothing writes it (R39).
- extract :133 team halt and SKILL.md:316-318 both halt on team — consistent.
- `meta-jargon-prohibitions.json` path cited in contracts.md:572 exists at `.claude/skills/_shared/constants/meta-jargon-prohibitions.json` — consistent.
- Skill catalog tail "Updated manifest entry" counted inside R4; catalog-input drift on core/legal units is R56.
- `humanizer-seo-reconciliation.md` binds `humanizer-contract@2.5.1` — the bound INDEX carries no version string to compare; the numeric-rule citation problem is R40.
- `press-release/INDEX.md` internal claims (claims-B C-PR1-6) have no in-skill competitor — claims only; the stale "press-release units load it" claim is R34.
- Unit frontmatter business_type/business_scope enums match SKILL's enums (claims-C CL-13/CL-14 vs claims-B C-S1/C-S2) — consistent.

## Verification record

Every quoted line above was re-read at the cited file:line on base e612d10ee during this merge (worktree write-content-contradictions-u1). Corrections applied while merging: A13's quickref cites re-anchored to the exact `### N.` lines (:91, :101, :116, :131 — slice-A cited only :81/:111 for principles 2/8); A21's templates cite list re-grepped (drifted entry normalized — the industry `### Hero Section` is at :538, not :540); R1's contract cite kept at :415 (slices alternated :413/:415 — :415 carries the quote). No quote failed verification; no row was reclassed for drift.

---

# Decisions (implementation/decisions.md, verbatim)

# decisions.md — final decision table for scan.md true rows

Leaf: write-content-contradictions. Second agent: u7 (accept/reject + blind scoring + stale-fact confirmation). Judge: u6 (blind, judge-picks.md). Evidence: u4 (evidence.md). Base: e612d10ee.
Path root: `.claude/skills/write-content/`. Side letters follow scan.md ordering (A = first listed side, B = second).

## Header

- true rows covered: 36 (R1-R8, R10-R21, R23-R24, R32-R35, R40-R45, R47, R49-R50, R52)
- evidenced rows: 22 → basis: evidence, commit_prefix: none
- policy rows: 14 → basis: policy, commit_prefix: k4-policy:
- tie rows (count rule run): 0 — no second-agent rejection landed; no real ties
- sibling / seed rows: 0 true rows carry excluded-surface or outside-skill-side provenance. R40 has one outside side (read-only evidence per D2) → seed-candidate note on the row.
- **judge blind score: 18/22** on evidenced rows (disagreements: R8, R17, R18, R32)
- Stale-fact quote confirmation (criterion 2.4): evidence.md names no dated outside source; R5 and R34 resolve on in-repo primary surfaces. Re-read and confirmed verbatim: R5 — SKILL.md:296-390 Process defines Steps 0, 0.5, 0.7, 1-5 only (verified: no Steps 6-8; `Step Na` literal at SKILL.md:231 and paragraph-validation.md:9); R34 — SKILL.md:341 "Press-release units also load `libraries/press-release/INDEX.md`" vs write-batch/SKILL.md:18-34 units map (16 ids, none press-release). Both confirmed; no `final_side: none` from unconfirmed sources.

## R1 — units_per_agent_per_round 5 vs 8

- final_side: B (8)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: `_shared/scripts/repairs-envelope.ts:42-48` resolveUnitsPerBatch fallback = 8; applied at batch-lane.ts:228. code.
- note: losing side is extract :729,:737 declared default/comments.

## R2 — total_batches min vs ceil

- final_side: B (ceil(total_units / units_per_agent_per_round))
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: kit/contracts.md, subroutines/prep/init-manifest.md
- evidence_cite: batch-lane.ts:228,238 validatePartition caps per-batch units at cap; parallel_max read only as worker pool capacity (:192-206). code.

## R3 — rounds: block absent from schema

- final_side: A-revised (schema stands — `rounds` is not a schema field; block retained as documented unused text, allocation corrected)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: batch-lane.ts:230-236 consumes assignments.batches only; `round` is a CLI arg (:6-8), not read from the file. code.
- note: emitted block at extract :812-815 was self-inconsistent (7 batch_ids under parallel_max 5).
- check.fix revision (review-B F2): the original `final_side: A (drop the block)` contradicted the binding retention rule (design round 5 answer 2a, plan D8) — unused-looking text stays unless a framework test requires it absent; no test does. Revised under the retention rule: the block stays with a corrected allocation (5 batch_ids/round, 40+10 units) and a comment recording that no parser reads it. Original decision: ~~final_side: A (schema stands; drop the emitted rounds block)~~. Reverted commit cd19a4e32's deletion; replacement commit `23d34b0de`.

## R4 — writer vs orchestrator writes unit status

- final_side: B (batch workers never touch the manifest; orchestrator syncs)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: kit/contracts.md, subroutines/prep/init-manifest.md, SKILL.md
- evidence_cite: batch-lane.ts:484-517 sync rewrites unit status: by file existence. code.
- note: losing occurrences: contracts.md:36 unqualified required read, contracts.md:57 unqualified DO-write, init-manifest.md:219, SKILL.md catalog "Updated manifest entry" tails (:235-250).

## R5 — subroutine "Invoke during Step N" vs Process steps (stale)

- final_side: B (Process section is the step authority; annotations are stale pointers)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: SKILL.md, subroutines/conversion/cta-vectorization.md, subroutines/research/competitor-analysis.md, subroutines/research/entity-extraction.md, subroutines/seo/blueprint-application.md, subroutines/structure/paragraph-validation.md
- evidence_cite: none (evidence_class: none — no reader of step annotations; stale-ness itself confirmed: Steps 6-8 and "Step Na" do not exist in SKILL.md:296-390)
- note: stale-fact quote confirmed by re-read (header). Replacement wording is the fixer's call within side B; psi's Step 0.7 line (page-section-intelligence.md:57) is correct and stays.

## R6 — commerce-functional dir

- final_side: B (commerce-functional/)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: SKILL.md
- evidence_cite: test-content-quality/scripts/content-depth-core.ts:99 OUTPUT_DIRECTORY_UNIT_TYPES; run-fixtures.ts:125 + fixture commerce-functional/cart.md. consumer.
- note: losing occurrence SKILL.md:428 `functional-pages/`.

## R7 — buying-guide dir

- final_side: B (buying-guides/)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: SKILL.md
- evidence_cite: content-depth-core.ts:97; run-fixtures.ts:123 + fixture buying-guides/widgets.md. consumer.
- note: losing occurrence SKILL.md:426 `guide-pages/`.

## R8 — core-pricing dir

- final_side: B (pricing-pages/)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: disagree (judge: A)
- commit_prefix: none
- files_to_edit: SKILL.md, subroutines/units/core-pricing.md
- evidence_cite: content-depth-core.ts:94 canonical map ['pricing-pages','core-pricing']; extract-unit-specs.md:623, init-manifest.md:129, contracts.md:639 agree. consumer.
- note: inferCoreUnitType (:274-283) also resolves core-pages/pricing.md, so the losing path partially works — but the canonical map plus output_relpath→manifest.path→sync pipeline use pricing-pages. Judge's "national-only" read of pricing-pages does not outweigh the executed map.

## R10 — page_type enum vs emitted values

- final_side: B (widen the enum; emitted values stand)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: kit/contracts.md, subroutines/prep/extract-unit-specs.md
- evidence_cite: none (no reader validates page_type vocabulary; extract-template-family.ts:531-533 accepts any string)
- note: enum at contracts.md:273 and comment at extract-unit-specs.md:101 cannot express seven emitted values; narrowing templates would collide with the 16-type unit model.

## R11 — principle 2 name

- final_side: A (Vector Space & Semantic Clustering)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: A)
- commit_prefix: k4-policy:
- files_to_edit: kit/contracts.md, kit/quickref.md, kit/templates.md, subroutines/seo/blueprint-application.md, subroutines/units/buying-guide.md, subroutines/units/case-study-page.md, subroutines/units/category-page.md, subroutines/units/commerce-functional.md, subroutines/units/comparison-page.md, subroutines/units/core-pricing.md, subroutines/units/industry-page.md, subroutines/units/product-page.md, subroutines/units/resource-page.md, subroutines/units/service-page.md, subroutines/units/solution-page.md
- evidence_cite: none (no consumer of the label string; canonical blueprint :48 and shared manual :24 favor Clustering)
- note: not a real tie — the definitional surfaces (blueprint heading + summary, SKILL principle list, shared manual) all say Clustering; Embeddings exists only in evidence-table echoes.

## R12 — principle 8 name

- final_side: B (Citation Nugget)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: SKILL.md, libraries/seo-conversion-blueprint.md
- evidence_cite: none (evidence_class: none — consumers exist on both sides and cancel per evidence.md)
- note: not a real tie — side B carries the dominant in-skill label (contracts, quickref, blueprint-application, ~15 unit checklists, SKILL.md:486) plus the outside audit rule's exact string (test-audit-deliverable writing.md:39-40). Seed/limitation: _shared/libraries/seo-conversion-manual.md:33 keeps "Definition nugget" — outside the skill, read-only per D2, report as seed candidate.

## R13 — minor principle label drift

- final_side: A (full principle names)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: A)
- commit_prefix: k4-policy:
- files_to_edit: kit/contracts.md, kit/templates.md, kit/quickref.md
- evidence_cite: none (no consumer of label strings; audit checks row count only, writing.md:9-11)
- note: losing occurrences: contracts.md:485,487,490,493; templates.md:104,106,109,112,:198; quickref.md:116 (9. Double Duty).

## R14 — inputs.seo.keywords shape

- final_side: A (flat list keywords: [string])
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: extract-unit-specs.md:146-152 producer builds flat list; contracts.md:74 declares [string]. code.

## R15 — inputs.sections values

- final_side: A (kebab-case IDs)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: _shared/constants/section-markers.json pattern_regex ^<!-- section: ([a-z0-9-]+) -->$ consumed by extract-template-family.ts:34. code.
- note: losing occurrences: template lists at extract :332-337, :416-420, :516-520.

## R16 — Step 8.6 writes a manifest that does not exist

- final_side: B (manifest does not exist at extract time; Step 8.6 must not claim to update it)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: extract-unit-specs.md:873,:784 self-statement + SKILL.md:347-348 ordering; batch-lane.ts fit/sync presuppose an existing manifest (:220-228,:484+). code.
- note: fixer re-points the batching-metadata destination (candidate envelope or init-manifest); exact wording is fixer scope.

## R17 — citation nugget per page

- final_side: A (exactly one per page, unconditional)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: disagree (judge: B)
- commit_prefix: none
- files_to_edit: libraries/seo-conversion-blueprint.md
- evidence_cite: test-audit-deliverable/libraries/rules/writing.md:39-43 — "Exactly ONE Citation Nugget per page", Medium severity, no page-type exemption. consumer.
- note: losing text is blueprint :549's "skip on about pages and hero sections" (and the :257 page-type table if it encodes the same skip — fixer scope).

## R18 — location in first 100 words

- final_side: A (unconditional)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: disagree (judge: B)
- commit_prefix: none
- files_to_edit: kit/contracts.md
- evidence_cite: test-audit-deliverable/libraries/rules/writing.md:29-31 — "Location mentioned in first 100 words of each page", High severity. consumer.
- note: losing text contracts.md:591 scopes the rule under Local Scope. If the audit's own scoping is the defect that is an out-of-skill seed — flagged for the report.

## R19 — blueprint load mode

- final_side: A (injected at spawn)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: kit/quickref.md
- evidence_cite: SKILL.md context_loading.targets bind the blueprint to every units/* subroutine (:153-168); context-build.ts:224-234 resolves them; context-loading-coverage.md:94 confirms. consumer.
- note: losing text quickref.md:63-68 and :274 (also self-contradicts quickref.md:18).

## R20 — quickref mini-templates vs page contract

- final_side: A (page contract: markers + METADATA + full frontmatter)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: kit/quickref.md
- evidence_cite: extract-template-family.ts:34,144-172 parses only <!-- section: id --> and <!-- METADATA -->; writing.md:22-24 requires the frontmatter field set. consumer.
- note: losing text quickref.md:197-262 mini-templates; fix conforms them or marks them abbreviated.

## R21 — literal "### X Section" headings in templates

- final_side: A (marker contract; literal H3 labels are wrong)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: kit/templates.md
- evidence_cite: SECTION_START regex via extract-template-family.ts:34/section-markers.json; missing markers halt extraction (:144-172). code.
- note: ~50 drifted `### X Section` lines inside templates.md (list in scan.md R21).

## R23 — inputs.sections provenance

- final_side: B (wireframes are the single source)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: kit/contracts.md, subroutines/prep/extract-unit-specs.md, subroutines/units/buying-guide.md, subroutines/units/case-study-page.md, subroutines/units/category-page.md, subroutines/units/commerce-functional.md, subroutines/units/comparison-page.md, subroutines/units/core-pricing.md, subroutines/units/industry-page.md, subroutines/units/product-page.md, subroutines/units/resource-page.md, subroutines/units/service-page.md, subroutines/units/solution-page.md
- evidence_cite: SKILL.md:26-28 wireframes_path "provides canonical section names and order"; extract-unit-specs.md:162,175,177 single-authority + demotion of content research. consumer.
- note: losing occurrences: contracts.md:83 + 11 unit "from IA + content research" lines + extract comments :331,:416,:516.

## R24 — business.* vs brand.* in specs

- final_side: A (business.* required inputs stand; templates must emit them)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: A)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: none (no code/test decides; proper-noun-core.ts:68 accepts either — decides nothing)
- note: losing text: extract :379 "use inputs.brand.* (not inputs.business.*)" plus brand-only blocks in the national (:399) and ecommerce (:511) templates, which leave all-scopes legal/core consumers unsatisfiable.

## R32 — CTA location requirement scope

- final_side: A (location required in CTAs, unconditional)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: disagree (judge: B)
- commit_prefix: none
- files_to_edit: kit/contracts.md
- evidence_cite: test-audit-deliverable/libraries/rules/writing.md:44-47 — "All CTAs include service AND location keywords", High severity, unconditional. consumer.
- note: losing text contracts.md:537 local-only scoping; same out-of-skill-seed caveat as R18 if the audit scoping is itself the defect.

## R33 — page-section-intelligence position

- final_side: B (psi runs at Step 0.7, before input validation and before extract)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: SKILL.md
- evidence_cite: extract-unit-specs.md:31-34,:77,:177 declares and reads content_research_path; SKILL.md:312,:324 pin psi to Step 0.7 as the only producer. consumer (declared input contract; weakest consumer row per evidence.md).
- note: losing text is the routes.default array at SKILL.md:200 (psi listed after extract).

## R34 — press-release units (stale)

- final_side: B (no press-release units exist; "units load it" claim is stale)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: SKILL.md
- evidence_cite: write-batch/SKILL.md:18-34 units map (16 ids, none press-release) asserted by batch-scripts.test.ts:40; contracts.md:370 enum has none; no units/press-* file. consumer.
- note: stale-fact quote confirmed by re-read (header). Fix removes the stale claim (SKILL.md:341); libraries/press-release/INDEX.md and the libraries.optional entry stay per D8 and the judge's scope.

## R35 — business_data_path required scope

- final_side: B (mandatory only for the 8 named content types)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: none (no pin on extract's required set; validate-handoff-schema.test.ts:4534 pins psi's optional business_data_path only)
- note: losing text: extract frontmatter unconditional required entry (:13-16) and the :69 restatement; SKILL.md:312 scoped rule stands.

## R40 — humanizer rule numbers vs rule_ids

- final_side: B (contract rule_id names)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: B)
- commit_prefix: none
- files_to_edit: libraries/humanizer-seo-reconciliation.md
- evidence_cite: _shared/libraries/humanizer-contract/INDEX.md:5-17 — 11 rules keyed by rule_id, no numbering; numeric cites mis-map even sequentially. consumer.
- note: outside side is read-only per D2 — seed-candidate row for the report. Losing cites: rules 10, 1 and 7, 28, 8, 26, 14 at :17,:23,:29,:35,:41,:47.

## R41 — resource-page required fields never produced

- final_side: B (unit relaxes to the emitted interface: resource_topic)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/units/resource-page.md
- evidence_cite: none (grep: no code consumes resource_type/key_takeaways/pillar_ref/spoke_refs; readUnitSpec requires only unit_type + output_relpath)
- note: consistent with R42-R44/R50 handling — the declared spec schema (contracts.md) + producer define the interface; the unit's over-declared required list is the drifting side. resource_type conditional logic (:135, pillar/spoke branches) is fixer scope.

## R42 — core-contact required fields never produced

- final_side: B (unit relaxes its required list)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/units/core-contact.md
- evidence_cite: none (no code consumes inputs.phone/hours/service_area/email from specs)

## R43 — core-about required fields never produced

- final_side: B (unit relaxes its required list)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/units/core-about.md
- evidence_cite: none (no code consumes inputs.company_history/team_info)

## R44 — core-homepage required field never produced

- final_side: B (unit relaxes its required list)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/units/core-homepage.md
- evidence_cite: none (no code consumes spec-level inputs.services; location_details.services is location-page-only)
- note: SKILL shared_inputs mentions services but no spec field carries it (judge note recorded).

## R45 — brand re-anchoring cadence

- final_side: A (every 3 sentences)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: subroutines/units/industry-page.md, subroutines/units/solution-page.md, subroutines/units/case-study-page.md
- evidence_cite: test-audit-deliverable writing.md:34-36 "Brand re-anchored every 3 sentences maximum"; _shared seo-conversion-manual.md:45 agrees. consumer.
- note: C12 caveat stands — if SKILL.md:484 is read local-only the audit may be misapplied (out-of-skill seed candidate).

## R47 — required-field list vs required-check drift

- final_side: A (prose "all required unless noted" stands; extend the Step 1 checks)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: A)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/units/service-page.md, subroutines/units/case-study-page.md, subroutines/units/core-pricing.md, subroutines/units/industry-page.md, subroutines/units/solution-page.md
- evidence_cite: none (agent-executed prose lists; fields are emitted by prep either way)
- note: omitted fields per file listed in scan.md R47 (seo.keywords, business.type/usps, team.people, customer_description, brand.usps).

## R49 — ALL 12 evidence rows vs per-type relaxation

- final_side: A (all 12 principles required in every page evidence table)
- basis: evidence
- second_agent: accept (evidence row)
- judge_blind: agree (judge: A)
- commit_prefix: none
- files_to_edit: subroutines/units/legal-page.md, subroutines/units/commerce-functional.md
- evidence_cite: test-audit-deliverable writing.md:9-12 — "SEO Principles Applied" table with all 12 principles, Critical severity, no per-type exemption. consumer.

## R50 — legal-page required inputs never produced

- final_side: A (required inputs stand; producer must emit them)
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: A)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/prep/extract-unit-specs.md
- evidence_cite: none (no code consumes business_address/contact_email/effective_date)
- note: differs from R41-R44 — here the declared spec schema itself (contracts.md:209,214-218) requires the fields alongside the unit file, so the producer side is the drifting side. Judge reasoning adopted.

## R52 — hardcoded "Missing inputs.seo.title" reason

- final_side: B (generic "Missing [field]")
- basis: policy
- second_agent: accept
- judge_blind: agree (judge: B)
- commit_prefix: k4-policy:
- files_to_edit: subroutines/units/service-page.md
- evidence_cite: none (no reader parses the reason: value; batch-lane.ts:370 / skill-completion.ts:157 match HALT/status only)
- note: losing occurrence service-page.md:95; generic wording already at :152 and contracts.md:57.

## Coverage check

- Rows listed: R1,R2,R3,R4,R5,R6,R7,R8,R10,R11,R12,R13,R14,R15,R16,R17,R18,R19,R20,R21,R23,R24,R32,R33,R34,R35,R40,R41,R42,R43,R44,R45,R47,R49,R50,R52 = 36.
- Unsure rows (21) and look-alike rows (8): no decision, no fix — per brief they change nothing.
- Rejections applied: none. No real ties → count rule never ran; no k4-tie: commits.
- Seed candidates for the report: R1, R18, R32, R40, R45 (outside read-only evidence/audit scoping notes), R12 (outside shared manual keeps the losing label).

---

# Evidence (implementation/evidence.md, verbatim)

# evidence.md — deciding evidence for scan.md true rows

Leaf: write-content-contradictions. Base: e612d10ee (worktree write-content-contradictions-u2, same base tree).
Path root for in-skill cites: `.claude/skills/write-content/`. Outside cites are repo-relative.
Evidence order per D4: code that reads/enforces → test asserting → confirmed same-field consumer → dated outside source → computation. No stale-fact true row needed a dated outside source; R5 and R34 resolve on in-repo surfaces.

| row | chosen_side | evidence_class |
|---|---|---|
| R1 | B (8) | code |
| R2 | ceil | code |
| R3 | A (schema, no rounds) | code |
| R4 | B (orchestrator syncs) | code |
| R5 | none | none |
| R6 | commerce-functional | consumer |
| R7 | buying-guides | consumer |
| R8 | pricing-pages | consumer |
| R10 | none | none |
| R11 | none | none |
| R12 | none | none |
| R13 | none | none |
| R14 | flat | code |
| R15 | kebab | code |
| R16 | B (manifest does not exist yet) | code |
| R17 | A (every page) | consumer |
| R18 | A (unconditional) | consumer |
| R19 | injected | consumer |
| R20 | contract | consumer |
| R21 | markers | code |
| R23 | wireframes-only | consumer |
| R24 | none | none |
| R32 | A (unconditional) | consumer |
| R33 | B (Step 0.7 before validation/extract) | consumer |
| R34 | B (no press-release units) | consumer |
| R35 | none | none |
| R40 | B (rule_id names) | consumer |
| R41 | none | none |
| R42 | none | none |
| R43 | none | none |
| R44 | none | none |
| R45 | A (every 3 sentences) | consumer |
| R47 | none | none |
| R49 | A (all 12) | consumer |
| R50 | none | none |
| R52 | none | none |

No true row carries provenance excluded-surface or outside-skill-side, so no fix-owner tag applies. R40 is the only row with a side outside the skill; per D2 that outside surface is read-only evidence and the row is noted for the report seed-candidate list.

---

## R1 — units_per_agent_per_round: 5 vs 8

- chosen_side: B (8)
- evidence_class: code
- evidence: `.claude/skills/_shared/scripts/repairs-envelope.ts:42-48` —
~~~
// units_per_batch, else config.units_per_agent_per_round, else 8.
export const resolveUnitsPerBatch = (envelope: Unit): number => {
  const config: Unit = isRecord(envelope.config) ? envelope.config : {};
  const raw = jqTruthy(envelope.units_per_batch)
    ? envelope.units_per_batch
    : jqTruthy(config.units_per_agent_per_round)
      ? config.units_per_agent_per_round
      : 8;
~~~
Imported by `batch-lane.ts:34` and applied at `:228` (`const cap = resolveUnitsPerBatch(manifest);`).
- notes: the executed fallback is 8, matching SKILL.md:175, contracts.md:415 and extract :789. The losing side (5) appears only in extract-unit-specs step-8 comments/examples. Outside surface is read-only per D2.

## R2 — total_batches formula

- chosen_side: ceil (total_batches = ceil(total_units / units_per_agent_per_round))
- evidence_class: code
- evidence: `batch-lane.ts:228` `const cap = resolveUnitsPerBatch(manifest);` feeds `validatePartition(units, batches, cap, outdirRel)` (:238), which caps each batch at `cap` units and rejects unmatched/dangling unit_ids (:90-116) — batch count derives from unit count ÷ cap, never from `parallel_max`. `parallel_max` is read only as worker pool capacity: `batch-lane.ts:192-206` (`workerPoolCapacity` matches SKILL.md model/effort to a `batch-slot-pool.json` group capacity; sonnet/high capacity = 5). The `repair` path synthesizes batches by chunking units at the cap (:426-451).
- notes: `min(total_units, parallel_max)` would produce 5 batches of 10 over an 8-unit cap. ceil matches the executed partition rule and the extract example (50 units → 7).

## R3 — rounds: block in _batch-assignments

- chosen_side: A (schema side: config + batches only)
- evidence_class: code
- evidence: `batch-lane.ts:230-236` —
~~~
const rawBatches = assignments.batches;
if (!Array.isArray(rawBatches)) fail('assignments file has no batches: array');
const batches: Batch[] = (rawBatches as unknown[]).map((b) => { batch_id, unit_ids, batch_type });
~~~
No reader touches `rounds` anywhere in `_shared/scripts`.
- notes: the emitted `rounds:` block (extract-unit-specs.md:812-815) is dead payload; it is also self-inconsistent (7 batch_ids under parallel_max 5; units_in_round 50 > 5×8 capacity). Fix removes the block from the example.

## R4 — who writes per-unit status

- chosen_side: B (batch workers never touch the manifest; orchestrator syncs)
- evidence_class: code
- evidence: `batch-lane.ts:484-517` — the `sync` subcommand rewrites each manifest unit `status:` line by file existence:
~~~
const status = unitpath !== '' && fileExists(outdirAbs + '/' + unitpath) ? 'complete' : 'pending';
return '  status: ' + status;
~~~
then `writeFileSync(mAbs, out.join('\n'))`. SKILL.md:351 documents exactly this flow.
- notes: all 16 unit files already scope manifest writes to "direct dispatch only". Losing side: contracts.md:36 (unqualified required read), contracts.md:57 (unqualified `DO set status: failed`), init-manifest.md:219 — they lack the batch-mode qualifier the code implements.

## R5 — subroutine step numbers vs Process steps

- chosen_side: none
- evidence_class: none
- evidence: none. The "Invoke during Step N" annotations are prose with no reader: `grep -rn "Step [0-9]" .claude/hooks/ .claude/skills/_shared/scripts/` returns no consumer; parallel-execution-mandate.test.ts mentions these subroutines only at :481 (`handoffSubroutines` membership), not step order.
- notes: SKILL.md:296-390 defines Steps 0/0.5/0.7/1-5 and no Steps 6-8, so the annotations are provably stale labels, but which replacement wording is correct is a prose decision with no executed contract — judge row.

## R6 — commerce-functional directory

- chosen_side: commerce-functional/
- evidence_class: consumer
- evidence: `.claude/skills/test-content-quality/scripts/content-depth-core.ts:99` — `['commerce-functional', 'commerce-functional']` in `OUTPUT_DIRECTORY_UNIT_TYPES`; mirrored by test writer `test/run-fixtures.ts:125` and fixture `commerce-functional/cart.md` (:379). In-skill agreement: extract-unit-specs.md:623, init-manifest.md:136, contracts.md:644, commerce-functional.md:408.
- notes: `functional-pages/` (SKILL.md:428) is the lone outlier; no reader resolves it.

## R7 — buying-guide directory

- chosen_side: buying-guides/
- evidence_class: consumer
- evidence: `content-depth-core.ts:97` — `['buying-guides', 'buying-guide']`; `run-fixtures.ts:123` and fixture `buying-guides/widgets.md` (:377). In-skill agreement: SKILL.md:235, contracts.md:642, extract-unit-specs.md:623, init-manifest.md:134, buying-guide.md:423.
- notes: `guide-pages/` (SKILL.md:426) is the lone outlier.

## R8 — core-pricing directory

- chosen_side: pricing-pages/
- evidence_class: consumer
- evidence: `content-depth-core.ts:94` — `['pricing-pages', 'core-pricing']` (canonical directory→unit map); `run-fixtures.ts:120` and fixture `pricing-pages/plans.md` (:374). Producer authority agrees: extract-unit-specs.md:623 (`pricing-pages/` for `core-pricing`), init-manifest.md:129, contracts.md:639.
- notes: partial validity for the loser — `inferCoreUnitType` (:274-283) also maps stem `pricing` under `core-pages/` to core-pricing, so core-pages/pricing.md still resolves; SKILL.md:243 and core-pricing.md:366 emit that path. The canonical map plus the whole spec/dir pipeline (output_relpath→manifest.path→sync file check) use pricing-pages; fix aligns SKILL.md:243 and core-pricing.md to it.

## R10 — page_type enum vs template values

- chosen_side: none
- evidence_class: none
- evidence: no reader validates the page_type vocabulary. `extract-template-family.ts:531-533` reads `frontmatter.page_type` only to compare against a composition `templateType` (`typeof frontmatter.page_type === 'string' ? frontmatter.page_type.toLowerCase() : ''`); the comparison accepts any string. The audit rule (writing.md:22-24) requires only field presence, not values.
- notes: the four-value enum is provably incomplete against emitted values, but widening the enum vs narrowing the templates is a contract decision — judge row.

## R11 — principle 2 name (Clustering vs Embeddings)

- chosen_side: none
- evidence_class: none
- evidence: no code or test reads principle labels (`grep -rn "Semantic Embeddings|Semantic Clustering" --include='*.ts'` → no hits). Weak authority pointer: canonical blueprint `libraries/seo-conversion-blueprint.md:48` `## 2. Vector Space & Semantic Clustering` and shared source manual `_shared/libraries/seo-conversion-manual.md:24` `2. **Semantic clustering**` both favor Clustering, but neither is an executed consumer.
- notes: judge row; the manual/blueprint pairing is the only directional signal.

## R12 — principle 8 name (Definition Nugget vs Citation Nugget)

- chosen_side: none
- evidence_class: none
- evidence: consumer evidence exists on both sides, cancelling out. Citation Nugget: `test-audit-deliverable/libraries/rules/writing.md:39-40` — `### Citation Nugget` / `**Rule:** Exactly ONE Citation Nugget per page (40-60 words, purely factual)`. Definition Nugget: the principle's own definition `libraries/seo-conversion-blueprint.md:249` `## 8. Definition Nugget (For AI Overviews)` plus shared manual `seo-conversion-manual.md:33` — `8. **Definition nugget** — one 40-60 word factual definition right after the primary H2`.
- notes: audit binds the Citation label; the principle's own definition file and source manual bind Definition. No code parses either string — judge row with contract-over-example recorded.

## R13 — minor label drift (principles 4, 6, 9, 12)

- chosen_side: none
- evidence_class: none
- evidence: no consumer of label strings (`grep -rn "Trojan Horse|Russian Doll|Double Duty" --include='*.ts'` → no hits). The audit rule checks only that the table has 12 rows (writing.md:9-11).
- notes: naming consistency between blueprint headings and evidence-table rows — judge row.

## R14 — inputs.seo.keywords shape

- chosen_side: flat (keywords: [string])
- evidence_class: code
- evidence: producer pipeline `extract-unit-specs.md:146-152` —
~~~
seo_lookup[row.route] = {
    "title": row.seo_title,
    "description": row.meta_description,
    "keywords": [row.primary_kw] + row.secondary_kws
}
~~~
builds a flat list; the spec schema it feeds declares the same: `contracts.md:74` `keywords: [string]       # Target keywords`. No consumer parses the map shape.
- notes: the losing side is the three emitted-template examples (extract :300-302, :393-395, :504-507) showing {primary, secondary} — example-vs-contract; fix aligns the examples to the flat list.

## R15 — inputs.sections values (kebab vs Title-Case)

- chosen_side: kebab (kebab-case IDs)
- evidence_class: code
- evidence: `.claude/skills/_shared/constants/section-markers.json` — `"pattern_regex": "^<!-- section: ([a-z0-9-]+) -->$"`, `"id_format": "lowercase-kebab-case"`, `"IDs come from wireframe definitions."`; consumed by `extract-template-family.ts:34` (`const SECTION_START = new RegExp(MARKERS.pattern_regex);`). Extract builds sections as kebab IDs: extract-unit-specs.md:166 `sections = wireframe_file.parse_sections_list()  # Ordered list of kebab-case IDs`.
- notes: Title-Case strings like "Hero Section" can never serve as `<!-- section: {id} -->` values under the regex; the template lists at extract :332-337/:417-420/:517-520 are the losing side.

## R16 — extract Step 8.6 writes a manifest that does not exist yet

- chosen_side: B (manifest does not exist at extract time; Step 8.6 must not claim to update it)
- evidence_class: code
- evidence: extract's own text states the order — `extract-unit-specs.md:873` `_batch-assignments.candidate.yaml` left for the `prep/init-manifest` `batch-lane.ts fit` check (not run here — the manifest does not exist yet)` and `:784` `prep/init-manifest` runs the `batch-lane.ts fit` check on it after the manifest is written`; SKILL.md:347-348 orders init-manifest after extract. Code side: `batch-lane.ts` `fit`/`create` `loadYaml(mAbs)` the manifest (:220-228) and `sync` rewrites it in place (:484+) — both presuppose an existing file.
- notes: side B is the fact; the fix re-points the batching metadata destination (candidate envelope or init-manifest), exact wording is the fixer's decision.

## R17 — citation nugget every page vs blueprint skip rule

- chosen_side: A (exactly one per page, unconditional)
- evidence_class: consumer
- evidence: `test-audit-deliverable/libraries/rules/writing.md:39-43` (target_skill = write-content) — `### Citation Nugget` / `**Rule:** Exactly ONE Citation Nugget per page (40-60 words, purely factual)` / `**Severity:** Medium if missing or multiple`. No page-type exemption in the audit.
- notes: blueprint :549 ("skip on about pages and hero sections") conflicts with the audit and with the unit evidence checklists; the audit validates one nugget per page unconditionally. Label question is R12, kept separate.

## R18 — location in first 100 words

- chosen_side: A (unconditional)
- evidence_class: consumer
- evidence: `test-audit-deliverable/libraries/rules/writing.md:29-31` — `### Geographical Vectors` / `**Rule:** Location mentioned in first 100 words of each page` / `**Severity:** High if location missing from opening`. "each page", not scoped.
- notes: contracts.md:591 scopes it under `#### Local Scope`; the downstream audit applies it to every write-content deliverable. If the audit's own scoping is the defect, that is an out-of-skill seed — flag for the report.

## R19 — blueprint load mode (injected vs on-demand)

- chosen_side: injected at spawn
- evidence_class: consumer
- evidence: SKILL.md frontmatter `context_loading.targets` binds the blueprint to every unit subroutine (:139, :153-168, e.g. :167 `units/service-page: { libraries: [libraries/seo-conversion-blueprint.md, ...] }`); `context-build.ts` resolves per-subroutine library targets (:224-234) and the rendered contract is captured in `.claude/hooks/tests/context-loading-coverage.md:94` — every `units/*` entry lists `libraries/seo-conversion-blueprint.md`.
- notes: quickref.md:63-68 and :274 (on-demand) contradict the injected binding and their own file (:18). Fix aligns quickref to the injected model; frontmatter/loaders unchanged.

## R20 — quickref mini-templates vs page contract

- chosen_side: contract (markers + METADATA + full frontmatter required)
- evidence_class: consumer
- evidence: `extract-template-family.ts:34,144-172` parses emitted pages only via `SECTION_START` (`^<!-- section: ([a-z0-9-]+) -->$`) and `BOUNDARY.delimiter` (`<!-- METADATA -->` from metadata-boundary.json) — a page without markers yields zero parseable sections. Audit requires the frontmatter field set: `writing.md:22-24` — `Frontmatter must include: created, skill, status, business, page_type, target_location`.
- notes: quickref mini-templates (:197-262) omit markers, METADATA and most frontmatter fields; as emitted shape they fail the live consumer. Contract-over-example recorded for the judge — these may be intentionally abbreviated sketches.

## R21 — literal "### X Section" headings in templates.md

- chosen_side: markers (the literal H3 labels are wrong)
- evidence_class: code
- evidence: `SECTION_START = /^<!-- section: ([a-z0-9-]+) -->$/` (extract-template-family.ts:34 via section-markers.json) — headings like `### Hero Section` produce no section id; missing/duplicate markers halt extraction (:144-172). contracts.md:284/:294/:323 and templates.md:399 state the marker rule.
- notes: under either reading (missing markers, or literal rendered labels) the emitted page violates the executed section contract; fix inserts markers or renames headings per contract.

## R23 — inputs.sections provenance

- chosen_side: B (wireframes are the single source)
- evidence_class: consumer
- evidence: SKILL.md frontmatter :26-28 — `wireframes_path` `(provides canonical section names and order per template type)`; extract consumes exactly that: :162 `# Wireframes are the SINGLE authoritative source for section names and order`, HALT `MISSING_INPUT: wireframes_path` (:175), and :177 demotes content research — `content research informs topic depth and coverage within sections, NOT section naming`.
- notes: losing side is contracts.md:83 (`from IA + content research`) repeated in 11 unit input tables; fix swaps the provenance wording.

## R24 — business.* vs brand.* for national/ecommerce units

- chosen_side: none
- evidence_class: none
- evidence: no code/test decides `inputs.business.*` vs `inputs.brand.*` in specs: `grep -rn "business\.name|inputs\.business|inputs\.brand" .claude/skills/*/scripts/ .claude/skills/*/test/` finds only `proper-noun-core.ts:68`, which accepts either field in evidence records (`frontmatter inputs.business.name or inputs.brand.name`) — decides nothing.
- notes: the scope gap is real (national/ecommerce templates emit only brand.* while legal-page/core-* units require business.* at all scopes) but which side to relax is a contract decision — judge row.

## R32 — CTA location requirement scope

- chosen_side: A (location required in CTAs, unconditional)
- evidence_class: consumer
- evidence: `test-audit-deliverable/libraries/rules/writing.md:44-47` — `### Vectorized CTAs` / `**Rule:** All CTAs include service AND location keywords` / `**Severity:** High if generic CTAs like "Contact us"` — unconditional, matching cta-vectorization.md:17/:81 and quickref.md:148.
- notes: contracts.md:537 scopes the rule to local pages; the audit applies it to every write-content deliverable. Same caveat as R18 if the audit scoping is the defect — out-of-skill seed.

## R33 — page-section-intelligence ordering

- chosen_side: B (psi runs at Step 0.7, before input validation and before extract)
- evidence_class: consumer
- evidence: the producer-consumer contract pins the order — extract declares `content_research_path` as an input: `extract-unit-specs.md:31-34` (`- key: content_research_path` / `"Path to _content-research.yaml (consensus topics, recommended structure per page type)"`) and reads it when provided (:77, :177); the only producer is psi at Step 0.7 (`SKILL.md:324` `Execute `research/page-section-intelligence` subroutine to produce `_content-research.yaml``; :312 `Steps 0.5 and 0.7 run for prep and whole-skill routes only`).
- notes: under the routes.default order (:200) psi runs after extract and `content_research_path` could never be populated — the declared input proves B. The stale element is psi's position in the default route list. No code executes route order, so this rests on the declared input contract — weakest consumer row.

## R34 — press-release units

- chosen_side: B (no press-release units exist; the "units load it" claim is stale)
- evidence_class: consumer
- evidence: the sibling skill routing units enumerates exactly 16 unit ids, no press-release — `.claude/skills/write-batch/SKILL.md:18-34` `units:` map (buying-guide, case-study-page, category-page, commerce-functional, comparison-page, core-about, core-contact, core-homepage, core-pricing, industry-page, legal-page, location-page, product-page, resource-page, service-page, solution-page), asserted by `batch-scripts.test.ts:40` (pins.md). contracts.md:370 unit_type enum has none; no `units/press-*` file exists; `context-loading-coverage.md:94` lists no press-release target.
- notes: `libraries/press-release/INDEX.md` itself stays per D8; the stale claim is in-skill (SKILL.md:341 and `libraries.optional` :134) and the fix is in-skill.

## R35 — business_data_path required unconditionally vs 8 content types

- chosen_side: none
- evidence_class: none
- evidence: no code/test pins extract's required-input set. `validate-handoff-schema.test.ts:4533-4555` lists write-content entries but has no `prep/extract-unit-specs` row; the only business_data_path pin is :4534 `{ skill: 'write-content', entry: 'research/page-section-intelligence', optional: ['business_data_path'] }` — a different subroutine. Extract frontmatter (:13-16) marks it required for all units; SKILL.md:312 scopes the mandate to 8 content types.
- notes: contract-vs-behavior disagreement with no enforcing reader — judge row.

## R40 — humanizer rule numbers vs contract rule_ids

- chosen_side: B (the contract rule_id names)
- evidence_class: consumer
- evidence: `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md:5-17` — the bound contract rule table is keyed by `rule_id` strings: `chatbot-artifacts, knowledge-cutoff, em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells, filler-substitutions, voice-and-rhythm` (11 rules). The library binds it: `humanizer-seo-reconciliation.md:3` (`humanizer-contract@2.5.1`). SKILL.md:372-386 echoes the same rule_id list.
- notes: numeric citations (rules 10, 1 and 7, 28, 8, 26, 14) mis-map even under sequential numbering — position 10 is filler-substitutions and no 14th/26th/28th rule exists. The outside side is read-only per D2; fix rewrites the in-skill citations to rule_id names. Report should list this row as a seed candidate per D2.

## R41 — resource-page required fields never produced

- chosen_side: none
- evidence_class: none
- evidence: no code consumes the disputed spec fields — `grep -rn "resource_type|key_takeaways|pillar_ref|spoke_refs" --include='*.ts'` across .claude/ → zero hits outside write-content. The only executed spec reader (`content-depth-core.ts:167-181` `readUnitSpec`) requires only `unit_type` and `output_relpath`.
- notes: extract emits only `resource_topic` (:465); the unit requires resource_type/topic/key_takeaways (:146-148). Which side owns the fix (extract emits more fields vs unit relaxes its list) is unevidenced — judge row.

## R42 — core-contact required fields never produced

- chosen_side: none
- evidence_class: none
- evidence: same grep — no code consumes `inputs.phone/hours/service_area/email` from specs; no unit-spec reader requires them.
- notes: judge row.

## R43 — core-about required fields never produced

- chosen_side: none
- evidence_class: none
- evidence: no code consumes `inputs.company_history`/`team_info` (grep zero); extract emits only `team.people` (:305-312).
- notes: judge row.

## R44 — core-homepage required field never produced

- chosen_side: none
- evidence_class: none
- evidence: no code consumes spec-level `inputs.services` (`location_details.services` exists only for location-page, contracts.md:119).
- notes: judge row.

## R45 — brand re-anchoring cadence

- chosen_side: A (every 3 sentences)
- evidence_class: consumer
- evidence: `test-audit-deliverable/libraries/rules/writing.md:34-36` — `### Entity Anchoring` / `**Rule:** Brand re-anchored every 3 sentences maximum`; shared manual agrees: `_shared/libraries/seo-conversion-manual.md:45` — `7. re-anchored to the brand within the last 3 sentences?`
- notes: the looser per-type checklists (industry/solution "every 3 sections", case-study "each major section") under-satisfy the external audit; SKILL.md:484 is the side the audit enforces. C12 caveat stands: if SKILL's line is local-only the audit may be misapplied.

## R47 — required-field list vs required-check drift

- chosen_side: none
- evidence_class: none
- evidence: the "required check" in each unit file is an agent-executed prose list; no test or code asserts either list, and the omitted fields are emitted by prep either way (scan note).
- notes: which declaration is authoritative is a contract decision — judge row.

## R49 — ALL 12 evidence rows vs per-type relaxation

- chosen_side: A (all 12 principles required in every page evidence table)
- evidence_class: consumer
- evidence: `test-audit-deliverable/libraries/rules/writing.md:9-12` — `### SEO Principles Applied Table (REQUIRED)` / `**Rule:** Deliverable must include "SEO Principles Applied" table with all 12 principles` / `**Check:** Search for "SEO Principles Applied" heading with 12 rows` / `**Severity:** Critical if missing or incomplete` — applies to every write-content deliverable, no per-type exemption.
- notes: legal-page.md:164-166 and commerce-functional.md:361-381 (partial tables, "N/A — functional page", extra `Applicable?` column) produce pages failing the audit 12-row check. Fix aligns the two unit files to the contract table.

## R50 — legal-page required inputs never produced

- chosen_side: none
- evidence_class: none
- evidence: no code consumes `business_address`/`contact_email`/`effective_date` (grep zero outside write-content); `readUnitSpec` requires only `unit_type`/`output_relpath`.
- notes: same producer/consumer class as R41-R44 — judge row.

## R52 — hardcoded "Missing inputs.seo.title" vs "Missing [field]"

- chosen_side: none
- evidence_class: none
- evidence: no reader parses the `reason:` value — `batch-lane.ts:370` and `skill-completion.ts:157` match only `/HALT:[^\n]*|status:\s*failed/i`; the reason string is never read. Contract template (contracts.md:57) and service-page.md:152 use `Missing [field]`; service-page.md:95 hardcodes `Missing inputs.seo.title`.
- notes: prose disagreement on a non-executed string — judge row (generic template matches two of three in-skill occurrences).

## Verified greps / negative results relied on

- `grep -rn "resource_type|key_takeaways|company_history|team_info|business_address|contact_email|effective_date|pillar_ref|spoke_refs" .claude/ --include='*.ts'` → zero hits outside write-content (R41-R44, R50).
- `grep -rn "Semantic Embeddings|Semantic Clustering|Citation Nugget|Definition Nugget|Trojan Horse|Double Duty" --include='*.ts'` → zero hits (R11-R13).
- `grep -rn "reason" batch-lane.ts log-coverage.ts` → reason used only for refusal lines, never manifest fields (R52).
- `grep -rn "business_data_path" .claude/ -r` → psi optional pin at validate-handoff-schema.test.ts:4534 only; no extract pin (R35).
- `grep -rn "buying-guides|guide-pages|commerce-functional|functional-pages|pricing-pages|core-pages" .claude/ --include='*.ts'` → only content-depth-core.ts / run-fixtures.ts mappings plus a commerce-functional input row (R6-R8).
- `grep -rn "Step [0-9]|Invoke during" .claude/hooks/ .claude/skills/_shared/scripts/` → no consumer of step annotations (R5).
- `grep -rn "press-release" .claude/ -r` → no press-release unit type or subroutine anywhere (R34).

---

# Judge picks (implementation/judge-picks.md, verbatim)

# judge-picks.md — blind judge picks on scan.md true rows

Leaf: write-content-contradictions. Judge: worker u6, blind (no evidence files, no code, no tests consulted).
Basis per row: pick the side that is the smallest change toward one consistent instruction set; contract_over_example records the weighing (stated rule vs example/template/drifted copy). Side A = first listed side in scan.md, Side B = second.

R1: pick B, reason SKILL frontmatter default and the contract schema both declare 8 and the sibling script's fallback is 8, so only extract's declared default drifts; contract_over_example: two declared config surfaces plus code fallback vs one subroutine default line.
R2: pick B, reason extract's step algorithm and worked example (50 units -> 7 batches) self-consistently compute ceil while the schema comments say min; contract_over_example: operative algorithm + example vs schema comment text.
R3: pick A, reason the declared schema (config+batches only) stands and the emitted rounds block is internally impossible (7 batches under parallel_max 5, 50 units over 40 capacity); contract_over_example: stated schema vs emitted example block that even breaks itself.
R4: pick B, reason batch-mode is the dispatched path and SKILL plus the contract's own budget table and all 16 units forbid writer manifest writes there; contract_over_example: unqualified contract lines vs the qualified batch contract repeated everywhere.
R5: pick B, reason the Process section is the sole step authority and Steps 5-8/Na do not exist, so the invoke-in lines and catalog echoes are stale pointers; contract_over_example: process definition contract vs copied stale step references.
R6: pick B, reason one SKILL tree line drifts while the SKILL catalog, contract file-naming contract, canonical dir list, init-manifest and the unit itself all say commerce-functional/; contract_over_example: five agreeing normative surfaces vs one tree sketch.
R7: pick B, reason same shape as R6 — guide-pages/ appears once in the SKILL tree while buying-guides/ is the agreed name everywhere else; contract_over_example: file-naming contract + producer + unit vs one tree line.
R8: pick A, reason pricing maps to unit_type core-pricing whose unit file and SKILL catalog both emit core-pages/pricing.md and core-pages/ exists at all scopes while pricing-pages/ is national-only in init-manifest; contract_over_example: unit-type-consistent path (matches the all-scopes core dir) vs three drifted dir-list surfaces.
R9: — (not a true row; no pick)
R10: pick B, reason the four-value enum cannot express the national/ecommerce page types the skill actually emits, so the enum is under-scoped rather than the templates wrong; contract_over_example: stated enum rule vs seven emitted example values that reveal a real taxonomy gap.
R11: pick A, reason the blueprint's own heading and summary and SKILL's principle list all define it as Clustering; Embeddings exists only in evidence-table echoes; contract_over_example: canonical definition vs drifted echo labels in required-table rows.
R12: pick B, reason operational vocabulary is Citation Nugget across contracts, quickref, blueprint-application and four unit checklists, and SKILL:486 already uses it — renaming three definitional occurrences is the smaller consistent set; contract_over_example: canonical definition vs dominant operational label; count and existing SKILL echo decide over definition authority here.
R13: pick A, reason full principle names are the defined labels and the evidence-table drops are abbreviations that still bind the same rows; contract_over_example: stated names vs shortened table echoes.
R14: pick A, reason the spec schema declares keywords a flat list and extract's own build code emits flat, so the three scope templates contradict both their schema and their own pipeline; contract_over_example: declared schema + build code vs template literals.
R15: pick A, reason wireframes are declared the single section authority with kebab IDs and the marker contract needs kebab values; Title-Case display strings cannot fill the markers; contract_over_example: producer rule + marker contract vs template literal strings.
R16: pick B, reason the file itself states the manifest does not exist until init-manifest, so Step 8.6's manifest write must move into the candidate or defer to init-manifest; contract_over_example: stated ordering invariant vs an instruction that breaks it.
R17: pick B, reason the blueprint's When-to-Use table is the contract and it explicitly skips about/hero/functional, while "exactly 1 per page" is drifted shorthand in checks; contract_over_example: canonical scoped rule with reasons vs unconditional checklist copies.
R18: pick B, reason the contract's scoped rule is the designed intent and an unconditional location rule is unsatisfiable on national pages; contract_over_example: scope-conditioned contract vs unconditional quality-bar phrasing.
R19: pick A, reason context_loading bindings, SKILL Step 2 and contracts all declare spawn-time injection; quickref's on-demand lines are stale leftovers contradicting its own file header; contract_over_example: injection mechanism declared on four surfaces vs two stale notes in one file.
R20: pick A, reason frontmatter fields, section markers and METADATA are stated requireds and the quickref figures are abbreviated sketches that must be conformed or marked abbreviated; contract_over_example: stated page contract vs abbreviated example figures.
R21: pick A, reason the marker rule is stated in contracts and repeated inside templates.md itself, so the literal '### X Section' headings are broken example rows; contract_over_example: stated marker contract vs ~50 drifted template lines.
R22: — (not a true row; no pick)
R23: pick B, reason the contract's own statement and prep declare wireframes the single section authority; 'IA + content research' is vaguer provenance drift repeated in unit headers; contract_over_example: explicit single-authority rule vs repeated provenance phrasing.
R24: pick A, reason legal-page and all-scopes core units state business.* required inputs at every scope, and the brand.* template rule is a template row that leaves all-scopes units unsatisfiable; contract_over_example: stated consumer input contracts vs a template substitution rule with a coverage hole.
R25: — (not a true row; no pick)
R26: — (not a true row; no pick)
R27: — (not a true row; no pick)
R28: — (not a true row; no pick)
R29: — (not a true row; no pick)
R30: — (not a true row; no pick)
R31: — (not a true row; no pick)
R32: pick B, reason the contract already scope-conditions CTA location (local) with separate national/ecommerce patterns, and an unconditional location input is unsatisfiable on national pages; contract_over_example: scoped stated contract vs unconditional subroutine input row and check.
R33: pick B, reason Step 0.7 ordering is stated three ways and running psi after extract makes content_research_path dead forever, so the default route array is the stale side; contract_over_example: process ordering contract vs one route list literal.
R34: pick B, reason no press-release unit type exists in the enum or catalog, so the 'units also load' sentence is the stale claim and only it needs fixing while the optional library entry may stay; contract_over_example: skill's own unit model vs one stale sentence.
R35: pick B, reason SKILL's named eight-type list is the scoped rule and extract already carries a written conditional for brand_voice_path showing the conditional-input pattern exists; contract_over_example: scoped stated rule vs unconditional frontmatter required list.
R36: — (not a true row; no pick)
R37: — (not a true row; no pick)
R38: — (not a true row; no pick)
R39: — (not a true row; no pick)
R40: pick B, reason the bound contract is keyed by named rule_ids and the numeric citations cannot map onto it at all, so the reconciliation doc's numbers are the wrong side; contract_over_example: bound contract's identifier scheme vs prose citations.
R41: pick B, reason contract spec fields and producer agree on resource_topic only, so the unit's extra required fields are over-declared requirements the unit must relax/rename to; contract_over_example: declared spec schema + producer vs one consumer's required list.
R42: pick B, reason spec schema and producer carry no phone/hours/service_area/email fields, so the contact unit's required list over-declares against the agreed interface; contract_over_example: declared spec schema + producer vs one consumer's required list.
R43: pick B, reason same shape — company_history/team_info exist in no spec field or template, so the unit's required list is the unsatisfiable side; contract_over_example: declared spec schema + producer vs one consumer's required list.
R44: pick B, reason services appears in no spec field or extract template, so the homepage unit's requirement is unsatisfiable against the declared interface (noted: SKILL shared_inputs lists services, but no spec field carries it); contract_over_example: declared spec schema + producer vs one consumer's required list plus a frontmatter hint.
R45: pick A, reason SKILL's bar, the blueprint's own 3-emotional-sentence hard-anchor rule, quickref's 'every 3 sentences max' check and blueprint-application all state the stricter cadence; contract_over_example: skill-level rule + canonical principle vs three drifted per-unit checklist lines.
R46: — (not a true row; no pick)
R47: pick A, reason the prose declaration 'all required unless noted' is the stated contract and the Step 1 check is an incomplete enforcement list that must be extended to match; contract_over_example: stated requirement rule vs partial enforcement copy.
R48: — (not a true row; no pick)
R49: pick A, reason the contract's fixed 12-row evidence table applies to every page and 'all 12 must have evidence' can absorb N/A entries; the two unit relaxations (skipped mandate, extra Applicable? column) are the breaking side; contract_over_example: stated evidence contract + fixed table template vs per-unit relaxations.
R50: pick A, reason the contract spec block and the unit file both declare business_address/contact_email/effective_date required, so the producer templates are the side that must emit them; contract_over_example: two agreeing stated contracts vs template omission.
R51: — (not a true row; no pick)
R52: pick B, reason the generic 'Missing [field]' wording in the file's own check and the contract template is the rule; the hardcoded seo.title reason is a copy error that misreports other missing fields; contract_over_example: stated generic failure contract vs one hardcoded literal.
R53: — (not a true row; no pick)
R54: — (not a true row; no pick)
R55: — (not a true row; no pick)
R56: — (not a true row; no pick)
R57: — (not a true row; no pick)

Coverage: 36 true rows picked (R1-R8, R10-R21, R23-R24, R32-R35, R40-R45, R47, R49-R50, R52). Unsure and look-alike rows listed only to show coverage; they get no pick.

---

# Row→commit lines (implementation/row-lines.md, verbatim)

R2 | commit 65a81d97c | files: .claude/skills/write-content/kit/contracts.md, .claude/skills/write-content/subroutines/prep/init-manifest.md | occurrences: 4 | notes: replaced min(total_units, parallel_max) with ceil(total_units / units_per_agent_per_round); zero losing occurrences remain
R3 | commit 36c9d286f | files: .claude/skills/write-content/subroutines/prep/extract-unit-specs.md | occurrences: 5 | notes: removed the emitted rounds: block (5 yaml lines) from the staged candidate example; no reader consumes it and it was self-inconsistent; zero losing occurrences remain
R10 | commit f9337fe9f | files: .claude/skills/write-content/kit/contracts.md, .claude/skills/write-content/subroutines/prep/extract-unit-specs.md | occurrences: 2 | notes: policy pick; enum widened to the 10 template-emitted values plus legal (11 total); extract :101 comment updated to match
R41 | commit 0d4ce4209 | files: .claude/skills/write-content/subroutines/units/resource-page.md | occurrences: 8 | notes: required list relaxed to emitted interface; inputs.topic renamed to inputs.resource_topic (required); inputs.resource_type, pillar_ref, spoke_refs, key_takeaways marked optional (never produced by prep); Step-1 check 3 made conditional ("if present"); pillar/spoke prose branches retained per D8.
R42 | commit 663f57141 | files: .claude/skills/write-content/subroutines/units/core-contact.md | occurrences: 4 | notes: inputs.phone, inputs.email, inputs.hours, inputs.service_area marked optional; no spec field emits them (nearest contact_email is legal-only, location_details.phone is location-page-only); field lines retained per D8.
R43 | commit fd554edf3 | files: .claude/skills/write-content/subroutines/units/core-about.md | occurrences: 2 | notes: inputs.company_history, inputs.team_info marked optional; no spec field emits them (nearest team.people is emitted); field lines retained per D8.
R44 | commit c26e33744 | files: .claude/skills/write-content/subroutines/units/core-homepage.md | occurrences: 1 | notes: inputs.services marked optional; no spec-level services field exists (location_details.services is location-page-only); forbidden-reads table mention at :77 retained (not a required-field claim).
R45 | commit cb2a2bea4 | files: .claude/skills/write-content/subroutines/units/industry-page.md, .claude/skills/write-content/subroutines/units/solution-page.md, .claude/skills/write-content/subroutines/units/case-study-page.md | occurrences: 3 | notes: "every 3 sections" (x2) and "in each major section" (x1) replaced by "every 3 sentences" matching SKILL.md:484 and service-page.md:354; evidence test-audit-deliverable writing.md:34-36.
R13 | commits df67a0cb1, e1ba35912 | files: .claude/skills/write-content/kit/{contracts,templates,quickref}.md, .claude/skills/write-content/subroutines/seo/blueprint-application.md, plus 11 subroutines/units/*.md files | occurrences: 10 initial + 48 repair | notes: policy pick; full labels Trojan Horse Strategy, Russian Doll Logic, Double Duty Rule, Paragraph Structure & Readability now used in all numbered evidence/principle tables; zero losing table-label occurrences remain
R47 | commit 57e531f7f | files: .claude/skills/write-content/subroutines/units/service-page.md, .claude/skills/write-content/subroutines/units/case-study-page.md, .claude/skills/write-content/subroutines/units/core-pricing.md, .claude/skills/write-content/subroutines/units/industry-page.md, .claude/skills/write-content/subroutines/units/solution-page.md | occurrences: 9 | notes: Step-1 yaml checks extended with fields the Input prose marks required — service-page +seo.keywords/business.type/business.usps/team.people, case-study +seo.keywords/customer_description, core-pricing +seo.keywords, industry +brand.usps, solution +brand.usps; "all required unless noted" prose stands per side A.
R14 | commit 92f5d56a0 | files: .claude/skills/write-content/subroutines/prep/extract-unit-specs.md | occurrences: 3 | notes: flattened keywords:{primary,secondary} maps to flat [string] lists in all 3 scope templates, matching producer at :152 and contracts.md:74
R49 | commit 9ad68bdae | files: .claude/skills/write-content/subroutines/units/legal-page.md, .claude/skills/write-content/subroutines/units/commerce-functional.md | occurrences: 4 | notes: commerce-functional Step 7 Applicable? column and N/A note replaced by canonical 12-row 2-column table + Critical line (matches service-page pattern); legal-page Step 4 set to "All 12 principles with quoted evidence." (matches core-unit pattern); commerce-functional validation line now "SEO evidence table complete (12 rows)"; contract contracts.md:473-500 is the byte-stable pin.
R52 | commit 462b10273 | files: .claude/skills/write-content/subroutines/units/service-page.md | occurrences: 1 | notes: hardcoded "Missing inputs.seo.title" replaced by "Missing [field]" matching :152 and contracts.md:57.
R15 | commit 104b54562 | files: .claude/skills/write-content/subroutines/prep/extract-unit-specs.md | occurrences: 11 | notes: Title-Case display strings replaced with kebab-case IDs matching unit marker IDs (hero/service-intro/process-steps/benefits/faq, hero/solution-overview/features, product-title/product-description/specifications); zero losing occurrences remain
R16 | commit c230c91cd | files: .claude/skills/write-content/subroutines/prep/extract-unit-specs.md | occurrences: 3 | notes: Step 8.6 retitled "Batch Config Handoff to init-manifest"; now states manifest does not exist yet and init-manifest copies batch fields from the candidate; yaml kept as illustration of fields init-manifest populates
R18 | commit 2fbfb20cf | files: .claude/skills/write-content/kit/contracts.md | occurrences: 1 | notes: moved "Location in first 100 words" out of the Local Scope list into a scope-independent bullet reading "of every page"; zero losing occurrences remain; audit-scope caveat recorded in decisions.md stands (out-of-skill seed)
R19 | commit 75dfe155a | files: .claude/skills/write-content/kit/quickref.md | occurrences: 2 | notes: both on-demand passages rewritten to state the blueprint is injected at spawn via context_loading; headings kept as coverage checklists rather than load instructions
R20 | commit 04fe15c1a | files: .claude/skills/write-content/kit/quickref.md | occurrences: 2 | notes: both mini-templates conformed to the page contract: full frontmatter fields, section markers matching unit-file IDs, METADATA delimiter; literal ### X Section labels dropped as part of conformance
R21 | commit ed8573216 | files: .claude/skills/write-content/kit/templates.md | occurrences: 41 | notes: every literal ### X Section boundary label replaced with <!-- section: {id} --> markers; IDs matched to unit-file markers where they exist (kebab-case fallback otherwise); diff is marker swaps only
R5 | commit 9ce805caf | files: .claude/skills/write-content/SKILL.md, .claude/skills/write-content/subroutines/conversion/cta-vectorization.md, .claude/skills/write-content/subroutines/research/competitor-analysis.md, .claude/skills/write-content/subroutines/research/entity-extraction.md, .claude/skills/write-content/subroutines/seo/blueprint-application.md, .claude/skills/write-content/subroutines/structure/paragraph-validation.md | occurrences: 10 | notes: policy pick; stale Invoke-during-Step-N annotations repointed at Process order (cta-vectorization->Step 4, competitor-analysis and entity-extraction->Step 3 with named predecessors, blueprint-application->Step 4a); '(Step Na)' placeholder dropped at SKILL.md:231 and paragraph-validation.md:9 (per-unit step letters differ per unit); psi Step 0.7 lines stay correct per decision note; zero losing occurrences remain
R6 | commit 546ad3d67 | files: .claude/skills/write-content/SKILL.md | occurrences: 1 | notes: output tree dir functional-pages/ -> commerce-functional/; zero losing occurrences remain
R7 | commit 697655292 | files: .claude/skills/write-content/SKILL.md | occurrences: 1 | notes: output tree dir guide-pages/ -> buying-guides/; zero losing occurrences remain
R12 | commit c1d6ec2ee | files: .claude/skills/write-content/SKILL.md, .claude/skills/write-content/libraries/seo-conversion-blueprint.md | occurrences: 9 | notes: policy pick; 'Definition Nugget' -> 'Citation Nugget' at SKILL.md:367 and 8 blueprint spots (:249,:257,:274,:277,:307,:403,:549,:550); losing label also remains in _shared/libraries/seo-conversion-manual.md:33, outside the skill, read-only per D2 (seed candidate, already recorded in decisions.md); zero losing occurrences remain in-skill
R17 | commit d91c37f68 | files: .claude/skills/write-content/libraries/seo-conversion-blueprint.md | occurrences: 3 | notes: When-to-Use exemption table removed (12 rows incl. 4 SKIP), One-Per-Page Rule wording made unconditional ('exactly ONE'), summary row :549 updated; nugget exemption in Double Duty :307/:550 retained (exempts the nugget paragraph from emotion requirement, not the nugget requirement); zero losing occurrences remain
R33 | commit 2702e3281 | files: .claude/skills/write-content/SKILL.md | occurrences: 1 | notes: routes.default reordered to run research/page-section-intelligence first, matching Step 0.7 before extract-unit-specs (which consumes content_research_path); frontmatter keys unchanged; zero losing occurrences remain
R34 | commit 643c7ac84 | files: .claude/skills/write-content/SKILL.md | occurrences: 1 | notes: stale 'Press-release units also load' line removed from Step 2; libraries.optional frontmatter entry :134 kept per D8; zero losing occurrences remain
R40 | commit 2ea04d177 | files: .claude/skills/write-content/libraries/humanizer-seo-reconciliation.md | occurrences: 6 | notes: numeric cites mapped to contract rule_ids by described behavior: rule 10->formulaic-sentences, rules 1 and 7->promotional-tone + banned-words, rule 28->filler-substitutions (contract has no signposting rule), rule 8->voice-and-rhythm, rule 26->formatting-tells, rule 14->em-dash; bound contract (_shared humanizer-contract INDEX.md) is outside skill, read-only per D2 (seed candidate); zero losing occurrences remain
R24 | commit 3f0abd4f8 | files: .claude/skills/write-content/subroutines/prep/extract-unit-specs.md | occurrences: 7 | notes: policy pick; national + ecommerce templates now emit inputs.business.* (brand: -> business:); step-6.5 warning template simplified to inputs.business.usps; sanctioned remaining: inputs.brand.name/usps in subroutines/units/*.md are F3-owned consumers
R32 | commit 28c56f9aa | files: .claude/skills/write-content/kit/contracts.md | occurrences: 1 | notes: dropped "for local pages" qualifier; consistent with cta-vectorization subroutine contract; audit-scope caveat recorded in decisions.md stands (out-of-skill seed)
R35 | commit 276cbe196 | files: .claude/skills/write-content/subroutines/prep/extract-unit-specs.md | occurrences: 2 | notes: policy pick; moved business_data_path from required to optional in frontmatter and Input list; description names the 8 in-scope content types plus legal-page (needed to emit its required business inputs per R50)
R50 | commit e6f5235a0 | files: .claude/skills/write-content/subroutines/prep/extract-unit-specs.md | occurrences: 1 | notes: policy pick; producer now emits inputs.business.name, inputs.business_address, inputs.contact_email, inputs.effective_date for legal-page units at all scopes, satisfying contracts.md:209 and legal-page.md:90-94
R4 | commit 411d3459d | files: .claude/skills/write-content/kit/contracts.md, .claude/skills/write-content/subroutines/prep/init-manifest.md, .claude/skills/write-content/SKILL.md | occurrences: 19 | notes: qualified manifest read (contracts.md:36) and failure-write (:57) as direct-dispatch-only; init-manifest note now states orchestrator syncs statuses from disk; all 16 SKILL.md catalog tails marked direct dispatch only; zero unqualified occurrences remain
R8 | commit b71385422 | files: .claude/skills/write-content/SKILL.md, .claude/skills/write-content/subroutines/units/core-pricing.md | occurrences: 3 | notes: core-pages/pricing.md -> pricing-pages/pricing.md at SKILL.md:243 and core-pricing.md:367,:375; canonical map content-depth-core.ts:94 and extract :617, init-manifest :129, contracts :640 already on winning side; zero losing occurrences remain
R11 | commit 6964353ac | files: .claude/skills/write-content/kit/contracts.md, .claude/skills/write-content/kit/quickref.md, .claude/skills/write-content/kit/templates.md, .claude/skills/write-content/subroutines/seo/blueprint-application.md, plus 11 unit files | occurrences: 16 | notes: policy pick; 'Vector Space & Semantic Embeddings' -> 'Vector Space & Semantic Clustering' everywhere, matching SKILL.md:361 and blueprint :48/:543; zero losing occurrences remain
R23 | commit 12c44aecc | files: .claude/skills/write-content/kit/contracts.md, .claude/skills/write-content/subroutines/prep/extract-unit-specs.md, plus 11 unit files | occurrences: 15 | notes: 'from IA + content research' -> 'from wireframes' at contracts.md:83, extract comments :329/:412/:510, and the 11 unit inputs.sections lines; 'from IA + content research' at contracts.md:17 kept (names prep-phase input files, not sections provenance); zero losing occurrences remain
R1 | commit 335578465 | files: .claude/skills/write-content/subroutines/prep/extract-unit-specs.md | occurrences: 2 | notes: Step 8.1 yaml value and 8.2 comment changed 5 -> 8; parallel_max: 5 kept (different key); zero losing occurrences remain
R24 | commit 9e5ba1553 | files: .claude/skills/write-content/kit/contracts.md, .claude/skills/write-content/subroutines/units/ (10 files: buying-guide, case-study-page, category-page, commerce-functional, comparison-page, core-pricing, industry-page, product-page, resource-page, solution-page) | occurrences: 26 | notes: completion of producer row 3f0abd4f8; all consumer inputs.brand.* paths renamed to inputs.business.* and the two contracts.md schema blocks now declare business: instead of brand: (national + ecommerce); brand_voice keys and prose 'brand' mentions untouched per brief; zero losing occurrences remain

## 2026-10-05 slot B repair

Current head: `e1ba3591263f47abe651ac128bd1629081afa2ed`. F1 / R13 repaired in that commit: 44 unit evidence-table labels plus four shared blueprint-application principle labels now state the chosen full names. The updated R13 row above supersedes its initial incomplete ownership note. No new test or fixture changed.

All five configured checks pass at this head: parity (17/0), contracts (ok), test, test_changed, and selftest (2196/0). Logs with terminal exit statuses: `/tmp/akrogon-1000/write-content-contra-2c7bdf006033/check-repair-B/{parity,contracts,test,test_changed,selftest}.log`. Diff whitespace check passes and all changed paths remain inside the owned skill.

F2 / R3 is handed to A: its accepted deletion decision conflicts with the D8 retention requirement. The `rounds` block is still removed, has no cited absence test, and must be reconciled before completion. Initial claims of complete verification and no removals are superseded. The original report head and command table describe the initial implementation, not this repaired head.

## 2026-10-05 check.fix (A) — F2 / R3 repaired

Review-B finding F2: R3's accepted decision deleted the `rounds:` block, violating the binding retention rule (design round 5 answer 2a, plan D8) — no framework test requires its absence, so unused-looking text must stay.

Reconciliation: the decision was revised under the retention rule, not changed in scope — schema still carries only `config`/`batches` (side A stands), while the emitted `rounds:` example stays as documented, unscheduled-by-schema text with its self-inconsistent allocation corrected (5 batch_ids/round under `parallel_max` 5; 40+10 units under 50 total / `units_per_agent_per_round` 8). `batch-lane.ts` consumes `assignments.batches` only and takes the round number as a CLI argument (:6-8), so the block is reader-free documentation.

- Commit: `23d34b0de` — `R3: retain rounds block as unscheduled-by-schema documentation (F2)` (before: block absent since `cd19a4e32`; after: 11 lines restored with corrected values + unread-by-parser comment). Supersedes `cd19a4e32`'s deletion.
- `implementation/decisions.md` R3 block revised in place (original side recorded struck-through); `row-lines.md` R3 line revised; K11 list above now includes the retained block.
- Proof at repaired head `23d34b0de`: `bun run hooks:parity` exit 0 (17/0), `bun run contracts:verify` exit 0 (`contracts: ok`), `bun run hooks:selftest` exit 0 (2196/0, ~121s). Logs: `/tmp/akrogon-1000/write-content-contra-2c7bdf006033/check-fix-A/{test_changed,selftest}.log`. `git status` clean; no file outside `.claude/skills/write-content/` touched.

## 2026-10-05 check.fix (A) — merge-verify stall disposition

B's merge retry 3 stopped `bun run framework:verify` mid-run inside `step-commit.test.ts` (unreaped git child, SIGTERM, `EXIT=-15`) at rebased head `38501e99d` — an interrupted run, not an assertion failure, with no plausible cause in this leaf's markdown-only diff.

- Base reproduction: `bun run framework:verify` at merge target `5a5000dd1` in a detached worktree ran to completion, `EXIT=0` (core 1738.27s), passing `step-commit.test.ts` without stalling. Log: `/tmp/akrogon-1000/write-content-contra-2c7bdf006033/base-verify.log`.
- Leaf rerun: same command at leaf head `38501e99d` ran to completion, `EXIT=0` (core 1828.90s). Log: `/tmp/akrogon-1000/write-content-contra-2c7bdf006033/leaf-verify-retry.log`.
- Disposition: transient `step-commit.test.ts` stall, identical to B's earlier observation pattern; base is green, leaf is green. Merge check requirement satisfied by the completed leaf-head run.
- Cleanup: removed test-generated `.temp/` and `test-audit-backlink-portfolio/scripts/__pycache__/`; worktree clean.

## 2026-10-05 check.fix (A) — merge selftest red disposition (round 2)

B's resumed merge at rebased head `2813e88ff` (target `35b41a056`) completed `hooks:selftest` with `EXIT=1`: `write-lane-reachability.test.ts` case "spawned Bash hook blocks compact, option-addressed, ..." timed out at 5000.71ms (limit 5000ms). The test spawns real `bun` subprocesses; a 0.7ms-over-limit timeout under machine load is timing-sensitive, not a correctness failure, and the leaf diff (skill markdown) has no plausible cause in a pretool Bash classifier.

- Leaf rerun: `bun run hooks:selftest` at `2813e88ff` → `EXIT=0`, 2206 pass/0 fail, 151.86s. Log: `/tmp/akrogon-1000/write-content-contra-2c7bdf006033/check-fix-A2/selftest-leaf-rerun.log`.
- Base comparison: same command at merge base `35b41a056` in a detached worktree → `EXIT=0`, 2206 pass/0 fail, 112.11s. Log: `/tmp/akrogon-1000/write-content-contra-2c7bdf006033/check-fix-A2/selftest-base.log`.
- Disposition: the failed check does not reproduce — green on leaf and base. Merge may resume.
