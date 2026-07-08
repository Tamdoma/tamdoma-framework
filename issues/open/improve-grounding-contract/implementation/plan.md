# Implementation Brief — improve-grounding-contract

## Inherited Intent Snapshot

- **Requested change**: Strengthen the shared codebase-grounding contract across the four issue-lifecycle skills that carry it (`consult-issue`, `check-issue`, `implement-issue`, `merge-issue`) in both the `.claude` and `.codex` global copies, without changing what any skill functionally does or how the lifecycle behaves.
- **Execution outcome sought**: One canonical, byte-identical, framework-neutral shared grounding block plus thin per-skill anchor-format deltas, so the grounding trail becomes spot-auditable rather than self-attested, and drift across copies becomes diffable.
- **Why this implementation matters now**: Planning is synthesized and approved. The contract is currently self-attested, anchors are bare paths, there is no minimum-grounding floor, and the block has drifted (merge is compressed) with framework-specific vocabulary baked in.
- **Constraints and exclusions**: No new lifecycle states; no new `issues/config.yaml` fields; no new `plan.md`/consultant sections; footer/anchor additions stay minimal; every `.claude` edit mirrored to its `.codex` twin (role swaps aside). This is a prose-only edit to `SKILL.md` contract text — no executable surface changes.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Operator approves this implementation synthesis → run `implement-issue`.

## Implementation Scope

Prose-only edits to the grounding contract text inside eight `SKILL.md` files:

- `~/.claude/skills/{consult,check,implement,merge}-issue/SKILL.md`
- `~/.codex/skills/{consult,check,implement,merge}-issue/SKILL.md`

Within each: the shared block (`## Codebase Grounding` → `## Per-Skill Anchor Map` → `## Activation And Fallback`) is replaced verbatim with one canonical body; per-skill anchor-format deltas are layered strictly outside that block.

**Grounded reality that shapes execution** (implementation grounding pass, this turn):

- `consult`, `check`, and `implement` already carry an **identical** shared-block trio. For these three the block swap is symmetric — the canonical body replaces the same existing text.
- `merge` is the only outlier and its divergence is concentrated in `## Codebase Grounding` (compressed variant: Tamdoma vocab example, `last_verified_at: 2026-05-25`, one-line "Local methodology mirror"). Its `## Per-Skill Anchor Map` and `## Activation And Fallback` already read as canonical.
- The shared block carries **no `Claude`/`Codex` role tokens**, so byte-identity is *exact* across all eight copies with no in-block role-swap carve-out. The mirror rule's role swaps live in other (out-of-scope) sections.

## Non-Goals

- No change to `issues/.scripts/lifecycle.ts`, `state.yaml` shape, worktree mechanics, config fields, lifecycle states, or the merge index-drift audit helper interface.
- No new visible `plan.md` or consultant-file section; enrichment happens inside existing sections.
- No include/transclude mechanism — `SKILL.md` files are standalone prompt documents with no include facility; byte-identical duplication verified by external diff is the chosen de-drift.
- No changes to `explain-issue`/`seed-issue`, which carry the grill-with-docs paragraph at L18 but are not shared-block targets and are outside every byte-identity comparison.
- `init-issues` is not a shared-block target and is excluded from the byte-identity diff; touched only if final vocabulary wording forces its `grounding:` config example to re-align.
- No `Done Means` or acceptance dependence on the scratch file used to freeze the canonical block — it is an implementation tactic only.

## Deliverables

1. One canonical shared grounding block applied byte-identically to consult/check/implement/merge in `.claude` and mirrored identically to `.codex`.
2. Enriched `## Anchor Capture Format` per skill (intent-bearing anchors; grounded-absence rule; named ungrounded-assertion defect) — kept outside the byte-identical block.
3. Split doc-vs-code precedence, minimum-grounding floor, selective index read, mid-lifecycle freshness spot-check, and footer smallest-stable-locator folded into the shared block.
4. Per-skill deltas: check-issue findings row; implement-issue pre-edit recheck + Tamdoma-path deletion; merge vocab-list + `last_verified_at` deletion (as a side effect of the block swap); consult absence-of-primitive bullet repointed at the grounded-absence rule.
5. A verification diff proving the shared block is byte-identical across all eight targets, deltas live outside the block, and no other section/frontmatter/lifecycle wording changed.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Highest — delta-before-block re-divergence.** A per-skill delta landing before the block swap breaks the byte-identity gate and is hard to localize. Mitigation: hard-order the block swap (Workstream 3) before deltas (Workstream 4); never interleave.
- **Merge partial-section drift.** merge's `## Per-Skill Anchor Map` / `## Activation And Fallback` are believed already-canonical. The **uniform full-span verbatim replace** (adopted below) eliminates this risk by design — the whole span is replaced, so any residual whitespace/wording drift in those sections cannot survive to fail the diff.
- **`.codex` pre-existing drift.** If a `.codex` twin already diverged beyond role swaps, mirroring becomes larger than a copy. Mitigation: read each twin first; report drift as its own finding rather than absorbing it silently.
- **Framework-neutral example regression.** The one example line in the enriched anchor format must use generic placeholders referring to `grounding.docs` / `grounding.indexed_scopes`, or it recreates the coupling this issue deletes.
- **Dangling `## Locked Text Fragments` reference** — settled by the operator: the canonical body drops the dead clause (Workstream 1), so byte-identity propagates the clean form. Verification greps for the token to confirm it survives nowhere in the eight targets.

## Ordered Execution Structure

### Workstream 1 — Author + freeze the canonical shared block (once)

- [x] Start from the existing consult/check/implement trio (already shared) rather than authoring fresh, so three of four files converge on text they already hold and the diff stays minimal.
- [x] Fold into `## Codebase Grounding`: (a) **minimum-grounding floor** — before asserting a codebase contract in a pass, the asserting live surface must have been opened *this pass*; a `grounding.index` row is a pointer, not grounding; (b) **split precedence** — live code = contract/behavior truth, configured docs = vocabulary/naming truth, mismatch → `## Doc/Code Tensions` either way; (c) **selective index read** — read the relevant index section, keep the no-broad-scan ceiling.
- [x] Keep `## Per-Skill Anchor Map` unchanged in meaning.
- [x] Fold into `## Activation And Fallback`: **smallest-stable-locator** on `(confirmed)`/`(diverged)` — the smallest stable surface that actually carries the asserted contract (prefer a symbol or a *leaf* heading; a line span only when no stable named surface exists); `(read)` stays bare; no prose. Add the **mid-lifecycle freshness rule** — a pass that relies on or edits an indexed file spot-checks that file's index row against live reality, drift → `## Doc/Code Tensions`.
- [x] Confirm the block is framework-neutral: no Tamdoma paths/vocab inside it; any example uses generic placeholders referring to `grounding.docs` / `grounding.indexed_scopes`.
- [x] **De-reference the dead `## Locked Text Fragments` pointer** (operator-settled): drop the trailing `; the full forbidden-term list the validation scan enforces lives in this plan's ## Locked Text Fragments, ### Forbidden-term scan list` clause from the grill-with-docs paragraph, keeping the exclusion sentence itself intact. The frozen body carries the genericized wording, so byte-identity propagates the clean form (not the dead reference) to all four skills.
- [ ] Freeze the finalized block in a scratch file for verbatim application (tactic only — not an artifact/acceptance item).

### Workstream 2 — Author the per-skill deltas (outside the shared block)

- [x] consult `## Anchor Capture Format`: change `## Grounding Anchors` from "a flat list of paths" to `path — <minimal reason it grounds>` with one framework-neutral example; add the **grounded-absence rule** (an absence claim must name searched surfaces as anchors, bounded by the ceiling — configured index slices, configured docs, and directly relevant live surfaces opened in the pass, never repo-wide sweeps); add the **named ungrounded-assertion defect** (a codebase-contract assertion in a consultant file with no inline anchor citation is a grounding defect). Preserve the `grounding: none` deferral clause.
- [x] consult `## Standard Review Sequence`: repoint the absence-of-primitive bullet at the grounded-absence rule.
- [x] check: add one findings-list row for the ungrounded-assertion defect (after the existing final findings row). No anchor-intent rewrite — check's section is a findings enumerator, not the artifact-capture form.
- [x] implement `## Anchor Capture Format`: add the pre-edit anchor recheck (before editing a target surface, re-confirm its cited anchor against live code; divergence → `## Doc/Code Tensions` before the edit lands); delete the Tamdoma example paths, deferring to `grounding.indexed_scopes`.
- [x] merge: no anchor-format delta — its `## Anchor Capture Format` pre-merge audit gate (bash helper included) stays untouched. merge's only change is the block swap from Workstream 3, which removes the Tamdoma vocab and `last_verified_at` as a side effect.

### Workstream 3 — Apply the frozen block byte-identically (`.claude`)

- [x] **Adopted method: uniform full-span verbatim replace.** Replace the entire `## Codebase Grounding` → end-of-`## Activation And Fallback` span with the frozen canonical body in all four `.claude` skills. For consult/check/implement this is a no-op diff except the newly added sentences; for merge it swaps the compressed variant wholesale. This keeps the acceptance invariant simple — the canonical block is one thing, extracted one way, compared one way — and removes the drift-survival risk of surgical partial replacement.
- [x] Do this **before** layering any per-skill delta.

### Workstream 4 — Layer deltas, mirror to `.codex`, verify

- [x] Apply the Workstream 2 deltas to the four `.claude` skills, strictly outside the shared block.
- [x] Read each `.codex` twin first; confirm it is in sync (differs only by role swaps); apply the identical block + deltas.
- [x] **Verify (load-bearing):** throwaway extraction/diff over all eight block spans proving byte-equality (init-issues excluded); grep for forbidden residue — `Tamdoma-style`, `last_verified_at`, hardcoded `.claude/skills/` example paths, **and the `Locked Text Fragments` token** so the open-decision outcome is enforced, not accidental; confirm every per-skill delta sits outside the block; confirm no frontmatter, no other section, and no lifecycle wording changed.
- [x] **Eyeball:** read an existing issue's footer/anchors and confirm they read richer without ballooning per-turn reading.
- [ ] A lifecycle self-test is *not* a load-bearing check here — no automated test reads `SKILL.md` contract prose, so a green self-test only proves untouched code still works. Run it if cheap, but the diff/grep/eyeball trio is the actual verification.

## Settled Decision — the `## Locked Text Fragments` back-reference

The canonical `## Codebase Grounding` grill-with-docs paragraph ended with "; the full forbidden-term list the validation scan enforces lives in this plan's `## Locked Text Fragments`, `### Forbidden-term scan list`." Grounded this pass: **no such section exists anywhere** in `.claude`, `.codex`, or the repo — a dead reference already dangling in consult/check/implement, which byte-identity would newly copy into merge.

**Operator decision: genericize/remove.** The canonical body drops the trailing dangling clause (keeping the grill-with-docs exclusion sentence), so the frozen block carries the clean form and byte-identity propagates *that* to all four skills rather than a dead pointer. This is one wording edit to consult's live text beyond the planning brief's enumerated deletions, accepted deliberately because it is the same class of misleading-contract defect (like the Tamdoma examples) the issue exists to remove. The Workstream 4 verification greps for the `Locked Text Fragments` token to confirm it survives in none of the eight targets.

## Review Addendum

### Review - Codex

- Last review date: 2026-07-08
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state during QA: I-ready (before final implementation lifecycle transition)
- Merge readiness: implementation QA clean; ready for lifecycle advance
- Summary: No contract-compliance findings. Current-state verification confirms the shared block is byte-identical across all eight targets, per-skill deltas stay outside the shared block, forbidden residue is absent from target contract text, and lifecycle/config/script surfaces remain untouched.

#### Fix Checklist
- [x] No required fixes found in this QA pass.
- [x] Verified shared-block byte identity across all eight targets: length `4915`, SHA-256 prefix `d0a9c6656a0bde5e`.
- [x] Verified forbidden residue absent: `Tamdoma-style`, `last_verified_at`, `Locked Text Fragments`, `full forbidden-term list`, and the deleted implement example path family.
- [x] Verified per-skill deltas: consult intent/absence/assertion wording, check ungrounded-assertion finding, implement pre-edit re-confirm/indexed-scope wording, and no merge anchor-format delta.

## Regression Checklist

- [x] No `SKILL.md` frontmatter changed in any of the eight files.
- [x] No section outside the shared block and the named per-skill deltas changed.
- [x] `grounding: none` deferral clause preserved in every edited skill.
- [x] merge's `## Anchor Capture Format` audit gate (drift-row verdicts, bash helper) byte-unchanged.
- [x] `issues/.scripts/lifecycle.ts`, `issues/config.yaml`, `state.yaml` shape untouched.
- [x] `.codex` twins differ from `.claude` only by pre-existing role swaps.
- [x] Shared block byte-identical across all eight targets; init-issues excluded from the comparison.

## Rollout Notes

Prose-only, global-skill edit; no build, no migration, no runtime state. The risk is drift among ten mirrored copies, not runtime failure — the byte-identity diff is the hard gate. If a `.codex` twin is found pre-drifted beyond role swaps, stop and report it as a separate finding rather than folding an unrelated fix into this issue.

## Done Means

The grounding contract across consult/check/implement/merge is one canonical, byte-identical, framework-neutral shared block plus per-skill anchor-format deltas that force the model to open surfaces before asserting, produce a spot-auditable trail with the smallest stable locator, ground negatives without licensing broad scans, name ungrounded assertions as a defect check-issue catches, catch index drift mid-lifecycle, and recheck anchors before edits — with `.claude`/`.codex` in lockstep, the Locked Text Fragments decision applied and grep-enforced, and no functional/lifecycle behavior changed.

## Grounding Anchors

- `~/.claude/skills/consult-issue/SKILL.md` — canonical shared-block source; `## Codebase Grounding`/`## Anchor Capture Format`/`## Standard Review Sequence` targets.
- `~/.claude/skills/check-issue/SKILL.md` — shared block (already matches consult) + findings enumerator for the ungrounded-assertion row.
- `~/.claude/skills/implement-issue/SKILL.md` — shared block (already matches consult) + anchor-format target for pre-edit recheck and Tamdoma-path deletion.
- `~/.claude/skills/merge-issue/SKILL.md` — compressed `## Codebase Grounding` variant (Tamdoma vocab, `last_verified_at`) to swap; `## Anchor Capture Format` audit gate stays per-skill.
- `~/.codex/skills/{consult,check,implement,merge}-issue/SKILL.md` — mirror targets bound by the mirror rule.
- `issues/open/improve-grounding-contract/planning/plan.md` — inherited decision brief (approved planning synthesis).
- `issues/config.yaml` — live `grounding.index`/`docs`/`indexed_scopes`/`surfaces` the contract references.
- `issues/.scripts/lifecycle.ts` — confirms lifecycle CLI surface (`parseIssuesConfig`, `transition`) is out of scope and untouched.

## Doc/Code Tensions

- **`## Locked Text Fragments` / `### Forbidden-term scan list` referenced but nonexistent** — the L18 grill-with-docs paragraph in consult/check/implement (and out-of-scope explain/seed) points to a section that exists nowhere in `.claude`, `.codex`, or the repo; merge lacks the line entirely. Confirmed dangling this pass; drives the Open Decision (diverged).
- **consult/check/implement shared-block trio already byte-identical; merge diverges only in `## Codebase Grounding`** — confirmed against live surfaces; reshapes the swap from "bulk rewrite of four" to "pin canonical body + full-span replace" (confirmed).
- **Shared block carries no `Claude`/`Codex` role tokens** — byte-identity is exact across all eight with no in-block carve-out (confirmed).
- **merge's `## Anchor Capture Format` is a pre-merge audit gate, not the artifact-capture form** — stays per-skill, outside the byte-identical block (confirmed).
- **implement's `## Anchor Capture Format` embeds Tamdoma example paths** — slated for deletion in favor of `grounding.indexed_scopes` (diverged).

## Addendum Log

- 2026-07-08 — Implementation scaffold seeded during issue creation; awaiting planning approval.
- 2026-07-08 — Both implementation independent positions and both rebuttal addendums complete (state `I-synth`).
- 2026-07-08 — Implementation synthesis: merged both positions into this execution brief. Adopted Codex's uniform full-span verbatim replace over minimal-diff (Claude conceded); demoted the lifecycle self-test to non-load-bearing (Claude pressed, Codex's item conceded down); folded the shared-block additions, per-skill deltas, and verification trio. One fork raised for the operator — the fate of the dangling `## Locked Text Fragments` back-reference under byte-identity.
- 2026-07-08 — Operator settled the fork: genericize/remove the dead `## Locked Text Fragments` clause from the canonical body so byte-identity propagates the clean form; verification greps the token to confirm zero survivals. Synthesis is now complete with no residual fork. State stays `I-synth` pending execution approval.
- 2026-07-08 — Codex QA review: no findings. Verified all eight global skill targets in current state and updated implementation and regression checklists before final lifecycle transition.
