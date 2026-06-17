# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `01-knowledge-extraction`
Issue root: `issues/open/strategy-7r-audit/01-knowledge-extraction/06p-craft-principles/`

## User Intent Snapshot

Extract the copy/report craft doctrine (incl. the report synthesis & services doctrine), the four 7R-dependent craft docs this target lacks, and the per-domain principles.

- **Requested change:** Consolidate the craft libraries, the report-build method knowledge, and the six methodology principles into engine-free doctrine, AND lift the four craft docs the target does not own (`conversion-copy`, `seo-conversion-manual`, `report-structure`, `usability-readability`).
- **Outcome sought:** The craft rules, synthesis map, 17-section spine + trust-placement table + `.foryou` footer, services doctrine, report-language rule, headline formula, and the six per-domain principles are readable and applicable without the injection engine or the report-QA script.
- **Why this matters now:** These craft rules + principles govern the 7R deliverables' copy and the report's shape; the deliverables depend on craft this target lacks (the four docs), and the report-build guide mixes genuine method with build machinery.
- **Constraints and exclusions:** Exclude the report-QA script + office-extract/pricing-extraction code; exclude the canon `copywriting/joanna-wiebe-methodology.md` (target-owned); exclude `principles-meta`, `principles-cast`, `principles-improve` and `meta-*` authoring knowledge; no Tamdoma brand visual shell.
- **Decision trigger:** Complete when the craft doctrine + four craft docs + six principles are captured engine-free.

## Observed Symptom

Craft rules and domain principles are delivered only by hook injection; the report-build guide mixes genuine synthesis/services/structure method with build machinery, risking over-stripping. The four 7R-dependent craft docs (`conversion-copy`, `seo-conversion-manual`, `report-structure`, `usability-readability`) the deliverables depend on are NOT owned by this target (verified).

Source evidence (at `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`):
- `.claude/skills/_shared/libraries/conversion-copy.md`, `seo-conversion-manual.md`, `report-structure.md`, `usability-readability.md`.
- `.claude/skills/dev-build-report/SKILL.md` + `libraries/report-build-guide.md` (synthesis map, services catalog, language/headline/brand rules — mixed with the report-QA script + extraction code).
- `.claude/skills/_principles/principles-{arch,design,dev,intel,test,write}.md`.

## Expected Behavior

A portable craft-and-principles set states the copy/report craft rules, the deliverable→section synthesis map, the 17-section report spine + trust-placement table + `.foryou` footer, the services doctrine, the report-language and headline rules, and the six per-domain principles.

## Scope Of The Leaf

Craft doctrine + four craft docs + six principles, knowledge only. Output home: `.claude/skills/_shared/libraries/` (the four craft docs land as proper `_shared/libraries` files this target currently lacks; the report-build method + principles land alongside).

Named-surface inventory:
- **conversion-copy** — the in-scope 7R digest of the Joanna-Wiebe/Copyhackers method (the underlying canon `copywriting/joanna-wiebe-methodology.md` is target-owned, excluded).
- **seo-conversion-manual** — the report-copy variant.
- **report-structure** and **usability-readability** — universal usability/readability hard limits + report structure.
- **report-build method knowledge:** the deliverable→section synthesis map; the 17-section report spine/sequence (PAS arc, ordered old→limbic→new) + the trust-signal-placement-at-hesitation-points table; the `.foryou` plain-language-footer doctrine (every narrative section ends with a label + 2–4 everyday sentences + a bold action line, in report_language, adding explanation but changing no data); the services-catalog doctrine (four funnel stages Discover/Capture/Convert/Trust-return, named service lines, no-organic-SMM rule, gap→offer derivation); the report-language rule (copy in report_language; VOC quotes stay in source tongue); the 17-section headline formula (tension/benefit/claim, ~6–12 words, never a bare category label); and the "7R Tamdoma Framework" method-branding requirement.
- **Per-domain principles:** arch, design, dev, intel, test, write.

## Non-Goals

- The report-QA script and any office-extract / pricing-extraction code.
- The canon `copywriting/joanna-wiebe-methodology.md` (target-owned).
- `principles-meta`, `principles-cast`, `principles-improve`, and `meta-*` authoring knowledge (non-journey/machinery).
- The Tamdoma brand visual shell.
- The craft libs the target already owns (humanizer-*, digital-pr-angles, motion-vocabulary, impeccable-design-contract, html-artifact-fidelity, markdown-leak-walker, meta-slice) — excluded by the target-ownership rule.
- Building any skill/blueprint that uses these — phase 03.

## Deliverables

- The four 7R-dependent craft docs landed as `.claude/skills/_shared/libraries/{conversion-copy,seo-conversion-manual,report-structure,usability-readability}.md`, engine-free.
- The report-build method knowledge (synthesis map, 17-section spine, trust-placement table, `.foryou` footer, services doctrine, report-language rule, headline formula, "7R Tamdoma Framework" branding) landed under `_shared/libraries/`.
- The six per-domain principles landed under `_shared/libraries/` (or a `principles/` subfolder), engine-free.

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (§"Scope" item 6; §"Constraints" canon-craft boundary; the report-build-guide and canon-craft Doc/Code Tensions).
- Operator-locked decisions: knowledge → `_shared/libraries/`; the four craft docs land here (target lacks them); exclude target-owned canon + the report-QA script.

## Findings

- The governing membership rule is **target-ownership + journey-dependency**, NOT canon-origin: extract craft the 7R deliverables depend on AND the target lacks (the four docs); exclude craft the target already owns and all machinery. Confirmed by inspection that this target's `_shared/libraries/` carries the canon libs but NOT the four.
- The report-build-guide is the over-stripping risk: it mixes genuine method (synthesis map, services catalog, language/headline/brand rules) with build machinery (report-QA script, office-extract/pricing-extraction). The leaf is worded so it cannot lift the machinery.
- The "7R Tamdoma Framework" method-branding requirement is a method rule (how reports name the framework), not brand visual shell — keep it.

## Recommended Direction

Consolidate the craft libraries, the report-build method knowledge, and the six methodology principles into engine-free doctrine; land the four craft docs as proper `_shared/libraries` files. Preserve the synthesis/structure/services/language/headline/`.foryou` rules as method, not machinery. Exclude the report-QA script, office-extract/pricing-extraction code, the target-owned canon copywriting doc, and the non-journey principles/meta knowledge.

## Decision Framing

- **Four craft docs as separate libs vs folded into a craft doc:** Recommended: keep them as four separate `_shared/libraries/*.md` files (matches source + target granular convention). Settled.
- **Principles home:** `_shared/libraries/principles/` subfolder vs flat. Recommended: a `principles/` grouping; revisit at 07s.
- **Report-build method home:** one `report-build-method.md` (synthesis/services/structure/language/headline). Recommended; revisit at 07s.
- Inherited operator-locked decisions: target-ownership + journey-dependency decides membership; report-QA script + extraction code excluded.

## Detailed Checklist

### Workstream A — Four craft docs (target lacks)
- [ ] Land `conversion-copy.md` — in-scope 7R digest of the Copyhackers method (exclude the canon `copywriting/joanna-wiebe-methodology.md`).
    - [ ] Capture the awareness-stage → report-depth calibration rule (Pain/Solution-aware → Long, educate + agitate before resolving; Product/Most-aware → Short, lead with recommendation + proof) [conversion-copy.md §Awareness → report depth]. (sweep G4, must-fold)
- [ ] Land `seo-conversion-manual.md` — report-copy variant.
    - [ ] Capture the 7-point paragraph check rubric with its thresholds (7/7 keep · 6/7 minor polish · 5/7 rewrite recommended · ≤4/7 rewrite required; checks 1–2 non-negotiable) [seo-conversion-manual.md §7-point paragraph check]. (sweep G5, must-fold)
    - [ ] Capture the master formula (Emotional hook + bursty vector (defined) + SPO logic = a sentence that ranks and converts) [seo-conversion-manual.md §Master formula]. (sweep G6)
- [ ] Land `report-structure.md`.
- [ ] Land `usability-readability.md` — universal usability/readability hard limits.
    - [ ] Capture Nielsen's 10 usability heuristics as a 0–4 scoring rubric (audit a UI; lead with the audience's mental model and language) [usability-readability.md §Usability]. (sweep G10)

### Workstream B — Report-build method knowledge
- [ ] Deliverable→section synthesis map.
- [ ] 17-section report spine/sequence (PAS arc, ordered old→limbic→new).
- [ ] Trust-signal-placement-at-hesitation-points table.
- [ ] `.foryou` plain-language-footer doctrine (label + 2–4 everyday sentences + bold action line, in report_language, explanation-only, no data change).
- [ ] Services-catalog doctrine (Discover/Capture/Convert/Trust-return; named service lines; no-organic-SMM rule; gap→offer derivation).
    - [ ] Gap→offer four-row derivation table: journey signal (R0 snapshot / R1 reach audit / SERP intent / R7 audit) → named service package (Web / SEO / Advertising / PR-Authority), ranked by severity × effort [report-structure.md §Data-driven CTA]. (sweep G8)
- [ ] Report-language rule (copy in report_language; VOC quotes stay in source tongue).
- [ ] 17-section headline formula (tension/benefit/claim, ~6–12 words, never a bare category label).
    - [ ] Two-layer headline system: a mono kicker (eyebrow code, e.g. `R3 · RELATABILITY`) + an impactful `<h2>` using one of the three formula types (tension / benefit-stakes / provocation-claim) [report-structure.md §Section headlines]. (sweep G7)
- [ ] "7R Tamdoma Framework" method-branding requirement.
- [ ] Form-&-craft principle: the report itself is the strongest trust signal — a flawless, fast, hand-crafted document proves the craft (old-brain); medium is the message [report-structure.md §Form & craft]. (sweep G9)
- [ ] Exclude the report-QA script + office-extract/pricing-extraction code.

### Workstream C — Per-domain principles
- [ ] Land principles-arch, -design, -dev, -intel, -test, -write engine-free.
- [ ] Exclude principles-meta, -cast, -improve and meta-* authoring knowledge.

### Workstream D — Verification (preservation)
- [ ] The four craft docs + report-build method + six principles are readable/applicable without the injection engine or the report-QA script.
- [ ] No report-QA script, extraction code, target-owned canon, brand visual shell, or non-journey principles/meta present.

## Acceptance Criteria

- The craft rules, synthesis map, 17-section spine + trust-placement table + `.foryou` footer, services doctrine, report-language rule, headline formula, and the six per-domain principles are readable and applicable without the injection engine or the report-QA script.
- The four 7R-dependent craft docs are landed as `_shared/libraries` files.
- Excluded: report-QA script, office-extract/pricing-extraction, target-owned canon copywriting, principles-meta/-cast/-improve, meta-* authoring, brand visual shell.

## Constraints And Exclusions

- Exclude the report-QA script and any office-extract/pricing-extraction code.
- Exclude the canon `copywriting/joanna-wiebe-methodology.md` (target-owned).
- Exclude `principles-meta`, `principles-cast`, `principles-improve`, and `meta-*` authoring knowledge.
- No Tamdoma brand visual shell.
- Membership rule: target-ownership + journey-dependency (not canon-origin).
- Source is `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`; seed anchors are source-relative.

## Done Means

The craft doctrine (four craft docs + report-build method) and the six per-domain principles exist engine-free under `_shared/libraries/`, machinery stripped, ready for the 07s coherence pass.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/conversion-copy.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/seo-conversion-manual.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/report-structure.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/usability-readability.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/` (SKILL.md + libraries/report-build-guide.md)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_principles/` (arch, design, dev, intel, test, write)
- `.claude/skills/_shared/libraries/` (target landing home; confirmed it LACKS the four craft docs)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **Canon-craft vs extract (origin wrinkle):** several shared libs are upstream canon the target already owns, yet `conversion-copy` shares that origin and IS in scope. Resolved: membership = target-ownership + journey-dependency, not canon-origin. Extract the four docs the target lacks; exclude what it owns + all machinery.
- **report-build-guide duality:** the guide mixes genuine method with build machinery (report-QA script, office-extract/pricing-extraction). Resolved: synthesis/services/language/headline knowledge in scope; QA script + extraction code excluded.
- **Source-relative anchors:** seed anchors resolve under the source repo, not this target.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill re-scoped the series to extract+integrate+full-machinery; this leaf is the craft-and-principles core, retargeted to `_shared/libraries/` (the four craft docs land here because the target lacks them).
- Plan-completeness sweep (5-agent, against the 7r-extract source) folded two must-fold items (G4 awareness-stage → report-depth rule; G5 7-point paragraph check rubric with thresholds) and five nice-to-haves (G6 master formula; G7 two-layer kicker+headline system; G8 gap→offer four-row table; G9 medium-is-message form-&-craft principle; G10 Nielsen 10-heuristic 0–4 rubric). Sweep verdict: every major law/rubric/table named; these are standalone rules inside already-named files that a selective extractor could drop.
