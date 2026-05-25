# Planning Brief — Merge Skill Efficiency Refactor

## User Intent Snapshot

- **Requested change**: Refactor the four installed copies of `merge-issue` and `tamdoma-merge-issue` under `~/.claude/skills/` and `~/.codex/skills/` to be faster, more precise, better-DRY'd internally, and more deterministic — without changing the merge outcome. Reshape the skill text, support-file layout, and decision rules; do not change the merge, push, broadcast, conflict-handling, or cleanup behavior of the skill.
- **Outcome sought**: A sharper, smaller, more deterministic skill body in each of the four SKILL.md files. Common edge cases have first-class recipes instead of being LLM-invented per run. Audits that can be scripted are scripted (with judgement steps kept honest). The happy path is short and the edge-case path is gated behind explicit triggers. The four runtime SKILL.md files remain four independently-authored files; cross-runtime DRY is explicitly out of scope per operator decision.
- **Why this matters now**: A real merge run (`spawn-lane-mandate`, 2026-05-25) burned a measurable amount of operator time and context tokens on situations the skill text did not cover. The seed report enumerates ~37 distinct defects across A–H categories.
- **Constraints and exclusions**:
  - **No functional change to the happy-path merge outcome.** Merge, push, broadcast, conflict-handling, and cleanup outcomes must remain identical on a clean FF.
  - **No new skill capabilities.** No new merge modes, HALT codes, override tokens, audit dimensions, or broadcast surfaces.
  - **No retroactive sweep of past merges.** The `spawn-lane-mandate` transcript is evidence, not work.
  - **Operator-locked: keep the four skills as four separate files.** No canonical author-time source. No install/materialization script. No cross-runtime parity check. No generated-runtime header. The operator accepts ongoing 4-way manual sync as the maintenance posture.
  - **Coordinate with `P-synth-merge-audit-remediation`.** Coordination order locked: remediation lands first; this issue rebases its text-reshape workstream onto the remediated base.
  - **No change to the cast-broadcast-framework-update skill.**
  - **No change to `consult-issue`'s materialization contract.** Single-issue path was chosen for this seed; not a series.
  - **No change to the framework's reference-index format.**
  - **No repo-root `.gitattributes` change.** D6 (Windows CRLF) recipe stays local to the merge-skill's stderr handling.
  - **No promotion of the 5 surviving helper scripts to primary execution paths.** The three-condition test gates them; promoting them into the merge body would expand scope.
  - **No removal of the variant-specific `## Framework Anchors` and `## Doc/Code Tensions` capture surfaces.** Only duplicated prose explaining them is collapsed.
- **Decision trigger**: Planning synthesis is approved with the operator override. The next durable step is to advance the issue to `I-draft-merge-skill-efficiency` and run `tamdoma-consult-issue` against `implementation/plan.md` to produce the implementation brief.

## Scope

The refactor surface is exactly four installed SKILL.md files plus their sibling `scripts/` and `kits/` folders:

- `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md` and its `scripts/`, `kits/`.
- `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` and its `scripts/`, `kits/`.
- `C:\Users\ijura\.codex\skills\merge-issue\SKILL.md` and its `scripts/`, `kits/`.
- `C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md` and its `scripts/`, `kits/`.

Each of the four files is its own independently-edited authoring surface. The framework repo's `.claude/skills/` registry is not modified. Two auxiliary fixture locations are touched by this issue: a small number of regression fixtures (transcript + synthetic cases) and the deterministic helper scripts that the skill body invokes. Their exact placement (per-skill `scripts/` and `kits/` folders versus a shared framework-repo location under `.claude/workflow/`) is an implementation-phase decision; see the Decisions section.

## Non-Goals

- Not touching consumer-project files. No file outside a global skill install folder is modified, except for any regression fixtures or helper scripts placed in the framework repo by implementation choice.
- **No canonical author-time source.** No file outside the four runtime SKILL.md locations is treated as the single source of truth.
- **No install or materialization script.** Operator edits the four files manually.
- **No cross-runtime parity check.** `.claude` and `.codex` are allowed to drift; the operator manages sync by hand.
- **No generated-runtime header.** Runtime files are hand-authored, not generated.
- Not touching the `cast-broadcast-framework-update` skill body even though broadcast guidance appears in two skills.
- Not touching the `consult-issue` flow, the `check-issue` flow, or the `implement-issue` flow.
- Not adding new merge logic, new HALT codes, new operator-override tokens, new audit dimensions, or new broadcast surfaces.
- Not modifying past merge transcripts or re-running past issues.
- Not changing the framework's reference-index format.
- Not changing repo-root `.gitattributes`. D6 stays local.
- Not promoting the 5 surviving helper scripts to primary execution paths. The three-condition test gates them.

## Deliverables

1. **Reshaped base SKILL.md body** in each of the two runtime locations (`~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`) — fast-path first, edge cases tail, no internal forward pointers, one canonical pin per rule (push / broadcast / do-not-prompt / finalize-message).
2. **Reshaped Tamdoma overlay** in each of the two variant runtime locations (`~/.claude/skills/tamdoma-merge-issue/SKILL.md` and `~/.codex/skills/tamdoma-merge-issue/SKILL.md`) — variant-specific clauses sharpened; broken cross-references repaired; sharpened frontmatter that names the inherited base behaviors (push, broadcast, cleanup).
3. **`audit-reference-index-drift.ts`** — produces a deterministic per-row JSON drift summary from a base+head commit range. Per-row shape: `{change_kind, path, sibling_precedent_row, scriptable_verdict}` with `scriptable_verdict ∈ {inline-repair-eligible, route-back-required, ambiguous}`. LLM judgement is bounded to rows flagged `ambiguous`. Placement decided in implementation: per-skill `scripts/` folder (4-way duplicated) or framework-repo `.claude/workflow/scripts/` (single copy, skill body invokes by path).
4. **`classify-merge-for-docs-review.ts`** — returns a deterministic JSON `{trigger: boolean, reasons: [string]}` from file-path patterns + commit-message scan. Same placement decision as #3.
5. **Eight named edge-case recipes (D1–D8)** in a labelled "Edge cases" tail subsection of each base SKILL.md. D5 names the two-commit cleanup pattern but defers semantic specifics to `merge-audit-remediation`. D6 is the stderr-filter form (filter `LF will be replaced by CRLF` from piped stderr+stdout), NOT `core.safecrlf=false`.
6. **Removed dead scripts** — `clean-temp-done.ts` and `rename-temp-done.ts` removed from all four runtime trees.
7. **Resolution for the remaining 5 `scripts/`** — each evaluated against the three-condition test: delete unless (a) a named workflow step invokes it, (b) inputs are explicit, and (c) output is deterministic enough for the skill body to trust. Kept scripts receive a one-line invocation site in the skill body.
8. **Resolution for `kits/quickref.md`** — remove unless it becomes a generated/reference artifact consumed by a named workflow clause.
9. **Structured frontmatter on each base SKILL.md** — `name`, `description`, plus an explicit operator-input statement (the skill takes one unstructured slug-or-worktree argument).
10. **Durable regression fixture** — capture the `spawn-lane-mandate` (2026-05-25) merge transcript as a regression fixture. Replay contract: every operator action from that session is covered either by a named recipe or by the prescribed happy/conflict sequence. Placement decided in implementation (candidates: per-skill `kits/` folder duplicated 4-way, OR framework-repo `.claude/workflow/fixtures/merge-issue/spawn-lane-mandate.transcript.md` as single source).
11. **Bounded synthetic fixtures** — clean FF happy path, reference-index drift ambiguity, conflict/stop behavior. Same placement decision as #10. No broad replay harness; no fixtures that probe `merge-audit-remediation`'s correctness contract.
12. **Skill-shape invariants** — line/byte budget, one-pin-per-rule (push, broadcast, no-prompt, finalize-message each appear exactly once). Enforced as acceptance criteria the operator verifies post-edit. Optional `framework:verify` wiring is an implementation choice (the runtime SKILL.md files live under `~/`, outside the framework repo, so the verifier would need to be operator-invoked or path-parameterized).

## Inputs Reviewed

- Original portable seed report path `issues/P-draft-merge-skill-efficiency.md` — imported into this issue, then removed from live issue roots before `C-ready`.
- `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md` — 272-line base, verified.
- `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` — 309-line Tamdoma overlay, verified.
- `C:\Users\ijura\.codex\skills\merge-issue\SKILL.md` — verified byte-identical to `.claude` base via `diff -q`.
- `C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md` — verified byte-identical to `.claude` Tamdoma via `diff -q`.
- `~/.claude/skills/merge-issue/scripts/` — verified 7 `.ts` files; same 7 files appear in all three other install trees.
- `~/.claude/skills/merge-issue/kits/quickref.md` — present in all four trees; not invoked from any SKILL.md clause.
- `.claude/docs/reference-index.md` — consulted for framework-doc grounding map.
- `.claude/docs/framework-overview.md`, `.claude/docs/naming-convention.md`, `.claude/docs/skill-shape-contract.md`, `.claude/docs/validation.md`, `.claude/docs/llm-context.md` — vocabulary anchors and contracts consulted during synthesis.
- `.claude/workflow/orchestrator.md` — consulted to confirm `merge-issue` is operator-invoked, not orchestrator-dispatched.
- `.claude/workflow/scripts/contracts-verify.ts` — host-codebase precedent (consulted for the now-rejected install-script placement question).
- Sibling issues `issues/P-synth-merge-audit-remediation/` — consulted to confirm scope disjunction. Coordination order locked: remediation lands first.

## Inherited Agreements

None. This is a new planning brief.

## Findings

### Verified static-inspection facts

- Base `merge-issue/SKILL.md` is 272 lines. The Tamdoma overlay is 309 lines. `.claude` and `.codex` installs are byte-identical for both base and variant (as of 2026-05-25; ongoing parity is no longer enforced per operator decision).
- Push policy appears in two sections (`## Merge Workflow` step 6 and `## Automatic Actions`) with overlapping content.
- "Never prompt / do not ask for confirmation" appears in at least three places.
- `## Documentation and Index Maintenance` carries the literal label "This step is LLM-evaluated, not scripted" while the eligibility tests below it operate on inputs that are themselves deterministic.
- `clean-temp-done.ts` and `rename-temp-done.ts` are installed in all four `scripts/` folders. The skill text explicitly forbids the behavior they implement.
- `kits/quickref.md` exists in all four trees and is not referenced from any workflow step.
- The variant's `## Framework Context Anchor` paragraph references `## Locked Text Fragments`, `### Forbidden-term scan list` — that section does not exist in the variant's SKILL.md (broken cross-reference).

### Live-evidence facts from the `spawn-lane-mandate` run

- Worktree branch was behind main and dirty. The skill assumed worktree work would be ahead-and-ready.
- Naming drift was three-way (main `P-synth-`, worktree `P-draft-`, both staging to `D-merge-`). The skill's drift recipe covers two-way drift only.
- Main moved mid-session, invalidating the operator's earlier `git rev-parse` reading.
- Operator invented a patch-capture-and-replay flow across a hard reset; none of those steps appears in the skill text.
- Cleanup required two worktree-branch commits and two pushes.

### Tensions resolved by synthesis (post-override)

- **Determinism vs LLM judgement boundary.** Resolved: scripts emit per-row facts plus a narrow verdict bucket; LLM judgement is bounded to script-flagged ambiguous rows.
- **D6 (Windows CRLF) recipe.** Resolved: stderr-filter on `LF will be replaced by CRLF` warnings in clauses that pipe stderr+stdout. NOT `core.safecrlf=false`. NOT a `.gitattributes` change.
- **Acceptance criterion fuzziness.** Resolved: line/byte budget (≤ 200 lines or ≤ 14 KB happy-path body). Token budget is tokenizer-dependent and dropped.
- **D5 (two-commit cleanup) overlap with `merge-audit-remediation`.** Resolved: name the recipe in the recipe-tail section but defer semantic specifics to remediation. Remediation lands first.
- **Surviving-scripts gate.** Resolved: three-condition test (named workflow step + explicit inputs + deterministic-enough output). Default to remove on test failure; do not promote helpers into primary execution paths.

### Tensions made moot by the operator override

- **Cross-runtime DRY (base vs Tamdoma; `.claude` vs `.codex`).** No canonical source means the ~580-line duplication between `.claude` and `.codex` is not addressed by this issue.
- **Shared Tamdoma anchor extraction.** No install mechanism means the anchor block stays inline in each variant's SKILL.md and is updated manually across both runtimes when the methodology changes.
- **Pass ordering (parity-first vs DRY-first).** No parity machinery to land first. The remaining workstreams (text reshape, recipes, hygiene, coordination) can be sequenced freely; the only hard ordering constraint is "remediation lands before C."

## Judge Synthesis

Both consultants (Claude and Codex) ran the full standard review sequence — independent positions, rebuttals, and an operator-invoked deeper-debate round — and converged on every fork. The synthesis proposed a canonical author-time source under `.claude/global-skills/`, install + parity scripts under `.claude/workflow/scripts/`, install-time bake of the shared Tamdoma anchor, parity-first ordering with a byte-for-byte reproduction gate, copy + sha256 over symlinks, and bounded LLM judgement on script-flagged ambiguous rows.

**The operator overrode the canonical-source / install / parity stack.** The four skills stay independently authored. The synthesized DRY win across runtimes is dropped. Every future skill-text edit will continue to require four manually-synchronized edits as a cost the operator has accepted.

The other consultant decisions survive intact: determinism contract (per-row JSON with `inline-repair-eligible | route-back-required | ambiguous`), D6 stderr-filter, D5 deferral to remediation, three-condition surviving-scripts test, line/byte budget, dead-script removal, transcript-fixture replay contract, bounded synthetic fixtures, remediation-first coordination, and the cross-reference repairs in the Tamdoma variant.

The implementation phase now has fewer new artifacts to build (no canonical source, no install, no parity check, no generated-runtime header) and the residual work is mostly text reshape applied four times plus a small number of new helper scripts and recipes. The framework-verify integration narrows accordingly: the new deterministic helper scripts can still hook in, but the skill-shape invariants are best framed as operator-verified acceptance criteria unless implementation finds a clean path to wire them in.

## Decisions

1. **Skill source layout**: Four independently-authored SKILL.md files. No canonical author-time source. No install or materialization script. No cross-runtime parity check. No generated-runtime header. _(Operator override of the consultant-recommended canonical/install stack.)_
2. **Determinism contract**: Scripts emit per-row deterministic facts plus a narrow verdict bucket (`inline-repair-eligible`, `route-back-required`, `ambiguous`). LLM judgement operates only on rows flagged `ambiguous`.
3. **D6 (Windows CRLF) recipe**: Stderr-filter on `LF will be replaced by CRLF` warnings in skill clauses that pipe stderr+stdout. NOT `core.safecrlf=false`. NOT a repo-wide `.gitattributes` change.
4. **D5 (two-commit cleanup) recipe**: Name the pattern in the recipe-tail section; defer semantic specifics to `merge-audit-remediation`.
5. **Coordination order**: `merge-audit-remediation` lands first. Workstream C of this issue rebases onto the remediated base. Workstreams D, E, F are largely orthogonal.
6. **Surviving-scripts gate**: Three-condition test — delete each of `auto-commit-if-dirty.ts`, `merge-branch.ts`, `delete-branch.ts`, `list-stale-worktrees.ts`, `resolve-worktree.ts` unless (a) a named workflow step invokes it, (b) inputs are explicit, and (c) output is deterministic enough for the skill body to trust.
7. **Skill-shape invariants**: line/byte budget (≤ 200 lines or ≤ 14 KB happy-path body) and one-pin-per-rule (push, broadcast, no-prompt, finalize-message each appear exactly once per file). Enforced as operator-verified acceptance criteria; optional `framework:verify` wiring is an implementation choice.
8. **Acceptance budget for happy-path body**: ≤ 200 lines or ≤ 14 KB. Token-budget acceptance is dropped.
9. **Helper-script placement** (open implementation sub-decision): `audit-reference-index-drift.ts` and `classify-merge-for-docs-review.ts` either live in each runtime skill's `scripts/` folder (duplicated 4-way) OR in the framework repo's `.claude/workflow/scripts/` with the skill body invoking by path. Implementation phase picks; the operator override does not force a specific answer.
10. **Fixture placement** (open implementation sub-decision): the `spawn-lane-mandate` transcript and the three synthetic fixtures either live in per-skill `kits/` folders (duplicated 4-way) OR in `.claude/workflow/fixtures/merge-issue/` as a single source. Implementation phase picks; the operator override does not force a specific answer.

## Dependencies

- `P-synth-merge-audit-remediation` must land first. Its synthesis brief is the rebase target for this issue's Workstream C.
- Bun is required on every host that runs any new helper scripts via `framework:verify` (already a framework prerequisite per CLAUDE.md).

## Detailed Checklist

### Workstream C — Base SKILL.md internal DRY + readability

(Applied independently to each of the four runtime SKILL.md files; the two `.claude` and `.codex` copies for the base, and the two for the Tamdoma variant.)

- C.1 — Collapse "do not prompt" restatements into one clause at the head of `## Automatic Actions`.
- C.2 — Move push and broadcast policy entirely into `## Automatic Actions`; `## Merge Workflow` step 6 references it by name.
- C.3 — Replace `## Preserved Legacy Operations` with a single one-line "Legacy `.temp`/`-DONE`/rename-helper/temp-folder cleanup is forbidden."
- C.4 — Compact `## Failure Rule` to a single principle plus 1–2 named exceptions.
- C.5 — Merge the two eligibility lists in `## Documentation and Index Maintenance` into one decision tree.
- C.6 — Add a compact happy-path output block; reserve the 14-bullet enumeration for the failure-mode report.
- C.7 — Reorder: `## Merge Workflow` happy path is the first body section after `## Canonical Input`. Move `## Documentation and Index Maintenance`, `## Stale Managed Cleanup`, `## Failure Rule`, and `## Support Files` into "Edge cases and references" tail.
- C.8 — Inline forward pointers (no "see § below"); make the document forward-only.
- C.9 — Add structured frontmatter (input shape statement; tools or output-type if applicable).
- C.10 — Rebase this workstream onto the `merge-audit-remediation` remediated base before applying.
- C.11 — Apply C.1–C.9 to all four files. Operator confirms each file passes the skill-shape acceptance criteria (line/byte budget, one-pin-per-rule) post-edit.

### Workstream D — Determinism and recipes

- D.1 — Author `audit-reference-index-drift.ts`. Input: base commit + head commit. Output: JSON with per-row `{change_kind, path, sibling_precedent_row, scriptable_verdict}` plus an `unscriptable_reasons` summary for `ambiguous` rows. The skill body invokes LLM judgement only on `ambiguous` rows. Placement: implementation phase decides between per-skill `scripts/` (4-way duplicated) and framework-repo `.claude/workflow/scripts/` (single copy).
- D.2 — Author `classify-merge-for-docs-review.ts`. Input: base commit + head commit. Output: JSON `{trigger: boolean, reasons: [string]}` from file-path patterns + commit-message scan. Same placement decision as D.1.
- D.3 — Pin the auto-commit "standard finalize message" as a literal template in `## Merge Workflow` step 3.
- D.4 — Pin the slug-vs-worktree-name match rule (e.g., `match := slug == strip_prefix("worktree-", worktree_name)`).
- D.5 — Pin the broadcast bullet ceiling as a binding number with the broadcast script enforcing both bounds.
- D.6 — Replace post-hoc FF detection with pre-merge `git merge-base --is-ancestor` probe.
- D.7 — Replace fuzzy conflict-stop criteria with: stop iff (a) `plan.md` absent or empty, OR (b) conflicted file's blame on both sides is the same commit, OR (c) one side is a pure delete and the other has substantive changes.
- D.8 — Add named edge-case recipes for D1–D8 from the seed. D6 is the stderr-filter form; NOT `core.safecrlf=false`. D5 names the two-commit cleanup pattern but defers semantic specifics to `merge-audit-remediation`.
- D.9 — Wire both new scripts into `framework:verify` with fixture inputs (assuming framework-repo placement; per-skill placement would require operator-invoked verification).

### Workstream E — Support-file hygiene

- E.1 — Remove `scripts/clean-temp-done.ts` from all four runtime trees.
- E.2 — Remove `scripts/rename-temp-done.ts` from all four runtime trees.
- E.3 — Apply the three-condition test to each of the 5 surviving scripts (`resolve-worktree.ts`, `auto-commit-if-dirty.ts`, `merge-branch.ts`, `list-stale-worktrees.ts`, `delete-branch.ts`). Delete each unless (a) a named workflow step invokes it, (b) its inputs are explicit, and (c) its output is deterministic enough for the skill body to trust. Kept scripts receive a one-line invocation site in the skill body.
- E.4 — Apply the same test to `kits/quickref.md`. Remove unless it becomes a generated/reference artifact consumed by a named workflow clause.
- E.5 — Capture the `spawn-lane-mandate` (2026-05-25) friction transcript as a regression fixture. Author the replay contract: every operator action from that session is either covered by a named recipe or by the prescribed happy/conflict sequence. Placement: implementation phase decides between per-skill `kits/` (4-way duplicated) and framework-repo `.claude/workflow/fixtures/merge-issue/`.
- E.6 — Author three bounded synthetic fixtures (clean FF happy path, reference-index drift ambiguity, conflict/stop behavior). Same placement decision as E.5. No broad replay harness.

### Workstream F — Cross-reference fixes

- F.1 — Fix the broken `## Locked Text Fragments`, `### Forbidden-term scan list` pointer in the Tamdoma variant — either add the section or remove the reference. Default: remove the reference.
- F.2 — Local-mirror the grill-with-docs methodology references (or move the citation to a comment with `last_verified_at` date) so the variant's framework grounding does not depend on a live external URL.
- F.3 — Define the safe-delete branch workflow inline in `## Merge Workflow` step 6 — currently referenced but undefined.
- F.4 — Resolve the base-references-variant phrasing (F4): the base SKILL.md must not reference the variant's `## Anchor Capture Format` as if the two files were merged at load time.

### Workstream G — Coordination with `merge-audit-remediation`

- G.1 — Confirm `merge-audit-remediation` has landed (or has an explicit deferral note signed by the operator) before Workstream C begins.
- G.2 — Read the synthesized brief at `issues/P-synth-merge-audit-remediation/planning/plan.md` to identify exact overlap surfaces (cleanup-commit ordering, reference-index remediation wording, conflict-handling phrasing).
- G.3 — Capture any clauses from remediation that should not be touched by this issue's refactor.

## Acceptance Criteria

After all workstreams land, the following should hold:

1. Each of the four runtime SKILL.md files (base + Tamdoma, `.claude` + `.codex`) has its happy-path body (from `## Canonical Input` through the first edge-case heading) at **≤ 200 lines or ≤ 14 KB**. Edge-case recipes live below the happy-path body in a labelled tail section.
2. `audit-reference-index-drift.ts` returns a deterministic per-row JSON verdict. The skill body invokes LLM judgement only on rows the script flags as `ambiguous`. The `inline-repair-eligible` and `route-back-required` verdicts are mechanically derived; no LLM judgement runs on those rows.
3. `classify-merge-for-docs-review.ts` returns a deterministic JSON verdict. The skill body invokes it for the post-merge documentation-review trigger.
4. `scripts/clean-temp-done.ts` and `scripts/rename-temp-done.ts` are absent from every install tree.
5. Each of the 5 surviving scripts (`resolve-worktree.ts`, `auto-commit-if-dirty.ts`, `merge-branch.ts`, `list-stale-worktrees.ts`, `delete-branch.ts`) is either removed or invoked by name from a workflow clause in the skill body with explicit inputs and deterministic output.
6. The eight named edge-case recipes (D1–D8) appear in a single "Edge cases" tail subsection of each base SKILL.md. D6 is the stderr-filter form. D5 names the two-commit cleanup pattern but defers semantic specifics to `merge-audit-remediation`.
7. Push policy, broadcast policy, and "do not prompt" guidance each appear exactly once in each skill body file (one-pin-per-rule).
8. A clean FF + no drift + push + broadcast + worktree-removed + branch-deleted run produces a ≤ 6-line happy-path report. The 14-bullet enumeration is reserved for the failure-mode report.
9. The `spawn-lane-mandate` (2026-05-25) friction transcript is captured at the implementation-decided fixture location. Every operator action from that session is either covered by a named recipe or by the prescribed happy/conflict sequence.
10. Three bounded synthetic fixtures (clean FF, reference-index drift ambiguity, conflict/stop) are captured alongside the transcript. None overlap `merge-audit-remediation`'s correctness contract.
11. `merge-audit-remediation` has landed (or an operator-signed deferral note exists) before Workstream C begins. This issue's Workstream C is rebased onto the remediated base.
12. The variant's broken `## Locked Text Fragments` cross-reference is repaired (default: pointer removed). The base-references-variant phrasing is repaired so the base SKILL.md does not assume a load-time overlay.
13. The variant's frontmatter description names the inherited base behaviors (push, broadcast, cleanup) so a reader who only sees the variant has a complete picture.

## Done Means

- All four runtime SKILL.md files have been hand-edited to apply the reshape, the eight D1–D8 recipes, the cross-reference repairs, and the sharpened frontmatter.
- The two new deterministic helper scripts (`audit-reference-index-drift.ts` and `classify-merge-for-docs-review.ts`) exist at their implementation-decided location and are invoked from the skill body.
- The dead `clean-temp-done.ts` and `rename-temp-done.ts` are absent from all four runtime trees.
- The 5 surviving scripts have each been processed through the three-condition test.
- The seed's defect categories A–H are addressed item-by-item with explicit traceback from the implementation plan's checklist back to the seed's defect IDs, excluding the cross-runtime DRY items that are out of scope per operator override.
- The synthesized `plan.md` records the resolved determinism boundary, D6 correction, surviving-scripts test, transcript-fixture replay contract, and coordination order with `merge-audit-remediation`.
- Both consultants signed off in their rebuttal addendums and rebuttal-of-rebuttal subsections; planning synthesis is approved with the operator's keep-skills-separate override folded in.

## Addendum Log

- 2026-05-25 — Issue imported from original seed path `issues/P-draft-merge-skill-efficiency.md` (38,598-byte seed report).
- 2026-05-25 — Single-issue path chosen over series materialization.
- 2026-05-25 — Static-inspection facts from seed verified live: base 272 lines, Tamdoma 309 lines, byte-identity `.claude` vs `.codex` confirmed via `diff -q`, 7 scripts present including 2 dead.
- 2026-05-25 — Claude initial planning position written.
- 2026-05-25 — Codex initial planning position written.
- 2026-05-25 — Both consultants' rebuttal addendums written.
- 2026-05-25 — Operator-invoked rebuttal-of-rebuttal pass (deeper-debate escape clause) confirmed convergence; four sharpenings adopted.
- 2026-05-25 — Planning synthesis. All seven Decision Framing forks resolved by consultant convergence; `plan.md` rewritten with `## Decisions` replacing `## Decision Framing`.
- 2026-05-25 — **Operator override**: keep the four skills as four independently-authored files. Workstreams A and B (canonical author-time source, install-script materialization, parity check, install-time anchor bake) removed. All other consultant-resolved decisions stand. Acceptance criteria renumbered from 16 to 13; deliverables renumbered from 18 to 12. Helper-script placement and fixture placement remain open implementation sub-decisions because the operator override removed the natural canonical location.

## Framework Anchors

### Skills

- `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md` — base merge-issue skill text; primary refactor target.
- `C:\Users\ijura\.codex\skills\merge-issue\SKILL.md` — `.codex` mirror; refactor target.
- `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` — Tamdoma overlay; primary refactor target.
- `C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md` — Tamdoma `.codex` mirror; refactor target.
- `C:\Users\ijura\.claude\skills\merge-issue\scripts\` — 7 `.ts` files including 2 dead (`clean-temp-done.ts`, `rename-temp-done.ts`).
- `C:\Users\ijura\.claude\skills\merge-issue\kits\quickref.md` — present, not invoked.

### Documentation

- `.claude/docs/reference-index.md` — consulted for framework grounding map.
- `.claude/docs/framework-overview.md` — grounds "what counts as a framework artifact".
- `.claude/docs/naming-convention.md` — consulted for skill-file-naming guidance (relevant to why the canonical sources, had they survived, would have lived outside `.claude/skills/`).
- `.claude/docs/validation.md` — consulted for the `framework:verify` test surface; new helper scripts hook into the existing verify lane if framework-repo placement is chosen.
- `.claude/docs/llm-context.md` — consulted for the SKILL.md loading-surface contract (no runtime include directives).

### Workflow

- `.claude/workflow/skill-shape-contract.md` — consulted for the durable SKILL.md shape contract; structured frontmatter and invariant set conform.
- `.claude/workflow/orchestrator.md` — consulted only to confirm `merge-issue` is operator-invoked.
- `.claude/workflow/scripts/contracts-verify.ts` — host-codebase precedent consulted during the now-overridden install-script placement question.

### Principles

- `.claude/skills/_principles/principles-meta.md` — relevant because this is a meta-skill refactor.

### Root Artifacts

- Original seed path `issues/P-draft-merge-skill-efficiency.md` — imported portable seed report; removed from live issue roots before `C-ready`.
- `issues/P-synth-merge-audit-remediation/planning/plan.md` — peer issue addressing correctness contradictions in the same skill; coordination locked: remediation lands first.
- `package.json` — edited only if helper scripts are placed in the framework repo and need a new verify lane entry.
- `issue-series-structure.md` — consulted to confirm single-issue path is correct.

## Doc/Code Tensions

- **`## Documentation and Index Maintenance` says "LLM-evaluated, not scripted" while the eligibility tests below it operate on inputs that are themselves deterministic.** Resolved by `audit-reference-index-drift.ts` in Workstream D: the script handles mechanically-derivable rows; LLM judgement runs only on `ambiguous` rows with a narrowed prompt.
- **`## Support Files` advertises scripts the body never invokes.** Resolved by the three-condition test in Workstream E: the body either invokes a kept script by name or removes it.
- **`## Preserved Legacy Operations` forbids exactly what `scripts/clean-temp-done.ts` and `scripts/rename-temp-done.ts` implement.** Resolved by Workstream E.1 and E.2.
- **The base skill references "the variant's `## Anchor Capture Format`" as if the two files were merged at load time.** Resolved by Workstream F.4.
- **The variant references `## Locked Text Fragments`, `### Forbidden-term scan list` — that section is not in the variant's SKILL.md.** Resolved by Workstream F.1 (default: pointer removed).
- **`## Output Standard` requires 14 enumerated items even on a clean FF.** Resolved by Workstream C.6.
- **`## Automatic Actions` resolves a conflict with the framework's "confirm before shared-state actions" guidance, but the resolution lives ~80 lines below the first invocation surface.** Resolved by Workstream C.2 + C.7.
- **The seed's Pass 3 acceptance criterion #2 assumed the LLM can dereference a `_shared/tamdoma-framework-anchor.md` include at runtime.** Made moot by the operator override: no shared author-time source means no include question to resolve. The shared anchor block stays inline in each variant runtime SKILL.md and is updated manually across both runtimes when the methodology changes.
