# Implementation Plan

Status: Merged to main (fast-forward, 2026-07-07); leaf terminal at D-merge.

## Inherited Intent Snapshot

- Requested change: insert the `lens-client-review` and `mockups-refine` phases after `mockups-impeccable-audit` in all four buildout blueprints and wire the `final.html` canon into `design-components` unchanged, per the approved planning synthesis in `planning/plan.md`.
- Execution outcome sought: an operator walking any of the four blueprints is carried through publish → client annotation → refine → operator-approved canon as ordinary phases, with every downstream phase running on today's contracts.
- Why this implementation matters now: this is the integration leaf that makes leaves 01-04 reachable from real projects; until it lands the whole series is dormant capability.
- Constraints and exclusions: technical-seo-fix, satellite-network, and all non-buildout blueprints untouched; no skill-internal edits (including no `design-create-mockup` manifest change); no new schema fields or state-machine states; `chosen_variant_path` and `design-components` inputs byte-stable; the loop ends only on operator say-so; live publish acceptance is leaf 06's (`connectors/publish` halts `UPLOAD_COMMAND_UNAVAILABLE` until then).
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This leaf is markdown surgery plus a docs pass — zero code edits, zero new scripts.
- Execution trigger: implementation synthesis approved and the leaf advanced to I-ready.

## Implementation Scope

Four blueprint files edited manually, one at a time, per-file fit pass (never a four-way paste):

1. `.claude/workspaces/website/blueprints/local-business-website.md` — the template pass (mockup trio at 4b, components at 4c, five-column Phase Index).
2. `.claude/workspaces/website/blueprints/national-brand-website.md` — same-family adaptation (trio at 4b, notes item 10 at line 1431).
3. `.claude/workspaces/website/blueprints/ecommerce-website.md` — same-family adaptation with divergences: trio at 4e, components at 4f, six-column Phase Index with a Group column (line 434), handoff heading at line 1092.
4. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — most divergent: trio at phases 7-9, six-column index, `validation/no-navigation`, `_preview-links.md`, and an in-phase action step "Deploy the review set to Cloudflare Pages or equivalent preview environment" (line 501) that needs a real step rewrite, not a sentence swap. The Hosting line at 1161 is deployment hosting for the landing page itself and must NOT be touched.

Per file: frontmatter phase entries, two new per-phase sections, Phase Contracts row surgery, Phase Index + renumbering, ASCII flow, phase-count prose, handoff chain, checkpoints list, Cloudflare-preview retirement.

Docs: `framework-overview.md` blueprint blurbs plus any flow example naming the audit→components adjacency; reference-index rows for the four changed files staged per the merge-time convention.

## Non-Goals

Inherited unchanged from `planning/plan.md` `## Non-Goals`: no non-buildout blueprint edits, no skill-internal edits, no downstream contract changes, no new state-machine states or schema fields, no client notification mechanics, no third verification phase after refine. Additionally settled during implementation consult: no generator or shared templating script for the four-file edit (rejected by both consultants — the divergence map is fully enumerated and a generator is a new review surface); no permanent or temporary proof scripts committed anywhere (contract proofs run as direct ephemeral invocations, see Stage 0).

## Deliverables

- Two locked frontmatter phase entries in each of the four blueprints (canonical block in `planning/plan.md` `## Decision`), inserted immediately after `mockups-impeccable-audit`.
- Two per-phase sections per file carrying the full checkpoint, loop, and handoff contracts (details in Ordered Execution Structure, Stage 1).
- Phase Contracts surgery per file: three stale rows retargeted in place (ids and evidence paths preserved), two fresh boundary rows with per-file-verified fresh ids.
- Updated Phase Index, ASCII flow, phase counts, handoff chain, and checkpoints list per file; Cloudflare-Pages preview story replaced everywhere by the one shared Lens-lane sentence.
- The exact accepted refine-handoff JSON captured verbatim in this plan's Review Addendum after the Stage 0 proof (copy-paste-correct shape for blueprint prose).
- Docs alignment: `framework-overview.md` blurbs + affected flow example; reference-index rows staged.
- Verification record: `bun run contracts:verify` after the first blueprint and after all four; `bun run framework:verify` rerun as final close-out evidence, with any pre-existing out-of-scope lane failure recorded explicitly instead of reported as green.

## Mandatory Handoff Contract (proven against live hooks)

These three facts are load-bearing for every per-phase section written in Stages 1-3:

1. **The refine spawn requires `options.parallel_override`.** `design-create-mockup` is `parallelizable: true` with `unit_execution.batching`; a spawn with `subroutines: ["phases/whole-skill-mockup-refine"]` is blocked with `PARALLEL_EXECUTION_MANDATE_VIOLATION` unless the handoff carries `options.parallel_override` with non-empty `reason`, `authorized_by`, and `applies_to_round` — then it is allowed with a `parallel-mandate-override` NOTICE. Omitting the subroutines array does not escape: the hook infers them back from the blueprint phase entry. `.claude/hooks/validation/validate-parallel-execution.ts:158-167, 219-256, 375-387`
2. **The refine spawn requires an explicit `phase: mockups-refine` discriminator.** After insertion, `design-create-mockup` appears in two phases (`mockups`, `mockups-refine`); any spawn of a duplicate skill while a checkpoint gate is pending blocks with `checkpoint-ambiguous` unless the handoff carries an explicit `phase` (or `scope`) discriminator. The pre-existing `mockups` phase inherits the same requirement for a rejection-loop re-run at its own checkpoint — both phases' prose must state it. `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts:78-79, 126-134`
3. **Pull and resolve dispatches need no fallback route.** The checkpoint gate blocks only spawns whose matched phase slot is *later* than the gated slot. `dev-lens-connector` appears in exactly one phase after insertion, so the pull dispatch during the pending `lens-client-review` gate attributes to that same phase (same slot — allowed) and the resolve dispatch during the pending `mockups-refine` gate attributes to `lens-client-review` (earlier slot — allowed). The planning brief's fallback (routing resolve through a `lens-client-review` re-entry) is demoted to a one-line contingency note in this plan only — it does not enter blueprint prose. Contingency: if Stage 0 verification observes a divergent block, route close-out through re-entry of `lens-client-review` with `subroutines: [connectors/resolve]` and record the hook divergence as a new issue. `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts:98-155`

Skill-contract field names the prose must match exactly: refine requires `chosen_variant_path` + `annotations_path` and writes `final.html` into the directory of `chosen_variant_path` (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:8-13, 167`); resolve requires `applied_annotations_path` + `resolve_confirmed` (`.claude/skills/dev-lens-connector/SKILL.md:86-87, 115-116`).

## Risks

- **Duplicate-skill fallout beyond the two new phases.** The `checkpoint-ambiguous` block applies to any `design-create-mockup` spawn while a gate is pending, including a rejection-loop re-run of the original `mockups` phase. Mitigation: state the discriminator requirement in both phases' prose; grep `.claude/hooks/tests/` for fixtures assuming the skill appears once in a blueprint and record findings (fixture edits are out of scope; file follow-up if broken).
- **Verifier-passes-but-semantically-wrong rows.** The coverage checker does not verify boundary adjacency, so retargeted rows must be diffed by meaning, not verifier output alone. `.claude/hooks/infrastructure/phase-contracts-coverage.ts:366-441`
- **Failure-code collisions.** Fresh ids must be verified free per file at edit time — numbering is non-contiguous (9xx blocks in use) and parallel edits could have landed since the consult scan. Expected next-free for local-business: PCC-LBW-028/029; re-grep before assigning in every file.
- **Phase-count and label drift.** Each file carries redundant counts (complexity line, index, checkpoints list, notes). A missed one is invisible to every verifier; only the Stage 5 grep sweep catches it.
- **Advertising's structural divergence.** Line 501 is an in-phase action step; a naive shared-sentence replacement leaves a dangling step list. Per-file fit pass is mandatory.
- **Frozen-input tension on "client picks" wording.** If the wording cannot be tightened without touching the frozen `design-components` input list, leave it and record the tension in the Review Addendum.

## Ordered Execution Structure

**Stage 0 — contract proofs, no artifacts.** Before any blueprint edit: (a) run one ephemeral direct invocation of `validateParallelExecution` (e.g. `bun -e` or a scratchpad-only script, never committed) with the real `design-create-mockup/SKILL.md` path, `handoffSubroutines: ['phases/whole-skill-mockup-refine']`, and the override object — assert blocked-without-override and allowed-with-notice-with-override; capture the accepted handoff JSON verbatim into this plan's Review Addendum. (b) Confirm checkpoint-gate attribution for the pull/resolve shapes by reading `checkpoint-gate.ts` against the post-insertion phase list and checking `.claude/hooks/tests/test-parallel-execution-mandate.ts` coverage. (c) Per-file max-grep of each blueprint's failure-code namespace to fix the fresh ids.

**Stage 1 — local-business-website.md, the template pass.**

- Frontmatter: insert the two locked phase entries after `mockups-impeccable-audit` (around lines 78-83).
- `lens-client-review` section (between 4b-audit territory and 4c): purpose, skill, checkpoint Yes, inputs (audited variants dir, partner YAML presence), outputs (review link report, `_lens-review/round-NNN/publish.json`), checkpoint contract (operator relays chosen variant + edits-done → orchestrator dispatches `connectors/pull` → gate resolves → refine spawns with `chosen_variant_path` [relayed variant round 1, `final.html` round N] and `annotations_path` [pull's reported path]), loop-re-entry note (whole phase re-runs; doctor/provision idempotent; publish takes the refined canon), explicit `UPLOAD_COMMAND_UNAVAILABLE` leaf-06 dependency with no fallback transport.
- `mockups-refine` section: purpose, skill + `phases/whole-skill-mockup-refine`, checkpoint Yes, inputs (round-1/round-N `chosen_variant_path` rule, `annotations_path`, content/design-system/output paths), the verbatim accepted handoff shape from Stage 0 (including `phase: mockups-refine` and `options.parallel_override`), outputs (`final.html`, content write-back, `_applied-annotations.json`), internal blocking content-coverage re-run noted, checkpoint contract (loop backward to `lens-client-review` vs approve → one batch confirmation → `connectors/resolve` dispatch with `applied_annotations_path` + `resolve_confirmed: true` → advance). Add the duplicate-skill discriminator note to the existing `mockups` phase's rejection-loop prose as well.
- Phase Contracts: retarget `PCC-LBW-014` `consumed_by` → `lens-client-review`; retarget `produced_by` on `PCC-LBW-930` and `PXM-LBW-001` → `mockups-refine` (ids and evidence paths preserved); add `lens-client-review → mockups-refine` and `mockups-refine → design-components` blocking rows (enforced_by handoff-schema, evidence `validate-handoff-schema.ts`, fresh ids from Stage 0 grep — expected 028/029). Row landmarks: lines 1218, 1228, 1254.
- Phase Index (+2 rows, renumber), ASCII flow (insert the `lens-client-review ⇄ mockups-refine` box pair between 4b-audit and 4c), the "34 phases" complexity line, the Handoffs chain at line 1062, User Checkpoints list (+2), Handoff Notes item 8 (line 1351), Phase 4b Deployment note (line 676), diagram line 306 — the last three replaced by the shared Lens-lane sentence: client preview and annotation happen in the `lens-client-review` phase via the partner mockup host (Lens); variants are not deployed separately for preview.
- Tighten "client picks from Phase 4b" only where it does not touch the frozen input list; otherwise record the tension.
- **Immediately run `bun run contracts:verify` and a semantic diff review of the retargeted rows before copying the pattern anywhere.**

**Stage 2 — national-brand-website.md, then ecommerce-website.md.** Same shape as Stage 1 with per-file fits: national-brand mirrors local-business (row landmarks 1300/1310/1332, notes item 10 at 1431); ecommerce has the trio at 4e/components at 4f, six-column Phase Index with Group column (line 434), handoff heading at 1092, row landmarks 1220/1230/1252. Fresh failure codes from each file's own Stage 0 max-grep. Run `bun run contracts:verify` after each file.

**Stage 3 — advertising-landing-page.md, fit pass.** Trio at phases 7-9, six-column index, preserve `validation/no-navigation` and `_preview-links.md` semantics; rewrite the line-501 in-phase deploy step as a real step-list edit; leave the line-1161 Hosting note untouched; row landmarks 1084/1094/1109 (`PCC-LAND-010`, `PCC-LAND-930`, `PXM-LAND-001`). Run `bun run contracts:verify`.

**Stage 4 — docs.** `framework-overview.md` blueprint blurbs; update any flow example that names the audit→components adjacency, nothing more; stage reference-index rows for the four changed files per the merge-time convention.

**Stage 5 — full verification.** See Regression Checklist. Close out with `bun run framework:verify` (the composite lane at package.json:59, which includes `contracts:verify`, `hooks:verify`, `test:mockup-refine`, and `test:lens-connector`), record the exact pass/fail outcome rather than summarizing a partial green as full success, then inspect `git --no-pager diff -- .claude/workspaces/website/blueprints .claude/workspaces/landing-pages/blueprints .claude/docs` for unrelated churn.

## Review Addendum

Stage 0 proof results (2026-07-07, ephemeral direct invocation of `validateParallelExecution`, no committed script):

- Without `options.parallel_override`: blocked with `PARALLEL_EXECUTION_MANDATE_VIOLATION` (`[tamdoma][BLOCK][unit-execution-required] ... 'phases/whole-skill-mockup-refine' uses partition 'phases'`).
- With the override: allowed with the `parallel-mandate-override` NOTICE carrying skill/blueprint/phase/round/reason/authorized_by meta.
- Checkpoint-gate attribution re-confirmed against source: duplicate-skill spawns without a `phase`/`scope` discriminator block `checkpoint-ambiguous`; only spawns whose matched slot is later than the gated slot block `checkpoint-gate` — pull (same slot) and resolve (earlier slot) are legal. `.claude/hooks/tests/test-parallel-execution-mandate.ts` covers the override-accept path (lines 141-163).
- Hook-fixture grep: `design-create-mockup` appears in `.claude/hooks/tests/` only as direct validator params (`test-batch-prep-enforcement.ts`) and manifest mimics (`test-handoff-resolver.ts`, `test-handoff-schema-verified-inputs.ts`) — no fixture assumes the skill appears once in a blueprint phase list. No follow-up issue needed.
- Fresh failure-code ids (per-file max-grep below the 9xx block): local-business PCC-LBW-028/029; national-brand PCC-NBW-039/040; ecommerce PCC-ECOM-039/040; advertising PCC-LAND-028/029.

Implementation-pass findings (2026-07-07):

- [x] Frozen-input tension confirmed in all four files: the `design-components` section input line ("Chosen variant HTML (client picks from Phase 4b/4e)") is left byte-identical per the freeze; the wording is now made true by the inserted phases and the handoff sections carry the precise `final.html` story. No section-level tightening was possible without touching the frozen list.
- Test-surface edits beyond blueprint markdown are an operator-approved scope amendment for this repair pass, retained because they update fixture/count assertions to the intentionally changed phase geometry: `.claude/hooks/tests/test-phase-actor.ts` (34→36, 26→28 phase counts), `.claude/hooks/tests/test-phase-advancement.ts` (url-indexing final-phase index 33→35, expected 34→36), `.claude/hooks/tests/test-user-phase-gate.ts` (advertising deployment-prep index 21→23), and `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` (adjacency smoke now exempts phases carrying `phases/whole-skill-mockup-refine`, whose blocking content-coverage verify is internal per the planning decision "no third verification phase"). No skill manifests, subroutines, or hook source were touched.
- **Pre-existing failure, out of scope:** `test:mockup-refine` fails identically on the clean primary checkout at HEAD (`two-round-baseline` fixture: variant-01-clean.html sha256 mismatch, "base variants must stay unchanged") — a `design-create-mockup` skill-internal fixture problem on leaf 03's surface. This means `bun run framework:verify` is not a green lane for this issue until that separate fixture problem is repaired; this issue records the rerun outcome instead of claiming full framework green. Candidate follow-up issue for the operator.

Accepted refine-handoff JSON (verbatim shape for blueprint prose):

```json
{
  "skill": "design-create-mockup",
  "phase": "mockups-refine",
  "subroutines": ["phases/whole-skill-mockup-refine"],
  "inputs": {
    "chosen_variant_path": ".spec/website/mockups/example-project/variant-2.html",
    "annotations_path": ".spec/website/mockups/example-project/_lens-review/round-001/annotations.json"
  },
  "options": {
    "parallel_override": {
      "reason": "Single-unit refine of the client-chosen variant; batching does not apply to a one-file refine round",
      "authorized_by": "operator",
      "applies_to_round": "round-001"
    }
  }
}
```

### Review - Claude

- Last review date: 2026-07-07
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5, Claude Code CLI session)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent re-verification of worktree commit 08c863ed against the plan found no contract misses, regressions, or overscope. Fresh `contracts:verify` green; retargeted rows (PCC-*-014/010 → lens-client-review consumed_by, PCC-*-930 + PXM-*-001 → mockups-refine producer) and fresh rows (LBW-028/029, NBW-039/040, ECOM-039/040, LAND-028/029) confirmed in all four files with slugs and evidence preserved; discriminator and parallel_override prose present per file; frozen `chosen_variant_path` lines and `design-components`-and-later sections untouched (only permitted index renumbers); no stray Cloudflare preview claims; advertising Hosting line intact at 1287; the three edited hook tests re-run green; docs rows correct.

#### Fix Checklist
- [x] No required-fix items. Non-blocking observations: (1) the plan's line-3 `Status:` header still reads "Synthesized; awaiting operator approval to advance to I-ready" — stale prose, lifecycle authority is the control-root `state.yaml` (C-ready); smallest fix is a one-line status update at merge or next repair pass. (2) The pre-existing `test:mockup-refine` failure (leaf 03 surface) remains the documented residual risk and candidate follow-up issue. (3) The worktree's stale copy of this plan was synced from the primary checkout during this review to remove drift.

### Review - Codex

- Last review date: 2026-07-07
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex (current session)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check found no remaining contract misses, regressions, overscope, or open required-fix items. The issue stays C-ready: targeted verification is green, and the only red lane is the already-documented pre-existing `test:mockup-refine` fixture mismatch that reproduces in the primary checkout.

#### Fix Checklist
- [x] No required-fix items. Fresh review checks: `bun run contracts:verify` passed with existing backlink-portfolio warnings; `bun .claude/hooks/tests/test-phase-actor.ts`, `bun .claude/hooks/tests/test-phase-advancement.ts`, and `bun .claude/hooks/tests/test-user-phase-gate.ts` passed when run sequentially; `bun run test:audit-design-impeccable` passed; `bun run test:lens-connector` passed 21/21; `bun run test:mockup-refine` fails on the documented `two-round-baseline` sha256 mismatch in both the active worktree and the primary checkout.

## Regression Checklist

- [x] `bun run contracts:verify` green after Stage 1 and after each subsequent blueprint; zero `unclassified-phase` / `unknown-phase` / duplicate-failure-code findings across all four files. (QA re-verified final state green over all four files; the per-stage cadence was an in-flight discipline not reproducible post-hoc.)
- [x] `chosen_variant_path` lines byte-identical to HEAD in all four files.
- [x] `design-components` and every later phase section byte-diffed against HEAD in all four files — no drift.
- [x] `technical-seo-fix`, `satellite-network`, and all non-buildout blueprints byte-identical to HEAD.
- [x] Grep sweeps per file: no remaining "Cloudflare Pages" preview claim, no stale "client picks" reference beyond a recorded tension, no shifted phase number/label orphaned in prose, handoff chains and checkpoint lists consistent with the new counts.
- [x] Advertising: `validation/no-navigation` and `_preview-links.md` semantics intact; line-1161 Hosting note untouched (now at line 1287 after insertions; content byte-identical).
- [x] Both new phases' prose states the `phase: mockups-refine` discriminator and `options.parallel_override` requirement; `mockups` rejection-loop prose carries the discriminator note.
- [x] `.claude/hooks/tests/` grepped for single-occurrence `design-create-mockup` fixture assumptions; findings recorded (no fixture edits in this leaf).
- [x] `bun run framework:verify` rerun and recorded as non-green final close-out evidence: it exits 1 at the pre-existing `test:mockup-refine` `two-round-baseline` `variant-01-clean.html` sha256 mismatch documented above; preceding lanes reached and passed through `test:satellite-network-blueprint`, and `test:lens-connector`, skipped by the `&&` chain after that failure, was run separately and passed 21/21.
- [x] `git --no-pager diff` over blueprints + docs inspected for unrelated churn.

## Rollout Notes

No runtime rollout: the change is blueprint markdown plus docs. The wired phases become live for new blueprint walks immediately on merge; existing in-flight walks are unaffected because phase attribution reads the active blueprint at spawn time. Live publish remains structurally gated on leaf 06 (`UPLOAD_COMMAND_UNAVAILABLE`) and each `lens-client-review` section names that dependency explicitly.

## Done Means

All four buildout blueprints carry the review ⇄ refine loop with blocking Phase Contracts coverage, `contracts:verify` is green, the non-green `framework:verify` outcome is recorded against the pre-existing out-of-scope `test:mockup-refine` fixture failure instead of reported as green, downstream inputs are byte-stable, and a dry walk-through reads mockups → content-verify → impeccable-audit → lens-client-review ⇄ mockups-refine → design-components with exit only at the refine checkpoint.

## Grounding Anchors

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/hooks/validation/validate-parallel-execution.ts`
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts`
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/skills/dev-lens-connector/SKILL.md`
- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`
- `.claude/hooks/tests/test-parallel-execution-mandate.ts`
- `package.json`
- `.claude/docs/framework-overview.md`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

- The planning brief's residual verification obligation and its resolve fallback are settled by the live checkpoint gate: only later-slot spawns are blocked, so pull (same slot) and resolve (earlier slot) are both legal, and the fallback survives only as this plan's contingency note (`.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts:98-155`).
- The planning brief does not name the duplicate-skill consequence of the insertion: with `design-create-mockup` in two phases, gated spawns block `checkpoint-ambiguous` without an explicit `phase` discriminator — a mandatory handoff requirement this plan adds (`.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts:78-79, 126-134`).
- Claude's implementation consult asserted `framework:verify` does not exist; the live package.json defines it at line 59 as the broad composite including `contracts:verify` — the consult claim was wrong, the planning brief's lane name was valid, and this plan uses `contracts:verify` per-file with `framework:verify` as final close-out (`package.json:11, 59`).

- The ecommerce blueprint's ASCII workflow diagram carries pre-existing phase-label drift (diagram says 4c design system / 4d mockups / 4e components while the Phase Index and sections say 4d / 4e / 4f); the inserted diagram box avoids propagating the drift by using the index-true labels only in a parenthetical. Not repaired here — out of scope.

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-07: Implementation synthesis from both consultant positions and rebuttals: five-stage per-file execution with per-file verifier cadence; resolve fallback demoted to contingency note; `phase: mockups-refine` discriminator made mandatory; Stage 0 proof kept as ephemeral direct invocation (no committed script); `framework:verify` restored as the final close-out lane after live re-verification against package.json.
- 2026-07-07: Implementation executed in worktree `blueprint-lens-phases`: Stage 0 proofs recorded above; all four blueprints wired with per-file `contracts:verify` green; docs pass done (framework-overview blurbs + flow example, reference-index rows); four test-surface fixture updates recorded in Review Addendum; `framework:verify` rerun exits 1 at the pre-existing `test:mockup-refine` failure (out of scope, documented).
- 2026-07-07: Contract review by Claude (Checked by agent: Claude; Checker LLM: Claude Fable 5, claude-fable-5): clean, no required fixes; merge-ready, awaiting operator approval; issue held at C-ready. Worktree plan.md copy synced from primary to remove drift.
- 2026-07-07: Review - Codex (GPT-5 Codex current session) marked the issue not yet merge-ready: `framework:verify` currently exits non-zero, and the code/test edit scope needs explicit reconciliation before merge approval.
- 2026-07-07: Repair QA by Codex (GPT-5 Codex current session) verified the C-fix repair bookkeeping: the plan no longer claims a full `framework:verify` green lane, the rerun and separate `test:lens-connector` pass are recorded, and the four test-surface edits are explicitly scoped to the operator-approved repair amendment.
- 2026-07-07: Review - Codex (GPT-5 Codex current session) re-checked the repaired worktree and found no remaining required-fix blockers; lifecycle state remains C-ready and merge-ready, awaiting operator approval. Fresh targeted verification passed except for the documented pre-existing `test:mockup-refine` fixture mismatch, which reproduces in the primary checkout.
