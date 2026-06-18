# Position

This is an authoring-only extraction. The planning decision is settled (concept directory `.claude/skills/_shared/libraries/r0-intel-method/`, seven per-stage component docs + a lightweight `INDEX.md`, mine bodies + kits, keep the non-substitution doctrine, drop the breaker/HALT mechanics, transcribe the opportunity-score verbatim, cross-reference 02p for the OCEAN measurement primitive). The implementation job is therefore not to re-decide structure but to execute the extraction in an order that (a) defeats the dominant failure mode — under-extraction — and (b) lands docs that read like the existing host library, not like the source repo's skill machinery.

Two live facts from this grounding pass sharpen the execution plan beyond what planning recorded:

1. **`INDEX.md` is confirmed as the correct entry-doc name, not a guess.** Every multi-doc concept folder in the host library uses `INDEX.md` — `digital-pr-angles/`, `humanizer-contract/`, `humanizer-validator/`, `image-slot-coverage/`, `impeccable-design-contract/`, `mockup-paragraph-coverage/`. `README.md` (`.claude/skills/_shared/libraries/motion-vocabulary/README.md`) and the bare named doc (`.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md`) are the *single-doc* forms only. The planning choice matches the live multi-doc convention exactly.

2. **The nearest live template for this leaf's shape is `digital-pr-angles/`** (`.claude/skills/_shared/libraries/digital-pr-angles/`): flat component `.md` docs + an `INDEX.md` that opens `# <Title> — <descriptor>`, carries a `## Source files` bullet list (one line per component) and a provenance/source-map table. Our folder is that pattern minus the `SKILL.md` and `kit/`/`scripts/` — the engine machinery this leaf excludes. No existing folder is a perfectly pure multi-doc *knowledge-only* concept (every multi-doc folder today carries either a `SKILL.md` or a `kit/`+`scripts/`), so the absence-of-primitive is real: we reuse the dominant `INDEX.md` + component-`.md` layout and omit the skill/kit surfaces by constraint, rather than inventing a new layout.

The source ledger is now confirmed against the live source tree (`D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/`): all six `intel-*` skills and the eight mined surfaces below exist. `intel-mine-voc` bundles both VOC and distillation (it owns both `voc-mining-guide.md` and `input-distillation-guide.md`), so two component docs draw from that one skill.

# Recommended Direction

Execute in four ordered phases. Write components in R0 spine order so forward cross-references resolve as they are written; write `INDEX.md` last so its source map and component list describe what actually landed; verify before declaring done.

**Source ledger (re-read each source fully before writing its component — anti-under-extraction):**

| Component doc | Source surfaces (under `7r-extract/.claude/skills/`) |
|---|---|
| `brief-intake.md` | `intel-ingest-brief/SKILL.md`, `intel-ingest-brief/kit/quickref.md` (no library file exists) |
| `harvest-to-saturation.md` | `intel-harvest/SKILL.md`, `intel-harvest/libraries/harvest-plan-guide.md` |
| `voc-mining.md` | `intel-mine-voc/SKILL.md`, `intel-mine-voc/kit/quickref.md`, `intel-mine-voc/libraries/voc-mining-guide.md` |
| `input-distillation.md` | `intel-mine-voc/SKILL.md`, `intel-mine-voc/libraries/input-distillation-guide.md` |
| `recon.md` | `intel-recon/SKILL.md`, `intel-recon/kit/quickref.md`, `intel-recon/libraries/recon-collect-guide.md`, `intel-recon/libraries/serp-recon-guide.md` |
| `intel-sources.md` | `intel-sweep/SKILL.md`, `intel-sweep/kit/quickref.md`, `intel-sweep/libraries/intel-sources-guide.md` |
| `keyword-opportunity.md` | `intel-keywords/SKILL.md`, `intel-keywords/kit/quickref.md`, `intel-keywords/libraries/keyword-opportunity-guide.md` |

**Phase 1 — Directory + ledger.** Create `.claude/skills/_shared/libraries/r0-intel-method/` (empty). Pin the ledger above. Do not author a `SKILL.md`, `kit/`, or `scripts/` inside it.

**Phase 2 — Component docs, spine order.** Author the seven docs in this sequence: `brief-intake.md` → `harvest-to-saturation.md` → `voc-mining.md` → `input-distillation.md` → `recon.md` → `intel-sources.md` → `keyword-opportunity.md`. For each: re-read its ledger sources, then write engine-free prose mirroring host doc style (`# Title`, one-line purpose, `##` sections, markdown tables for taxonomies/rubrics — the style used across `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md` and the `digital-pr-angles/` component docs). Strip every inputs/produces/handoff frontmatter block, execution-lane reference, client fetcher/connector call, and secret-env reference at transcription time, not in a later pass.

**Phase 3 — `INDEX.md`.** Write last, modeled on `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`: `# R0 Intel Method — Index`, a `## Components` bullet list (the seven docs, one-line each), a `## Source map` table (component → mined source surfaces), and a `## R0 spine` section (brief → harvest → VOC/distillation → recon → sources → keyword opportunity → fork-seeds propagation). The spine names R0's produced-intel destination — the host client knowledgebase at `.spec/shared/business/` (`.claude/hooks/infrastructure/paths.ts` `businessDir()`) — and cross-references `.claude/skills/_shared/business-data-discovery.md`, without importing produces/handoff write-wiring. Contents-and-spine only: no cross-library coherence, no OCEAN-seam resolution (07s owns both).

**Phase 4 — Verify + preserve.** Run the forbidden-content scan, the reproducibility check, and the fidelity checks below before calling the leaf done.

# Risks

- **Under-extraction (dominant).** A library-only reading drops the body-only norms (brief-intake categories, saturation cutoff, market-voice/gaps taxonomy, valence taxonomy, priming + relatability-fuel, KD≠difficulty, opportunity-score). Mitigation: the per-component source ledger plus a mandatory full re-read of each source before its prose; the ledger explicitly includes `SKILL.md` bodies and `kit/quickref.md`, not just `libraries/`.
- **Machinery leak.** The source `intel-sweep/SKILL.md` and `intel-keywords/SKILL.md` carry the Ahrefs breaker/HALT exit-code mechanics, and every skill carries inputs/produces/handoff frontmatter and execution-lane wiring. Mitigation: a forbidden-content grep over the new folder (Phase 4) that fails on client code, secret-env tokens, breaker/HALT exit-code language, frontmatter keys, and any `SKILL.md`.
- **Opportunity-score drift.** Paraphrasing turns a labeled estimate into an apparent measured metric. Mitigation: transcribe `demand × winnability × brand-fit`, `demand ≈ volume (log-scaled)`, `winnability ≈ (100−KD) tempered by DR` verbatim under the `Opportunity score (analyst judgement — label it)` header, and assert it in the fidelity check.
- **OCEAN double-transcription.** Re-transcribing 02p's measurement primitive (lexicon, `MIN_HITS=3`, score/half/range math) into `input-distillation.md` duplicates ownership. Mitigation: `input-distillation.md` holds only the OCEAN *application* rules and cross-references 02p for the primitive. The cross-reference target may not resolve until 02p lands; record it as a forward reference for the 07s coherence pass rather than inlining the primitive to make it resolve.
- **`INDEX.md` scope creep.** Easy to drift the index into cross-library reconciliation (the `digital-pr-angles/INDEX.md` template carries a heavy provenance/reconciliation table). Mitigation: keep ours contents-and-spine only; 07s owns coherence and the OCEAN seam.
- **Wrong checkout.** No active issue worktree exists, so all authoring lands in the main checkout `D:/Code/Tamdoma/tamdoma-framework`. Confirm the resolved output path is under `_shared/libraries/r0-intel-method/` before writing; do not touch sibling leaf folders.

# Simpler Alternative

The flat single-doc `r0-intel-method.md` was the simpler shape and is already rejected on host-fit (six multi-doc precedents all foldered). Within the chosen directory, two execution simplifications are available and one is rejected:

- **Adopted:** generate `INDEX.md` from the finished components (write it last) rather than maintaining it in parallel — fewer drift points, accurate source map.
- **Rejected:** collapsing `voc-mining.md` + `input-distillation.md` into one doc because they share the `intel-mine-voc` source skill. Planning settled seven discrete components that mirror the source's six-skill partition so 07s gets stage-addressable cross-reference handles; collapsing them would re-open that decision. Keep seven.

# Checklist

### Phase 1 — Directory + ledger
- [ ] Create `.claude/skills/_shared/libraries/r0-intel-method/`; confirm the path resolves under the main checkout, not a sibling leaf.
- [ ] Pin the source-ledger table; for each component, list its exact source surfaces under `7r-extract/.claude/skills/`.
- [ ] No `SKILL.md`, `kit/`, or `scripts/` inside the folder.

### Phase 2 — Component docs (spine order; re-read sources first)
- [ ] `brief-intake.md` — 7 intake categories + the "unknown — to gather in R0 intel" hypothesis-labeling rule [`intel-ingest-brief/SKILL.md` + `kit/quickref.md`].
- [ ] `harvest-to-saturation.md` — per-source depth-floor table; novelty cutoff (<10% new docs stops a source class); brain-layer tagging; SERP-map strategic fallback; depth-of-research as a trust signal; full pass per locale (no auto-translate); premium competitor count 8–15 [`intel-harvest/SKILL.md` + `harvest-plan-guide.md`].
- [ ] `voc-mining.md` — market-voice teardown + gaps taxonomy (content / unanswered-questions / message / trust / whitespace); VOC source-selection heuristics; vocabulary map (customer ↔ brand/industry ↔ "use in copy?") + theme ranking by frequency × intensity [`intel-mine-voc/SKILL.md` + `kit/quickref.md` + `voc-mining-guide.md`].
- [ ] `input-distillation.md` — 16 inputs; old→limbic→new priming (old+limbic primary); verbatim relatability-fuel designation; one-line prescription-seed per input; confidence-tagging; OCEAN *application* rules (two profiles brand+audience, Neuroticism-affect-only with topical-fear→trust-ledger, self-presented·directional fallback, per-series "insufficient", refine-within-range); archetype classification (dominant + supporting from the 12-archetype set); Schwartz awareness-stage read. Cross-reference 02p for the lexicon + `MIN_HITS=3` + score/half/range math; do not re-transcribe [`intel-mine-voc/SKILL.md` + `input-distillation-guide.md`].
- [ ] `recon.md` — four tagging axes (theme/intent/valence/brain-layer); valence taxonomy (pain·fear, desire·aspiration, trust·distrust, delight·pride); breadth-first-then-distill; SERP-features checklist; PAA tree expansion 1–2 levels (every gap pairs with an opportunity); serp-map roll-up synthesis [`intel-recon/SKILL.md` + `kit/quickref.md` + `recon-collect-guide.md` + `serp-recon-guide.md`].
- [ ] `intel-sources.md` — direct-vs-indirect indicator taxonomy; Ahrefs non-substitution doctrine + graceful-degradation (Ahrefs absent → estimate from native SERP + visible backlinks, mark "estimate"; GSC absent → infer demand, mark "estimate"; halt only on total source absence); mandatory per-row snapshot provenance (kind / source / date); **name the breaker-vs-doctrine split** (source runtime hard-blocks on absent Ahrefs; portable method labels-as-estimate). Drop the breaker/HALT exit-code mechanics [`intel-sweep/SKILL.md` + `kit/quickref.md` + `intel-sources-guide.md`].
- [ ] `keyword-opportunity.md` — fork-seeds downstream-propagation law; KD≠difficulty-to-you; lead-with-emotion read; intent→brain-layer map; opportunity-score transcribed verbatim under `Opportunity score (analyst judgement — label it)` (`demand × winnability × brand-fit`, `demand ≈ volume (log-scaled)`, `winnability ≈ (100−KD) tempered by DR`, quick-wins = high volume × low KD × high fit); Ahrefs cost-discipline (≥50 units/call, matching-terms then keyword-overview on the shortlist, top ~5 rivals, one pass per locale); KD field-name asymmetry (`keyword_difficulty` in site-explorer vs `difficulty` in keywords-explorer, both 0–100) [`intel-keywords/SKILL.md` + `kit/quickref.md` + `keyword-opportunity-guide.md`].

### Phase 3 — INDEX.md (written last)
- [ ] `# R0 Intel Method — Index`; `## Components` (seven docs, one line each); `## Source map` table (component → mined surfaces); `## R0 spine`.
- [ ] Spine names `.spec/shared/business/` as R0's produced-intel destination and cross-references `.claude/skills/_shared/business-data-discovery.md`; no produces/handoff write-wiring imported.
- [ ] Contents-and-spine only; no cross-library coherence, no OCEAN-seam resolution.

### Phase 4 — Verify + preserve
- [ ] Forbidden-content scan over `r0-intel-method/`: no client fetcher/connector code, no secret-env tokens (`AHREFS_*`/`GSC_*` etc.), no breaker/HALT exit-code language, no inputs/produces/handoff frontmatter keys, no execution-lane references, no `SKILL.md`.
- [ ] Reproducibility check: each R0 method (incl. every body-only norm above) is reproducible from the folder alone.
- [ ] Fidelity check: opportunity-score formula + analyst-judgement label present verbatim; OCEAN measurement primitive cross-referenced to 02p, not re-transcribed; capability reasoning present without the registry implementation.
- [ ] Cross-references to 01p (brain-layer/valence), 02p (OCEAN primitive), `.spec/shared/business/`, and `.claude/skills/_shared/business-data-discovery.md` are present and well-formed.
- [ ] Preservation: no sibling leaf folder touched; folder shape matches the `digital-pr-angles/` `INDEX.md` + component-`.md` pattern; no universal "always folder" claim written into `INDEX.md` (07s owns that generalization).

## Rebuttal Addendum

Responding to Codex's independent implementation position. The two positions converge almost completely — the eight-file engine-free concept directory, the source-ledger re-read discipline, the breaker-vs-doctrine split, verbatim opportunity-score, OCEAN application-here + cross-reference-02p, and `.spec/shared/business/` named in the spine are all shared. I have no structural disagreement. The notes below are severity-ordered sharpenings, not objections.

1. **Temper the "rewrite the scaffold first" framing — it is the normal synthesis pass, already gated, not a special pre-step risk.** Codex's lead risk and first checklist item are that `implementation/plan.md` is still "Pending planning approval" and must be rewritten before execution. That is true but it is exactly what the implementation *synthesis* pass does next in the workflow; the scaffold state is the expected look of `I-draft`, not a defect. The danger Codex describes — an implementer working from the placeholder — can only fire if `implement-issue` runs before synthesis, and the lifecycle gate forbids that: execution runs at `I-ready`, reached only via `I-draft → I-synth → I-ready` (`issues/.scripts/lifecycle.ts`). Smallest fix: treat the scaffold rewrite as the synthesis deliverable it already is, rather than elevating it to a standalone implementation risk.

2. **Pin the authoring order Codex leaves unspecified: components in R0 spine order, `INDEX.md` written last.** Codex's two-step shape (synthesis rewrites the plan, then implementation creates files) is order-agnostic about the files themselves. Writing the seven components in spine order (`brief-intake` → … → `keyword-opportunity`) lets each forward cross-reference resolve as it is written, and writing `INDEX.md` last makes its `## Source map` and component list describe what actually landed rather than what was planned. This is additive to Codex's plan, not a contradiction.

3. **Make the machinery-leak check a concrete forbidden-content scan, not a manual read.** Codex's verify bullet ("Verify no `SKILL.md`, scripts, ... appears") states the right target but as an eyeball pass. Machinery leak is subtle — a stray inputs/produces/handoff frontmatter key, a `HALT`/exit-code reference, or an `AHREFS_*`/`GSC_*` token can survive a skim. The verification should be a greppable token scan over `.claude/skills/_shared/libraries/r0-intel-method/` with an explicit fail list (client fetcher/connector calls, secret-env tokens, breaker/HALT exit-code language, frontmatter keys, execution-lane refs, any `SKILL.md`).

4. **Confirm the "source ledger" is the `INDEX.md` `## Source map` plus a re-read discipline — not a separate artifact file.** Codex cautions against adding a standalone generated ledger artifact, and we agree: the ledger is a process control (re-read each source before its prose) that materializes only as the `## Source map` table inside `INDEX.md`. No separate ledger file should be created. Recording this so the synthesis brief does not mistakenly spawn one.

5. **Endorse Codex's compact/table-driven prose, but bound it: compactness must not drop the body-only norms.** Codex's allowed simplification — compact, table-driven stage files where the source is rubric-like — is correct and I adopt it. The guardrail: the dominant failure mode here is under-extraction, so a table cell must still carry every acceptance-critical rule (saturation cutoff, valence taxonomy, intent→brain-layer map, prescription-seed, market-voice/gaps, brief-intake categories, opportunity-score) and its source mapping. Compact is fine; omitted is not.

6. **Reinforcing host-fit evidence Codex did not surface: `INDEX.md` (not `README.md`) is the confirmed multi-doc entry-doc form.** Codex cited the general "mostly concept directories, one flat exception" convention but stopped there. The live check is sharper: all six multi-doc concept folders use `INDEX.md` (`.claude/skills/_shared/libraries/digital-pr-angles/`, `humanizer-contract/`, `humanizer-validator/`, `image-slot-coverage/`, `impeccable-design-contract/`, `mockup-paragraph-coverage/`), while `README.md` (`motion-vocabulary/`) and the bare named doc (`copywriting/joanna-wiebe-methodology.md`) are single-doc forms only. This strengthens — does not change — the shared eight-file decision and pins `digital-pr-angles/` as the nearest layout template (component `.md` + `INDEX.md`, minus the `SKILL.md`/`kit/` we exclude).

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Initial independent implementation position written against the synthesized `planning/plan.md`, grounded in the live source tree (`7r-extract/.claude/skills/`, eight surfaces confirmed) and the live host library convention (`INDEX.md` confirmed as the multi-doc entry-doc form across six precedents; `digital-pr-angles/` as the nearest layout template). Recommends a four-phase ordered extraction (directory + ledger → components in spine order → `INDEX.md` last → verify), with the source ledger as the anti-under-extraction control.
- Rebuttal addendum written against Codex's independent implementation position: broad convergence (eight-file engine-free directory, source-ledger discipline, breaker-vs-doctrine split, verbatim opportunity-score, OCEAN cut, `.spec/shared/business/` spine). Six severity-ordered sharpenings — temper the scaffold-rewrite framing (it is the gated synthesis pass), pin spine-order + `INDEX.md`-last authoring, make the machinery check a concrete forbidden-content scan, confirm the ledger is the `INDEX.md` source map not a separate artifact, bound Codex's compact-prose simplification against under-extraction, and add the `INDEX.md`-vs-`README.md` host-fit evidence.
