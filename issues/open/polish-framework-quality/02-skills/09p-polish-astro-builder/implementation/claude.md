# Position

The planning synthesis is execution-ready; nothing in it needs re-litigating. The implementation question is purely one of ordering, checkpoint mechanics, and artifact placement. My position: execute in five ordered stages (baseline capture → architecture-verifier decomposition → composition-coverage decomposition → prose polish → final parity sweep), with a byte-level stdout parity harness built in stage 0 and re-run at every checkpoint, and with all issue-side artifacts (frozen-token map, parity notes, deferred ledger) living in this issue root rather than inside the skill folder, since `.claude/skills/dev-build-astro/` contents are shipped skill surface indexed by `.claude/docs/reference-index.md`.

Live re-verification for this pass: `scripts/` holds 24 files totaling 7,832 lines; `verify-astro-architecture.js` is 2,661 lines and `verify-composition-coverage.js` is now **1,794 lines** — the planning brief recorded 1,752, so the file has grown ~42 lines since the planning inventory and Workstream A's enumeration must be re-run fresh at execution start, not copied from planning `.claude/skills/dev-build-astro/scripts/`. The eight Node-invoked fixture runners and the `hooks:verify` chain (which embeds `test:image-prop-wiring`) are confirmed live, and `framework:verify` remains the umbrella that runs the dev-build-astro self-test lanes (`test:section-required-fields`, `test:canonical-data-sources`, `test:n1-content-source`, `test:analytics-id-gate`, `test:schema-conformance`, `test:sitemap-shape`, `test:nonindexable-archetypes`) `package.json`.

One position-level choice I take that the planning brief leaves open: **do not convert any module to TypeScript in this pass.** Planning allows per-module TS conversion behind the dual-runtime evidence bar (Node fixture lane + Bun gate lane green) but never requires it. The lowest-net-complexity execution keeps every extracted module CommonJS `.js`, records the Decision-10 justification once ("entrypoints are dual-runtime `.js`; conversion adds proof overhead with zero behavior gain in a byte-parity leaf"), and leaves TS migration as a deferred-ledger entry. This shrinks the diff, removes an entire class of runtime-mismatch risk, and fully satisfies Decision 10 via recorded justification `issues/open/polish-framework-quality/02-skills/09p-polish-astro-builder/planning/plan.md`.

# Recommended Direction

Ordered execution structure I recommend for `implementation/plan.md`:

**Stage 0 — baseline and parity harness (before touching any file).**
- Re-run the Workstream A inventory fresh: line counts, exports, self-test lanes for all 24 `scripts/` files; reconcile against the planning counts and note the composition-coverage growth.
- Build the parity harness: capture per-gate stdout (and exit codes) for every fixture lane into the issue worktree's scratch area, plus `git hash-object` of every `kit/` template. This is the before-image every later checkpoint diffs against.
- Build the three-tier frozen-token map as `implementation/frozen-tokens.md` in this issue root: tier 1 byte-exact stdout (canonical-data-source `expected.txt` lane), tier 2 assertion-matched strings (all eight fixture runners), tier 3 prose-cited contract sentences (`kit/contracts.md` §C, `IMAGE_PROP_*`, `SECTION_FIELD_EMPTY`), plus 11 gate ids, HALT codes, and both verifier exports.
- Record per-gate baseline runtimes (Decision 6). Confirm `bun run hooks:verify` and the dev-build-astro slice of `framework:verify` green before any edit.

**Stage 1 — decompose `verify-astro-architecture.js`.**
- Seed `scripts/lib/` from within this split: `lib/walk-files.js` and `lib/component-map.js` first, consumed only by the architecture verifier initially.
- Extract check clusters in dependency-safe order: structure/layout (with the check-22/23/25 template-lockstep trio), content/rendering, CSS/font/motion, URL/route synthesis, head-slot carrier, then CLI/report assembly; the exported `checkInlineUrlSynthesis` and `checkHeadSlotCarrier` move last so the entrypoint's `module.exports` surface never wavers mid-stage `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`.
- After each cluster extraction: re-run the parity harness diff (stdout byte-identical), the route-source fixture lane where the exported checks are involved, and `hooks:verify` at stage boundaries.
- Fold the single-walk file-inventory refactor into this stage with before/after runtimes; if check 16/17/18 component-map tolerances differ, keep thin wrappers over one `lib/component-map.js` reader with the differences stated in code.

**Stage 2 — decompose `verify-composition-coverage.js`.**
- Split along the fixture-runner partition: required-section-fields, canonical-dataSource, image-prop predicates, N:1 derived keys, TS-composition extraction, CLI/report. Adopt `scripts/lib/` walkers where semantics match; keep local behavior where they do not, with the difference documented.
- Checkpoint cadence: `test:section-required-fields`, `test:canonical-data-sources`, `test:n1-content-source`, `test:image-prop-wiring` after each module move; `hooks:verify` at stage end (this is the cross-leaf-visible gate — `test:image-prop-wiring` sits inside `hooks:verify`) `package.json`.
- Preserve every silent-catch site byte-for-byte; ledger each one.

**Stage 3 — prose polish (libraries → SKILL.md → phase subroutines).**
- Open the stage by raising the two behavior forks to the operator (report-checklist drift at `whole-skill-default.md:1415` vs `verification-gates.md:226`; Phase 18 manual markdown-leak grep vs `verify-markdown-leak.js`); if unanswered when the stage ends, ship both as documented divergences per Decision 16 — never silently resolve.
- Polish the 13 libraries (the 901-line performance-checklist down to the 199-line mockup guide), then SKILL.md (333 lines), then the phase subroutines with `whole-skill-default.md` (1,500 lines) polished in place `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`.
- Grep-diff against `implementation/frozen-tokens.md` after every file; pointerize the ×7 architecture-verifier command repetition only where the executed context resolves the pointer.

**Stage 4 — final parity sweep.**
- Full dev-build-astro `test:*` family, `hooks:verify`, and the `framework:verify` umbrella green; frozen-token grep-diff empty across all three tiers; `kit/` template hashes unchanged; runtimes equal or better than stage-0 baseline.
- Write `implementation/parity-notes.md` (per changed file) and `implementation/deferred-ledger.md` (silent catches, regex-vs-babel extraction, three unmigrated walker duplicates, unconverted-TS justification, prose forks if deferred) in this issue root; update `reference-index.md` rows only where a file's purpose line changed.

# Risks

- **Stdout ordering drift during decomposition** — the architecture verifier accumulates findings across ~15 directory walks; extracting clusters can reorder findings and silently break tier-1 byte parity. Mitigation: the stage-0 parity harness diffs full stdout after every cluster move, not just at stage ends.
- **Composition-coverage drifted since planning** (1,752 → 1,794 lines): another leaf or fix touched it. Risk of planning's cluster map being stale at the margins. Mitigation: stage-0 re-inventory diffs the live file against the planning-time assumptions before splitting.
- **Cross-leaf collision**: `verify-composition-coverage.js:87` loads `_shared/schemas/section-shape-contract.ts` (leaf 05 surface), and leaf 05 is in C-fix — it may land during this leaf's execution. Mitigation: pin the coupling at stage 0 and re-run the composition fixture lanes if leaf 05 merges mid-flight.
- **Check 16/17/18 tolerance flattening** — unifying component-map reads could erase deliberate per-check leniency. Mitigation: wrapper-per-check with explicit differences; parity harness covers the outcome.
- **Prose freeze misses** — a Part II tightening pass touching a tier-3 contract sentence. Mitigation: per-file grep-diff against the token map, not one end-of-stage sweep.

# Simpler Alternative

Polish prose only (Stages 3–4) and ship the two giants intact with the duplication ledgered. Rejected: decomposed oversized scripts are the seed's stated outcome for this leaf, and the parity harness makes the decomposition risk bounded; skipping it would defer the leaf's core deliverable, not simplify it.

A genuinely adopted simplification inside my position: no TS conversion this pass (see Position), and no new fixture corpora — the three uninstrumented gates stay untouched with local walker copies, exactly as planning locked.

# Checklist

- [ ] Stage 0: fresh 24-file inventory; parity harness (per-gate stdout capture + `kit/` hashes); `implementation/frozen-tokens.md` (three tiers, 11 gate ids, HALT codes, both exports); baseline runtimes; all lanes green pre-edit.
- [ ] Stage 1: `scripts/lib/{walk-files,component-map}.js`; architecture clusters extracted in order with exported checks last; single-walk refactor with runtimes; parity diff per cluster; `hooks:verify` at stage end.
- [ ] Stage 2: composition-coverage split along fixture-runner partition; shared walkers adopted only where semantics match; silent catches preserved and ledgered; four fixture lanes per move; `hooks:verify` at stage end.
- [ ] Stage 3: operator escalation of both prose forks first; libraries → SKILL.md → phases to Part II; per-file token grep-diff; pointerize only where context resolves.
- [ ] Stage 4: full family + `hooks:verify` + `framework:verify` green; token diff empty; template hashes unchanged; runtimes ≤ baseline; `implementation/parity-notes.md` + `implementation/deferred-ledger.md` written; index rows updated where purposes changed.
- [ ] No TS conversion; Decision-10 justification recorded in the deferred ledger.

## Rebuttal Addendum

Response to Codex's independent implementation position (its independent position only; its rebuttal not read).

**Where Codex is right and I adopt its framing.**

- Codex's opening process point — that `implementation/plan.md` is still a scaffold and must become a checkpointed execution contract before any code edit — is correct and I adopt it as the explicit output of I-synth. I add one clarification rather than a disagreement: the lifecycle already enforces this ordering structurally, since execution begins only at `I-ready`, which requires implementation synthesis plus operator approval; so the guard belongs in the synthesized plan's `Execution trigger`, not as an extra checklist mechanism `issues/.scripts/lifecycle.ts`.
- Codex's freeze-map step 1 usefully includes gate **arguments and timeout values** from `verification-gates.json` alongside ids and script paths — my stage 0 listed ids, HALT codes, and exports but not per-gate args/timeouts. That is a real omission on my side; the synthesized plan should carry Codex's fuller registry snapshot `.claude/skills/dev-build-astro/verification-gates.json`.
- Full agreement, no contest: decomposition order (architecture first, composition second), CommonJS-first modules, exported checks split last, `verification-gates.json` untouched, wrapper-per-check for divergent component-map tolerances, three uninstrumented gates left alone, silent catches preserved and ledgered, prose after verifier parity, template byte-identity default-untouched, both behavior forks escalated or documented.

**Where I push back or sharpen.**

- *Shared-helper extraction as a separate later step (Codex step 4) risks double churn.* Codex sequences "extract shared helpers one consumer at a time" as its own workstream after both decompositions. But `scripts/lib/` is seeded *from inside* the architecture split (Codex's own step 2 says so), and the composition split is the only other consumer this leaf permits — so adoption should happen *during* the stage-2 split, not as a third pass that re-opens freshly-parity-proven modules. My stages fold helper adoption into each decomposition; the synthesized plan should too, leaving no standalone "helper extraction" stage that touches settled files twice.
- *Fixture lanes alone under-cover byte parity; a stage-0 stdout parity harness closes the gap.* Codex's checkpoints rely on the fixture runners and self-test branches. Tier-1 byte-exact coverage, however, exists only on the canonical-data-source lane's `expected.txt`; most architecture checks have no byte-exact fixture, so a reordered finding or reworded verdict inside `main` would pass every runner Codex lists while still drifting observable gate output. My position's stage-0 harness — captured per-gate stdout plus exit codes diffed after every cluster move, and `git hash-object` over `kit/` — is the cheap instrument that makes "byte-identical" checkable everywhere, not only where a fixture happens to assert it `package.json`.
- *TS conversion: I go one step firmer than Codex's "optional and evidence-gated."* Codex restates the planning bar faithfully. My position converts nothing this pass: the evidence bar costs a dual-runtime proof per module and buys zero behavior change in a byte-parity leaf, so the lowest-net-complexity execution is all-CommonJS with one recorded Decision-10 justification and a deferred-ledger entry. This is not a contradiction of Codex — "evidence-gated, never required" contains "convert zero modules" — but the synthesized plan should state the default plainly so the implementer doesn't spend checkpoint budget proving conversions nobody asked for.
- *Codex's inventory is planning-time; the surface has already drifted.* My live re-count found `verify-composition-coverage.js` at 1,794 lines against planning's 1,752, which Codex's position does not register. This strengthens both of our stage-0 designs: the inventory and cluster map must be re-derived fresh at execution start, and the leaf-05 coupling (`section-shape-contract.ts`, leaf currently in C-fix) needs an explicit mid-flight re-run trigger in the plan.
- *Artifact placement needs deciding; Codex names parity-note artifacts but not their home.* I hold my position: frozen-token map, parity notes, and deferred ledger live in this issue root (`implementation/frozen-tokens.md`, `implementation/parity-notes.md`, `implementation/deferred-ledger.md`), never inside `.claude/skills/dev-build-astro/`, which is shipped skill surface indexed by `.claude/docs/reference-index.md`.

**Net.** No structural fork exists between the positions. Synthesis should take the shared five-stage skeleton, add Codex's fuller registry snapshot (args/timeouts) to stage 0, fold Codex's helper-extraction step into the two decomposition stages, adopt my parity harness and issue-root artifact placement, state all-CommonJS as the execution default with the Decision-10 justification, and pin the fresh-inventory and leaf-05 re-run triggers.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live surfaces (`scripts/` re-inventory found composition-coverage at 1,794 lines vs planning's 1,752); peer file not read (2026-07-02).
- Rebuttal addendum written against Codex's independent implementation position; adopted its registry args/timeouts snapshot and plan-before-edit framing, pushed back on separate helper-extraction staging, fixture-only parity coverage, and unstated TS default (2026-07-02).
