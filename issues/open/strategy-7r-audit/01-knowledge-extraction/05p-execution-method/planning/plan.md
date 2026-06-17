# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `01-knowledge-extraction`
Issue root: `issues/open/strategy-7r-audit/01-knowledge-extraction/05p-execution-method/`

## User Intent Snapshot

Extract the R1–R7 per-stage execution method from the per-stage guides AND skill method bodies/kits.

- **Requested change:** Capture the method for each R1–R7 stage (reach/technical-SEO audit, message architecture & IA, brand-voice/narrative, resonance identity, nurturing+CRM, PR/category + backlink audit) including scope-selected variants and the cross-doctrine web-copy obligation, engine-stripped.
- **Outcome sought:** Every R1–R7 stage has a reproducible method, its scope variants described, the R1 technical-audit checks + severity classification and the R2 IA-structure method captured, and the write-content → seo-conversion-blueprint + humanizer-seo-reconciliation obligation preserved with correct library names.
- **Why this matters now:** This is the execution doctrine the 7R-audit blueprint's R1–R7 phases (08s) and skills (09s) will run; it is embedded in skill libraries and SKILL.md bodies bound to scopes and handoffs.
- **Constraints and exclusions:** No handoff scope routing, no skill frontmatter, no deliverable-path wiring; the canon humanizer-contract is target-owned (excluded — cross-reference only).
- **Decision trigger:** Complete when every R1–R7 stage method (incl. scope variants and the copy obligation) is reproducible engine-free.

## Observed Symptom

Per-stage execution method is embedded in skill libraries and SKILL.md bodies bound to scopes and handoffs. Some governance (e.g. write-content's compose-under-seo-conversion-blueprint + humanizer-seo-reconciliation obligation) lives only in the skill body, and the R1 technical-audit checks and R2 IA-structure method sit in sibling guides a naive extractor would miss.

Source evidence (at `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`):
- R1: `.claude/skills/test-audit-technical-seo/libraries/` (reach-audit-guide + technical-SEO check guides + severity-classification).
- R2: `.claude/skills/arch-create-ia/libraries/` (message-architecture + IA structural guides).
- R3/R4 copy: `.claude/skills/write-content/libraries/` (brand-voice-guide, seo-conversion-blueprint, humanizer-seo-reconciliation).
- R4 identity, R5/R6 nurture+CRM, R7 PR + backlink: the corresponding per-stage guides + SKILL.md bodies (`arch-crm-model`, `write-nurturing-flows`, `write-pr-backlink-plan`, the R7 backlink SKILL body's guide knowledge only).

## Expected Behavior

A portable execution-method doc gives the method for each R1–R7 stage including the scope-selected variants (relationship/reliance, relatability/resonance), the R1 technical-audit discipline, the R2 IA-structure method, and the cross-doctrine copy obligation (seo-conversion-blueprint + humanizer-seo-reconciliation).

## Scope Of The Leaf

R1–R7 execution method, knowledge only, mined from per-stage guides + SKILL.md bodies + kits.

Named-surface inventory:
- **R1 reach-audit:** the channel-map / keyword-universe / segments layer (reach-audit-guide) PLUS the technical-SEO audit checks and severity classification (crawling-indexation, international-seo/hreflang, mobile-indexing, on-page-elements, schema-structured-data, security-technical, site-architecture, severity-classification).
- **R2 message-architecture:** the positioning statement with its mandatory "deliberately NOT" trade-off line + the VOC-traced message map, PLUS the IA structural method (scope detection LOCAL/NATIONAL/ECOMMERCE → PLB/SAB and B2B/B2C/D2C, pillar-spoke content-hub, pageType classification, URL-depth rules, geo-hierarchy).
- **R3 brand-voice/narrative:** incl. the rule that R3/R4 web copy composes under `seo-conversion-blueprint` (12 principles) reconciled with the humanizer via `humanizer-seo-reconciliation` carve-outs (the canon humanizer-contract itself is target-owned, excluded).
- **R4 identity-system** — sourced from `design-create-design-system/libraries/identity-system-guide.md` (the Worldview Seed + Identity structures), not only the write-content libraries.
- **R5/R6 nurturing-flows + crm-model** (by scope).
- **R7 pr-category + backlink-audit** guides — engine-stripped; mine the R7 backlink SKILL body for its guide knowledge only (the rest is Ahrefs pipeline machinery).
- **Report-build synthesis method (reality-stage fan-in)** — from `dev-build-report/` (SKILL.md + libraries/report-build-guide.md): the 7R×channel prescription logic, the voc-distillation-as-spine rule, and the synthesis honesty law (execution method; the report's *structure/craft* stays owned by 06p — see Doc/Code Tensions).
- Plus any interpretive norms that live only in the SKILL.md bodies.
- Output home: `.claude/skills/_shared/libraries/` (e.g. `r1-r7-execution-method.md`), engine-free.

## Non-Goals

- Handoff scope routing, skill frontmatter, deliverable-path wiring.
- The canon `humanizer-contract/` (target already owns it) — cross-reference only.
- The R7 Ahrefs backlink pipeline machinery (keep only the guide's audit knowledge).
- The substrate (02p), journey canon (03p), R0 intel (04p), and craft libraries (06p) — cross-reference only.
- Building the R1–R7 blueprint phases (08s) or skills (09s).

## Deliverables

- Engine-free R1–R7 execution-method doc landed under `.claude/skills/_shared/libraries/`, keyed by the R it serves, with scope variants and body-level norms preserved.

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (§"Scope" item 5; the 05p breakdown entry; the write-content copy-obligation Doc/Code Tension).
- Operator-locked decisions: knowledge → `_shared/libraries/`; drop scope-routing wiring; correct library names for the copy obligation.

## Findings

- Two under-extraction traps: (a) the R1 technical-audit checks + severity classification and the R2 IA-structure method sit in sibling guides; (b) the write-content compose-under-seo-conversion-blueprint + humanizer-seo-reconciliation obligation lives only in the skill body.
- Library-name correction: web copy composes under `seo-conversion-blueprint.md` (12-principle web manual) + canon humanizer-contract, reconciled by `humanizer-seo-reconciliation.md`. `seo-conversion-manual.md` is the *report-copy* variant owned by 06p, NOT the web obligation.
- The canon humanizer-contract is target-owned (this repo carries `humanizer-contract/`); reference it, do not extract it.

## Recommended Direction

Capture each stage's method, scope variants, and body-level norms as knowledge keyed to the R it serves, dropping engine scope-routing; mine the R7 backlink SKILL body for nothing but its guide's knowledge. Name `seo-conversion-blueprint` + the `humanizer-seo-reconciliation` carve-outs for web copy; cross-reference the target-owned canon humanizer-contract.

## Decision Framing

- **One execution doc vs per-R docs:** Recommended: one `r1-r7-execution-method.md` keyed by R, with sub-sections; revisit at 07s.
- **R1 audit overlap with target's `test-audit-technical-seo`:** the target already owns a technical-SEO audit skill; the extracted R1 method is the 7R *reach* doctrine layer (channel-map/keyword-universe/segments) plus the audit checks as method-knowledge. Flag for 09s to decide reuse-vs-author. Recommended: capture the doctrine; let 09s reuse the existing audit skill where it fits.
- Inherited operator-locked decisions: canon humanizer-contract excluded (target-owned); `seo-conversion-manual` is 06p's report obligation.

## Detailed Checklist

### Workstream A — R1 reach + technical-SEO
- [ ] Reach-audit channel-map / keyword-universe / segments layer.
- [ ] Technical-SEO audit checks (crawling-indexation, international/hreflang, mobile-indexing, on-page-elements, schema-structured-data, security-technical, site-architecture) + severity classification.
- [ ] Reach-audit output discipline: every finding cites evidence (estimates labeled; no false precision); rank findings by severity × effort; run deterministic checks (indexability, metadata) before judgment calls (content gap) [reach-audit-guide.md]. (sweep G1)
- [ ] Finding-ID + status conventions: category-prefixed IDs (CRAWL-/ARCH-/SCHEMA-/SEC-/MOB-/ONPAGE-/I18N-NNN); per-dimension status rules (fail = any Critical/High, or 5+ Medium); Executive Summary table (dimension × severity-count × verdict) [severity-classification.md]. (sweep G2)

### Workstream B — R2 message architecture + IA
- [ ] Positioning statement with the mandatory "deliberately NOT" trade-off line + the VOC-traced message map.
- [ ] IA structural method: scope detection LOCAL/NATIONAL/ECOMMERCE → PLB/SAB + B2B/B2C/D2C; pillar-spoke content-hub; pageType classification; URL-depth rules; geo-hierarchy.
- [ ] pageType classification system: the CUSTOM / SECONDARY / named-template-type taxonomy + per-page assignment rules (Homepage = CUSTOM, dynamic routes = named type, legal = SECONDARY) + the template-type registry output (chrome requirements, content-area description) [arch-create-ia SKILL.md Step 3.5 + quickref]. (sweep G3, must-fold)
- [ ] Keyword-format rules per scope/page type (Local PLB `[service] [city]`; Local SAB targets PARENT GEO/county, not city; National solution format; E-commerce buying-guide format) + the priority gotchas (SAB county-not-city; PLB Locations-before-Services nav; National content-hub; E-commerce category hierarchy) [arch-create-ia quickref]. (sweep G4, must-fold)
- [ ] IA quality bar: Good-IA criteria (value-prop pages first in nav; every page has a target keyword + template type; internal linking with cross-links + breadcrumbs; no orphans) vs Bad-IA anti-patterns (cannibalization, flat structure, missing key-offering pages) [arch-create-ia quickref]. (sweep G5)

### Workstream C — R3/R4 voice + identity + copy obligation
- [ ] R3 brand-voice/narrative method.
- [ ] R3/R4 artifact shapes + scope-selection: R3 (scope relatability) → `relatability-content.md` (Narrative beat arc / Tone-of-Voice = 3–5 attributes, each with a do/don't example pair / Content Pillars = audience-question + why + angles); R4 (scope resonance) → `manifesto.md` (150–400-word manifesto + 3–6 belief bullets) [write-content/brand-voice-guide.md]. (sweep G6, must-fold)
- [ ] R3/R4 cross-scope writing discipline: customer vocabulary from the VOC lexicon (recognition over translation); one idea per section; show with evidence not adjectives; read `handoff.scope` and produce ONLY that scope's artifact [brand-voice-guide.md §Discipline]. (sweep G7)
- [ ] R3/R4 web-copy obligation: compose under `seo-conversion-blueprint` (12 principles) reconciled via `humanizer-seo-reconciliation` carve-outs; cross-reference the target-owned canon humanizer-contract (excluded from extraction).
    - [ ] Enumerate the 12 seo-conversion-blueprint principles by name (Context Injection, Vector Space, SPO Integrity, Trojan Horse, Entity Anchoring, Russian Doll Logic, Information Gain, Citation Nugget, Double Duty, Conversion Pattern Integration, Technical Hygiene, Paragraph Structure) + the evidence-table requirement (one row per principle per page) + the paragraph-structure-priority rule [write-content SKILL.md Step 4a + quickref]. (sweep G16)
    - [ ] Capture the 5 humanizer-seo-reconciliation carve-out conflict types + their resolutions + the meta-rule (SEO wins where a keyword-required anchor phrase contains a humanizer-flagged token; humanizer wins everywhere else) [humanizer-seo-reconciliation.md]. (sweep G17)
- [ ] R4 resonance identity-system method: the Worldview Seed (Enemy / Belief / Shift / Role / one-line worldview) + the Identity (Verbal / Visual direction / Distinctive assets / Consistency rules, each visual token tied to a manifesto belief) [design-create-design-system/libraries/identity-system-guide.md]. (sweep G8, must-fold — adds the previously-unlisted R4 identity source)

### Workstream D — R5/R6/R7
- [ ] R5/R6 nurturing-flows + crm-model methods (by scope).
- [ ] R5 nurturing-flow per-stage schema: trigger / goal / cadence / channels / message arc (in brand voice, expressing the worldview) / exit; discipline = tie cadence to a stage goal, not a sending habit; every touch expresses the worldview; customer language, one idea per touch [nurturing-flows-guide.md]. (sweep G9, must-fold)
- [ ] R5 Consistency Playbook (the always-on layer pairing with the per-stage flows): cadence rules / voice anchors / content-pillar rotation / do-don't [nurturing-flows-guide.md]. (sweep G10, must-fold)
- [ ] R5 CRM model schema (Segments / Lifecycle stages with entry-exit signals / Data model per stage / Touchpoint map — which flow + channel fires per stage / Health metrics per stage) AND R6 reliance-system schema (Habit Loops as cue→routine→reward / Ecosystem Plan — how offerings, content, touchpoints interlock / Default Positioning with proof) [arch-crm-model/crm-model-guide.md]. (sweep G11, must-fold)
- [ ] R5/R6 behavioral-grounding discipline: trace lifecycle stages + habit loops to real audience behavior from VOC; default-positioning must carry proof, not assertion [arch-crm-model SKILL.md + guide §Discipline]. (sweep G12)
- [ ] R7 pr-category + backlink-audit method (guide knowledge only; exclude Ahrefs pipeline machinery).
- [ ] R7 dual-artifact schema: (a) reality-plan — Category Definition (name / rules / authorship claim grounded in default-positioning), Thought Leadership (POV from worldview-seed / pillar pieces / spokesperson + platforms), PR Plan (target publications / worldview-driven angles / proof assets / backlink targets / outreach sequence); (b) backlink-portfolio-audit — Portfolio Snapshot (referring-domain DR distribution + velocity), Quality Breakdown by tier (authoritative-editorial / relevant-niche / low-value-risky), Gap vs Category Claim, Findings & Remediation [pr-category-guide.md + backlink-audit-guide.md]. (sweep G13, must-fold)
- [ ] R7 category-claim discipline: the claim must be earnable + tied to default-positioning proof (not grandiose); PR angles come from the worldview-seed, not product features [pr-category-guide.md §Discipline]. (sweep G14)
- [ ] Capture scope variants (relationship/reliance, relatability/resonance) as described knowledge.

### Workstream F — Report-build synthesis method (reality-stage fan-in)
- [ ] The report's epistemic spine: the 16 voc-distillation inputs (geography, culture, psychology, JTBD, brand-job, tone, brand+audience OCEAN, archetype, category codes, whitespace, awareness, demand, channel-presence, trust-ledger, values) are the center of gravity; audits are supporting evidence only [dev-build-report/report-build-guide.md]. (sweep G15, must-fold)
- [ ] The 7R×channel prescription method: for each R, state finding-from-VOC → what the brand must DO → which digital-marketing channel executes it [report-build-guide.md]. (sweep G15, must-fold)
- [ ] The synthesis honesty law (measured numbers as score·range·n; unmeasured positioning tagged directional/analyst; never fabricate) and the synthesis priority rule (SEO/technical is ONE slice in the R1/R7 rows, never the center) [report-build-guide.md]. (sweep G15, must-fold)
- [ ] Ownership seam: 05p captures the synthesis *method/logic* above; the report's *structure/craft* (synthesis map, 17-section spine, services catalog, language/headline/`.foryou`, branding) stays owned by 06p — coordinate at 07s. (see Doc/Code Tensions)

### Workstream E — Verification (preservation)
- [ ] Every R1–R7 stage has a reproducible method.
- [ ] The copy obligation preserved with the CORRECT library names (`seo-conversion-blueprint` + `humanizer-seo-reconciliation`).
- [ ] No handoff scope routing, skill frontmatter, or deliverable-path wiring present.

## Acceptance Criteria

- Every R1–R7 stage has a reproducible method, its scope variants described, the R1 technical-audit checks + severity classification and the R2 IA-structure method captured, and the write-content → seo-conversion-blueprint + humanizer-seo-reconciliation obligation preserved with the correct library names.
- Each stage's named artifact schema is captured (R3 relatability-content; R4 manifesto + Worldview-Seed/Identity; R5 nurturing-flow per-stage schema + Consistency Playbook + CRM model; R6 reliance-system; R7 reality-plan + backlink-portfolio-audit) and the report-build synthesis method (7R×channel prescription + voc-spine + honesty law) is reproducible.
- No handoff scope routing, skill frontmatter, or deliverable-path wiring in the output.

## Constraints And Exclusions

- No handoff scope routing, no skill frontmatter, no deliverable-path wiring.
- The canon humanizer-contract is target-owned — cross-reference only, do not extract.
- Mine the R7 backlink SKILL body for its guide knowledge only; exclude the Ahrefs pipeline machinery.
- Source is `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`; seed anchors are source-relative.

## Done Means

The R1–R7 execution method (incl. R1 technical-audit, R2 IA-structure, the web-copy obligation, and scope variants) exists engine-free under `_shared/libraries/`, machinery stripped, ready for the 07s coherence pass.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/test-audit-technical-seo/libraries/` (reach-audit + technical-SEO checks + severity-classification — R1)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/arch-create-ia/libraries/` (message-architecture + IA structural guides — R2)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/write-content/libraries/` (brand-voice-guide, seo-conversion-blueprint, humanizer-seo-reconciliation — R3/R4)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/arch-crm-model/`, `.../write-nurturing-flows/`, `.../write-pr-backlink-plan/`, and the R7 backlink SKILL body (guide knowledge only)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/design-create-design-system/libraries/identity-system-guide.md` (R4 Worldview Seed + Identity — previously-unlisted R4 source surfaced by the sweep)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/test-audit-backlink-portfolio/libraries/backlink-audit-guide.md` (R7 backlink-portfolio-audit schema)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/` (SKILL.md + libraries/report-build-guide.md — 7R×channel prescription synthesis method; report structure/craft owned by 06p)
- `.claude/skills/_shared/libraries/humanizer-contract/` (target-owned canon; cross-reference)
- `.claude/skills/_shared/libraries/` (target landing home)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **write-content copy obligation — library name:** the seed originally said R3/R4 copy "obeys seo-conversion-manual." The live skill composes web copy under `seo-conversion-blueprint.md` + canon humanizer-contract, reconciled by `humanizer-seo-reconciliation.md`. Resolved: 05p names `seo-conversion-blueprint` + the `humanizer-seo-reconciliation` carve-outs; `seo-conversion-manual` stays 06p's report-copy obligation.
- **SKILL.md duality:** R1 audit checks, R2 IA-structure, and the copy obligation live in sibling guides / skill bodies. Resolved: sources explicitly include those guides + bodies, engine-stripped.
- **Source-relative anchors:** seed anchors resolve under the source repo, not this target.
- **05p/06p report-build seam:** `dev-build-report` carries both the reality-stage *synthesis method* (7R×channel prescription, voc-spine, honesty law — 05p) and the report *structure/craft* (synthesis map, 17-section spine, services catalog, language/headline/`.foryou`, branding — 06p). Resolved: 05p owns the synthesis logic, 06p owns the document structure/craft; 07s de-dupes the boundary so files stay disjoint.
- **R4 identity source:** the R4 Worldview Seed + Identity method lives in `design-create-design-system/libraries/identity-system-guide.md`, which the original source list omitted. Resolved: added to Scope + Grounding Anchors (sweep G8).

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill re-scoped the series to extract+integrate+full-machinery; this leaf is the R1–R7 execution-method core, retargeted to `_shared/libraries/`.
- Plan-completeness sweep (5-agent, against the 7r-extract source) found this leaf substantially incomplete at the artifact-schema level and folded nine must-fold items: G3 pageType taxonomy, G4 keyword-format rules, G6 R3/R4 artifact shapes, G8 R4 Worldview-Seed/Identity (added `design-create-design-system` as a new source), G9 nurturing-flow per-stage schema, G10 Consistency Playbook, G11 CRM model + reliance-system schemas, G13 R7 dual-artifact (reality-plan + backlink-portfolio-audit), G15 the entire `dev-build-report` synthesis method (added as new Workstream F). Plus eight nice-to-haves: G1 reach-audit output discipline, G2 finding-ID/status conventions, G5 IA quality bar, G7 R3/R4 writing discipline, G12 R5/R6 behavioral grounding, G14 R7 category-claim discipline, G16 the 12 named SEO principles, G17 humanizer-SEO carve-outs.
