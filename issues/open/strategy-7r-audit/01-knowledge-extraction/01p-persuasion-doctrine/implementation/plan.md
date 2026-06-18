# Implementation Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `01-knowledge-extraction`
Issue root: `issues/open/strategy-7r-audit/01-knowledge-extraction/01p-persuasion-doctrine/`

## Inherited Intent Snapshot

Requested change: Transcribe the brain-ordering persuasion spine from the source factory's three hook-injected library files into one engine-free, OKF-formatted doctrine directory the framework can carry on its own.
Execution outcome sought: `.claude/skills/_shared/libraries/persuasion-doctrine/` exists with three source-preserving OKF component docs (`resonance-model.md`, `relatability-model.md`, `three-brain-blueprint.md`) plus a host-style `INDEX.md`, machinery-stripped and scan-verified.
Why this implementation matters now: This doctrine is the spine the whole 7R journey self-references (macro 7R ↔ micro page). It exists only as prompt-injected source-engine library files; the `strategy` workspace cannot reuse it until it is engine-free canon. 01p is the knowledge-extraction core the rest of the series builds on.
Constraints and exclusions: Knowledge only — no library-injection wiring, no skill/injection frontmatter, no `SKILL.md`, no Tamdoma brand shell, and not the `brain.svg` embed mechanics (`viewBox`/`clip-path`/region coordinates). The three component docs follow Google's OKF v0.1 (markdown + YAML knowledge frontmatter), which is distinct from and must contain none of the forbidden skill/injection frontmatter. The local index stays host-style uppercase `INDEX.md` (operator choice), not a strict-OKF lowercase `index.md`.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: Run after this implementation plan is approved execution-ready (`I-synth → I-ready`). Execution is a four-file manual extraction; no generator, parser, schema, or staging tree.

## Implementation Scope

A bounded, knowledge-only source→target transcription of three flat source library files into one host-shaped concept directory of OKF docs. The work is a faithful documentation transform plus a three-lane verification — no executable code, no wiring, no abstraction.

In scope:
- Create the concept directory `.claude/skills/_shared/libraries/persuasion-doctrine/`.
- Author the three OKF component docs from their source counterparts under `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/`.
- Author the host-style `INDEX.md`.
- Verify fidelity, OKF conformance, and machinery exclusion.

Out of scope: anything in `## Non-Goals`.

## Non-Goals

- The library-injection delivery mechanism, skill/injection frontmatter, or any handoff/spawn/hook wiring. (OKF knowledge frontmatter is a separate, permitted block.)
- The `brain.svg` embed mechanics (`viewBox` / `clip-path` / region coordinates) — brand-shell machinery.
- The Tamdoma brand visual shell (HUD CSS tokens, SVGs, brand doc).
- No `SKILL.md` or skill-shape file inside `persuasion-doctrine/` — this leaf is knowledge-only.
- No strict-OKF lowercase `index.md` bundle index — the operator kept the host-style uppercase `INDEX.md`.
- No staging directory — write in place; 07s coheres the landed surfaces directly.
- No cross-library coherence or macro↔micro link in the local `INDEX.md` (07s owns those).
- Re-extracting substrate, journey, intel, execution, or craft knowledge owned by sibling leaves (02p–06p).
- Building any skill/blueprint that *uses* this doctrine (phase 03 machinery).

## Deliverables

One engine-free concept directory `.claude/skills/_shared/libraries/persuasion-doctrine/` containing:
- `resonance-model.md` — OKF concept doc: the old→limbic→new ordering doctrine.
- `relatability-model.md` — OKF concept doc: the mirror-before-lead relatability doctrine.
- `three-brain-blueprint.md` — OKF concept doc: the six-part four-brain page-blueprint doctrine.
- `INDEX.md` — host-style (uppercase, no frontmatter): a contents-and-spine surface listing the three docs and naming the old→limbic→new ordering law as the through-line.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The source corpus is three small markdown files and the output is four markdown files; this repo already accepts hand-authored shared-library markdown as canonical knowledge, so the right shape is a manual four-file extraction plus command-line verification — no generator, no schema package, no staging tree, no dependencies.

## Risks

1. **Fidelity loss / silent compression (dominant).** Paraphrasing a rubric or dropping a table row degrades the doctrine invisibly. Mitigation: transcribe doctrine content faithfully — every law, table, rubric, test, caveat, and relationship preserved with no paraphrase-away of substance — and run the per-law fidelity trace against the planning Workstream A–C inventory as a hard gate, not a glance.
2. **Machinery bleed in `three-brain-blueprint.md`.** The `brain.svg` embed coordinates sit *inline inside the doctrine body* at the source, not as a separable trailing block, so excision is surgical rather than a clean section delete. This is the single highest-risk transform. Mitigation: surgical excision of the named spans plus the literal machinery scan (W4) catching any residue.
3. **Six-part model compressed back into the ordering law.** The filename says "three-brain" but the model is a six-part four-brain-system page sequence. Mitigation: document it explicitly as the six-part four-brain page blueprint; the fidelity trace checks the part→brain mapping is intact.
4. **Machinery scan false-positives.** A naive bare-substring scan would wrongly flag OKF fields (`type:`/`tags:`) or English doctrine prose (a page "produces" trust; "inputs" to the old brain). Mitigation: anchor the frontmatter-key tokens to YAML-key form and run the SVG tokens case-insensitively — see W4.
5. **Honesty-law / VOC-rule drop.** The two honesty laws (brain-mapping-is-heuristic; placements-are-directional) and the VOC-sourced-copy rule read like footnotes and are easy to lose. Mitigation: they are explicit acceptance items — verify each is present as a first-class statement.

## Ordered Execution Structure

Execute strictly in dependency order so the `INDEX.md` and every scan run against finished docs, never drafts. There is **no "migrate the plan first" step** — that migration is this synthesis pass, which has already produced this concrete execution brief; an implementer starts at W1.

### W1 — Create the concept directory
- [x] Confirm `.claude/skills/_shared/libraries/persuasion-doctrine/` is absent, then create it.

### W2 — Author the three OKF component docs (source order)
Author `resonance-model.md`, then `relatability-model.md`, then `three-brain-blueprint.md`. Each doc is: an OKF YAML knowledge-frontmatter block, then the transcribed structural-markdown body, then a `# Citations` provenance heading. Machinery-strip inline as you go.

**Transcription discipline (fidelity, not identity).** Preserve every law, table, rubric, test, caveat, and relationship from the source; do not paraphrase doctrine substance away. Heading normalization to OKF and the minimal local rewording needed to strip engine coupling are permitted — the target is source-faithful doctrine, not source-identical prose.

**Heading discipline.** The frontmatter `title` owns each doc's title, so do not author a duplicate H1 title line in the body. Use `# Citations` as the OKF conventional provenance heading. Otherwise leave body heading depth to readability — do not impose an H2-only body rule.

**Frontmatter.** Required non-empty `type: methodology` for all three (07s may later normalize the pack-wide `type` vocabulary), plus recommended `title`, one-line `description`, `tags`, and `timestamp: 2026-06-18` (ISO 8601). Omit `resource` — these are abstract ideas, not physical assets. Concrete proposed blocks:
- `resonance-model.md` → `title: Resonance Model — Old/Limbic/New Brain-Ordering Law`; `tags: [persuasion, neuromarketing, brain-ordering, resonance, voc]`.
- `relatability-model.md` → `title: Relatability Model — Mirror-Before-Lead Recognition Gate`; `tags: [persuasion, relatability, recognition, voc, mirroring]`.
- `three-brain-blueprint.md` → `title: Three-Brain Blueprint — Six-Part Four-Brain Page Model`; `tags: [persuasion, page-blueprint, fcb-grid, diffusion-of-innovation, neuromarketing]`.

- [x] `resonance-model.md`: body transcribes the **old→limbic→new** ordering law; the three-layer gate-questions/drives table (old/limbic/new: gate question + dominant drive); the old-brain priming checklist (self-centered, contrast, tangible, beginning-and-end, visual, emotional — each with its one-line meaning); the recon-corpus tagging rubric (old+limbic = primary fuel; tag by brain-layer / valence / signal-type); the per-R downstream application map (R2 → limbic identity; R3 → old familiarity + limbic; R4 → limbic-love + old-trust peak) and the cross-R "frame before you inform" directive; honesty law (a) brain mapping is heuristic, not anatomy. `# Citations` names the source file.
- [x] `relatability-model.md`: body transcribes the **mirror-before-lead** recognition gate (stated as a rule); all seven mechanisms (name + one-line each); the relatability test; the anti-patterns; the relatability-vs-resonance comparison table (R3 "Do you understand me?" / recognition / "they get me" vs R4 "Do we share values?" / belief / "I love what they stand for") with its sequencing rationale; a cross-reference stub noting the relatability→resonance relationship for 07s. `# Citations` names the source file.
- [x] `three-brain-blueprint.md`: body transcribes the **six-part four-brain page blueprint** with each part→brain-system mapping; the three-way trust decomposition + the lead-with-Relevance rationale; the FCB grid's four quadrants (each with its learn/feel/do copy order); the diffusion-of-innovation segments and Moore's chasm bridge mechanism; honesty law (b) every unmeasured FCB/diffusion placement labeled directional / analyst-judgement; the VOC-sourced-copy rule (page-blueprint copy is VOC-sourced / verbatim, never invented); the cite-then-translate Discipline rule (cite the model, then translate to plain owner-language). Document the model as six-part four-brain — do not compress it into the old→limbic→new ordering law. Excise the `brain.svg` / `viewBox` / `clip-path` / region-coordinate mechanics inline. `# Citations` names the source file.

### W3 — Author `INDEX.md` last
- [x] `persuasion-doctrine/INDEX.md`: host-style, uppercase, no frontmatter; list the three component docs and name the old→limbic→new ordering law as the doctrine through-line. No resolver YAML required (host `INDEX.md` files are concept-shaped, not a fixed template). No cross-library coherence, no macro↔micro link, no `SKILL.md`, no lowercase `index.md`.

### W4 — Verify in three independent lanes
- [x] **Machinery scan.** Ripgrep the four output files for the forbidden tokens with two operational guards so the scan targets injection/brand-shell machinery and never doctrine prose:
  - Anchor the frontmatter-key tokens to YAML-key form — scan for `inputs:`, `produces:`, `handoff:`, `allowed-tools:` (or scan only inside the frontmatter fence), so the bare English words in persuasion prose ("produces trust", "inputs to the old brain") do not false-positive.
  - Run the SVG-machinery scan case-insensitively and include both spellings: `clip-path` / `clipPath`, plus `viewBox`, `brain.svg`, and spawn/hook wiring.
  - Expect zero hits. The OKF fields (`type`/`title`/`description`/`tags`/`timestamp`) are **not** scan targets.
- [x] **OKF parse.** Confirm each component doc opens with a parseable YAML block carrying a non-empty `type`.
- [x] **Fidelity trace + naive-reader read-through.** Walk the planning Workstream A–C inventory and tick each law / table / rubric / test / caveat back to its source file; confirm both honesty laws and the VOC rule are present as first-class statements; then read the directory alone as a naive reader and confirm each law/rubric/test/table reproduces source-free.
- [x] Confirm no `SKILL.md` / skill-shape file and no lowercase `index.md` were authored in the directory.

## Review Addendum

### Review - Claude

- Last review date: 2026-06-18
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8 (Claude Code session)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent check-issue contract review against the live `worktree-persuasion-doctrine` surface (`69220a0b`). Re-ran the dominant-risk lanes this turn — machinery scan (three lanes, zero hits, exit=1), OKF frontmatter re-parse via `Bun.YAML.parse` (`type: methodology`, `resource` absent on all three docs), file-count (`ls` → exactly four files), and the reference-index row — and re-walked the fidelity inventory. Every deliverable, verification lane, and regression item is met. No required fixes.

#### Fix Checklist
- [x] No required-fix items — the implementation fully satisfies the execution contract.

The adversarial source-vs-deliverable QA findings below were produced during the implementation QA pass and independently re-confirmed this review (machinery scan, OKF parse, file-count, and reference-index row re-run live against the worktree; fidelity inventory re-walked). Verdict: **merge-ready (held at C-ready, awaiting operator approval).**

Verified:
- **Fidelity (all three docs PASS).** Every law, table, rubric, checklist item, test, anti-pattern, mechanism, and relationship in the planning Workstream A–C inventory survives.
  - `resonance-model.md`: old→limbic→new ordering law, the three-layer table (drives + gate question + signals, all three rows verbatim), the 6-item old-brain priming checklist, the recon-corpus tagging rubric (old+limbic = primary fuel; brain-layer/valence/signal-type), the R2/R3/R4 downstream map, "frame before you inform," and honesty law (a) — the latter *added* as an explicit first-class statement (source carried it only implicitly via "heuristic"; the deliverable states it outright). No drops.
  - `relatability-model.md`: mirror-before-lead rule, all seven mechanisms (verbatim), the relatability test, the four anti-patterns, the relatability-vs-resonance table (R3/R4 with all three rows) + sequencing rationale, and the relatability→resonance cross-reference (intro + Citations companion note). No drops.
  - `three-brain-blueprint.md`: the six-part four-brain table (all 6 rows, each part→brain-system mapping intact), the three-way trust decomposition + lead-with-Relevance rationale, the FCB four quadrants (each learn/feel/do order verbatim), the diffusion segments (2.5/13.5/34/34/16) + Moore's chasm bridge, honesty law (b), the VOC-sourced-copy rule, and the cite-then-translate Discipline. Documented as the **six-part four-brain model**, NOT compressed into the ordering law. The `brain.svg` figure section was surgically reduced to its doctrine (the Say:/Show: pairing + the four-region mapping) with all embed mechanics excised.
- **Machinery exclusion (PASS).** Zero hits across all four files for `brain.svg`, `viewBox`, `clip-path`/`clipPath`, region coordinates, hex colors, `<defs>`/`<use>`/`href="#"`/`<img>`, injection/skill frontmatter keys (`inputs:`/`produces:`/`handoff:`/`allowed-tools:`/`resource:`), spawn/hook/force_load wiring, the Tamdoma brand shell, and the `report-structure.md` source-engine coupling (present in the source intro, correctly dropped). The source's section-number annotations (sections 8/9/14) were also stripped.
- **OKF conformance (PASS).** Each component doc opens with a parseable YAML block carrying non-empty `type: methodology`, plus `title`/`description`/`tags`/`timestamp: 2026-06-18`, and omits `resource`. Provenance under a single `# Citations` H1; no duplicate H1 title line (frontmatter `title` owns the title).
- **INDEX.md (PASS).** Uppercase filename, no frontmatter, contents-and-spine only: lists the three docs and names old→limbic→new as the through-line. No cross-library coherence, no macro↔micro link, no `SKILL.md`, no lowercase `index.md`.
- **File shape / scope (PASS).** Directory holds exactly four files (three docs + `INDEX.md`), nothing skill-shaped. `git status` confirms the only tracked change is the single added reference-index row; no existing `_shared/libraries/` concept directory modified. No overscope.
- **Host-convention (PASS).** Directory-per-concept placement, uppercase `INDEX.md` (matches `digital-pr-angles/INDEX.md` shape: H1 title, no YAML), and the three-column reference-index row (alphabetically placed between `copywriting/` and `humanizer-contract/`) all match host convention.
- **Duplication (PASS).** No needless duplication; cross-references are stubs, not restatements.

No blocking issues. No repair items. Check complete: the leaf is merge-ready and holds at `C-ready`, awaiting operator approval to finalize and advance to `D-merge`.

## Regression Checklist

- [x] `.claude/skills/_shared/libraries/persuasion-doctrine/` contains exactly four files: the three component docs + `INDEX.md`; nothing skill-shaped.
- [x] No existing `_shared/libraries/` concept directory was modified — this leaf only adds `persuasion-doctrine/`.
- [x] The machinery scan passes (zero injection/brand-shell hits) and does **not** flag the docs' OKF knowledge frontmatter.
- [x] Each component doc is OKF-conformant: parseable YAML frontmatter, non-empty `type`, recommended `title`/`description`/`tags`/`timestamp`, no `resource`, provenance under `# Citations`.
- [x] `three-brain-blueprint.md` documents the six-part four-brain-system model, not a compression back into the ordering law.
- [x] Both honesty laws and the VOC-sourced-copy rule appear as first-class statements.
- [x] `INDEX.md` is contents-and-spine only — no cross-library coherence, no macro↔micro link, no `SKILL.md`, no lowercase `index.md`.

## Rollout Notes

Low risk: additive, knowledge-only, no runtime surface touched. The doctrine is not wired into any skill in this leaf, so nothing executes it; 07s coheres the landed surfaces later. No migration residue — write in place, no staging tree to clean up.

## Done Means

The persuasion doctrine is faithfully captured as the engine-free concept directory `.claude/skills/_shared/libraries/persuasion-doctrine/` — three OKF-conformant component docs (ordering law + gates + page blueprint + FCB + diffusion/chasm) plus a host-style `INDEX.md` — machinery stripped and scan-verified, ready for the 07s coherence pass.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/resonance-model.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/relatability-model.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/three-brain-blueprint.md`
- `.claude/skills/_shared/libraries/` (target landing home; directory-per-concept)
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` (multi-file concept carries a local INDEX; doubles as skill, carries SKILL.md)
- `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` (multi-file concept carries a local INDEX)
- `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md` (multi-file concept carries a local INDEX)
- `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md` (single-doc concept still gets its own folder)
- `.claude/skills/_shared/libraries/motion-vocabulary/README.md` (single-doc concept still gets its own folder)
- `issues/.scripts/lifecycle.ts` (lifecycle phase + transition authority)
- `issues/config.yaml` (grounding configuration)
- External spec (not a target codebase surface): Google OKF — `github.com/GoogleCloudPlatform/knowledge-catalog/okf`.

## Doc/Code Tensions

- **Bare-token machinery scan vs prose/OKF false-positives:** the planning Workstream F and both consultants' first drafts named the frontmatter tokens bare (`inputs`, `produces`, `handoff`). Scanned as bare substrings against persuasion/psychology prose, those English words can false-positive, and a `frontmatter == forbidden` scan would wrongly flag OKF `type:`/`tags:`. Resolved (this synthesis): anchor the frontmatter-key tokens to YAML-key form (`inputs:`, `produces:`, `handoff:`, `allowed-tools:`) or scan only inside the frontmatter fence; the OKF fields are never scan targets.
- **Case-/form-specific SVG tokens:** `clipPath`/`viewBox` are camelCase-specific, while the planning brief itself uses the hyphenated `clip-path` spelling. A camelCase-only match could pass while a differently-cased embed survives. Resolved (this synthesis): run the SVG-machinery scan case-insensitively and include both `clip-path` and `clipPath`.
- The durable structural and format tensions (source-relative anchors; one-doc vs three-doc; flat files vs host directories; INDEX vs SKILL; OKF `index.md` vs host `INDEX.md`; OKF knowledge frontmatter vs forbidden skill frontmatter; three-brain filename vs six-part model) are resolved in `planning/plan.md` §Doc/Code Tensions and are inherited unchanged; none reopened during the implementation synthesis pass.
- **Review-artifact routing (check-issue pass):** the `check-issue` Active Worktree Rule directs review writes into the active worktree's `implementation/plan.md`, but in this framework the issue folder is canonical in the main checkout — the worktree's `issues/open/` copy is an inert, stale snapshot (its `plan.md`/`state.yaml` lag main by the QA addendum `cbbb22ae` and the `C-ready` transition), and `auto-commit-if-dirty.ts` skips all `issues/open/` paths, so a worktree review write would never be committed and would diverge from canon. Resolved (this review): the Review Addendum was written to the canonical main `plan.md`, consistent with the implementation QA pass and the control-root lifecycle checkpoints.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Implementation synthesis (`I-draft → I-synth`): rewrote this pending scaffold into the concrete execution brief by merging both implementation consultant positions plus both rebuttal addendums. Both converged on the contract (one `persuasion-doctrine/` directory; three source-preserving OKF docs; host-style `INDEX.md`; fidelity-first transcription in dependency order; three-lane verification). Resolved three real forks: (1) Codex's "migrate the implementation plan first" — adopted as mechanism-corrected: that migration is this synthesis pass, not a manual workstream, and it is structurally gated (`implement-issue` is an `I-ready` op, unreachable from `I-draft`), so the brief starts execution at W1; (2) Claude's "preserve source body structure verbatim" — softened toward Codex: source-faithful doctrine (every law/table/rubric/test/caveat/relationship preserved, no paraphrase) with heading normalization and engine-coupling rewording allowed; (3) Claude's "no body H1 except `# Citations`" — softened toward Codex: keep the substance (frontmatter owns the title, no duplicate H1 title line; `# Citations` provenance heading) but drop the rigid H2-only body rule. Adopted Claude's two machinery-scan sharpenings (YAML-key-anchored frontmatter tokens; case-insensitive `clip-path`/`clipPath`) into Workstream W4 and recorded them in Doc/Code Tensions. No residual decision fork remains; awaiting approval to advance to `I-ready`.
- Check (`C-ready`, hold): independent `check-issue` contract review by Claude (claude-opus-4-8). Re-ran the machinery scan (three lanes, zero hits), the OKF frontmatter parse (`type: methodology`, no `resource`), the file-count (`ls` → four files), and the reference-index row check against the live `worktree-persuasion-doctrine` surface (`69220a0b`); re-walked the fidelity inventory. All deliverables, verification lanes, and regression items met; no required fixes. Composed target is merge-ready and the leaf is already `C-ready`, so the review holds without a transition and records `merge-ready, awaiting operator approval`. Recorded the review-artifact routing Doc/Code Tension (canonical main `plan.md`, not the inert worktree snapshot).
