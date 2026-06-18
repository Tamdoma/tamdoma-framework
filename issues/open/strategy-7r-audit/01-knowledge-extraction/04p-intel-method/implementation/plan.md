# Implementation Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `01-knowledge-extraction`
Issue root: `issues/open/strategy-7r-audit/01-knowledge-extraction/04p-intel-method/`

## Inherited Intent Snapshot

Requested change: Author the R0 intelligence method (brief intake → keyword opportunity) as engine-free knowledge, extracted from the six source `intel-*` skills' library guides, SKILL.md bodies, and kits.
Execution outcome sought: The concept directory `.claude/skills/_shared/libraries/r0-intel-method/` exists with seven per-stage component docs plus a lightweight `INDEX.md`, machinery stripped, every R0 method reproducible from the folder alone.
Why this implementation matters now: R0 is the autonomous intelligence-gathering stage that feeds the entire 7R journey; its method is split across libraries, kits, and wiring-heavy SKILL.md bodies and is otherwise lost on extraction. This leaf is the R0 core that the 07s coherence pass and the 08s/09s build stages depend on.
Constraints and exclusions: No Ahrefs/GSC client code, secret-env mechanics, breaker/HALT exit-code mechanics, skill-execution lane, handoff frontmatter, or `SKILL.md` in the output; keep the Ahrefs non-substitution doctrine; cross-reference 02p (OCEAN measurement primitive) and 01p (brain-layer/valence), do not re-extract them; the `INDEX.md` stays contents-and-spine only (07s owns coherence and the OCEAN seam); the folder shape is breadth-driven for this leaf, not a universal rule.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: Approve execution-readiness; then `implement-issue` authors the directory in the main checkout.

## Implementation Scope

Authoring-only extraction. Create one concept directory and eight markdown files; mine the source repo `D:/Code/Tamdoma/tamdoma-playground/7r-extract/` and translate the R0 method into engine-free host-shaped prose. No runtime code, no schema, no test, no registry, no client, no `SKILL.md` is produced. Output lands under the host shared library `.claude/skills/_shared/libraries/r0-intel-method/`.

## Non-Goals

- Ahrefs/GSC client code, secret-env mechanics, the Ahrefs breaker/HALT exit-code mechanics (keep only the non-substitution doctrine + estimate-and-label graceful degradation).
- The `_shared/intel/` TS runtime (fetchers, connectors, corpus store, capability registry implementation).
- The substrate ontology (02p) and the OCEAN scoring **measurement primitive** (02p) — cross-reference only.
- inputs/produces/handoff write-wiring and the skill-execution lane (the docs may still *name* `.spec/shared/business/` as R0's output destination — that is method knowledge, not wiring).
- A `SKILL.md`, `kit/`, or `scripts/` inside the concept folder.
- Cross-library coherence, vocabulary reconciliation, the 02p/04p OCEAN seam resolution, and any "always folder" generalization — those belong to 07s; the local `INDEX.md` stays contents-and-spine only.
- A separate generated source-ledger artifact file (the ledger materializes only as the `INDEX.md` `## Source map` plus a re-read discipline).

## Deliverables

The concept directory `.claude/skills/_shared/libraries/r0-intel-method/` containing:

- `brief-intake.md`
- `harvest-to-saturation.md`
- `voc-mining.md`
- `input-distillation.md`
- `recon.md`
- `intel-sources.md`
- `keyword-opportunity.md`
- `INDEX.md` (component list + source map + R0 spine only)

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Here that means: reuse the dominant `INDEX.md` + component-`.md` host layout (nearest template `digital-pr-angles/`), borrow only its shape, and omit the skill/kit/scripts surfaces by explicit constraint rather than inventing a new layout. Each stage file may be compact and table-driven where the source is rubric-like, provided every acceptance-critical rule and its source mapping survive.

## Risks

1. **Under-extraction (dominant).** A library-only reading drops the body-only norms (brief-intake categories, saturation cutoff, market-voice/gaps taxonomy, valence taxonomy, priming + relatability-fuel, KD≠difficulty, opportunity-score). Mitigation: the per-component source ledger (below) plus a mandatory full re-read of each source before its prose; the ledger explicitly includes `SKILL.md` bodies and `kit/quickref.md`, not only `libraries/`.
2. **Machinery leak.** `intel-sweep/SKILL.md` and `intel-keywords/SKILL.md` carry the Ahrefs breaker/HALT exit-code mechanics, and every source skill carries inputs/produces/handoff frontmatter and execution-lane wiring. Mitigation: strip at transcription time, then run the Phase 4 forbidden-content scan that fails on client code, secret-env tokens, breaker/HALT exit-code language, frontmatter keys, execution-lane refs, and any `SKILL.md`.
3. **Opportunity-score drift.** Paraphrasing turns a labeled estimate into an apparent measured metric. Mitigation: transcribe `demand × winnability × brand-fit`, `demand ≈ volume (log-scaled)`, `winnability ≈ (100−KD) tempered by DR` verbatim under the source header `Opportunity score (analyst judgement — label it)`, and assert it in the positive fidelity check.
4. **OCEAN double-transcription.** Re-transcribing 02p's measurement primitive (lexicon, `MIN_HITS=3`, score/half/range math) into `input-distillation.md` duplicates ownership. Mitigation: hold only the OCEAN *application* rules here and cross-reference 02p for the primitive; record the cross-reference as a forward reference (the target may not resolve until 02p lands) for the 07s coherence pass, rather than inlining the primitive to make it resolve.
5. **`INDEX.md` scope creep.** The nearest template (`digital-pr-angles/INDEX.md`) carries a heavy standing-reconciliation rule and provenance map; copying that shape would pull cross-library coherence into this leaf. Mitigation: keep ours contents-and-spine only; 07s owns coherence, the OCEAN seam, and the folder generalization.
6. **Wrong checkout.** An active worktree exists for the sibling leaf `persuasion-doctrine` (01p); `intel-method` (04p) has no worktree, so all authoring lands in the main checkout `D:/Code/Tamdoma/tamdoma-framework`. Mitigation: before writing, confirm the resolved output path is under `.claude/skills/_shared/libraries/r0-intel-method/` in the main checkout; never write into the `persuasion-doctrine` worktree or any sibling leaf folder.
7. **Scaffold-vs-judge confusion (low, gated).** Until this synthesis lands, `implementation/plan.md` reads "Pending planning approval"; an implementer must follow this judge file, not a consultant file. The lifecycle forbids the failure mode — execution runs only at `I-ready`, reached via `I-draft → I-synth → I-ready` (`issues/.scripts/lifecycle.ts`). This synthesis pass is the scaffold rewrite; it is normal workflow, not a standalone implementation risk.

## Ordered Execution Structure

Execute in four ordered phases. Author components in R0 spine order so forward cross-references resolve as they are written; write `INDEX.md` last so its source map and component list describe what actually landed; verify before declaring done.

**Source ledger (re-read each source fully before writing its component — anti-under-extraction; this table is the ledger, materialized in `INDEX.md` `## Source map`, not a separate file):**

| Component doc | Source surfaces (under `7r-extract/.claude/skills/`) |
|---|---|
| `brief-intake.md` | `intel-ingest-brief/SKILL.md`, `intel-ingest-brief/kit/quickref.md` (no library file exists) |
| `harvest-to-saturation.md` | `intel-harvest/SKILL.md`, `intel-harvest/libraries/harvest-plan-guide.md` |
| `voc-mining.md` | `intel-mine-voc/SKILL.md`, `intel-mine-voc/kit/quickref.md`, `intel-mine-voc/libraries/voc-mining-guide.md` |
| `input-distillation.md` | `intel-mine-voc/SKILL.md`, `intel-mine-voc/libraries/input-distillation-guide.md` |
| `recon.md` | `intel-recon/SKILL.md`, `intel-recon/kit/quickref.md`, `intel-recon/libraries/recon-collect-guide.md`, `intel-recon/libraries/serp-recon-guide.md` |
| `intel-sources.md` | `intel-sweep/SKILL.md`, `intel-sweep/kit/quickref.md`, `intel-sweep/libraries/intel-sources-guide.md` |
| `keyword-opportunity.md` | `intel-keywords/SKILL.md`, `intel-keywords/kit/quickref.md`, `intel-keywords/libraries/keyword-opportunity-guide.md` |

### Phase 1 — Directory + ledger
- [ ] Create `.claude/skills/_shared/libraries/r0-intel-method/`; confirm the resolved path is under the main checkout, not the `persuasion-doctrine` worktree or any sibling leaf.
- [ ] Pin the source-ledger table above as the re-read control; for each component, the listed source surfaces are mandatory reading before prose.
- [ ] Do not author a `SKILL.md`, `kit/`, or `scripts/` inside the folder.

### Phase 2 — Component docs (spine order; re-read sources first)
Author in this sequence: `brief-intake.md` → `harvest-to-saturation.md` → `voc-mining.md` → `input-distillation.md` → `recon.md` → `intel-sources.md` → `keyword-opportunity.md`. For each: re-read its ledger sources, then write engine-free prose mirroring host doc style (`# Title`, one-line purpose, `##` sections, markdown tables for taxonomies/rubrics). Strip every inputs/produces/handoff frontmatter block, execution-lane reference, client fetcher/connector call, and secret-env reference at transcription time, not in a later pass. Compact/table-driven is allowed where the source is rubric-like; omitting an acceptance-critical rule is not.

- [ ] `brief-intake.md` — 7 intake categories (business identity, offerings, audience, goals, constraints, differentiators, known assets) + the "unknown — to gather in R0 intel" hypothesis-labeling rule [`intel-ingest-brief/SKILL.md` + `kit/quickref.md`].
- [ ] `harvest-to-saturation.md` — per-source depth-floor table; novelty cutoff (<10% new docs stops a source class); brain-layer tagging of winners; SERP-map strategic fallback; depth-of-research as a trust signal; every target locale gets its own full pass (no auto-translate); premium competitor count 8–15 (direct + adjacent + aggregator) [`intel-harvest/SKILL.md` + `harvest-plan-guide.md`].
- [ ] `voc-mining.md` — market-voice (category-convention teardown) + gaps taxonomy (content / unanswered-questions / message / trust / whitespace); VOC source-selection heuristics (competitor 3-star reviews → unmet needs + switching triggers; PAA + autocomplete → demand-side phrasing; support/sales notes → real objections); vocabulary map (customer term ↔ brand/industry term ↔ "use in copy?") + theme ranking by frequency × intensity (not frequency alone) [`intel-mine-voc/SKILL.md` + `kit/quickref.md` + `voc-mining-guide.md`].
- [ ] `input-distillation.md` — 16 inputs; old→limbic→new priming (old+limbic primary); verbatim relatability-fuel designation; one-line prescription-seed per input; confidence-tagging of inferences; OCEAN *application* rules (always two profiles brand AND audience; Neuroticism-is-affect-only with topical fear words routed to the trust-ledger; self-presented·directional fallback for thin/new brands; honor "insufficient" per trait series not whole trait; refine within the tool's range, not outside it); archetype classification (dominant + one supporting from the 12-archetype Jungian set, justified from evidence); Schwartz awareness-stage read (unaware → problem → solution → product → most-aware conditions message depth + channel). Cross-reference 02p for the lexicon + `MIN_HITS=3` + score/half/range math; do not re-transcribe [`intel-mine-voc/SKILL.md` + `input-distillation-guide.md`].
- [ ] `recon.md` — four tagging axes (theme/intent/valence/brain-layer); valence taxonomy (pain·fear, desire·aspiration, trust·distrust, delight·pride); breadth-first-then-distill; SERP-features checklist (organic, ads count, PAA, local pack, featured snippet + "claimed by whom", video, images, shopping, reviews/stars, sitelinks, knowledge panel); PAA tree expansion 1–2 chaining levels (every gap pairs with a concrete opportunity); serp-map roll-up synthesis (feature frequency, recurring competitors, intent distribution, top opportunities ranked) [`intel-recon/SKILL.md` + `kit/quickref.md` + `recon-collect-guide.md` + `serp-recon-guide.md`].
- [ ] `intel-sources.md` — direct-vs-indirect indicator taxonomy; Ahrefs non-substitution doctrine + graceful-degradation (Ahrefs absent → estimate from native SERP + visible backlinks, mark "estimate"; GSC absent → infer demand, mark "estimate"; halt only on total source absence); mandatory per-row snapshot provenance (kind / source / date); **name the breaker-vs-doctrine split** (source runtime hard-blocks on absent Ahrefs; portable method labels-as-estimate). Drop the breaker/HALT exit-code mechanics [`intel-sweep/SKILL.md` + `kit/quickref.md` + `intel-sources-guide.md`].
- [ ] `keyword-opportunity.md` — fork-seeds downstream-propagation law; KD≠difficulty-to-you; lead-with-emotion read; intent→brain-layer map; opportunity-score transcribed verbatim under `Opportunity score (analyst judgement — label it)` (`demand × winnability × brand-fit`, `demand ≈ volume (log-scaled)`, `winnability ≈ (100−KD) tempered by DR`, quick-wins = high volume × low KD × high fit); Ahrefs cost-discipline (each call ≥50 units; matching-terms first, then keyword-overview only on the shortlist; top ~5 rivals; one pass per locale); KD field-name asymmetry (`keyword_difficulty` in site-explorer vs `difficulty` in keywords-explorer, both 0–100) [`intel-keywords/SKILL.md` + `kit/quickref.md` + `keyword-opportunity-guide.md`].

### Phase 3 — INDEX.md (written last)
- [ ] `# R0 Intel Method — Index`; `## Components` (the seven docs, one line each); `## Source map` table (component → mined source surfaces, = the source ledger); `## R0 spine` (brief → harvest → VOC/distillation → recon → sources → keyword opportunity → fork-seeds propagation).
- [ ] The spine names R0's produced-intel destination — the host client knowledgebase at `.spec/shared/business/` (`.claude/hooks/infrastructure/paths.ts` `businessDir()`) — and cross-references `.claude/skills/_shared/business-data-discovery.md`, without importing produces/handoff write-wiring.
- [ ] Contents-and-spine only: borrow the `digital-pr-angles/INDEX.md` shape but not its standing-reconciliation rule; no cross-library coherence, no OCEAN-seam resolution, no "always folder" claim (07s owns all three).

### Phase 4 — Verify + preserve
- [ ] **Negative (machinery-exclusion) scan** over `r0-intel-method/`: a greppable forbidden-content scan with an explicit fail list — no client fetcher/connector code, no secret-env tokens (`AHREFS_*`/`GSC_*` etc.), no breaker/HALT exit-code language, no inputs/produces/handoff frontmatter keys, no execution-lane references, no `SKILL.md`.
- [ ] **Positive (method-fidelity) checks** against the source ledger: each component's acceptance-critical rules are present (a scan cannot prove fidelity) — opportunity-score formula + analyst-judgement label verbatim; OCEAN measurement primitive cross-referenced to 02p, not re-transcribed; capability reasoning present without the registry implementation; every body-only norm above present.
- [ ] Reproducibility check: each R0 method is reproducible from the folder alone.
- [ ] Cross-references to 01p (brain-layer/valence), 02p (OCEAN primitive), `.spec/shared/business/`, and `.claude/skills/_shared/business-data-discovery.md` are present and well-formed; the 02p target is recorded as a forward reference if 02p has not landed.
- [ ] Preservation: no sibling leaf folder and no `persuasion-doctrine` worktree touched; folder shape matches the `INDEX.md` + component-`.md` pattern; no universal "always folder" claim written into `INDEX.md`.

## Review Addendum

None yet. The checking phase (`C-fix`) populates this if the review finds repairs; it is the repair checklist source of truth at that point.

## Regression Checklist

- [ ] Forbidden-content scan passes (no machinery surfaces per Phase 4 negative scan).
- [ ] All seven body-only norms enumerated in the planning brief survive the extraction (Phase 4 positive fidelity checks).
- [ ] Opportunity-score formula, log-scaled demand, and the analyst-judgement label are present verbatim.
- [ ] OCEAN application lives here; the measurement primitive is a 02p cross-reference, not a re-transcription.
- [ ] `intel-sources.md` names the breaker-vs-doctrine split; the non-substitution doctrine is kept and the breaker/HALT mechanics are dropped.
- [ ] `INDEX.md` is contents-and-spine only (no cross-library coherence, no OCEAN-seam resolution, no "always folder" generalization).
- [ ] No sibling leaf folder or the `persuasion-doctrine` worktree was modified.

## Rollout Notes

- No worktree exists for this leaf; all writes land in the main checkout `D:/Code/Tamdoma/tamdoma-framework`. The `persuasion-doctrine` (01p) worktree is a sibling's and is out of scope.
- The 02p OCEAN measurement-primitive cross-reference may not resolve until 02p lands; record it as a forward reference rather than inlining the primitive. 07s reconciles it.
- 07s owns cross-library coherence, the 02p/04p OCEAN seam, and any generalization of the breadth-driven folder decision; this leaf must not pre-empt those.
- The source ledger is a process control, not a deliverable file; it materializes only as the `INDEX.md` `## Source map`.

## Done Means

The full R0 intel method (intake → keyword opportunity, including every SKILL.md-body-only norm) exists engine-free as the concept directory `.claude/skills/_shared/libraries/r0-intel-method/` (seven per-stage components + lightweight `INDEX.md`), machinery stripped, both the negative machinery scan and the positive fidelity checks pass, and the leaf is ready for the 07s coherence pass.

## Grounding Anchors

- `.claude/docs/reference-index.md` (configured grounding index)
- `.claude/skills/_shared/libraries/` (target landing home; folder-per-concept convention; `INDEX.md` confirmed as the multi-doc entry-doc form)
- `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` (nearest layout template: `# Title — descriptor`, `## Source files`, source-map table, status section)
- `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md` (host doc-style confirmation)
- `.claude/hooks/infrastructure/paths.ts` (`businessDir()` resolves `.spec/shared/business`)
- `.claude/docs/framework-overview.md` (`.spec/shared/business/` = brand/goals home)
- `.claude/skills/_shared/business-data-discovery.md` (business-data discovery convention to cross-reference)
- `issues/.scripts/lifecycle.ts` (lifecycle gate `I-draft → I-synth → I-ready`)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/` (extraction source; eight surfaces confirmed across the six `intel-*` skills)

## Doc/Code Tensions

- **`INDEX.md` vs `README.md` entry-doc form:** all six multi-doc concept folders use `INDEX.md` (`digital-pr-angles/`, `humanizer-contract/`, `humanizer-validator/`, `image-slot-coverage/`, `impeccable-design-contract/`, `mockup-paragraph-coverage/`); `README.md` (`motion-vocabulary/`) and the bare named doc (`copywriting/joanna-wiebe-methodology.md`) are single-doc forms only. Resolved (confirmed): the planning choice of `INDEX.md` matches the live multi-doc convention.
- **Nearest template carries machinery:** `digital-pr-angles/` is the nearest layout template but ships a `SKILL.md`/`kit/` and a heavy standing-reconciliation rule in its `INDEX.md`. Resolved: reuse its index-plus-components shape only; exclude the skill/kit surfaces and the reconciliation engine by explicit constraint.
- **Source ledger as artifact:** a standalone generated ledger file would be a parallel artifact with drift risk. Resolved: the ledger is a re-read discipline materialized only as the `INDEX.md` `## Source map`.
- No divergence observed during the implementation grounding pass; the planning-pass tensions (SKILL.md duality, capability-vs-registry, breaker-vs-doctrine, host-structure convention, opportunity-score fidelity, OCEAN double-ownership, client-knowledgebase destination, source-relative anchors) remain resolved as recorded in `planning/plan.md` and are inherited unchanged.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Implementation synthesis: merged both implementation consultant independent positions + both rebuttal addendums into this execution brief, judged against host-codebase fit and the inherited `planning/plan.md` decision. Broad convergence — no structural fork. Resolutions adopted: (a) this synthesis pass IS the scaffold rewrite, not a standalone implementation risk (Claude's tempering of Codex's lead framing), so the brief is now an executable contract rather than placeholders; (b) four-phase ordered execution with spine-order authoring and `INDEX.md` written last (Claude), folded onto Codex's two-step shape; (c) the source ledger is the `INDEX.md` `## Source map` plus a re-read discipline, not a separate artifact (both); (d) verification is both a negative greppable machinery-exclusion scan and positive method-fidelity checks (both); (e) compact/table-driven prose allowed but bounded against under-extraction (both); (f) `INDEX.md` borrows the `digital-pr-angles/` shape but not its reconciliation engine (INDEX scope-creep guard). No residual fork; decision final, awaiting approval to mark execution-ready (`I-synth → I-ready`).
