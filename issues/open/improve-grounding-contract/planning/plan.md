# Planning Brief — improve-grounding-contract

## User Intent Snapshot

- **Requested change**: Strengthen the codebase-grounding mechanism shared across the issue-lifecycle skills (`consult-issue`, `check-issue`, `implement-issue`, `merge-issue`, `init-issues`) — in both the `.claude` and `.codex` global copies — so the workflow grounds itself into the host codebase measurably harder, without changing what the skills functionally do.
- **Outcome sought**: The grounding trail becomes verifiable (not merely asserted), durable anchors carry minimal intent, there is a floor as well as a ceiling on how much is read, absence claims are grounded, ungrounded assertions are a named defect, doc-vs-code precedence is explicit, index reads are selective and drift is caught mid-lifecycle, and the shared grounding contract is byte-identical across all copies so drift is diffable. Operator target: "~15–20% better" grounding, judged by feel on real issues.
- **Why this matters now**: The current grounding contract is 100% self-attested (the `Grounding:` footer's `(confirmed)` requires no evidence anchor), anchors are bare paths that force every downstream re-resolution to re-derive intent, there is no minimum-grounding floor, the contract text is copy-pasted with drift across five skills, and framework-specific vocabulary is baked into supposedly framework-agnostic skills. These are latent accuracy and trust holes that let ungrounded codebase claims survive.
- **Constraints and exclusions**:
  - No new lifecycle states; the `P-draft … D-merge` state machine and all `transition`/`phase` behavior stay identical.
  - No new visible plan.md sections and no new consultant-file sections beyond what already exists; enrichment happens *inside* existing sections.
  - Footer and anchor additions must stay **minimal** — a symbol/line-range on `(confirmed)`/`(diverged)`, and at most a short reason next to an anchor path. No explainer prose in the footer.
  - "Grounding wins" over efficiency when they conflict; efficiency means reading the *right* surfaces, never reading *less overall*.
  - Every edit to a `.claude` skill is mirrored to its `.codex` twin (the standing mirror rule), differing only by Claude↔Codex role swaps.
- **Decision trigger**: Operator approves this planning synthesis → implementation planning begins.

## Scope

In scope — the grounding contract text inside these files (×2 for `.codex` mirrors):

- `~/.claude/skills/consult-issue/SKILL.md` — `## Codebase Grounding`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format`, `## Standard Review Sequence` (absence-of-primitive rule).
- `~/.claude/skills/check-issue/SKILL.md` — shared grounding block + findings list (add ungrounded-assertion finding).
- `~/.claude/skills/implement-issue/SKILL.md` — shared grounding block + `## Anchor Capture Format` (pre-edit recheck; delete baked-in vocab).
- `~/.claude/skills/merge-issue/SKILL.md` — replace compressed grounding variant with the canonical block; delete baked-in Tamdoma vocab list.
- `~/.claude/skills/init-issues/SKILL.md` — keep the `grounding:` config seed aligned; no behavior change unless a new capture surface requires a config note (it does not — see Non-Goals).
- The `.codex` mirror of each of the above.

## Non-Goals

- No new `issues/config.yaml` fields (no `grounding.glossary`, no anchor-timestamp field). Vocabulary keeps deferring to `grounding.docs`; precedence is made explicit in prose instead.
- No change to `issues/.scripts/lifecycle.ts`, `state.yaml` shape, worktree mechanics, or the merge index-drift helper's interface.
- No change to the dual-consult debate structure, grill gate, series materialization, or output/footer *format* beyond the minimal anchor additions.
- No conversion of the copied grounding block into an include/transclude mechanism — skills are standalone `SKILL.md` files with no include facility; the chosen de-drift is byte-identical duplication.

## Deliverables

1. A single **canonical shared grounding block** (`## Codebase Grounding` → `## Per-Skill Anchor Map` → `## Activation And Fallback`) authored once, applied byte-identically to consult/check/implement/merge and mirrored to `.codex`.
2. Enriched `## Anchor Capture Format` (intent-bearing anchors; grounded absence claims; ungrounded-assertion defect; footer anchor precision).
3. Explicit doc-vs-code precedence sentence in the shared vocabulary paragraph.
4. Selective-index-read + mid-lifecycle freshness spot-check wording.
5. Per-skill deltas: check-issue findings row; implement-issue pre-edit recheck; merge + implement vocab-list deletion.
6. A verification diff proving the shared block is byte-identical across all copies and that only intended per-skill deltas differ.

## Inputs Reviewed

- Full read of `consult-issue/SKILL.md` (881 lines) — the canonical/most complete grounding contract.
- Grounding sections of `implement-issue/SKILL.md`, `check-issue/SKILL.md`, `merge-issue/SKILL.md` (via targeted reads/grep).
- `issues/config.yaml` grounding block; `.claude/docs/reference-index.md` (537 lines, structure + head); `issues/.scripts/lifecycle.ts` CLI surface.
- Operator grill answers across three batches (recorded in Findings / Decision Framing).

## Findings

Evidence-backed, from the live skill surfaces:

1. **Footer is self-attested.** `Activation And Fallback` defines `(confirmed)` as "a cited contract was checked against that live surface and matched" but requires no in-footer evidence — no symbol, no line range. `(confirmed)` is therefore cheap to emit and impossible to spot-audit. (`consult-issue/SKILL.md` ~L32.)
2. **Anchors are bare paths by contract.** `## Anchor Capture Format` says `## Grounding Anchors` is "a flat list of paths." Downstream consumers — seed-import re-resolution (`Portable Seed Report Import Flow` step 13) and the merge index audit — must re-derive *what each path grounds* from scratch. (`consult-issue/SKILL.md` L43.)
3. **Ceiling without a floor.** "Do not perform broad scans" is a stated ceiling; there is no minimum-grounding floor requiring the asserting surface to actually be opened before a contract is asserted. A lazy pass can assert from an index row alone and stay compliant. (`consult-issue/SKILL.md` L12.)
4. **Cross-skill drift.** The grounding block in consult/check/implement is the full form; `merge-issue` carries a compressed variant with different wording and a `last_verified_at` line. Copies diverge silently. (`merge-issue/SKILL.md` L11–L33 vs `consult-issue/SKILL.md` L10–L36.)
5. **Baked-in framework vocabulary.** `merge-issue` hardcodes a Tamdoma vocab list ("skills, subroutines, handoffs, checkpoints, phases, blueprints, workspaces…") and `implement-issue`'s anchor format hardcodes Tamdoma example paths (`.claude/skills/`, `.claude/workflow/`…) inside skills that claim to be framework-agnostic. Coupling + a drift source. (`merge-issue/SKILL.md` L15; `implement-issue/SKILL.md` L41.)
6. **Reactive-only vocabulary and no explicit contract precedence.** The vocabulary rule fires only "when issue language diverges" and says "resolve against configured docs" — ambiguous for *code contracts*, where the live surface, not a doc, is ground truth. (`consult-issue/SKILL.md` L14.)
7. **Index read-first is unbounded; drift caught only at merge.** The 537-line `reference-index.md` is the "first lookup surface" every turn, with coverage classified `complete/partial/not consulted`, but nothing scopes the read to the relevant section, and index-vs-live drift is only audited in `merge-issue`. Mid-lifecycle staleness is invisible. (`config.yaml` grounding.index; `consult-issue/SKILL.md` L12, L36; `merge-issue/SKILL.md` L40–L54.)
8. **Absence claims are ungrounded.** `Standard Review Sequence` *requires* an "absence-of-primitive reason" before adding new code, but nothing requires naming the surfaces actually searched to justify the negative — the most hallucination-prone claim class. (`consult-issue/SKILL.md` L160.)
9. **Operational note (not a defect for this issue):** there is no CLI `create` verb; `createIssueState` is function-only and new `state.yaml` files are written directly in the standard shape. (`issues/.scripts/lifecycle.ts` L480, L1013–L1092.)

## Decision Framing

All forks below were resolved with the operator during the grill and are recorded as settled, not re-opened:

- **Fork A — what "better" means.** Settled: all four axes (accuracy, trust, detection, efficiency).
- **Fork B — change boundary.** Settled: whatever is needed to improve all four, but footer/anchor additions stay minimal (symbol/line-range on `(confirmed)`/`(diverged)`; short reason on anchors only).
- **Fork C — cost tension.** Settled: **grounding wins**; efficiency = read the right surfaces, not fewer.
- **Fork D — index staleness.** Settled: selective section read **and** mid-lifecycle freshness spot-check into `## Doc/Code Tensions`, not just at merge.
- **Fork E — doc vs code.** Settled: **split precedence** — live code is ground truth for contracts/behavior; docs are ground truth for vocabulary/naming; record the mismatch either way.
- **Fork F — de-drift shape.** Settled: **byte-identical** shared block across the four skills, mirrored to `.codex`; accept the multi-file edit cost.
- **Fork G — absence claims.** Settled: ground the negative — name searched surfaces as anchors.
- **Fork H — ungrounded assertion.** Settled: name it a defect; check-issue catches it.
- **Fork I — baked-in vocab.** Settled: delete, defer to `grounding.docs`.
- **Fork J — pre-edit recheck.** Settled: implement-issue re-confirms a cited anchor against live code before editing that surface.

Open decision for planning synthesis (needs the peer position + rebuttal, not the operator): the **exact minimal wording** of the canonical block and the anchor line-form, chosen so it reads identically well in all five skills.

## Detailed Checklist

### Workstream 1 — Author the canonical shared grounding block (once)

- [ ] Draft `## Codebase Grounding` folding in: (a) minimum-grounding floor — before asserting a codebase contract in a pass, the asserting live surface must have been opened *this pass*; an index row alone is not grounding; (b) split precedence sentence — live code = contract/behavior truth, configured docs = vocabulary/naming truth, record mismatch in `## Doc/Code Tensions` either way; (c) selective index read — read the relevant index section, not the whole index; keep the no-broad-scan ceiling.
- [ ] Keep `## Per-Skill Anchor Map` unchanged in meaning (still framework-agnostic, config-driven).
- [ ] Update `## Activation And Fallback` footer paragraph: `(confirmed)`/`(diverged)` must carry a minimal anchor appended to the path — a symbol name or line range (e.g. `path:L120-138 (confirmed)`); `(read)` stays bare; no prose. Keep coverage classification. Add the mid-lifecycle freshness rule: a pass that touches an indexed file spot-checks that file's index row against live reality and records drift in `## Doc/Code Tensions`.
- [ ] Verify the drafted block is self-consistent and framework-neutral (no Tamdoma-specific paths or vocab inside it).

### Workstream 2 — Enrich Anchor Capture Format

- [ ] `## Grounding Anchors`: change "flat list of paths" → one line each `path — <minimal reason it grounds>` (reason minimal, same discipline as the footer).
- [ ] Add grounded-absence rule: an absence claim ("no existing primitive covers this") must name the searched surfaces as anchors (`searched <dirs/index sections/grep terms> — none found`).
- [ ] Add named defect: a codebase-contract assertion in a consultant file with no inline anchor citation is a grounding defect.
- [ ] Keep the `grounding: none` deferral clause intact in every skill.

### Workstream 3 — Apply byte-identically + per-skill deltas

- [ ] Replace the grounding block in consult/check/implement with the canonical block; replace merge-issue's compressed variant with the same canonical block (fold its merge-only audit references into merge-issue's own sections, not the shared block).
- [ ] check-issue: add a findings-list row for the ungrounded-assertion defect (`## …` findings section, currently L43–L48).
- [ ] implement-issue: add pre-edit anchor recheck to `## Anchor Capture Format` — before editing a target surface, re-confirm its cited anchor against live code; divergence → `## Doc/Code Tensions` before the edit lands. Delete the Tamdoma example paths; defer to configured `grounding.indexed_scopes`.
- [ ] merge-issue: delete the hardcoded Tamdoma vocab list; vocabulary defers to `grounding.docs`.
- [ ] Update `## Standard Review Sequence` absence-of-primitive bullet to point at the grounded-absence rule.

### Workstream 4 — Mirror + verify

- [ ] Apply every change to the `.codex` twin of each skill, preserving only Claude↔Codex role swaps.
- [ ] Diff the shared block across all consult/check/implement/merge copies (`.claude` and `.codex`) to prove byte-identity (allowing the documented role-swap differences only).
- [ ] Confirm no `SKILL.md` frontmatter, no other section, and no lifecycle wording changed.
- [ ] Eyeball pass on an existing issue (e.g. `wire-lens-review`): read the new contract and confirm a grounding footer/anchor set reads richer without ballooning per-turn reading.

## Acceptance Criteria

- [ ] The `## Codebase Grounding` → `## Per-Skill Anchor Map` → `## Activation And Fallback` block is byte-identical across consult/check/implement/merge in `.claude`, and identically mirrored in `.codex` (role-swaps aside).
- [ ] Footer contract requires a symbol/line-range anchor on `(confirmed)` and `(diverged)`; `(read)` unchanged; no added footer prose.
- [ ] `## Grounding Anchors` are intent-bearing (`path — reason`), reason kept minimal.
- [ ] A minimum-grounding floor and the no-broad-scan ceiling both appear in the shared block.
- [ ] Split doc-vs-code precedence is stated explicitly.
- [ ] Absence claims must name searched surfaces; ungrounded assertion is a named defect; check-issue lists it as a finding.
- [ ] implement-issue performs a pre-edit anchor recheck.
- [ ] No hardcoded Tamdoma vocab/path list remains in any framework-agnostic skill.
- [ ] No new config field, no new plan.md/consultant section, no lifecycle-state change.

## Done Means

The grounding contract across all issue-lifecycle skills is one canonical, byte-identical, framework-neutral block that forces the model to actually open surfaces before asserting, produces a checkable trail, grounds negatives, names ungrounded assertions as defects, catches index drift mid-lifecycle, and rechecks anchors before edits — with the `.claude`/`.codex` copies in lockstep and no functional/lifecycle behavior changed.

## Grounding Anchors

- `~/.claude/skills/consult-issue/SKILL.md` — canonical grounding contract being edited; source of the footer, anchor-format, and standard-review rules.
- `~/.claude/skills/check-issue/SKILL.md` — grounding block + findings list target for the ungrounded-assertion defect.
- `~/.claude/skills/implement-issue/SKILL.md` — grounding block + anchor format target for pre-edit recheck and vocab deletion.
- `~/.claude/skills/merge-issue/SKILL.md` — compressed grounding variant + hardcoded vocab list to replace/delete.
- `~/.claude/skills/init-issues/SKILL.md` — config seed for the `grounding:` block; confirms no new field needed.
- `~/.codex/skills/{consult,check,implement,merge,init}-issue/SKILL.md` — mirror targets bound by the mirror rule.
- `issues/config.yaml` — live `grounding.index`/`docs`/`indexed_scopes`/`surfaces` the contract references.
- `.claude/docs/reference-index.md` — the 537-line index whose read-first/selective-read/drift behavior is being tuned.
- `issues/.scripts/lifecycle.ts` — confirms lifecycle CLI surface is untouched; no `create` verb exists (state.yaml written directly).

## Doc/Code Tensions

- **merge-issue claims framework-agnostic but embeds Tamdoma vocab** — `merge-issue/SKILL.md` L15 hardcodes "skills, subroutines, handoffs…" while `## Per-Skill Anchor Map` asserts "does not carry hardcoded document paths." Live-surface confirms the coupling; slated for deletion (diverged).
- **implement-issue anchor format embeds Tamdoma example paths** — `implement-issue/SKILL.md` L41 lists `.claude/skills/`, `.claude/workflow/`, etc. inside an otherwise config-driven rule; slated for deletion in favor of `grounding.indexed_scopes` (diverged).
- **Shared grounding block wording drifts between merge-issue and the other three skills** — merge-issue carries a compressed variant; the others carry the full form. Confirmed divergence; de-drift target (diverged).
- **`## Grounding Anchors` contract says "flat list of paths"** — matches live text exactly; this is the intended-change surface, not an accidental mismatch (confirmed).
- **No CLI `create` verb** — `issues/.scripts/lifecycle.ts` exposes `phase`, `resolve`, `advance`, `transition` only; `createIssueState` is function-only. state.yaml for this issue was written directly in the standard shape (confirmed); not a defect for this issue.

## Addendum Log

- 2026-07-08 — Issue created directly (no seed) after a three-batch operator grill; all ten forks (A–J) settled pre-position. This skill's independent planning position written to `planning/claude.md`; `planning/codex.md` left pending for the peer consultant.
