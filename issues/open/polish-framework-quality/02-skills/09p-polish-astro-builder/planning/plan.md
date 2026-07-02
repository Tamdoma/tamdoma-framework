# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/09p-polish-astro-builder/`

## User Intent Snapshot

Polish dev-build-astro alone (~19.3k lines; the largest single skill).

- Requested change: bring `.claude/skills/dev-build-astro/` up to quality-standards Parts I–II with builds, gates, and HALT semantics byte-identical.
- Outcome sought: identical builds with decomposed oversized scripts and tighter phase prose.
- Why this matters now: this is the framework's densest single surface — 11 registered blocking gates, a 25-check architecture verifier, and the content-extraction contract every website build flows through.
- Constraints and exclusions: seed Operator-Locked Decisions bind; all gate names, HALT codes, and contract strings frozen.
- Decision trigger: operator grill rounds locked all forks (2026-07-01); planning debate resolved all consultant forks (2026-07-02).

## Observed Symptom

The build pipeline's verifier scripts and phase prose are the framework's densest single surface.

Concretely: `verify-astro-architecture.js` (2,661 lines, checks 1–25, a ~540-line `main`, exports `checkInlineUrlSynthesis` and `checkHeadSlotCarrier`), `verify-composition-coverage.js` (1,752 lines, ~640-line `main`; composition, section-shape, dataSource, image-prop, N:1 derived keys), eight more gate scripts, `subroutines/phases/` (4,278 markdown lines including the deliberately monolithic 1,500-line `whole-skill-default.md`, content-extraction with the §C N:1 spec, image-prop-wiring, media-asset-integration), analytics consent lifecycle, typed-nav and schema-graph render contracts, kit templates.

## Expected Behavior

Identical builds, gates, and HALT semantics with decomposed oversized scripts and tighter prose.

Observable end state: all `test:*` dev-build-astro runners and self-tests green; every HALT (`SECTION_FIELD_EMPTY`, `IMAGE_PROP_*`, `N1_SOURCE_*`, etc.) fires identically; kit contracts verbatim; emitted-template bytes unchanged unless proven identical.

## Scope Of The Leaf

.claude/skills/dev-build-astro/** excluding fixtures and test corpora.

Named surfaces: SKILL.md, subroutines/, libraries/, kit/ (contracts + templates), scripts/ (all 22 verify-*.js, analytics-id-rules.js), verification-gates.json (structure frozen). `test/` and `scripts/fixtures/` corpora excluded.

## Non-Goals

- No check semantics changes in any verifier; no HALT/gate/contract-string changes; no verification-gates.json edits.
- No kit-template byte drift without a byte-identical fixture-build proof — this includes comment additions or edits, since kit templates are copied into deliverables and any byte change is output drift.
- No edits to shared libraries (leaf 05) or design contracts (leaf 08) this skill cites.
- No new fixture corpora for the three uninstrumented gates (`verify-mockup-fidelity.js`, `verify-metadata-boundary.js`, `verify-astro-data-granularity.js`); their local helper duplicates stay in place as deferred findings.
- No silent resolution of the two pre-existing prose/gate behavior forks (report-checklist drift, Phase 18 markdown-leak check); they ship as operator escalations or documented divergences per Decision 16.

## Deliverables

- Decomposed, polished verifier scripts: the two giant verifiers split into check-cluster modules behind their unchanged `.js` CLI entry points, with a within-leaf `scripts/lib/` helper module seeded from the architecture verifier's own decomposition.
- Three-tier frozen-token map artifact (byte-exact stdout / assertion-matched strings / prose-cited contract sentences).
- Polished phase, SKILL.md, and libraries prose to quality-standards Part II with all contract sentences frozen.
- Parity notes per changed file; before/after gate runtimes; deferred-findings ledger; index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index dev-build-astro rows (12+ entries), package.json test:* runners for this skill, both planning consultant positions plus both rebuttal addendums and the operator-requested round-2 debate.

## Findings

- `scripts/` holds 22 CommonJS `.js` files (~7,700 lines) dominated by the two giants; `verification-gates.json` registers 11 blocking gates; the architecture verifier runs checks 1–25 and exports `checkInlineUrlSynthesis` (imported by `verify-route-source-fixtures.js:35`) and `checkHeadSlotCarrier` (no external importer; frozen as public contract surface).
- Dual-runtime reality: registered gates are spawned via `process.execPath` inside a Bun hook (`.claude/hooks/posttool/posttool-skill.ts:277`), but every dev-build-astro fixture runner in `package.json` invokes the same scripts through Node. Any module the `.js` entrypoints load must work under both runtimes — this is the binding constraint on TS conversion.
- Freeze strengths are not uniform: `test/*/expected.txt` freezes byte-exact stdout on the canonical-data-source lane; fixture runners assert matched strings; `kit/contracts.md` §C sentences are prose-cited frozen tokens. The frozen map must carry all three tiers.
- Duplication debt: `walkFiles` is copy-pasted ×5 across verifiers; component-map loading exists on five independent paths (including three different in-check load paths at architecture checks 16/17/18 whose tolerances may differ deliberately). The architecture verifier's `main` performs ~15 directory walks per run, with `walkFiles` called inside loops — a measurable warm-path cost (Decision 6).
- Verification instruments are unevenly distributed: the two giants are densely instrumented (eight package runners plus self-test lanes), while `verify-mockup-fidelity.js`, `verify-metadata-boundary.js`, and `verify-astro-data-granularity.js` have no self-test lane and no package runner.
- Deferred-defect inventory (log, don't fix — each changes gate outcomes): silent catches in both giants (several `catch(_){return p}` on component-map reads let an unreadable map silently pass); `extractTsCompositionSections` uses a regex heuristic flagged `ambiguous=true` although babel is already a dependency of the same file.
- Live prose forks: the POST-EXECUTION VERIFICATION REPORT checklist at `whole-skill-default.md:1415` is a stale subset of `verification-gates.md:226`; Phase 18's manual markdown-leak grep at `whole-skill-default.md:1400` diverges from `verify-markdown-leak.js`. Both are behavior questions, not cleanup typos.
- Template↔verifier lockstep: architecture checks 22/23/25 assert exact patterns emitted by `pattern-layout-template.astro`, `pattern-motion-observer.js`, and `pattern-motion-styles.css`; `pattern-layout-template.astro` already carries comments today, so the operative rule is byte-identity, not comment prohibition.
- `test:image-prop-wiring` participates in the `hooks:verify` chain, so a composition-coverage regression breaks the leaf-01/02/03 verification loop, not just this skill. `verify-composition-coverage.js:87` loads `_shared/schemas/section-shape-contract.ts` (leaf 05 surface) at runtime — a pinned cross-leaf coupling with a re-run trigger if leaf 05 lands first.

## Recommended Direction

Split oversized verify scripts within-leaf; Part II for phase/subroutine prose; kit templates need output-parity proof.

Judge synthesis of both consultant positions and rebuttals, all forks resolved on evidence:

- Both consultants converged on the load-bearing shape: `.js` CLI entrypoints stay as compatibility shells with `verification-gates.json` untouched; decomposition follows real check clusters; fixture runners gate every move; prose polish freezes contract strings.
- Decomposition boundaries (merged): `verify-composition-coverage.js` splits into required-section-fields, canonical-dataSource, image-prop predicates, N:1 derived-key handling, TS-composition extraction, and CLI/report orchestration — matching its fixture-runner partition. `verify-astro-architecture.js` splits by check family — structure/layout (including the template-lockstep trio), content/rendering, CSS/font/motion/layout, URL/route synthesis (including `checkInlineUrlSynthesis`), head-slot carrier, and CLI/report assembly — with the exported checks split last so the public surface stays obvious, the `main` reduced to orchestration over a check registry, and check numbering plus verdict output byte-stable.
- Sequencing (Codex's staging, sharpened by round-2 evidence): decompose the architecture verifier first and seed `scripts/lib/` from inside its own decomposition; migrate `verify-composition-coverage.js` second. The three uninstrumented smaller gates keep their local `walkFiles` copies as documented deferred duplicates — migrating them without an acceptance instrument is unverifiable churn. If check 16/17/18 component-map tolerances differ, keep thin wrappers over one reader with the differences explicit rather than forcing one semantic shape. The single-walk file-inventory refactor rides the architecture split with before/after runtimes.
- JS→TS (converged): allowed per module after parity evidence, never required. Evidence bar: the Node-run fixture lane AND the Bun-spawned gate lane both green for every module the `.js` entrypoints load. Where the bar is not met, the module stays CommonJS and the no-conversion reason is recorded (Decision 10 satisfied by justification).
- Prose (merged): sequence libraries → SKILL.md → phase subroutines; `whole-skill-default.md` polished in place (its monolithic shape is documented intent at its header, `:58`); the two behavior forks escalate to the operator or ship as documented divergences; command repetition (×7 architecture-verifier invocations) and the parsing pseudo-code duplication of `content-extraction.md` are pointerized only where the executed context permits the pointer to resolve.
- Templates (converged, precise form): untouched unless a change carries a byte-identity proof; the check-22/23/25 lockstep is documented in the plan and parity notes, not annotated into the templates.

## Decision Framing

- Decomposition boundaries for the two giant verifiers — resolved: merged check-cluster map above.
- Whether converting decomposed verifiers to TS in the same pass is net-positive churn — resolved: per-module, evidence-gated by the dual-runtime bar, never required.
- Inherited decisions settled; not re-opened. No open fork requires an operator call.

## Detailed Checklist

Workstream A — inventory and baseline:
- [ ] Enumerate all 22 scripts with line counts, exports, and self-test lanes; record which gates have fixture runners and which three have none.
- [ ] Build the three-tier frozen-token map: byte-exact stdout paths (canonical-data-source lane `expected.txt`), assertion-matched strings (all fixture runners), prose-cited contract sentences (`kit/contracts.md` §C, `IMAGE_PROP_*` ownership text, `SECTION_FIELD_EMPTY` wording), plus all 11 gate ids, ~25 HALT codes, and both verifier exports.
- [ ] Baseline: full dev-build-astro test:* runner family plus `hooks:verify` green; record per-gate runtimes (Decision 6); note `bun run framework:verify` as the umbrella baseline.
- [ ] Pin the `section-shape-contract.ts` runtime load as a leaf-05 coupling with a re-run trigger if leaf 05 lands first.

Workstream B — verifier decomposition (entrypoints stay `.js`; `verification-gates.json` untouched):
- [ ] Decompose `verify-astro-architecture.js` first: seed `scripts/lib/` (file-walking, component-map reading) from within its own split; check clusters as merged map above; exported checks split last; `main` becomes orchestration over a check registry; check numbers, verdicts, and stdout byte-stable; `checkInlineUrlSynthesis` and `checkHeadSlotCarrier` exports preserved from the entrypoint.
- [ ] Single-walk file-inventory refactor with before/after runtimes; if check 16/17/18 load-path tolerances differ, thin wrappers over one reader with differences explicit.
- [ ] Decompose `verify-composition-coverage.js` second along its fixture-runner partition (required fields, canonical dataSource, image-prop, N:1 derived keys, TS-composition extraction, CLI/report).
- [ ] Leave `walkFiles` copies in the three uninstrumented gates; record them in the deferred ledger.
- [ ] Preserve silent-catch lenient semantics byte-for-byte; log each site in the deferred ledger.
- [ ] TS conversion per module only after dual-runtime parity proof (Node fixture lane + Bun gate lane green); otherwise stay CommonJS with a recorded justification.
- [ ] Run the affected fixture runners after each cluster move; run `hooks:verify` at every Workstream-B checkpoint.

Workstream C — prose polish:
- [ ] Libraries → SKILL.md → phase subroutines to Part II; `whole-skill-default.md` polished in place; contract sentences and HALT-adjacent wording frozen per the token map.
- [ ] Escalate or document the two behavior forks: report-checklist drift (`whole-skill-default.md:1415` vs `verification-gates.md:226`) and Phase 18 markdown-leak divergence (`whole-skill-default.md:1400` vs `verify-markdown-leak.js`); do not silently resolve either.
- [ ] Pointerize the ×7 architecture-verifier command repetition and the parsing pseudo-code duplication only where the executed context resolves the pointer; otherwise sync verbatim and log the dual-maintenance burden.
- [ ] Cosmetics: step-casing, heading-inside-emphasis, uppercase emphasis tokens — Part II §4 pass with HALT-adjacent wording untouched.

Workstream D — verification and preservation:
- [ ] Full dev-build-astro test:* family + all repo gates + `hooks:verify` green; frozen-token grep-diff empty across all three tiers.
- [ ] Kit template bytes unchanged (or byte-identity proofs attached); check-22/23/25 lockstep documented in parity notes.
- [ ] Gate runtimes equal or better than baseline; parity note per changed file.
- [ ] Deferred ledger complete: silent catches, regex-vs-babel extraction proposal, three unmigrated walker duplicates, both prose divergences (if operator defers), and any modules left unconverted with reasons.

## Acceptance Criteria

All dev-build-astro fixture runners and gates green; parity note per changed file.

Checkable: the full test:* family and `hooks:verify` exit 0; three-tier token diff empty; decomposition preserves every check number, verdict, and both entrypoint exports; gate runtimes equal or better; kit template bytes unchanged or proven identical; both prose behavior forks escalated or documented, never silently resolved.

## Constraints And Exclusions

All gate names, HALT codes, and contract strings frozen; emission templates need byte-identical proof.

Binding operator-locked decisions: 1, 2, 4, 5, 6 (gates are the hot-adjacent paths here), 7, 8, 9, 10 (activated by restructuring; satisfied per module by conversion-with-proof or recorded justification), 12, 16, 19, 20 (see seed). `.js` CLI entrypoints and `verification-gates.json` registered paths stay stable; any module loaded by an entrypoint must work under both Node (fixture runners) and Bun (gate spawns).

## Done Means

The framework's largest skill conforms or carries justifications, its entire runner family is green, and build behavior is provably unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`
- `.claude/skills/dev-build-astro/kit/contracts.md`
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/hooks/posttool/posttool-skill.ts`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- Planning brief said `dev-build-astro` has ten registered gates; live `verification-gates.json` registers 11 blocking gates. Resolved term: 11 registered blocking gates (now integrated throughout this brief).
- Planning brief described the architecture verifier as checks 1-24 plus one export; live surface runs checks 1-25 and exports both `checkInlineUrlSynthesis` and `checkHeadSlotCarrier`. Resolved term: checks 1-25 and both exported helpers preserved.
- The seed's "decomposed oversized scripts" outcome met a dual-runtime constraint the docs do not state: gates spawn under Bun while fixture runners invoke through Node. Resolved: any module loaded by a `.js` entrypoint must be loadable under both runtimes; TS conversion is per-module and evidence-gated.
- `whole-skill-default.md:1415` verification checklist is a stale subset of `verification-gates.md:226`; Phase 18's manual markdown-leak grep diverges from `verify-markdown-leak.js`. Both recorded as behavior forks requiring operator escalation or documented divergence, not silent polish.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
- Planning synthesis merged both consultant positions, both rebuttal addendums, and the operator-requested round-2 debate; all forks resolved on evidence, no operator call outstanding (2026-07-02).
