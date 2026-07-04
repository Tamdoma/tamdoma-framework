# Implementation Plan

Issue root: `issues/open/polish-framework-quality/03-prose-config-bridges/14p-polish-framework-docs/`
Status: synthesized; awaiting operator approval to become execution-ready.

## Inherited Intent Snapshot

Requested change: bring every doc under `.claude/docs/` up to quality-standards Part II with all facts and contracts preserved.
Execution outcome sought: same facts and contracts; teaching docs keep their voice, reference docs read austere; every machine-coupled structure byte-identical; all gates green.
Why this implementation matters now: the docs are the configured grounding surface for the whole issue lifecycle; their clarity shapes every future issue's grounding quality.
Constraints and exclusions: seed Operator-Locked Decisions bind; teaching voice operator-locked; the five planning Decisions (frozen ledger with named instances, stale-fact verification lane, one-to-three-sentence index-row rule, strict `llm-context.md` posture, preservation-first order) are settled and not re-opened here.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. No new tooling; verification uses existing package scripts only.
Execution trigger: issue reaches I-ready after operator approval of this plan.

## Implementation Scope

`.claude/docs/**` only — 28 polish targets plus the exempt `quality-standards.md`. Doc edits happen in the issue worktree; consult artifacts, the parity artifact, and lifecycle state stay in the primary checkout. All counts in this plan (28 targets, 29 files, index/llm-context line counts) are re-measured at execution start and recorded as verification metadata; inherited prose constants are never copied into deliverables.

## Non-Goals

- No fact or contract changes; no doc deletions or merges without zero-reference evidence.
- No restructuring of `reference-index.md`'s table schema or path cells (drift-auditor-parsed).
- No reformatting of `canonical-data-sources.md`'s verifier-parsed table structure.
- No cross-leaf spawn-lane dedup (leaf 18); no batched-delivery token-figure corrections (leaf 13).
- No `llm-context.md` growth or shrink; vocabulary definitions untouched; Skill Inventory trim filed as operator option only.
- No file renames — `creating-components.md` rename is an escalation; `reference-index.md`, `llm-context.md`, `framework-overview.md` are rename-frozen (config-bound).
- No fixing of inherited-red gate failures outside this leaf's scope.

## Deliverables

- Polished docs (worktree) conforming to Part II within each doc's Diátaxis shape.
- One parity artifact at this issue root: `implementation/parity-notes.md`, carrying the frozen-structure-and-token ledger, the 28-row shape classification, live inventory measurements, stale-fact verdicts with live-source evidence, and one parity section per changed file. This follows the sibling polish leaves' single-parity-artifact precedent; nothing lands under `.claude/docs/`.
- Deferred-findings record (inside the parity artifact): Agents-section skeleton, `creating-components.md` rename option, Skill Inventory trim option, spawn-lane reduction → leaf 18, token figures → leaf 13, plus anything the stale-fact lane returns as "both sides wrong."

## Risks

- **Contract drift disguised as polish.** The reference index feeds the drift auditor, `canonical-data-sources.md` feeds an external verifier fixture, and the config-bound docs feed issue-lifecycle grounding. Mitigation: the ledger is written before any edit, and the two parser-coupled files get immediate targeted gates after their edits.
- **Late break detection.** A frozen-surface break found only at closeout leaves 28 files as the suspect pool. Mitigation: full `framework:verify` after each shape batch, not just at the end.
- **Wrong-side stale-fact fixes.** Correcting the doc side when the code side is stale converts a doc bug into a doc-and-code mismatch. Mitigation: every correction verifies against the live source first and ships with per-fix evidence; a "both sides wrong" verdict becomes a deferred finding, never a guess.
- **Teaching-voice regression is gate-invisible.** Parity sections for teaching docs quote before/after voice samples so the operator can verify voice survived at review.
- **Drive-by edits.** 28 files in one worktree invite out-of-plan fixes. The parity-note-per-file rule is the scope fence: a changed file without a parity section is a defect.

## Ordered Execution Structure

1. **Step 0 — worktree and baseline.** Open the issue worktree. Run `bun run framework:verify` once — it already chains `docs:audit-drift` (with `--self-test` baked into the script), `test:canonical-data-sources`, `test:canonical-section-coherence`, and `hooks:verify`, so this single command is the complete baseline; no separate gate invocations. Record the result in the parity artifact. **If the baseline is red, stop and escalate to the operator before any edit** — the leaf's acceptance is "all gates green," and proceeding under a softer "no new red" standard requires explicit operator approval recorded in the Review Addendum.
2. **Step 1 — preservation artifacts (no edits).** In `implementation/parity-notes.md`: re-measure live inventory (docs count, target count, `reference-index.md` and `llm-context.md` line counts); write the frozen-structure-and-token ledger with the four named instances — drift-auditor row grammar, the three rename-frozen config-bound paths, `canonical-data-sources.md`'s verifier-parsed table structure, `llm-context.md`'s vocabulary section — plus category sweeps (paths, commands, schema keys, halt codes, table headers, hook/test-matched contract sentences); write the 28-row Diátaxis classification with the seven mixed-shape docs flagged.
3. **Step 2 — stale-fact verification lane (read-only).** Verify each planning candidate against its live source: goal registry for the 23-vs-22 count in `analytics-tracking.md`; repo build target for `framework-overview.md`'s "SvelteKit apps"; live skill tree for the `intel` prefix in `naming-convention.md`; index row + H1 for `creating-components.md` (safe subset: align H1 and index label to the filename; rename escalated). Record verdicts and evidence before any edit. Batched-delivery token figures pre-excluded (leaf 13).
4. **Step 3 — shape-batched polish.** Reference docs first, how-to second, teaching last. Per batch: Part II pass within shape; verified corrections applied; spawn-lane copies aligned byte-for-byte to the canonical sentence (not reduced); expiring-words fixes (§6); parity section per changed file (mixed-shape docs get before/after shape statements; teaching docs get before/after voice samples). `bun run framework:verify` after each batch; a red run halts the next batch until resolved or escalated. `semantic-routing.md` retirement-history trim only with deletion-test evidence.
5. **Step 4 — index pass.** Manual, never formatter-driven: normalize every Purpose cell to the one-to-three-sentence rule; trim long rows with relocation evidence; expand 3-word rows to one honest sentence; verify every Path cell resolves and every Related Docs link is live; table schema and backticked path cells byte-stable. Run `bun run docs:audit-drift` immediately after, then manual diff review of the table.
6. **Step 5 — `llm-context.md`, last and minimal.** §4 polish only; vocabulary untouched; no growth, no shrink; Skill Inventory trim recorded as an operator option in the deferred findings. If `canonical-data-sources.md` was edited in any batch, its targeted proof is the `framework:verify` lane covering the coherence and data-source fixtures.
7. **Step 6 — closeout.** Full `bun run framework:verify` green; frozen-ledger diff empty (every ledger entry byte-identical between baseline and final); every changed file has a parity section; deferred-findings list complete.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-04
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5, Claude Code CLI session)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independently re-verified the full worktree diff (15 files, commit c609788a) against the plan contract; all frozen machine surfaces byte-stable, `framework:verify` exits 0 in a fresh reviewer run, fact corrections match live sources. No findings.

#### Fix Checklist
- (none) No required fixes. Independent verification performed this review: reference-index path-cell sequence diffed byte-identical vs baseline 110967cc; spawn-lane parenthetical is one unique string across exactly 4 sites (framework-overview ×2, llm-context, batched-delivery); skill-category diagram rows uniform at box width after the SvelteKit cell removal; `analytics-tracking.md` platform enumeration matches `goals-schema.yaml:154` enum exactly; the `__TRIGGER_REF__all_pages__` literal at `analytics-tracking.md:734` is baseline-identical and distinct from the forbidden `__TRIGGER_REF_{index}__` pattern; `bun run framework:verify` re-run by the reviewer exited 0.

### Review - Codex

- Last review date: 2026-07-04
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Reconciled the primary-checkout issue artifacts with the active worktree docs implementation and found no required fixes. The parity artifact is present in the primary issue root as the plan requires, every changed docs file is covered by parity evidence, and the verification gates I ran are green.

#### Fix Checklist
- (none) No required fixes. Independent verification performed this review: worktree diff contains 15 changed `.claude/docs` files; primary `implementation/parity-notes.md` mentions every changed docs basename and carries dedicated Step 4/Step 5 coverage for `reference-index.md` and `llm-context.md`; `bun run docs:audit-drift` exited 0; `bun run framework:verify` exited 0; analytics goal-count prose now says 22 against the live `goals-schema.yaml` enum; the framework overview `dev-` row no longer claims SvelteKit app support; `creating-components.md` H1 and the `naming-convention.md` link label align to "Creating Components."

## Regression Checklist

- [x] `bun run framework:verify` exits 0 at baseline (or a red baseline was escalated and operator-approved before any edit). (QA: green baseline recorded in parity-notes Gate Log, 2026-07-04.)
- [x] `bun run framework:verify` exits 0 after each shape batch and at closeout. (QA: green runs recorded after Batches R, H, T and at closeout.)
- [x] `bun run docs:audit-drift` exits 0 immediately after the index pass. (QA: recorded green, self-test ok.)
- [x] Frozen-ledger diff empty: drift-auditor row grammar, path cells, `canonical-data-sources.md` table structure, `llm-context.md` vocabulary, config-bound filenames, and all ledgered contract sentences byte-identical. (QA independently re-verified: path-cell and Related-Docs-cell sequences byte-identical vs HEAD; `canonical-data-sources.md` zero diff; llm-context diff touches only lines 9/149, vocabulary untouched; spawn-lane parenthetical one unique string at 4 sites; coordinated-triple sentence intact; 3 hook-asserted literal paths present; analytics forbidden literals absent; no renames.)
- [x] Every index Path cell resolves; every Related Docs link verified. (QA: link-check evidence recorded in parity-notes; 3 intentional glob/placeholder patterns and 2 unresolved path-like Related entries recorded as deferred findings; path cells byte-identical to baseline.)
- [x] Every shipped stale-fact correction carries live-source evidence; every long-row trim carries relocation evidence. (QA re-verified goal enum = 22 in `goals-schema.yaml`; spot-checked 3 expansions truthful against `patterns.md`, `agent.schema.yaml`, `agents/README.md` and 3 trims with removed detail present in target files.)
- [x] 28-row shape classification and live inventory measurements recorded in `implementation/parity-notes.md`. (QA: present; counts re-verified — 29 files, 511-line index, 169-line llm-context.)
- [x] Every changed file has a parity section; no changed file without one. (QA: 15 changed files in the worktree diff, 15 parity sections, one-to-one.)
- [x] `llm-context.md` line count unchanged in direction (no growth); vocabulary section byte-identical. (QA: wc -l = 169; diff is exactly two same-line rewordings.)
- [x] Deferred findings complete: Agents skeleton, rename option, Skill Inventory trim option, spawn-lane reduction → leaf 18, token figures → leaf 13. (QA: all five present plus three extra live-surface observations.)

## Rollout Notes

Docs-only change; no runtime rollout. The fallback if the ledger proves the scope unsafe is bounded and observable: if a doc's ledger marks the majority of its sentences contract-frozen, that doc is polished conservatively (expiring words and verified facts only) and the limitation is recorded in its parity section rather than aborting the leaf.

## Done Means

All 28 docs conform to Part II within their shapes, the index is style-consistent and truthful, every documented contract — textual or structural — is byte-identical, and `framework:verify` is green.

## Grounding Anchors

- `package.json`
- `issues/.scripts/audit-reference-index-drift.ts`
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`
- `issues/config.yaml`
- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/analytics-tracking.md`

## Doc/Code Tensions

- The implementation scaffold carried inherited count wording (28 docs / 477-line index) that diverges from the live tree (29 files, 511-line index at Codex's measurement); resolved by making all counts procedural — re-measured at execution start, recorded as verification metadata.
- Both consultant positions confirmed the planning-named stale facts still live: `framework-overview.md`'s "SvelteKit apps" wording and `analytics-tracking.md`'s 23-vs-22 goal-count divergence remain verification-lane candidates.
- The planning-inherited tensions (spawn-lane ×4, `intel` prefix, `creating-components.md` three-way divergence, batched-delivery token figures) carry forward unchanged; see `planning/plan.md`.

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis: merged both independent positions and both rebuttal addendums. Adopted Claude's exact-script gate cadence (single `framework:verify` baseline, per-batch composite runs, targeted `docs:audit-drift` after the index pass) and single parity artifact; adopted Codex's stricter red-baseline stop-and-escalate rule, procedural live counts, and verification-gated stale-fact lane; bound the fallback trigger to an observable ledger condition (2026-07-04).
- Implementation executed: green baseline, Steps 0–6 completed in order, 15 files changed under `.claude/docs/` (three verified fact corrections; rest behavior-preserving polish), all gates green at every checkpoint, frozen-ledger diff empty, QA reviewer PASS-WITH-NOTES with all regression items verified; evidence in `implementation/parity-notes.md` (2026-07-04).
- Contract review by Claude (Checker LLM: Claude Fable 5): clean, no findings; independent re-verification of frozen surfaces, fact corrections, and a fresh green `framework:verify` run; verdict merge-ready, awaiting operator approval; phase held at C-ready. Review persisted to the primary-checkout plan.md because the worktree issue-folder copy is a stale pre-QA snapshot and finalize tooling excludes issue-folder paths from worktree commits (2026-07-04).
- Contract review by Codex (Checker LLM: Codex (GPT-5)): clean, no findings after reconciling the plan's primary-checkout parity artifact placement with the active worktree docs diff; re-ran `docs:audit-drift` and `framework:verify`, verified changed-file parity coverage and the three live-source corrections; verdict merge-ready, awaiting operator approval; phase targeted back to C-ready after a stale-copy C-fix pass was superseded (2026-07-04).
