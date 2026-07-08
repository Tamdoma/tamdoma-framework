# Planning Brief — improve-grounding-contract

## User Intent Snapshot

- **Requested change**: Strengthen the codebase-grounding mechanism shared across the issue-lifecycle skills (`consult-issue`, `check-issue`, `implement-issue`, `merge-issue`, `init-issues`) — in both the `.claude` and `.codex` global copies — so the workflow grounds itself into the host codebase measurably harder, without changing what the skills functionally do.
- **Outcome sought**: The grounding trail becomes verifiable (not merely asserted), durable anchors carry minimal intent, there is a floor as well as a ceiling on how much is read, absence claims are grounded, ungrounded assertions are a named defect, doc-vs-code precedence is explicit, index reads are selective and drift is caught mid-lifecycle, and the shared grounding contract is byte-identical across all copies so drift is diffable. Operator target: "~15–20% better" grounding, judged by feel on real issues.
- **Why this matters now**: The current grounding contract is 100% self-attested (the `Grounding:` footer's `(confirmed)` requires no evidence anchor), anchors are bare paths that force every downstream re-resolution to re-derive intent, there is no minimum-grounding floor, the contract text is copy-pasted with drift across the skills, and framework-specific vocabulary is baked into supposedly framework-agnostic skills. These are latent accuracy and trust holes that let ungrounded codebase claims survive.
- **Constraints and exclusions**:
  - No new lifecycle states; the `P-draft … D-merge` state machine and all `transition`/`phase` behavior stay identical.
  - No new visible plan.md sections and no new consultant-file sections beyond what already exists; enrichment happens *inside* existing sections.
  - Footer and anchor additions must stay **minimal** — a locator on `(confirmed)`/`(diverged)`, and at most a short reason next to an anchor path. No explainer prose in the footer.
  - "Grounding wins" over efficiency when they conflict; efficiency means reading the *right* surfaces, never reading *less overall* — but never repo-wide sweeps either.
  - Every edit to a `.claude` skill is mirrored to its `.codex` twin (the standing mirror rule), differing only by Claude↔Codex role swaps.
- **Decision trigger**: Operator approves this planning synthesis → implementation planning begins.

## Scope

In scope — the grounding contract text inside these files (×2 for `.codex` mirrors):

- `~/.claude/skills/consult-issue/SKILL.md` — `## Codebase Grounding`, `## Per-Skill Anchor Map`, `## Activation And Fallback` (shared block); plus `## Anchor Capture Format` and the `## Standard Review Sequence` absence-of-primitive rule (per-skill deltas).
- `~/.claude/skills/check-issue/SKILL.md` — shared block + findings list (add the ungrounded-assertion finding).
- `~/.claude/skills/implement-issue/SKILL.md` — shared block + `## Anchor Capture Format` (pre-edit recheck; delete baked-in Tamdoma example paths).
- `~/.claude/skills/merge-issue/SKILL.md` — replace the compressed grounding variant with the canonical shared block; delete the baked-in Tamdoma vocab list and the `last_verified_at` prose; keep merge's own pre-merge audit content in merge's own sections.
- The `.codex` mirror of each of the above.

**init-issues is not a shared-block target.** `init-issues/SKILL.md` carries no `## Codebase Grounding`, `## Activation And Fallback`, or `## Anchor Capture Format` block — it is a config-builder and payload-stamper whose only grounding surface is a one-line `grounding.index` config tip. It is touched **only** if the canonical vocabulary changes force its accepted `grounding:` config examples or payload-origin wording to re-align, and it is **excluded from the byte-identical-block comparison**. Pulling it into that comparison would manufacture a false failure.

## Non-Goals

- No new `issues/config.yaml` fields (no `grounding.glossary`, no anchor-timestamp field). Vocabulary keeps deferring to `grounding.docs`; precedence is made explicit in prose instead.
- No change to `issues/.scripts/lifecycle.ts`, `state.yaml` shape, worktree mechanics, or the merge index-drift audit helper's interface. The lifecycle module owns executable parser/writer law; this issue edits prompt-native contract prose only.
- No change to the dual-consult debate structure, grill gate, series materialization, or output/footer *format* beyond the minimal locator/anchor additions.
- No conversion of the copied grounding block into an include/transclude mechanism — skills are standalone `SKILL.md` files with no include facility; the chosen de-drift is byte-identical duplication.
- No new issue artifact or acceptance requirement for the scratch-file used to freeze the canonical block — it is an implementation tactic, never a `Done Means` item.

## Deliverables

1. A single **canonical shared grounding block** (`## Codebase Grounding` → `## Per-Skill Anchor Map` → `## Activation And Fallback`) authored once, applied byte-identically to consult/check/implement/merge and mirrored to `.codex`.
2. Enriched `## Anchor Capture Format` per skill (intent-bearing anchors; grounded absence claims; ungrounded-assertion defect; footer locator precision) — kept out of the byte-identical block because the anchor-format sections differ by skill job.
3. Explicit split doc-vs-code precedence sentence in the shared vocabulary paragraph.
4. Selective-index-read + mid-lifecycle freshness spot-check wording in the shared block.
5. Per-skill deltas: check-issue findings row; implement-issue pre-edit recheck + Tamdoma-path deletion; merge vocab-list + `last_verified_at` deletion with audit content retained in merge's own sections; consult absence-of-primitive bullet pointing at the grounded-absence rule.
6. A verification diff proving the shared block is byte-identical across all eight target copies, plus a check that per-skill deltas live outside the shared block and no other section changed.

## Inputs Reviewed

- Full read of `consult-issue/SKILL.md` — the canonical/most complete grounding contract.
- Grounding sections of `implement-issue/SKILL.md`, `check-issue/SKILL.md`, `merge-issue/SKILL.md` (via targeted reads/grep).
- `init-issues/SKILL.md` grounding-relevant lines (confirmed: no shared block; config tip at L58).
- `issues/config.yaml` grounding block; `.claude/docs/reference-index.md` (structure + head); `issues/.scripts/lifecycle.ts` CLI surface.
- Operator grill answers across three batches (recorded in Findings / Decision Framing).
- Both consultant independent positions plus both rebuttal addendums, including the operator-requested second Claude rebuttal round.

## Findings

Evidence-backed, from the live skill surfaces:

1. **Footer is self-attested.** `Activation And Fallback` defines `(confirmed)` as "a cited contract was checked against that live surface and matched" but requires no in-footer evidence locator. `(confirmed)` is therefore cheap to emit and impossible to spot-audit. (`consult-issue/SKILL.md` `## Activation And Fallback`.)
2. **Anchors are bare paths by contract.** `## Anchor Capture Format` says `## Grounding Anchors` is "a flat list of paths." Downstream consumers — seed-import re-resolution (`Portable Seed Report Import Flow` step 13) and the merge index audit — must re-derive *what each path grounds* from scratch. (`consult-issue/SKILL.md` `## Anchor Capture Format`.)
3. **Ceiling without a floor.** "Do not perform broad scans" is a stated ceiling; there is no minimum-grounding floor requiring the asserting surface to actually be opened before a contract is asserted. A lazy pass can assert from an index row alone and stay compliant. (`consult-issue/SKILL.md` `## Codebase Grounding`.)
4. **Cross-skill drift.** The grounding block in consult/check/implement is the full form; `merge-issue` carries a compressed variant with different wording and a `last_verified_at: 2026-05-25` line (`merge-issue/SKILL.md` L17). Copies diverge silently.
5. **Baked-in framework vocabulary.** `merge-issue` hardcodes a Tamdoma vocab list (`merge-issue/SKILL.md` L15) and `implement-issue`'s anchor format hardcodes Tamdoma example paths (`.claude/skills/`, `.claude/workflow/`…) inside skills that claim to be framework-agnostic. Coupling + a drift source.
6. **Reactive-only vocabulary and no explicit contract precedence.** The vocabulary rule fires only "when issue language diverges" and says "resolve against configured docs" — ambiguous for *code contracts*, where the live surface, not a doc, is ground truth. (`consult-issue/SKILL.md` `## Codebase Grounding`.)
7. **Index read-first is unbounded; drift caught only at merge.** `reference-index.md` is the "first lookup surface" every turn, with coverage classified `complete/partial/not consulted`, but nothing scopes the read to the relevant section, and index-vs-live drift is only audited in `merge-issue`. Mid-lifecycle staleness is invisible. (`config.yaml` `grounding.index`; `merge-issue/SKILL.md` `## Anchor Capture Format` audit, L71/L108.)
8. **Absence claims are ungrounded.** `Standard Review Sequence` *requires* an "absence-of-primitive reason" before adding new code, but nothing requires naming the surfaces actually searched to justify the negative — the most hallucination-prone claim class. (`consult-issue/SKILL.md` `## Standard Review Sequence`.)
9. **`## Anchor Capture Format` is not uniform across skills.** consult/check/implement carry artifact-capture rules; merge's `## Anchor Capture Format` is a *pre-merge audit gate* assigning drift-row verdicts (`inline-repair-eligible` / `route-back-required` / `ambiguous`) and referencing `grounding.indexed_scopes` (`merge-issue/SKILL.md` L71, L108). This section therefore cannot be byte-identical and stays per-skill.
10. **init-issues carries no shared block** — config-builder only (`init-issues/SKILL.md` L58). Excluded from the byte-identity set.
11. **Operational note (not a defect for this issue):** there is no CLI `create` verb; `createIssueState` is function-only and new `state.yaml` files are written directly in the standard shape. (`issues/.scripts/lifecycle.ts`.)

## Judge Synthesis

Both consultants converged on the same diagnosis and the same shape: this is a contract-only tightening that converts self-attested grounding into checkable artifacts, de-drifted into one byte-identical block plus thin per-skill deltas, mirrored to `.codex`, with no executable-law, config-shape, or lifecycle change. After one rebuttal round each — plus an operator-requested second Claude round answering Codex's rebuttal — every point either agreed outright or resolved without needing an operator call. Judged on evidence, not authorship:

- **Target set (Codex sharpening, Claude concurred).** The byte-identical block covers exactly four skills — consult/check/implement/merge — and init-issues is a config-seed alignment target only, excluded from the identity diff. Grounded against the live surface: init-issues has no shared block to unify. Adopted.
- **Anchor-format boundary (both sides).** `## Anchor Capture Format` stays per-skill and is *not* part of the byte-identical block, because merge's version is a pre-merge audit gate structurally unlike the artifact-capture versions in the other three. Adopted — and the plan records the reason so a future editor does not try to "unify" it.
- **Footer locator (the one contested wording point, resolved).** Codex proposed "symbol, heading, or line span, line spans as fallback" to avoid line-range churn; Claude agreed line ranges shouldn't be mandatory but warned that "any locator" lets a lazy pass cite a 200-line top-level heading and re-hide the self-attestation. The resolution unifies both: the locator must be the **smallest stable surface that actually carries the asserted contract** — prefer a symbol or a *leaf* heading; use a line span only when no stable named surface exists. This is exactly the tightness Codex itself demanded for absence claims, applied consistently to footer verdicts. Merged.
- **Grounded-absence ceiling (Codex sharpening, Claude conceded).** The grounded-absence rule must keep the no-broad-scan ceiling: "searched surfaces" means configured index slices, configured docs, and directly relevant live surfaces opened in the pass — never repo-wide directory sweeps. This prevents replacing a hallucination risk with an over-reading habit. Adopted; it replaces Claude's looser `searched <dirs/grep terms>` example phrasing.
- **Framework-neutral examples (both sides).** Any example lines in the contract use generic placeholders (`path — contract checked`, referring to `grounding.docs` / `grounding.indexed_scopes`), never this repo's vocabulary — otherwise the examples recreate the exact coupling the issue deletes.
- **Scratch-file freeze is a tactic (Codex sharpening, Claude conceded).** Freezing the canonical block in a scratch file before applying it is sound sequencing, but it is not a deliverable or acceptance item. The durable gate is extracted-block equality across the eight files plus deltas-outside-the-block.
- **Sequencing risk (both sides, highest implementation risk).** Author and freeze the canonical block first; apply it verbatim; only then layer per-skill deltas outside the block. Writing deltas first re-diverges the copies and fails the byte-identity gate.

No fork remains that turns on operator judgment. The merged path is Claude's checkability emphasis governed by Codex's boundary discipline.

## Decision

Proceed with the four-workstream plan below. Author one canonical shared grounding block (`## Codebase Grounding` → `## Per-Skill Anchor Map` → `## Activation And Fallback`), apply it byte-identically to consult/check/implement/merge in `.claude`, mirror to `.codex`; keep `## Anchor Capture Format` and the absence-of-primitive rule as per-skill deltas outside the block; delete all baked-in Tamdoma vocab/paths and merge's `last_verified_at`; add the minimum-grounding floor, split doc-vs-code precedence, selective index read, mid-lifecycle freshness spot-check, footer smallest-stable-locator rule, intent-bearing anchors, grounded-absence rule (bounded by the no-broad-scan ceiling), and the named ungrounded-assertion defect with a matching check-issue finding. No config field, no new section, no lifecycle change. Awaiting operator approval to begin implementation planning.

## Detailed Checklist

### Workstream 1 — Author + freeze the canonical shared grounding block (once)

- [ ] Draft `## Codebase Grounding` folding in: (a) **minimum-grounding floor** — before asserting a codebase contract in a pass, the asserting live surface must have been opened *this pass*; a `grounding.index` row is a pointer, not grounding; (b) **split precedence** — live code = contract/behavior truth, configured docs = vocabulary/naming truth, record mismatch in `## Doc/Code Tensions` either way; (c) **selective index read** — read the relevant index section, not the whole index; keep the no-broad-scan ceiling.
- [ ] Keep `## Per-Skill Anchor Map` unchanged in meaning (still framework-agnostic, config-driven).
- [ ] Update `## Activation And Fallback`: `(confirmed)`/`(diverged)` must carry a **smallest-stable locator** appended to the path — prefer a symbol or leaf heading that tightly scopes the asserted contract; a line span only when no stable named surface exists; `(read)` stays bare; no prose. Keep coverage classification. Add the **mid-lifecycle freshness rule**: a pass that relies on or edits an indexed file spot-checks that file's index row against live reality and records drift in `## Doc/Code Tensions`.
- [ ] Confirm the drafted block is framework-neutral — no Tamdoma paths or vocab inside it; any example uses generic placeholders referring to `grounding.docs` / `grounding.indexed_scopes`.
- [ ] Freeze the finalized block in a scratch file for verbatim application (implementation tactic only — not an artifact/acceptance item).

### Workstream 2 — Enrich `## Anchor Capture Format` (per-skill, outside the shared block)

- [ ] `## Grounding Anchors`: change "flat list of paths" → one line each `path — <minimal reason it grounds>`; include one framework-neutral example so density is unambiguous and cannot collapse back to bare paths.
- [ ] Add **grounded-absence rule**: an absence claim ("no existing primitive covers this") must name the searched surfaces as anchors, bounded by the ceiling — searched surfaces = configured index slices, configured docs, and directly relevant live surfaces opened in the pass, never repo-wide sweeps.
- [ ] Add **named defect**: a codebase-contract assertion in a consultant file with no inline anchor citation is a grounding defect.
- [ ] Keep the `grounding: none` deferral clause intact in every skill; each new clause is written inside the existing active-grounding scope.

### Workstream 3 — Apply byte-identically + per-skill deltas

- [ ] Replace the shared block in consult/check/implement with the frozen canonical block; replace merge-issue's compressed variant with the same canonical block. Fold merge's index-drift audit references into merge-issue's *own* sections (its `## Anchor Capture Format` audit gate), not the shared block.
- [ ] check-issue: add a findings-list row for the ungrounded-assertion defect.
- [ ] implement-issue: add pre-edit anchor recheck to `## Anchor Capture Format` — before editing a target surface, re-confirm its cited anchor against live code; divergence → `## Doc/Code Tensions` before the edit lands. Delete the Tamdoma example paths; defer to `grounding.indexed_scopes`.
- [ ] merge-issue: delete the hardcoded Tamdoma vocab list and the `last_verified_at` prose; vocabulary defers to `grounding.docs`.
- [ ] Update consult's `## Standard Review Sequence` absence-of-primitive bullet to point at the grounded-absence rule.

### Workstream 4 — Mirror + verify

- [ ] Apply every change to the `.codex` twin of each skill, preserving only Claude↔Codex role swaps.
- [ ] Run a deterministic extraction/diff over all eight target files (`.claude` + `.codex` consult/check/implement/merge) proving the shared block is byte-identical (role-swaps aside); init-issues excluded from this comparison.
- [ ] Confirm per-skill deltas live *outside* the shared block; confirm no `SKILL.md` frontmatter, no other section, and no lifecycle wording changed.
- [ ] Eyeball pass on an existing issue: read the new contract and confirm a grounding footer/anchor set reads richer without ballooning per-turn reading.

## Acceptance Criteria

- [ ] The `## Codebase Grounding` → `## Per-Skill Anchor Map` → `## Activation And Fallback` block is byte-identical across consult/check/implement/merge in `.claude`, and identically mirrored in `.codex` (role-swaps aside); init-issues is not part of this comparison.
- [ ] Footer contract requires a smallest-stable locator (symbol / leaf heading / line-span-as-fallback) on `(confirmed)` and `(diverged)`; `(read)` unchanged; no added footer prose.
- [ ] `## Grounding Anchors` are intent-bearing (`path — reason`), reason kept minimal, with a framework-neutral example present.
- [ ] A minimum-grounding floor and the no-broad-scan ceiling both appear in the shared block.
- [ ] Split doc-vs-code precedence is stated explicitly.
- [ ] Absence claims must name searched surfaces bounded by the ceiling; ungrounded assertion is a named defect; check-issue lists it as a finding.
- [ ] implement-issue performs a pre-edit anchor recheck and uses `grounding.indexed_scopes` instead of baked-in paths.
- [ ] No hardcoded Tamdoma vocab/path list and no `last_verified_at` prose remain in any framework-agnostic skill.
- [ ] No new config field, no new plan.md/consultant section, no lifecycle-state change.

## Done Means

The grounding contract across the four consuming issue-lifecycle skills is one canonical, byte-identical, framework-neutral shared block plus per-skill anchor-format deltas that force the model to actually open surfaces before asserting, produce a spot-auditable trail with the smallest stable locator, ground negatives without licensing broad scans, name ungrounded assertions as defects that check-issue catches, catch index drift mid-lifecycle, and recheck anchors before edits — with the `.claude`/`.codex` copies in lockstep, init-issues aligned only if config vocabulary required it, and no functional/lifecycle behavior changed.

## Grounding Anchors

- `~/.claude/skills/consult-issue/SKILL.md` — canonical grounding contract being edited; source of the footer, anchor-format, and standard-review rules.
- `~/.claude/skills/check-issue/SKILL.md` — grounding block + findings list target for the ungrounded-assertion defect.
- `~/.claude/skills/implement-issue/SKILL.md` — grounding block + anchor format target for pre-edit recheck and vocab-path deletion.
- `~/.claude/skills/merge-issue/SKILL.md` — compressed grounding variant + hardcoded vocab list + `last_verified_at` to replace/delete; pre-merge audit gate stays in its own sections.
- `~/.claude/skills/init-issues/SKILL.md` — config-builder confirmed to carry no shared block (L58); config-seed alignment target only.
- `~/.codex/skills/{consult,check,implement,merge,init}-issue/SKILL.md` — mirror targets bound by the mirror rule.
- `issues/config.yaml` — live `grounding.index`/`docs`/`indexed_scopes`/`surfaces` the contract references.
- `.claude/docs/reference-index.md` — the index whose read-first/selective-read/drift behavior is being tuned.
- `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md` — configured vocabulary/mental-model docs backing the split-precedence rule.
- `issues/.scripts/lifecycle.ts` — confirms lifecycle CLI surface is untouched; no `create` verb exists (state.yaml written directly).

## Doc/Code Tensions

- **merge-issue claims framework-agnostic but embeds Tamdoma vocab** — `merge-issue/SKILL.md` L15 hardcodes a Tamdoma vocab list while `## Per-Skill Anchor Map` asserts "does not carry hardcoded document paths." Live-surface confirms the coupling; slated for deletion (diverged).
- **implement-issue anchor format embeds Tamdoma example paths** — `implement-issue/SKILL.md` `## Anchor Capture Format` lists `.claude/skills/`, `.claude/workflow/`, etc. inside an otherwise config-driven rule; slated for deletion in favor of `grounding.indexed_scopes` (diverged).
- **Shared grounding block wording drifts between merge-issue and the other three skills** — merge carries a compressed variant plus `last_verified_at: 2026-05-25` (L17); the others carry the full form. Confirmed divergence; de-drift target (diverged).
- **merge's `## Anchor Capture Format` is an audit gate, not the artifact-capture form** — `merge-issue/SKILL.md` L71/L108 assign drift-row verdicts; confirms this section stays per-skill and out of the byte-identical block (confirmed).
- **init-issues carries no shared grounding block** — `init-issues/SKILL.md` has only a `grounding.index` config tip at L58; confirms exclusion from the byte-identity set (confirmed).
- **`## Grounding Anchors` contract says "flat list of paths"** — matches live text exactly; this is the intended-change surface, not an accidental mismatch (confirmed).
- **No CLI `create` verb** — `issues/.scripts/lifecycle.ts` exposes `phase`, `resolve`, `advance`, `transition` only; `createIssueState` is function-only. state.yaml for this issue was written directly in the standard shape (confirmed); not a defect for this issue.

## Addendum Log

- 2026-07-08 — Issue created directly (no seed) after a three-batch operator grill; all ten forks (A–J) settled pre-position. Claude's independent planning position written; `codex.md` left pending.
- 2026-07-08 — Both independent planning positions complete; Claude and Codex rebuttal addendums written (each against the peer's independent position).
- 2026-07-08 — Operator-requested second Claude rebuttal round answered Codex's rebuttal addendum: one point pressed (footer locator tightness), three conceded (absence-claim ceiling, scratch-file-as-tactic, precise target-set count).
- 2026-07-08 — Planning synthesis: both positions merged into this brief. No unresolved fork; awaiting operator approval to advance to implementation planning. State stays `P-synth`.
