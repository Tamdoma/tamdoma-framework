# Implementation Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `01-knowledge-extraction`
Issue root: `issues/open/strategy-7r-audit/01-knowledge-extraction/05p-execution-method/`

## Inherited Intent Snapshot

Requested change: Extract the R1–R7 per-stage execution method (incl. scope variants and the cross-doctrine web-copy obligation) as engine-free knowledge into one `r1-r7-execution-method.md`.

Execution outcome sought: A single engine-free document under `.claude/skills/_shared/libraries/` from which a reader — with the `7r-extract` source repo closed — can reconstruct each R1–R7 stage's method, its named artifact schema, its scope variants, the R3/R4 web-copy obligation at content depth, and the four 05p-owned report fan-in laws.

Why this implementation matters now: This is the execution doctrine the blueprint's R1–R7 phases (08s) and skills (09s) will run. Planning is approved, and the report-build seam contract is already on disk — `SERIES.md` states the `dev-build-report` passage-level partition and names 07s as reconciler, and 06p carries the mirror annotation — so execution proceeds against a locked partition rather than re-deciding it.

Constraints and exclusions: No handoff scope routing, no skill frontmatter, no deliverable-path wiring. The canon `humanizer-contract/` is target-owned — cross-reference only. The report document craft is 06p-owned — cross-reference only. The R7 Ahrefs pipeline machinery is excluded (keep the audit schema only). Single-file `r1-r7-execution-method.md` is the working assumption; 07s owns the single-file-vs-folder call.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Operator approval of this implementation plan.

## Implementation Scope

Author one engine-free knowledge document at `.claude/skills/_shared/libraries/r1-r7-execution-method.md`, assembled from ~8 source skills under `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`, in the house reference-manual format of `.claude/skills/_shared/libraries/` (flat `.md` references such as `html-artifact-fidelity.md`, not seven source guides pasted end to end).

The document uses the planning-locked layout: `## Boundary`, `## Source Map` (the per-R source-fidelity table, which doubles as the in-doc capture matrix), `## R1 Reach` … `## R7 Reality` (each in the uniform per-R local pattern: purpose / conceptual inputs / artifact shape / method steps / discipline rules / source variants / stripped machinery), `## Report Fan-In Logic` (the four 05p-owned synthesis laws only), `## Cross-Stage Obligations`, and `## Excluded Machinery`.

The implementation problem is not *what* to capture — the planning Decision settles that — but *how to author a large single-source-of-truth doc assembled from many source skills without three failure modes only disciplined authoring can prevent*: partition mis-cut at the shared `dev-build-report` source, machinery leakage into an engine-free doc, and house-format drift.

## Non-Goals

- Handoff scope routing, skill frontmatter, deliverable-path wiring.
- The canon `humanizer-contract/` — target-owned; cross-reference only.
- The R7 Ahrefs backlink pipeline machinery (pull/connector/breaker/credential) — keep only the audit schema.
- The report document craft owned by 06p — the deliverable→section synthesis map, 17-section spine, services-catalog doctrine, report-language rule, trust-placement, `.foryou`, headline formula, branding, charts, pricing, HTML shell, report-QA — cross-reference only.
- The substrate (02p), journey canon (03p), R0 intel (04p), and craft libraries (06p) — cross-reference only.
- Building the R1–R7 blueprint phases (08s) or skills (09s).
- Re-deciding the report-build seam or the single-file-vs-folder shape (07s owns reconciliation and the final landing shape).

## Deliverables

- One engine-free `.claude/skills/_shared/libraries/r1-r7-execution-method.md` keyed by R, with scope variants and body-level norms preserved, machinery stripped.
- A filled `## Source Map` (per-R source-fidelity table): for each R, the guide/body/quickref that supplied the method, the artifact shape created, the discipline rules retained, the scope variants, the cross-stage/report obligation, and the engine details intentionally stripped.
- A `## Report Fan-In Logic` section carrying only the four 05p-owned laws and restating no 06p artifact.
- A passed verification gate (closed-source per-R round-trip + machinery-leak scan + scope-variant coverage + filled source-fidelity table + blueprint content-depth check).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: the persisted `## Source Map` *is* the capture matrix — do not author a second throwaway pre-draft matrix artifact that duplicates it; and do not pre-split the doc into a folder — that is 07s's call.

## Risks

- **Shared-source partition mis-cut (highest).** `## Report Fan-In Logic` reads `dev-build-report/SKILL.md` + `libraries/report-build-guide.md`, also read by 06p. The 7R×channel *prescription* (05p) and the deliverable→section *synthesis map* (06p) are adjacent expressions of the same VOC→must-do→channel reasoning in one source body, so the line is drawable one artifact off. Mitigation: extract the four laws *by name* against an explicit do-not-capture list; the partition guard is its **own discrete gate**, not a sub-bullet of a generic fill step; 07s is the named reconciler.
- **R1 two-layer conflation.** `reach-audit-guide.md` and `severity-classification.md` are siblings in one folder (`test-audit-technical-seo/libraries/`), so extracting reach doctrine and audit checks as one blob is the path of least resistance. Mitigation: the "keep them labeled and distinct" guard is load-bearing for the 09s reuse-vs-author seam.
- **Machinery leakage into an engine-free doc.** Mitigation: strip-as-you-go in the same pass that extracts the method, plus the final machinery-leak scan.
- **Web-copy under-extraction.** `seo-conversion-blueprint` is large; a name-only summary passes a shallow checklist while failing the portability intent, and no other leaf owns it at content depth. Mitigation: capture the 12 principle definitions + per-principle evidence-table + paragraph-structure-priority; the content-depth check is a named gate.
- **Paraphrase drift on hard contracts.** Paraphrasing is correct for method prose but silently fatal for exact contracts. Mitigation: preserve verbatim the R2 "deliberately NOT" line, the finding-ID prefixes, the per-dimension fail thresholds, the 12 principle names, and the humanizer/SEO meta-rule.
- **Over/under-stripping the R7 SKILL body.** Mitigation: an explicit preservation line — keep the audit schema (DR distribution, tier breakdown, gap-vs-claim, findings/remediation); drop the Ahrefs pull/connector/breaker mechanics.
- **Mega-file incoherence.** Mitigation: the uniform per-R local pattern + the `## Source Map` as structural spine; do not pre-split — 07s owns that call.

## Ordered Execution Structure

Authoring runs **verify-as-you-go**: build the skeleton and the empty Source Map (the persisted capture matrix) first, then take each R as an isolated extraction unit — extract, strip machinery in the same pass, fill that R's Source Map row, and run the per-R closed-source round-trip **before moving on**. This front-loads every fidelity failure to the cheapest point to fix it and makes the final gate a confirmation, not a discovery. The Source Map is the capture matrix; there is no separate pre-draft matrix artifact.

### Step 0 — Skeleton + empty Source Map (lock house format)
- [x] Create `.claude/skills/_shared/libraries/r1-r7-execution-method.md` with the `# Title`, `## Boundary`, an empty `## Source Map` table (columns: R/stage · source guide/body/quickref · captured artifact schema · method steps · discipline rules · scope variants · cross-stage/report obligation · stripped machinery), and all section headings (`## R1 Reach` … `## R7 Reality`, `## Report Fan-In Logic`, `## Cross-Stage Obligations`, `## Excluded Machinery`) in the house reference-manual format of `.claude/skills/_shared/libraries/html-artifact-fidelity.md`.

### Step 1 — R1 Reach (two labeled layers)
- [x] Layer A — 7R reach doctrine: channel-map / keyword-universe / segments [reach-audit-guide.md], kept distinct from the audit checks.
- [x] Layer B — technical-SEO audit checks: crawling-indexation, international/hreflang, mobile-indexing, on-page-elements, schema-structured-data, security-technical, site-architecture + severity classification, labeled separately so 09s can make a clean reuse-vs-author call.
- [x] Reach-audit output discipline: every finding cites evidence (estimates labeled; no false precision); rank by severity × effort; deterministic checks before judgment calls (sweep G1).
- [x] Verbatim-preserve: finding-ID prefixes (CRAWL-/ARCH-/SCHEMA-/SEC-/MOB-/ONPAGE-/I18N-NNN) + per-dimension status rules (fail = any Critical/High or 5+ Medium) + the Executive Summary table shape (sweep G2).
- [x] Fill R1 Source Map row; run per-R closed-source round-trip.

### Step 2 — R2 Message Architecture + IA
- [x] Positioning statement with the **verbatim** "deliberately NOT" trade-off line (hard contract) + the VOC-traced message map.
- [x] IA structural method: scope detection LOCAL/NATIONAL/ECOMMERCE → PLB/SAB + B2B/B2C/D2C; pillar-spoke content-hub; URL-depth rules; geo-hierarchy.
- [x] pageType taxonomy: CUSTOM / SECONDARY / named-template-type + per-page assignment rules + template-type registry output (sweep G3, must-fold).
- [x] Keyword-format rules per scope/page type + priority gotchas (SAB county-not-city; PLB Locations-before-Services; National content-hub; E-commerce category hierarchy) (sweep G4, must-fold).
- [x] IA quality bar: Good-IA criteria vs Bad-IA anti-patterns (sweep G5).
- [x] Fill R2 Source Map row; run per-R closed-source round-trip.

### Step 3 — R3/R4 Voice + Identity + web-copy obligation (content depth, captured here)
- [x] R3 brand-voice/narrative method.
- [x] R3/R4 artifact shapes + scope-selection: R3 (relatability) → `relatability-content.md` (Narrative beat arc / Tone-of-Voice 3–5 attributes with do/don't pairs / Content Pillars); R4 (resonance) → `manifesto.md` (150–400-word manifesto + 3–6 belief bullets) (sweep G6, must-fold).
- [x] R3/R4 cross-scope writing discipline: VOC-lexicon vocabulary (recognition over translation); one idea per section; show with evidence not adjectives (sweep G7).
- [x] R4 resonance identity-system method: Worldview Seed (Enemy / Belief / Shift / Role / one-line worldview) + Identity (Verbal / Visual direction / Distinctive assets / Consistency rules, each visual token tied to a manifesto belief) [identity-system-guide.md] (sweep G8, must-fold).
- [x] **Web-copy obligation at content depth (extract here, mirror into Cross-Stage Obligations):** the 12 `seo-conversion-blueprint` principle definitions + operating rules + per-principle evidence-table requirement + paragraph-structure-priority — not the names alone (sweep G16, must-fold). Plus the 5 `humanizer-seo-reconciliation` carve-out conflict types + resolutions + the **verbatim meta-rule** (SEO wins only where a keyword-required anchor phrase contains a humanizer-flagged token; humanizer wins everywhere else) (sweep G17). Cross-reference the target-owned canon `humanizer-contract/` (do not extract). [QA: deliverable correctly captures SIX carve-outs verbatim, not five — see Doc/Code Tensions; meta-rule preserved verbatim as the source default "SEO wins where…" without the paraphrased "only".]
- [x] Fill R3 and R4 Source Map rows; run per-R closed-source round-trip.

### Step 4 — R5/R6 Nurture + CRM + Reliance (named schemas, by scope)
- [x] R5 nurturing-flow per-stage schema: trigger / goal / cadence / channels / message arc / exit; discipline = tie cadence to a stage goal, every touch expresses the worldview (sweep G9, must-fold).
- [x] R5 Consistency Playbook (always-on layer): cadence rules / voice anchors / content-pillar rotation / do-don't (sweep G10, must-fold).
- [x] R5 CRM model schema (Segments / Lifecycle stages with entry-exit signals / Data model / Touchpoint map / Health metrics) **and** R6 reliance-system schema as **named** structures — Habit Loops (cue→routine→reward), Ecosystem Plan, Default Positioning **with proof** — not folded into a single line (sweep G11, must-fold).
- [x] R5/R6 behavioral-grounding discipline: trace lifecycle stages + habit loops to real VOC behavior; default-positioning carries proof, not assertion (sweep G12).
- [x] Fill R5 and R6 Source Map rows; run per-R closed-source round-trip.

### Step 5 — R7 Reality (schema-keep / Ahrefs-drop)
- [x] R7 dual-artifact schema: (a) reality-plan — Category Definition / Thought Leadership / PR Plan; (b) backlink-portfolio-audit — Portfolio Snapshot (DR distribution + velocity) / Quality Breakdown by tier / Gap vs Category Claim / Findings & Remediation (sweep G13, must-fold).
- [x] **R7 SKILL-body preservation line:** mine the backlink SKILL body for the audit *schema* only; drop the Ahrefs pull/connector/breaker mechanics.
- [x] R7 category-claim discipline: claim must be earnable + tied to default-positioning proof; PR angles from the worldview-seed (sweep G14).
- [x] Fill R7 Source Map row; run per-R closed-source round-trip.

### Step 6 — `## Report Fan-In Logic` (last among content; partition guard is its own gate)
- [x] Open the shared `dev-build-report` source and extract **only** the four 05p-owned laws: VOC-distillation-as-spine epistemic rule (the 16 voc-distillation inputs as center of gravity; audits are supporting evidence) (sweep G15); the 7R×channel prescription method (finding-from-VOC → must-DO → channel) (sweep G15); the synthesis honesty law (measured numbers as score·range·n; unmeasured tagged directional/analyst; never fabricate) and the SEO/technical-is-one-slice priority rule (sweep G15).
- [x] **Partition guard (discrete gate, not a sub-bullet):** restate **none** of 06p's report-document artifacts (deliverable→section synthesis map, 17-section spine, services catalog, report-language rule, trust-placement, `.foryou`, headlines, branding); write a literal cross-reference to 06p for those. Implementation does not re-decide Option A — the SERIES.md contract and 06p mirror already exist; the only seam duty here is this disciplined passage extraction. [QA: verified against dev-build-report SKILL.md + report-build-guide.md — none of the 06p artifacts restated; OCEAN-chart seam-straddle handled correctly (Law-3 honesty tag here, chart rendering cross-referenced to 06p).]
- [x] Fill the report-fan-in Source Map row; run per-R closed-source round-trip on the four laws.

### Step 7 — `## Cross-Stage Obligations`
- [x] Mirror the R3/R4 web-copy obligation captured in Step 3 here as the cross-stage rule (compose under `seo-conversion-blueprint` reconciled via `humanizer-seo-reconciliation` carve-outs; cross-reference canon `humanizer-contract/`). Capture any other obligation that spans stages (e.g. R4 worldview-seed feeding R5/R7).

### Step 8 — `## Excluded Machinery`
- [x] Record what was stripped so the engine-free boundary is auditable: `inputs:`/`produces:`/`handoff` frontmatter, checkpoint enforcement, deliverable-path wiring, API credentials, Ahrefs runner/connector/breaker, report-QA, inline shell, HTML assembly.

### Step 9 — Final whole-doc verification gate
- [x] **(a) Closed-source per-R reproducibility round-trip (acceptance proof):** with `7r-extract` closed, a reader can reconstruct each R-stage method + named artifact schema + scope variant + cross-stage obligation + the four report fan-in laws from the doc alone.
- [x] **(b) Machinery-leak scan:** no `inputs:`/`produces:`/`handoff` frontmatter, no checkpoint enforcement, no API credential, no Ahrefs runner/connector/breaker, no report-QA, no inline shell, no deliverable-path wiring. [QA: scan clean — every engine token appears only in Boundary, Source-Map stripped-machinery column, per-R stripped-machinery paragraphs, or Excluded Machinery; no live `bun .claude…` invocation or `AHREFS_API_KEY` anywhere.]
- [x] **(c) Scope-variant coverage:** R3 relatability (`relatability-content.md`) vs R4 resonance (`manifesto.md` + Worldview-Seed/Identity); R5 relationship (nurturing + CRM) vs R6 reliance (reliance-system) — no scope arm dropped.
- [x] **(d) Per-R source-fidelity table complete:** every Source Map row filled (the audit trail that makes a failure debuggable). [QA: 8 rows present — R1–R7 + Report fan-in — all columns filled.]
- [x] **(e) seo-conversion-blueprint content-depth check:** 12 definitions + per-principle evidence-table + paragraph-structure-priority present (not just the 12 names). [QA: 12 names verbatim vs `## N.` source headers; 12 operating rules + `## SEO Principles Applied` 12-row evidence table + verbatim paragraph-structure PRECEDENCE block all present.]
- [x] Confirm house format and single-file landing as `r1-r7-execution-method.md`; leave the single-file-vs-folder decision to 07s.

**Extraction discipline throughout:** paraphrase method into house prose, but preserve the hard contracts verbatim (R2 "deliberately NOT" line, finding-ID prefixes, per-dimension fail thresholds, the 12 principle names, the humanizer/SEO meta-rule). Strip machinery in the same pass that extracts the method, so leakage never enters the draft.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-18
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Clean contract review. The worktree delta is limited to the new engine-free R1-R7 library and one reference-index row; the deliverable satisfies the Source Map, hard-contract, report partition, cross-stage web-copy, and machinery-exclusion requirements.

#### Fix Checklist
- [x] No required fixes from Codex review.

Synthesis judged both implementation positions through the six implementation lenses (QA/repro, Systems/regression, Security/exploitability, Scale/bottlenecks, Intent/root-cause, DRY/patch-vs-refactor); authorship was not treated as evidence. Both consultants converged on the captured content, the document layout, the partition discipline, the machinery exclusions, and the verification gate components — that convergence reflects both reading the locked planning Decision the same way.

The one procedural fork — Codex's capture-matrix-first + one-pass authoring + end-only round-trip vs Claude's verify-as-you-go per-R round-trip — was already resolved by the two rebuttals themselves: Codex's rebuttal concedes the per-R round-trip ("each R fills matrix + document section + per-R round-trip before moving on … final closed-source and leak scans"), and Claude's rebuttal adopts Codex's matrix *rigor* realized through the in-doc `## Source Map`. The merged cadence (this brief's Ordered Execution Structure) keeps Codex's anti-omission control surface as the persisted Source Map while honoring planning Decision 7(a)'s per-R round-trip — no duplicate pre-draft artifact, no terminal-discovery regression. Two review-derived adjustments are folded in: the R3/R4 web-copy obligation is captured **during** the R3/R4 pass at content depth and mirrored into `## Cross-Stage Obligations` (Codex's section-order refinement, so the blueprint is never demoted to a late summary), and the report fan-in **partition guard is preserved as its own discrete gate** rather than absorbed into a generic fill step (Claude's hold). No operator decision fork remains.

### Review - Claude

- Last review date: 2026-06-18
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8 (Claude Code session)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent contract review clean. The deliverable matches the locked layout; all hard contracts verified verbatim against the live `7r-extract` source; the two recorded Doc/Code Tensions (carve-out count, meta-rule wording) are resolved to the source form; change surface is exactly the two expected files; the `grounding.index` row is present and accurate. No required fixes.

#### Fix Checklist
- [x] No required fixes — review clean.
  - [x] House layout present (Boundary / Source Map / R1–R7 / Report Fan-In Logic / Cross-Stage Obligations / Excluded Machinery); 8/8 Source Map rows filled.
  - [x] Hard contracts verbatim vs source: R2 "deliberately NOT" line; finding-ID prefixes (CRAWL/ARCH/SCHEMA/SEC/MOB/ONPAGE/I18N); per-dimension fail thresholds; 12 principle names (== blueprint `## N.` headers); humanizer/SEO meta-rule (== source default "SEO wins where…", "only" surviving only inside carve-outs 2 & 5); cumulative-signals caveat; paragraph-structure PRECEDENCE block.
  - [x] Partition guard holds — no 06p report-document artifact restated; OCEAN-chart seam split correctly (Law-3 honesty here, chart rendering cross-referenced to 06p).
  - [x] R1 two layers labeled/distinct; R7 audit schema kept while Ahrefs pipeline stripped (both directions); machinery-leak scan clean.
  - [x] Six humanizer carve-outs captured (resolves the plan's five-assumption); change surface = 2 files (deliverable + 1 reference-index row), no overscope.
- Residual risk: R5/R6 schema prose was verified against the deliverable and the named source structures, not re-derived from the crm-model/nurturing-flows source guide bodies (carried from the QA note); low risk — the schemas are internally complete and consistent with the plan.

## Regression Checklist

- [x] No existing `_shared/libraries/` file is modified; this is a single new file. [QA: git status confirms only the new file + a single +1 reference-index row.]
- [x] The output lands at exactly `.claude/skills/_shared/libraries/r1-r7-execution-method.md` (single file; not a folder).
- [x] No 06p report-document artifact is restated anywhere in the doc (partition guard).
- [x] The canon `humanizer-contract/` is cross-referenced, never copied in.
- [x] R1's two layers remain labeled and distinct (no merged blob). [QA: `### Layer A — Reach doctrine` and `### Layer B — Technical-SEO audit` are separate headed subsections.]
- [x] The R7 audit schema survives while the Ahrefs machinery is absent (both directions checked).
- [x] Hard contracts preserved verbatim (R2 "deliberately NOT" line; finding-ID prefixes; per-dimension fail thresholds; 12 principle names; humanizer/SEO meta-rule). [QA: all five checked against source files; meta-rule preserved as source default "SEO wins where…" (no paraphrased "only").]
- [x] SERIES.md and the 06p mirror annotation remain unchanged (the seam contract was settled in planning; implementation executes against it, does not re-edit it). [QA: neither is in the change surface.]

## Rollout Notes

This leaf produces a knowledge document only — no runtime binding, hook, or skill registration — so there is no rollout risk to the running framework. The single downstream coupling is 07s: it consumes this doc to verify the `dev-build-report` partition (no double-capture, no dropped passage) and to decide the final single-file-vs-folder shape. Leaving stable section anchors and a complete Source Map is what makes that 07s pass cheap.

## Done Means

The R1–R7 execution method exists engine-free under `.claude/skills/_shared/libraries/` as a single `r1-r7-execution-method.md` — every stage method, named artifact schema, scope variant, the R3/R4 web-copy obligation at content depth, and the four 05p-owned report fan-in laws reproducible with the source repo closed; machinery stripped; the verification gate passed; no 06p artifact restated — ready for the 07s coherence pass.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/test-audit-technical-seo/libraries/` (R1 reach-audit + technical-SEO checks + severity-classification; reach-audit-guide.md and severity-classification.md are siblings)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/arch-create-ia/` (R2 message-architecture + IA structural guides + SKILL.md + quickref)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/write-content/libraries/` (R3/R4 brand-voice-guide, seo-conversion-blueprint, humanizer-seo-reconciliation)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/design-create-design-system/libraries/identity-system-guide.md` (R4 Worldview Seed + Identity)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/arch-crm-model/`, `.../write-nurturing-flows/`, `.../write-pr-backlink-plan/`, `.../test-audit-backlink-portfolio/libraries/backlink-audit-guide.md` (R5/R6/R7 guide knowledge)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/` (SKILL.md + libraries/report-build-guide.md — 05p owns the four synthesis laws only)
- `.claude/skills/_shared/libraries/` (target landing home; convention: folders for multi-part canon + flat `.md` for single concerns; `r1-r7-execution-method.md` absent)
- `.claude/skills/_shared/libraries/html-artifact-fidelity.md` (house reference-manual format exemplar)
- `.claude/skills/_shared/libraries/humanizer-contract/` (target-owned canon; cross-reference)
- `.claude/docs/reference-index.md` (no entry claims R1–R7 execution method)
- `issues/open/strategy-7r-audit/SERIES.md` (the `dev-build-report` passage-level partition + 07s reconciler)
- `issues/open/strategy-7r-audit/01-knowledge-extraction/06p-craft-principles/planning/plan.md` (06p's locked report-build ledger — artifact-level disjointness)

## Doc/Code Tensions

The inherited planning anchors re-resolved correctly: the `_shared/libraries/` convention holds and `r1-r7-execution-method.md` was absent before this leaf created it; the `dev-build-report`, `write-content`, `test-audit-technical-seo`, `arch-create-ia`, and `design-create-design-system` source paths are reachable as cited; `reach-audit-guide.md` + `severity-classification.md` confirmed as siblings, which strengthens (not contradicts) the R1 two-layer-conflation risk.

Three source-fidelity tensions surfaced during the execution-extraction pass and were resolved in the deliverable:

- **12-principle name drift.** The conversion-principle names differ across `write-content/SKILL.md`, `kit/quickref.md`, `subroutines/seo/blueprint-application.md`, and the longform `libraries/seo-conversion-blueprint.md` (e.g. principle #2 "Semantic Clustering" vs "Semantic Embeddings"; #8 "Definition Nugget" vs "Citation Nugget"). Resolved: the longform blueprint's `## N.` section headers are canonical and were captured verbatim; the drift is recorded so the names are not re-paraphrased downstream.
- **Carve-out count.** The plan assumed five `humanizer-seo-reconciliation` carve-outs; the source carries six (rule-of-three vs clustering, significance-inflation vs anchoring, signposting vs CTAs, copula-avoidance vs SPO, hyphenated-pairs vs keyword compounds, em-dash density vs emphasis). Resolved: all six captured at content depth.
- **Meta-rule wording.** The plan paraphrased the default resolution rule with "only" ("SEO wins only where…"); the source default rule reads "SEO wins where…" (the "only" appears narrowly inside carve-out 5). Resolved: the source default rule and the cumulative-signals caveat are preserved verbatim.

## Addendum Log

- 2026-06-18 Codex review (Checker LLM: GPT-5 Codex; Addendum authored by: Codex): clean contract review persisted; no required fixes; issue remains C-ready and merge-ready awaiting operator approval.

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Initial independent implementation positions written by both consultants (Claude: verify-as-you-go per-R round-trip; Codex: capture-matrix-first + one-pass authoring), each grounded against the live source and target repos; one full rebuttal round followed.
- Implementation synthesis: rewrote this brief from scaffold into the execution plan. Merged both positions + both rebuttals through the six implementation lenses. The sole fork (authoring/verification cadence) was already resolved by the rebuttals — Codex conceded the per-R round-trip; Claude adopted Codex's matrix rigor as the in-doc `## Source Map` — so the merged cadence is verify-as-you-go with the persisted Source Map as the capture matrix and no separate pre-draft artifact. Folded in two review-derived adjustments: capture the R3/R4 web-copy obligation at content depth during the R3/R4 pass and mirror it into `## Cross-Stage Obligations` (Codex), and keep the report fan-in partition guard as its own discrete gate (Claude). No operator decision fork; leaf moves to `I-synth` pending operator approval to execute.
- QA review pass (mandatory reviewer): verified the deliverable against source `7r-extract` files and this plan. All five hard contracts preserved verbatim; partition guard holds (no 06p artifact restated); machinery-leak scan clean; R1 two layers distinct; R7 schema-keep/Ahrefs-drop confirmed both directions; web-copy obligation at content depth (12 names + 12 rules + evidence table + verbatim paragraph-structure block + six carve-outs); 8/8 Source Map rows filled; reference-index row accurate and well-placed; change surface limited to the 3 expected files (no overscope). Verdict: PASS — ship. (Note: R5/R6 schemas verified against the deliverable and named sources but the crm-model/nurturing-flows source guide bodies were not opened directly; schemas are internally complete and match the plan's named structures.)
- Check-issue contract review (Claude): independent review against the plan, the regression checklist, and the live worktree deliverable (`issues/worktrees/execution-method`). Re-verified the two highest-risk Doc/Code Tensions directly against `7r-extract` source — humanizer/SEO meta-rule preserved verbatim as the source default "SEO wins where…" (the "only" survives only inside carve-outs 2 & 5), and six carve-outs present — plus the 12 principle names against the blueprint `## N.` headers. Change surface confirmed at 2 files; `grounding.index` row present and accurate. Verdict: clean — merge-ready, awaiting operator approval. Held at C-ready (no transition; composed target equals current phase). Reviewer: Claude; Checker LLM: claude-opus-4-8.
