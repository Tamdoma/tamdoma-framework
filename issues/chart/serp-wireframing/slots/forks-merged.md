# Merged notes: serp-wireframing four forks (2026-11-15)

Sources: slots/forks-A.md, forks-B.md, forks-C.md, forks-D.md. Tags name the slots whose own notes state the point. D carries extra weight per operator.

## wireframe-unit

Q1 Unit
- Two layers: per-template ordered list (public `wireframes/<stem>.md`) from pooled reads, per-page brief keyed by section id (A,B,C,D). Own stem for homepage and CUSTOM pages with `serp` (A,B,C,D).
- Per-page variation is content only; a brief never adds a section (A,C,D). B: explicit per-page conditional membership carried to rendered output. Cost (A,D): an outlier page gets the pooled shape; D: count script prints each page's fit and the model may use the existing split-stem rows.
- A page with no read has no page brief and reads the stem brief: covers CAPTCHA skip, no-query fixed layouts, accepted thin read (D).
- A lock never creates its own section; it is a topic hosted by a stem section, so every office's GBP landing page shares one stem (D).
- Rejected per page (A,B,C,D: compositions per template, `design-create-compositions/subroutines/prep/page-planner.md`), pooled only (A,B,C,D).

Q2 Fields
- Public markdown untouched: the hook regex needs the whole numbered line to be a kebab id (`validate-section-contract.ts` `KEBAB_CASE_PATTERN`, copied in `verify-section-traceability.ts` `sectionIdsFromMarkdown`) (A,B,C,D).
- Home: separate brief YAML (A,B,D) vs inside the sidecar area (C). D: `wireframes/briefs/<stem>.yaml` plus `wireframes/briefs/<stem>/<route-key>.yaml`, same schema; sidecar stays internal traceability.
- Kept: section id, `heading_directive`, `resolution_brief` with first-sentence answer (A,B,C,D); D adds `must_include[]` each citing a digest reference; UI as kinds from a closed vocabulary, no counts (A,B,C,D), D: stem level only, vocabulary in pattern libraries; page-level `banned_topics` with reason and counts (A,B,C,D).
- Depth: script median range (A); optional range as guidance (B); coarse `depth_hint` (C); script `word_ceiling` only, no minimum, feeding the producer-less unit-spec slot (D). Evidence: Mueller "We don't use word count for ranking" (D, seroundtable); Google helpful content "(No, we don't.)" (C).
- Dropped: media counts (A,B,C,D; P-W1).

## evidence

Q1 Pages parsed
- Reuse IA's competitor marks, one classification (A,B,C,D). Interface: per read and position a machine-readable mark (D: `real_competitor`; C: `kind`), shape still "Open for the plan" in ia-skill-revamp, so the wireframe evidence leaf is blocked-by it (A,C,D).
- Parse list: all 1-20 (A); eligible 1-20 with model separating comparable pages (B); competitor-kind 1-10 and 11-20 plus forums for triggers only (C); marked competitors 1-20 capped in settings, deduped by fingerprint reuse, triggers from VoC research (`write-research-voc` already gathers forums, Q&A and PAA) and rare winner topics (D).
- Denominator counts usable parses, not positions; the integration calls a task `answered` on status 20000 without checking content (`integrations/dataforseo/shared.ts`), so the digest script decides `usable` (C,D; P28 Cloudflare page).

Q2 Digest
- Script digest: position, mark, ordered headings, words per heading, short excerpt, `table_content` flag (A,B,C,D); D adds text flags (question heading, step heading, price pattern). Model reads digests only (S10).
- UI kinds from what the section must resolve; table/steps/FAQ rules in one library (A,C,D). Image slots belong to design (`design-bootstrap-image-slots`, `_shared/scripts/image-slot-assignment.ts`) (D).
- Rejected `instant_pages`, `raw_html`, extending the browser reader (A,B,C,D).
- Pitfalls: competitor sentences copied into briefs, removed by capped excerpts and a script check for long excerpt matches in briefs (D); digest overflow, removed by caps and `batch-lane.ts fit` (D); late headings lost to caps, tested on a long recorded page (B).

Q3 Punish test
- Settings in the wireframe skill, not the keyword settings file (A,B,C,D). D: `arch-create-wireframe/data/wireframe-defaults.json`, value plus source per key (pattern `test-audit-technical-seo/data/cwv-thresholds.yaml`, `write-satellite-publish-cadence/data/cadence-defaults.json`).
- Model maps headings to topics; script counts (A,B,C,D). D: rank hidden from the model during mapping. C: aliases from `facts/services.yaml` feed matching.
- Defaults: winners top 5, punished = 0 winners and ≥3 page-2 (A,C); ≥5 usable each side, 0 winners in 1-10, ≥60% of page 2 (B); winners 1-10, ≤1 winner, ≥3 page-2 and ≥ half of usable page-2, fewer than 4 usable on either side = `inconclusive`, lock stays (D). C: page-2 floor of 5. Insufficient evidence keeps the lock (B,C,D).
- Drop record: `omission_waivers` entry with a lock tier and the counts (A,B,C,D); D: `source_tier: lock`, gate recomputes and gains `UNADDRESSED_LOCK`. Banned topics use the same counts plus `not_offered` from client facts (D).

Q4 SERP features: left out (A,B,C,D); FAQ rich results gone 2026-05 (C Google FAQPage doc; D SEJ); question evidence from winner question headings and VoC (C,D).

## stops-locks-trust

Q1 Stopped page
- Manifest unit status `stopped`, merge refuses, phase halts listing pages, operator fixes through `targeted` (A,B,C).
- Existing mechanism instead (D): `.claude/workflow/orchestrator/parallel.md` makes every parallelizable phase prep/run/finalize; `advance-phase.ts --manifest` refuses until every unit has a complete outcome or accepted residue; the run returns `PARTIAL` with a `THIN_READ` finding; `orchestrator/residue-triage.md` operator answers `fix` (IA `targeted` new query, competition `targeted` read, wireframe `targeted` unit) or `good enough` (page uses the stem brief; the acceptance is the waiver). Blueprints split wireframing into three phases. Proof: a never-dispatched unit closing with accepted residue, on the batch-lane trace fixture (D).
- `checkpoint` stays false (A,B,C,D). Thin = fewer usable winners than a named default (A,C,D).

Q2 Lock anchor
- Section id is the anchor, rendered as the element id (B,C,D). A: writer heading slug resolved after writing; rejected by B,C,D (heading wording is free, edits change it).
- Facts: `check-candidate-bindings.js` resolves fragments to writer heading slugs, single-page mockup ids, and template members' component-library inner ids (wrapper id excluded) (A check, D E4). No kit template renders a section id as an element id (D, low confidence for generated components).
- D shape: brief records each lock `{key, section_id}` or dropped; shared reader answers lock key to fragment; write-content prep uses it for `internal_links`; dev renders each section root `id` = section id; `check-candidate-bindings.js` adds section ids as a fragment source; reserved-id list against collisions. Proof: build the composition-spine fixture and grep output (C,D).

Q3 Homepage and H1
- Homepage wireframed when the plan gives `serp` (A,B,C,D). D, B: always a `home` stem, fixed list (moved from `write-content/subroutines/units/core-homepage.md` to the pattern library) when no `serp`.
- SEO planning owns exact H1 beside the title in `meta-mapping.md` (A,B,C,D); D: carried by `parseMetaMapping`, checked by test-verify exact match. Wireframing hero directive: yes (B,C), none (D).
- Changes: `write-content/kit/contracts.md` Hero H1 canonical sources, `test-verify/scripts/check-writing-pages.ts` homepage exemption (C,D).

Q4 Trust
- One optional create-only `facts/trust.yaml` (licences, insurance, guarantees, pricing stance, disclosures) in the same lane and checker (A,B,C,D).
- Old-website claims: count only after operator confirmation (A,B,C,D); C `verified` flag; D only confirmed facts stored, candidates shown at info-gathering.
- Required disclosures placed whatever competitors do (A,B,C,D); C: a named disclosure without text stops the page.
- Gaps: listed by wireframing (A,C,D); D as `TRUST_FACT_GAP` residue recommended harmless; B: at IA stop or later.
- Layouts key on pageType/TYPE; `trust_credentials_page`, `footer_support_hub` leave the role enum (A,B,C,D).

## readers-seo

Q1 Readers
- One shared reader: script in the wireframe skill (A,C), shared library `_shared/libraries/wireframe/` plus thin CLI, precedent `_shared/libraries/landing-census` + `_shared/scripts/read-landing-census.ts` (D), only where several deterministic readers need it (B).
- Must change (union): write-content prep Step 2.6 (and 5b, homepage unit), `check-writing-pages.ts`, write-review-copy review criteria (D), compositions `page-planner` and `check-candidate-bindings.js`, dev section id, test-audit-deliverable architecture rules (stale "Section Contracts" demand, D E16), `skill-dependencies.yaml`, three blueprints, IA Page Summary / per-page sections / Page Details and `business-type` move (A,B,C,D). Check only: hook, design-create-components, dev extract and assemble, `check-review-edit.ts`, landing and satellite skills (C,D).
- Pitfall: reader bypasses the shared reader, removed by a grep criterion (D); fixture runs per reader (B,C).

Q2 SEO planning
- Reads page plan and wireframes; title, H1, meta per page; schema tied to existing sections and facts; no FAQPage for display; never writes sections or slugs (A,B,C,D).
- Media SEO: yes (A,B,C), no: slots are design's and come later (D). Link map: none, IA owns links and `content-cluster-map.md` has no reader (A,D); yes (B,C).

Q3 Removals and leaves
- Removals: W15 list, `WebSearch` tool and research caps, `ia_gap` and `ia_extraction` (A,B,C,D). D tiers: `consensus`, `rare`, `lock`, `client_fact`, `default`.
- Leaves: 6 (A, D), 4 (C), 2 (B). D: trust-facts-record; wireframe-evidence (scripts, no model); wireframe-contract-readers (brief schema, shared reader, readers moved, parallel to evidence); wireframe-skill-revamp (blocked-by evidence and readers, owns spine stage); seo-planning-narrow (blocked-by readers); serp-wireframe-e2e. B: producer and readers must land together to avoid incompatible states.

## Open questions raised

- Per-run parse cap and report wording at the cap (C,D).
- Which record says a service is not offered (D Q-D1).
- Stem list frozen once writing starts (D Q-D2); operator-started rerun delta approval (C).
- IA checkpoint screen showing reads with few marked competitors (D Q-D3).
- Paid retry with browser rendering for blocked winners (D Q-D5).
- E-commerce blueprint body order (D Q-D6, Explore F7).
- Recorded-run count and DataForSEO bound for these leaves (A,B,C).
- `.env.example` DataForSEO entry: already present (A check: `.env.example` `# --- DataForSEO ---`).
