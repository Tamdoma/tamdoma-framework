# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `01-knowledge-extraction`
Issue root: `issues/open/strategy-7r-audit/01-knowledge-extraction/06p-craft-principles/`

## User Intent Snapshot

Extract the copy/report craft doctrine (incl. the report synthesis & services doctrine), the four 7R-dependent craft docs this target lacks, and the per-domain principles this target lacks.

- **Requested change:** Consolidate the craft libraries, the report-build method knowledge, and the journey principles into engine-free doctrine, AND lift the four craft docs the target does not own (`conversion-copy`, `seo-conversion-manual`, `report-structure`, `usability-readability`).
- **Outcome sought:** The craft rules, synthesis map, 17-section spine + trust-placement table + `.foryou` footer, services doctrine, report-language rule, headline formula, and the per-domain principles the target lacks are readable and applicable without the injection engine or the report-QA script.
- **Why this matters now:** These craft rules + principles govern the 7R deliverables' copy and the report's shape; the deliverables depend on craft this target lacks (the four docs + `principles-intel`), and the report-build guide mixes genuine method with build machinery.
- **Constraints and exclusions:** Exclude the report-QA script + office-extract/pricing-extraction code; exclude the canon `copywriting/joanna-wiebe-methodology.md` (target-owned); exclude the five target-owned principles (`arch/design/dev/test/write`); exclude `principles-meta`, `principles-cast`, `principles-improve` and `meta-*` authoring knowledge; no Tamdoma brand visual shell.
- **Decision trigger:** Complete when the craft doctrine + four craft docs + the one missing principle are captured engine-free.

## Observed Symptom

Craft rules and domain principles are delivered only by hook injection; the report-build guide mixes genuine synthesis/services/structure method with build machinery, risking over-stripping. The four 7R-dependent craft docs (`conversion-copy`, `seo-conversion-manual`, `report-structure`, `usability-readability`) the deliverables depend on are NOT owned by this target (verified). Of the six per-domain principles, five are already target-owned byte-identical; only `principles-intel` is missing (verified).

Source evidence (at `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`):
- `.claude/skills/_shared/libraries/conversion-copy.md`, `seo-conversion-manual.md`, `report-structure.md`, `usability-readability.md`.
- `.claude/skills/dev-build-report/SKILL.md` + `libraries/report-build-guide.md` (synthesis map, services catalog, language/headline/brand rules — mixed with the report-QA script + extraction code).
- `.claude/skills/_principles/principles-{arch,design,dev,intel,test,write}.md`.

## Expected Behavior

A portable craft-and-principles set states the copy/report craft rules, the deliverable→section synthesis map, the 17-section report spine + trust-placement table + `.foryou` footer, the services doctrine, the report-language and headline rules, and the one missing per-domain principle (`principles-intel`).

## Scope Of The Leaf

Craft doctrine + four craft docs + the one missing principle, knowledge only. Output homes follow live host convention: craft/report libraries land under `.claude/skills/_shared/libraries/`; the missing principle lands in the established `.claude/skills/_principles/` home, NOT a new subfolder.

Named-surface inventory:
- **conversion-copy** — the in-scope 7R digest of the Joanna-Wiebe/Copyhackers method (the underlying canon `copywriting/joanna-wiebe-methodology.md` is target-owned, excluded; keep only the 7R report-specific digest, do not re-copy the broader canon).
- **seo-conversion-manual** — the report-copy variant.
- **report-structure** and **usability-readability** — universal usability/readability hard limits + report structure. `report-structure.md` gets a two-location visual-shell rephrase (see Decision).
- **report-build method knowledge (non-overlapping only):** the deliverable→section synthesis map; the services-catalog doctrine (four funnel stages Discover/Capture/Convert/Trust-return, named service lines, no-organic-SMM rule, gap→offer derivation ranked by impact×effort); the report-language rule (copy in report_language; VOC quotes stay in source tongue). The 17-section spine, headline formula + "7R Tamdoma Framework" branding, `.foryou` footer, trust-placement table, gap→offer CTA table, and form&craft rule already live in `report-structure.md` and are REFERENCED, not restated.
- **Per-domain principle (one):** `principles-intel` — the only principle the target lacks.

## Non-Goals

- The report-QA script (`report-qa.ts`) and any office-extract / pricing-extraction code (`office-extract.ts`); the single-file HTML assembly + inline token-binding mechanics.
- The canon `copywriting/joanna-wiebe-methodology.md` (target-owned).
- The five target-owned principles `principles-{arch,design,dev,test,write}` (byte-identical copies already present; re-landing them would fork files that must stay in lockstep).
- `principles-meta`, `principles-cast`, `principles-improve`, and `meta-*` authoring knowledge (non-journey/machinery).
- The Tamdoma brand visual shell (military/HUD skin, green-on-black telemetry, `_shared/brand/tamdoma-brand.md`).
- The craft libs the target already owns (humanizer-*, digital-pr-angles, motion-vocabulary, impeccable-design-contract, html-artifact-fidelity, markdown-leak-walker, meta-slice) — excluded by the target-ownership rule.
- Building any skill/blueprint that uses these — phase 03.

## Deliverables

- The four 7R-dependent craft docs landed as `.claude/skills/_shared/libraries/{conversion-copy,seo-conversion-manual,report-structure,usability-readability}.md`, engine-free. `report-structure.md` lands with its visual-shell lines rephrased to method-only (see Decision); the other three land near-verbatim.
- One `report-build-method.md` under `.claude/skills/_shared/libraries/` carrying ONLY the non-overlapping method (synthesis map + services-catalog doctrine + report-language rule) and referencing `report-structure.md` for the spine/headlines/branding/`.foryou`/trust-placement/CTA/form&craft.
- One per-domain principle landed as `.claude/skills/_principles/principles-intel.md`, engine-free.

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (§"Scope" item 6; §"Constraints" canon-craft boundary; the report-build-guide and canon-craft Doc/Code Tensions).
- Operator-locked decisions: knowledge → `_shared/libraries/` (read narrowly — craft/report libs only; principles keep their `_principles/` home); the four craft docs land here (target lacks them); exclude target-owned canon + the report-QA script.
- Both consultant positions + both rebuttal addendums (`claude.md`, `codex.md`) and the operator-requested rebuttal-of-rebuttal round.

## Findings

- The governing membership rule is **target-ownership + journey-dependency**, NOT canon-origin: extract craft the 7R deliverables depend on AND the target lacks (the four docs + `principles-intel`); exclude craft the target already owns and all machinery. Confirmed by inspection that this target's `_shared/libraries/` carries the canon libs but NOT the four craft docs.
- Applied to principles: `diff` of `principles-{arch,design,dev,test,write}.md` against `.claude/skills/_principles/` is empty (byte-identical, target-owned); `principles-intel.md` is absent in the target and present in the source. So Workstream C is ONE file, not six. The five target-owned files are plain doctrine prose with no injection/dispatch mechanics — `_principles/` is the engine-free principles home in both repos.
- The report-build-guide is the over-stripping risk: it mixes genuine method (synthesis map, services catalog, language rule) with build machinery (report-QA script, office-extract/pricing-extraction, HTML assembly/token-binding). The leaf is worded so it cannot lift the machinery.
- DRY overlap A↔B: `report-structure.md` already owns the 17-section spine, the two-layer kicker+headline formula, the "7R Tamdoma Framework" branding requirement (§Section headlines, line 36), the `.foryou` plain-language layer, the trust-signal placement table, the gap→offer "Data-driven CTA" table, and the form&craft/medium-is-message rule. A `report-build-method.md` that restated any of these would drift; it references them instead.
- `report-structure.md` braids two in-scope method clauses with the excluded Tamdoma visual shell (§Form & craft and the §Trust-signal placement row name the military/HUD skin + `_shared/brand/tamdoma-brand.md`). The shell is a Non-Goal; the method clause (G9: "the report itself proves rigor / medium is the message") is in-scope craft law.

## Recommended Direction

Land the leaf in three corrected workstreams, lowest-net-complexity first: four craft docs near-verbatim (with `report-structure.md`'s visual-shell lines surgically rephrased to method-only and all sibling-model refs preserved); one thin `report-build-method.md` carrying only the synthesis map + services catalog + report-language rule and referencing `report-structure.md` for everything it already owns; one `principles-intel.md` in `.claude/skills/_principles/`. Strip the report-QA script, office-extract/pricing-extraction code, HTML-assembly/token-binding mechanics, the target-owned canon copywriting doc, the five target-owned principles, and the non-journey principles/meta knowledge.

## Judge Synthesis

Both consultants independently grounded against the live source and target repos, then converged through one full rebuttal round plus an operator-requested rebuttal-of-rebuttal. The merge below weighs both positions through the six review lenses (QA, Systems, Security, Scale, Intent, DRY); authorship was not treated as evidence.

**Where both landed (settled, no operator call needed):**
- Four craft docs stay four separate `_shared/libraries/*.md` files (matches source + target granular convention; folding them hurts the 07s coherence pass). — both consultants.
- Workstream C collapses six→one: land only `principles-intel.md`; the five `arch/design/dev/test/write` files are byte-identical target-owned copies (empty `diff`), so re-landing them violates the leaf's own membership rule and forks lockstep files. Codex adopted Claude's correction in its rebuttal. — both consultants.
- The principle lands in the existing `.claude/skills/_principles/` home, not a new `_shared/libraries/principles/` subfolder (Codex withdrew the subfolder; `_principles/` is engine-free doctrine in both repos, so the "injection-era" premise for relocating it does not hold). — both consultants.
- The operator-locked "knowledge → `_shared/libraries/`" decision reads narrowly: craft/report libraries land there; principles keep `_principles/`. Resolved from live host fit (five identical files already sit in `_principles/`); both consultants agree this is not an operator fork.
- A↔B DRY: `report-build-method.md` does not restate the spine/headlines/`.foryou`/trust-placement/CTA-table/form&craft that already live in `report-structure.md`; it references them.
- The four craft docs are NOT copied blind: `report-structure.md`'s Tamdoma visual-shell lines are stripped/rephrased while the in-scope G9 method clause survives; sibling-model refs (`three-brain-blueprint.md`, `resonance-model.md`, `relatability-model.md`) are preserved verbatim for the integration-qa leaf to resolve.

**The two micro-forks, resolved on evidence:**
- *What `report-build-method.md` carries.* Claude's independent position said "exactly three things — synthesis map, services catalog, report-language rule," and also listed the "7R Tamdoma Framework" branding under method to land. Codex's second-pass noticed that branding already lives in `report-structure.md` §Section headlines (confirmed: line 36). By the same anti-duplication rule both consultants accept, branding is referenced, not restated. **Merged:** `report-build-method.md` = synthesis map + services-catalog doctrine + report-language rule; it references `report-structure.md` for the spine, headlines/formula, branding, `.foryou`, trust-placement, CTA table, and form&craft.
- *Dedicated doc vs append.* Claude offered append-to-`report-structure.md` only as a minimal-file fallback; Codex preferred a thin dedicated `report-build-method.md` because the phase brief names report-build method as its own deliverable and the source surface (`report-build-guide.md`) is separate from `report-structure.md`. Both call it non-blocking. **Merged:** the dedicated `report-build-method.md` (cleaner decision surface for 07s; append remains the fallback only if the operator later prioritizes file-count over discoverability).

No real fork with non-obvious consequences remains, so the decision is finalized below and the phase awaits the operator's approval to begin implementation planning.

## Decision

1. **Four craft docs, four files, engine-free.** Land `conversion-copy.md`, `seo-conversion-manual.md`, `report-structure.md`, `usability-readability.md` under `.claude/skills/_shared/libraries/`. Drop only engine/script-naming lines; change no craft rule. Preserve every sweep law (G4 awareness→report-depth; G5 7-point paragraph check + thresholds; G6 master formula; G7 two-layer kicker+headline; G8 gap→offer table; G9 medium-is-message; G10 Nielsen 0–4 rubric). Preserve sibling-model refs verbatim.
   - `conversion-copy.md`: keep only the 7R report-specific digest; do not re-copy the target-owned `copywriting/joanna-wiebe-methodology.md` canon.
   - `report-structure.md`: two-location surgical rephrase — strip the Tamdoma military/HUD skin detail + the `See _shared/brand/tamdoma-brand.md` pointer from §Form & craft and the §Trust-signal placement row, while keeping the G9 method clause ("the report itself proves rigor; a flawless, fast, hand-crafted document proves the craft (old-brain); medium is the message").
2. **One `report-build-method.md`** under `.claude/skills/_shared/libraries/` carrying the deliverable→section synthesis map, the services-catalog doctrine (Discover/Capture/Convert/Trust-return; named service lines; no-organic-SMM rule; gap→offer derivation ranked by impact×effort), and the report-language rule (copy in `report_language`; VOC quotes stay source tongue). Reference `report-structure.md` for the 17-section spine, headlines/formula, "7R Tamdoma Framework" branding, `.foryou`, trust-placement, CTA table, and form&craft — do not restate. Strip machinery: `office-extract.ts` (SKILL Step 3), `report-qa.ts` (SKILL Step 5), single-file HTML assembly + inline token-binding, Tamdoma visual shell. Keep the offer-derivation/ROI method; drop the pricing extraction code.
3. **One principle file:** `.claude/skills/_principles/principles-intel.md`. Exclude the five byte-identical `arch/design/dev/test/write` files and the non-journey `meta/cast/improve`. Create no `_shared/libraries/principles/` subfolder.

## Detailed Checklist

### Workstream A — Four craft docs (target lacks; verify before landing)
- [ ] Confirm absence in target: none of `conversion-copy/seo-conversion-manual/report-structure/usability-readability.md` exist under `.claude/skills/_shared/libraries/`.
- [ ] Land `conversion-copy.md` — Rule of One, VOC two mirrors, **awareness→report-depth calibration** (G4: Pain/Solution-aware → Long, educate + agitate; Product/Most-aware → Short, lead with recommendation + proof), Seven Sweeps, Discipline. Keep only the 7R digest; do not re-copy the target-owned canon. Preserve `resonance-model.md`/`relatability-model.md` refs verbatim.
- [ ] Land `seo-conversion-manual.md` — core philosophy, 12 principles, **master formula** (G6), **7-point paragraph check with thresholds** (G5: 7/7 keep · 6/7 minor polish · 5/7 rewrite recommended · ≤4/7 rewrite required; checks 1–2 non-negotiable). Preserve relatability/old-limbic-new refs.
- [ ] Land `report-structure.md` — 17-section substrate-led sequence (PAS, old→limbic→new), **two-layer kicker+headline** (G7), `.foryou` plain-language layer, 7R×channel prescription, **gap→offer Data-driven CTA table** (G8), trust-signal placement, **form&craft / medium-is-message** (G9). Preserve `three-brain-blueprint.md` refs.
    - [ ] Two-location visual-shell rephrase: strip the Tamdoma military/HUD skin detail + `See _shared/brand/tamdoma-brand.md` from §Form & craft (line ~91) and the §Trust-signal placement row (line ~86); preserve the G9 method clause intact. (Non-Goal: brand visual shell.)
- [ ] Land `usability-readability.md` — readability hard limits, NN/g scannability, Krug, **Nielsen 10-heuristic 0–4 rubric** (G10). Preserve emotional-lens refs.
- [ ] Strip only engine/script-naming lines; change no craft rule.

### Workstream B — Report-build method (non-overlapping only)
- [ ] Land `report-build-method.md` with: deliverable→section **synthesis map**; **services-catalog doctrine** (Discover/Capture/Convert/Trust-return; named service lines; no-organic-SMM rule; gap→offer derivation ranked by impact×effort); **report-language rule** (copy in `report_language`, VOC quotes stay source tongue).
- [ ] Reference `report-structure.md` for the spine, headlines/formula, **"7R Tamdoma Framework" branding** (it lives in `report-structure.md` §Section headlines, line 36), `.foryou`, trust-placement, CTA table, and form&craft — do not duplicate.
- [ ] Exclude machinery: `office-extract.ts` (SKILL Step 3), `report-qa.ts` (SKILL Step 5), single-file HTML assembly + inline token-binding, Tamdoma military/HUD brand shell (`tamdoma-brand.md`).
- [ ] Keep the offer-derivation/ROI *method*; drop the pricing *extraction code*.

### Workstream C — Principle (corrected scope: one file)
- [ ] `diff` each of arch/design/dev/test/write against `.claude/skills/_principles/`; confirm identical → exclude all five.
- [ ] Land `principles-intel.md` at `.claude/skills/_principles/principles-intel.md` (capability-registry-first, graceful degradation, provenance+timestamp, direct-vs-indirect indicators, secrets-at-dispatch, hypothesis-with-label, reason-from-parsed-brief), engine-free.
- [ ] Exclude `principles-meta/-cast/-improve` and `meta-*` authoring knowledge.
- [ ] Create no `_shared/libraries/principles/` subfolder.

### Workstream D — Verification (preservation + boundaries)
- [ ] Every landed file is readable/applicable without the injection engine or `report-qa.ts`.
- [ ] No `report-qa.ts`, `office-extract.ts`, pricing-extraction code, HTML-assembly/token-binding mechanics, target-owned canon copywriting, brand visual shell (incl. the `tamdoma-brand.md` pointer), the five target-owned principles, or non-journey principles present.
- [ ] No duplicate spine/headline/branding/`.foryou`/trust/CTA/form&craft content across `report-structure.md` and `report-build-method.md`.
- [ ] Record the sibling-leaf cross-reference dependency (`three-brain-blueprint.md`, `resonance-model.md`, `relatability-model.md`) for `11-integration-qa` to verify post-series; confirm the `tamdoma-brand.md` pointer is removed (not preserved as a dangling ref).

## Acceptance Criteria

- The craft rules, synthesis map, 17-section spine + trust-placement table + `.foryou` footer, services doctrine, report-language rule, headline formula, and `principles-intel` are readable and applicable without the injection engine or the report-QA script.
- The four 7R-dependent craft docs are landed as `_shared/libraries` files; `report-structure.md`'s visual-shell lines are rephrased to method-only with the G9 clause preserved.
- `report-build-method.md` carries the synthesis map + services catalog + report-language rule only and references `report-structure.md` for everything that file already owns.
- `principles-intel.md` is landed at `.claude/skills/_principles/`; the five target-owned principles are NOT re-landed; no `_shared/libraries/principles/` subfolder exists.
- Excluded: report-QA script, office-extract/pricing-extraction, HTML-assembly/token-binding, target-owned canon copywriting, the five target-owned principles, principles-meta/-cast/-improve, meta-* authoring, brand visual shell.

## Constraints And Exclusions

- Exclude the report-QA script, office-extract/pricing-extraction code, and HTML-assembly/token-binding mechanics.
- Exclude the canon `copywriting/joanna-wiebe-methodology.md` (target-owned); keep only the 7R digest in `conversion-copy.md`.
- Exclude the five target-owned principles `principles-{arch,design,dev,test,write}` and `principles-meta`, `principles-cast`, `principles-improve`, and `meta-*` authoring knowledge.
- No Tamdoma brand visual shell, including the `_shared/brand/tamdoma-brand.md` pointer.
- Membership rule: target-ownership + journey-dependency (not canon-origin).
- Source is `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`; seed anchors are source-relative.

## Done Means

The craft doctrine (four craft docs + one thin `report-build-method.md`) and the one missing principle (`principles-intel.md`) exist engine-free under their host-convention homes, machinery stripped and the visual shell rephrased out, ready for the 07s coherence pass.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/conversion-copy.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/seo-conversion-manual.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/report-structure.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/usability-readability.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/` (SKILL.md + libraries/report-build-guide.md)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_principles/` (arch, design, dev, intel, test, write)
- `.claude/skills/_shared/libraries/` (target landing home; confirmed it LACKS the four craft docs)
- `.claude/skills/_principles/` (target principles home; owns the five byte-identical principles, LACKS `principles-intel.md`)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **Canon-craft vs extract (origin wrinkle):** several shared libs are upstream canon the target already owns, yet `conversion-copy` shares that origin and IS in scope. Resolved: membership = target-ownership + journey-dependency, not canon-origin. Extract the four docs the target lacks; exclude what it owns + all machinery.
- **Principles six-vs-one:** `diff` of `principles-{arch,design,dev,test,write}.md` against `.claude/skills/_principles/` is empty (target-owned, byte-identical); `principles-intel.md` is absent in the target, present in the source. Resolved: land only `principles-intel.md`. (confirmed against `.claude/skills/_principles/`)
- **`report-build-guide` duality:** the guide mixes genuine method with build machinery (report-QA script, office-extract/pricing-extraction, HTML assembly). Resolved: synthesis/services/language knowledge in scope; QA script + extraction + assembly mechanics excluded.
- **`report-structure.md` visual-shell braid:** §Form & craft (line ~91) and §Trust-signal placement (line ~86) name the excluded Tamdoma military/HUD shell + `_shared/brand/tamdoma-brand.md` alongside the in-scope G9 method clause. Resolved: rephrase to method-only, preserve G9. (confirmed against source `report-structure.md` lines 28–39, 80–92)
- **Branding home (DRY):** the "7R Tamdoma Framework" branding requirement lives in `report-structure.md` §Section headlines (line 36), so `report-build-method.md` references it rather than restating it. (confirmed against source `report-structure.md` line 36)
- **05p/06p report-build seam (shared source `dev-build-report`):** both this leaf and 05p read `dev-build-report/SKILL.md` + `report-build-guide.md`, so SERIES.md's original "no source file is read by two leaves" claim was literally false for that source. Resolved (by 05p synthesis) as an item-level passage partition: **06p owns the report document craft** (the deliverable→section synthesis map, 17-section spine, services-catalog doctrine, report-language rule, trust-placement, `.foryou`, headlines, "7R Tamdoma Framework" branding — i.e. this leaf's `report-structure.md` + `report-build-method.md` exactly as decided above), while **05p owns only the cross-R synthesis-reasoning laws** (VOC-distillation-as-spine, 7R×channel prescription, synthesis honesty law, SEO-is-one-slice priority). This leaf's Decision/artifacts are unchanged — they already match the partition. SERIES.md is corrected to state the partition; 07s reconciles it (verifies no double-capture / no dropped passage).
- **Source-relative anchors:** seed anchors resolve under the source repo, not this target.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill re-scoped the series to extract+integrate+full-machinery; this leaf is the craft-and-principles core, retargeted to host-convention homes (`_shared/libraries/` for craft, `_principles/` for the missing principle).
- Plan-completeness sweep (5-agent, against the 7r-extract source) folded two must-fold items (G4 awareness-stage → report-depth rule; G5 7-point paragraph check rubric with thresholds) and five nice-to-haves (G6 master formula; G7 two-layer kicker+headline system; G8 gap→offer four-row table; G9 medium-is-message form-&-craft principle; G10 Nielsen 10-heuristic 0–4 rubric).
- Planning synthesis: merged both independent positions + both rebuttal addendums + the operator-requested rebuttal-of-rebuttal. Corrected Workstream C six→one (`principles-intel.md` only; five target-owned files excluded on empty-diff evidence), kept principles in `_principles/`, resolved A↔B DRY (`report-build-method.md` references `report-structure.md`, including the "7R Tamdoma Framework" branding now confirmed on line 36), and added the `report-structure.md` two-location visual-shell rephrase that preserves the G9 method clause. Two micro-forks (branding home; dedicated-doc-vs-append) resolved on evidence; no operator fork remains. Leaf stays at `P-synth` pending operator approval to begin implementation planning.
- Cross-leaf annotation from 05p synthesis: recorded the `dev-build-report` shared-source seam as an item-level passage partition (this leaf owns the report document craft; 05p owns the four cross-R synthesis laws). This leaf's Decision/artifacts are unchanged — they already match the partition; SERIES.md was corrected to state it and 07s named as the reconciler.
