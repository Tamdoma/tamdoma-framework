# Implementation Brief

Issue root: `issues/open/pr-angle-library/`

## Inherited Intent Snapshot

- **Requested change:** Reconcile the merged `data-led-pr-campaign` angle phases (5/6/7/8) with the `digital-pr-angles` reference library, library precedence on genuine conflict, by **additively authoring the library method into the existing `<FILL>` instruction text** of the merged runtime-pack surfaces (Option Y). The reference library foundation is already built.
- **Execution outcome sought:** Phases 5/6/7/8 reconciled into `angle-options.md` (generation + scorecard + kill rules), `filled-prompt.md` `Anti-Index Steering` (framing slice only), and `selected-angle.md` (selection), with an explicit scoped runtime-supersession instruction that the library scorecard supersedes the referenced master prompt's Phase 7 during angle review. No second methodology survives.
- **Why this implementation matters now:** Without reconciliation the prompt carries two contradictory angle methodologies (the master prompt's 15-criterion Phase 7 scorer vs the library's 80+ gate), and the angle-generation method has no home on the runtime surfaces.
- **Constraints and exclusions:** Zero-writers contract; no `force_load`; no installed master prompt; no client-specific data; keep `schemas/filled-prompt.schema.json` valid (frontmatter shape unchanged); do not edit the operator's master prompt; do not edit open leaves' (06s/07s/10p) design. **Mold, don't destroy** — each supersession instruction is scoped to the specific conflicting element (the Phase 7 scorer); the master prompt's non-conflicting phases stay active.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. All edits are body-level FILL-text rewrites; add a new body heading only where a distinct method (scoring, kill check) has no existing home. Reuse, reshape, or remove existing prompt content when safe instead of layering parallel paths.
- **Execution trigger:** Operator starts this in a separate session.

## Implementation Scope

- Edit merged surfaces under `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/`: `angle-options.md`, `filled-prompt.md` (`Anti-Index Steering` body only), `selected-angle.md`.
- Correct the provenance map in `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`.
- Touch nothing else: no schema, no blueprint, no lifecycle hooks, no `library-injection.ts` / `normalize.ts` / `skill-registry.ts`, no source master prompt, no open-leaf designs.

## Ordered Execution Structure

All targets are blank `<FILL>` templates: reconciliation means rewriting the FILL **instruction text** so every run produces library-faithful artifacts (encoding the *method* generically). It does **not** mean filling client data, and it does **not** mean deleting a competing system — none exists on these surfaces; the 15-criterion scorer lives only in the non-installed master prompt.

1. Read the three library docs in full (`digital-pr-angle-library.md`, `digital-pr-proof-ledger.md`, `pr-angle-agent-checklist.md`) plus master-prompt Phases 4–8 and 20 (`issues/open/pr-blueprint-phasing/source-pr-prompt.md`).
2. **Phase 5 (format menu) → `angle-options.md` + `Anti-Index Steering` framing slice.** Reference the reusable formula menu F01–F25 and the high-probability formulas as the generation menu in `angle-options.md` (`digital-pr-angle-library.md` §3); author the framing-variety slice into `filled-prompt.md` `Anti-Index Steering`.
3. **Phase 6 (generation) → `angle-options.md` (always-on).** Encode the extraction algorithm Steps A–E + human-unit conversion as generation guidance in `angle-options.md`, where angles are produced (`digital-pr-angle-library.md` §2). **Do NOT route always-on generation into `Dormant Overlay`** — that section's FILL contract is evidence-gated framing-diversity, dormant by default (`filled-prompt.md` line 38); generation parked there is off-by-default. The framing/steering slice goes into `Anti-Index Steering` (step 2).
4. **Phase 7 (scoring) → `angle-options.md` as a criteria-set swap.** Author the library scorecard (1–5 weighted criteria, risk control as subtract-up-to-10, explicit 80+ lead gate — `digital-pr-angle-library.md` §4) plus the kill-rule check (`digital-pr-angle-library.md` §6). This is a **criteria-set swap, not a scale removal**: both the library matrix and the master prompt's Phase 7 use 1–5 weighting; the reconciliation replaces the master prompt's 15-criterion set with the library's criteria. Add an explicit scoped runtime-supersession instruction (this scorecard supersedes the referenced master prompt's Phase 7 during angle review; all other master-prompt phases stay active). Do NOT echo the 15-criterion set anywhere; do NOT edit the master prompt.
5. **Phase 8 (selection) → `selected-angle.md`.** Author `Selected Claim` = the lead angle that survives the kill rules and clears the 80+ gate; `Evidence Requirements` = sources / calculations / exclusions / minimum proof; `Rejected Alternatives` = alternatives plus the present-to-operator pick-menu rationale across the six categories (best lead / best local / best social / best SEO-backlink / safest / most-provocative-defensible — `digital-pr-angle-library.md` §5).
6. **`INDEX.md` provenance fixes.** Re-route the provenance-map row that maps extraction Steps A–E → `Dormant Overlay` to `angle-options.md` (+ the `Anti-Index Steering` framing slice). Record each library-over-prompt override in the Status column. The standing mold-don't-destroy reconciliation rule already authored at the top of `INDEX.md` stays as-is.

## Structure & Output Conventions (resolved at synthesis)

- **`angle-options.md` candidate count:** expand the option scaffold from three to **≥5 candidate angles** (the library forbids approving a campaign until a dataset yields at least five distinct cuts — `digital-pr-angle-library.md` §2 Step E).
- **Per-angle field set:** each candidate carries ANGLE / HEADLINE / FORMULA USED / DATA POINT / WHY JOURNALISTS CARE / WHO WOULD COVER IT / WHY READERS CARE / VIRAL TRIGGER / VISUAL ASSET / CLIENT EXPERT LENS / CAVEAT / RISK / weighted score / kill-rule result / WHY THIS SHOULD-OR-SHOULD-NOT LEAD (`digital-pr-angle-library.md` §5).
- **Scorecard gets a single visible home.** Keep each angle's score + kill-rule result in its per-angle fields **and** state the scorecard method (13 weighted criteria, risk as subtract-up-to-10), the 80+ lead gate, and the scoped Phase-7 supersession line **once** in a dedicated body section. The per-angle number is "every angle shows a score"; the dedicated section is "the prompt has a precedence rule" — only the latter actually retires the two-scorers failure mode. Give the scorecard its own `##` heading; keep the kill-rule check compact (folded or its own short heading). Encode the method as terse scaffold prose, **not** a wholesale paste of library text — that distinction is what keeps `angle-options.md` an operator-usable runtime artifact rather than a library dump.
- **`Dormant Overlay` discipline.** Do not author generation, scoring, formulas, or any always-on instruction into `Dormant Overlay`. If the slot is edited at all, edit only enough to encode its dormant-by-default, evidence-gated framing-diversity boundary; otherwise leave it intact.
- **Frontmatter is off-limits.** All edits are below the `---`. `filled-prompt.schema.json` is `additionalProperties: false` and requires `prompt_snapshot`; adding any frontmatter key fails validation. `prompt_snapshot` hashes the external master prompt, not the runtime-pack file, so body edits do not invalidate the digest.

## Regression / Verification Checklist

- [x] `bun issues/.scripts/lifecycle.ts --audit-bridge` green (issue-lifecycle bridge audit).
- [x] **Schema shape verification (honest):** there is no wired validator that checks the runtime-pack markdown against `schemas/filled-prompt.schema.json` / `runtime-artifact-header.schema.json` — `validate-handoff-schema.ts` validates handoff-v1 JSON objects and the blueprint's `pr-research-build` inputs, not these templates, and `--audit-bridge` is the lifecycle bridge audit, not a runtime-pack schema check. So: run any validator that does exist if one is found, **else explicitly record that these schemas govern shape-by-convention with no automated checker** and verify the frontmatter + section shape by reading (frontmatter unchanged → `filled-prompt.md` valid; body-only edits → `angle-options.md` / `selected-angle.md` headers valid).
- [x] No second scoring system / formula menu remains; no echoed 15-criterion scale (grep the runtime pack).
- [x] No client-specific data in any framework surface (grep for the library's worked-example facts — Fan Fatigue, agency case studies — which are illustrative, not template content).
- [x] Mold-don't-destroy check: each supersession sentence names the specific conflicting element (the Phase 7 scorer); the master prompt's non-conflicting phases are left intact.
- [x] `bun run hooks:typecheck` only if a `.ts` is touched (none expected).

## Rollout Notes

- Commit with explicit pathspecs (concurrent main-branch writer active).

## Done Means

- Merged Phases 5/6/7/8 reconciled into the three `05s` runtime-pack surfaces with library precedence enforced by the scoped supersession instruction; `INDEX.md` provenance corrected; verification passing (or schema-by-convention recorded where no validator exists).

## Review Addendum

### Review - Claude

- Last review date: 2026-06-06
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: ready for independent check; not D-merge approved
- Summary: Implementation repair QA verified that the prior `INDEX.md` findings and missing worktree commit are fixed. No required implementation fixes remain in this pass.

#### Fix Checklist
- [x] Reconcile the `INDEX.md` main↔worktree drift to one canonical copy. The standing "mold, don't destroy" reconciliation rule that step 6 and `## Framework Anchors` treat as already authored at the top of `INDEX.md` is absent from the canonical worktree intro (and from committed HEAD); it exists only as a divergent uncommitted edit on the main checkout that itself lacks the re-routed provenance table. Land the standing-rule intro and the re-routed table together in the canonical worktree `INDEX.md`.
  - [x] Refresh the plan `## Framework Anchors` `INDEX.md` line, which currently asserts the standing rule is already present, once the rule actually lands.
- [x] Update `INDEX.md` `## Reconciliation status`: change "Merged angle phases (pending — issue `pr-angle-library`)" to completed current state, and correct the stale "`filled-prompt.md` overlay" routing wording to the merged `Anti-Index Steering` framing slice (`Dormant Overlay` stays evidence-gated only). Confirms and extends Codex's open `## Reconciliation status` item.
- [x] Commit the four uncommitted runtime-pack/`INDEX.md` edits on the worktree branch. They exist only as working-copy changes; commit `c44092b7` advanced the issue to checking but contains only `plan.md`/`state.yaml`, not the reconciliation itself.

#### Verification Notes
- [x] `angle-options.md` scorecard matches `digital-pr-angle-library.md` §4 exactly: 12 weighted criteria with the library's weights (summing to 100) plus risk control as subtract-up-to-10 and the 80+ lead gate; no 15-criterion master-prompt set echoed.
- [x] Kill-rule check matches §6; generation method matches §2 (Steps A–E + human-unit conversion) and §3 (F01–F25); ≥5 candidate options present; per-angle field set matches §5 and the six pick-menu categories appear in `angle-options.md` Recommendation and `selected-angle.md` Rejected Alternatives.
- [x] `filled-prompt.md` frontmatter unchanged; `Anti-Index Steering` carries the framing slice; `Dormant Overlay` correctly bounded to evidence-gated framing-diversity only. No client-specific data introduced; edits are additive FILL-text only.
- [x] Re-ran `bun issues/.scripts/lifecycle.ts --audit-bridge` from the control root; it returned `issues lifecycle: audit-bridge ok`.

### Review - Codex

- Last review date: 2026-06-06
- Checked by agent: Codex
- Checker LLM: GPT-5 (Codex)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: ready for independent check; not D-merge approved
- Summary: Implementation repair QA verified that the digital-pr-angles provenance index now records the merged angle-phases reconciliation as current completed state.

#### Fix Checklist
- [x] Update `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` `## Reconciliation status` so the merged angle phases are recorded as current/completed state rather than `pending`.
  - [x] Confirm the status block no longer contradicts the corrected provenance-map rows for Phases 5/6/7/8.

#### Verification Notes
- [x] `bun issues/.scripts/lifecycle.ts --audit-bridge` returned `issues lifecycle: audit-bridge ok`.
- [x] Schema validation is shape-by-convention for these runtime-pack templates; no wired markdown validator for `filled-prompt.schema.json` / `runtime-artifact-header.schema.json` was found. Frontmatter diffs were empty and section headings were verified by reading.
- [x] Runtime-pack grep found no echoed 15-criterion scorer and no client-specific or library worked-example facts.
- [x] Diff is limited to the three runtime-pack templates plus `digital-pr-angles/INDEX.md`; no `.ts` files changed, so `bun run hooks:typecheck` was not applicable.
- [x] `git --no-pager diff --check --` on the four changed files reported no whitespace errors beyond existing LF-to-CRLF warnings.

## Framework Anchors

### Skills

- `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md` — §2 extraction Steps A–E + human-unit conversion, §3 formulas F01–F25, §4 scoring matrix + 80+ gate, §5 present-to-operator field set + six pick-menu categories, §6 kill rules.
- `.claude/skills/_shared/libraries/digital-pr-angles/pr-angle-agent-checklist.md` — angle output format, scorecard, kill rules, human-unit conversion.
- `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` — provenance map with Phases 5/6/7/8 routed through the runtime-pack surfaces, plus the standing mold-don't-destroy reconciliation rule.

### Documentation

- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md`, `filled-prompt.md`, `selected-angle.md` — the three FILL targets.
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/filled-prompt.schema.json`, `runtime-artifact-header.schema.json` — frontmatter shape contracts (no wired runtime-pack validator consumes them).
- `.claude/workspaces/seo/data-led-pr-campaign/README.md` — master prompt referenced, not installed; `prompt_snapshot` digest model.

### Workflow

- None consulted during the implementation grounding pass.

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- `issues/config.yaml`, `issues/.scripts/lifecycle.ts` — lifecycle gate + `--audit-bridge`.
- `.claude/hooks/validation/validate-handoff-schema.ts` — confirmed it validates handoff JSON / blueprint inputs, not runtime-pack markdown against the JSON schemas.

## Doc/Code Tensions

- **No wired runtime-pack schema validator (confirmed at implementation grounding).** The three JSON schemas under `schemas/` exist, but no validator checks the runtime-pack markdown against them; `validate-handoff-schema.ts` validates handoff-v1 JSON and `pr-research-build` inputs only. Resolution: the verification step uses conditional phrasing — validate if a validator exists, else record schema-by-convention and verify shape by reading.
- **Stale seed brief (re-aligned at this synthesis).** The prior implementation seed routed Phase 6 generation into `Dormant Overlay` and described Phase 7 as "remove the 15-criterion scale." Both contradict `planning/plan.md` (Judge Synthesis points 2–3). Resolution: this brief routes generation to `angle-options.md`, keeps `Dormant Overlay` evidence-gated, and frames Phase 7 as a criteria-set swap + scoped supersession.
- **`Dormant Overlay` placement vs its live FILL contract.** `filled-prompt.md` line 38 self-describes `Dormant Overlay` as dormant-by-default, evidence-gated framing-diversity. Resolution: never park always-on generation there; `INDEX.md` Steps A–E row corrected to `angle-options.md`.

- **`INDEX.md` current-state drift (found during Codex checking review; resolved during repair QA).** The provenance-map rows and `## Reconciliation status` now both mark Phases 5/6/7/8 as merged into the runtime-pack surfaces, with `filled-prompt.md` routed to the `Anti-Index Steering` framing slice and open-leaf ownership for `06s`, `07s`, and `10p` preserved.
- **Standing reconciliation rule absent from canonical `INDEX.md` (found during Claude checking review; resolved during repair QA).** The canonical worktree `INDEX.md` now carries the standing mold-don't-destroy rule and the re-routed provenance table in commit `c2a0006d`; the control-root and worktree `INDEX.md` copies match by line comparison.

## Addendum Log

- 2026-06-06: Implementation scaffold seeded; execution deferred to a separate operator session.
- 2026-06-06: Initial independent implementation positions written by both consultants, each grounded against the three live runtime-pack templates, the schema files, and the library method sections; both flagged the same two stale-brief points.
- 2026-06-06: Both implementation rebuttal addendums written; full convergence on the execution lane, no surviving fork on path.
- 2026-06-06: Implementation synthesis. Rewrote this brief to (a) re-align the two stale instructions (Phase 6 generation → `angle-options.md`, not `Dormant Overlay`; Phase 7 → criteria-set swap + scoped runtime-supersession, not scale removal), (b) lock the ≥5-angle floor and per-angle field set, (c) give the scorecard method + 80+ gate + scoped supersession a single dedicated body section (resolving Claude's legibility call and Codex's "no library dump" risk as the same compact-scaffold resolution), (d) keep `Dormant Overlay` to its dormant evidence-gated contract (Codex's narrowing — edit only enough to encode the boundary if touched at all), and (e) adopt honest schema-verification phrasing after confirming no wired validator checks runtime-pack markdown against the JSON schemas. State advances `I-draft → I-synth`; synthesis exists, awaiting operator approval to mark execution-ready.
- 2026-06-06: Codex / GPT-5 (Codex) implementation QA review. Verified the changed worktree files against the implementation contract and regression checklist; no required fixes found. Recorded schema-by-convention verification honestly, left lifecycle state unchanged at `I-ready`, and did not perform a formal checking-phase merge-readiness transition.
- 2026-06-06: Codex / GPT-5 (Codex) checking review. Verified the worktree diff against the implementation contract; found one required current-state fix in `digital-pr-angles/INDEX.md` reconciliation status and marked the issue not yet merge-ready.
- 2026-06-06: Claude / Claude Opus 4.8 (claude-opus-4-8) checking review. Verified the runtime-pack reconciliation against the library (scorecard weights + 80+ gate, kill rules, Steps A–E generation, F01–F25 menu, ≥5 angles, per-angle fields, six pick-menu categories) — faithful and clean. Confirmed Codex's `## Reconciliation status` pending finding and extended it to the stale "overlay" routing wording; added required fixes for the standing mold-don't-destroy rule missing from the canonical worktree `INDEX.md` (present only as a divergent uncommitted main-checkout edit) and for committing the uncommitted worktree edits. Composed target `C-fix` equals current phase; held without a transition (self-loop).
- 2026-06-06: Codex / GPT-5 (Codex) implementation repair QA. Verified worktree commit `c2a0006d` contains exactly the four implementation files, closes both Claude and Codex `INDEX.md` findings, keeps runtime-pack scoring/client-fact regressions clean, and leaves no `.ts` verification requirement.
