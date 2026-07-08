# Position

This is a prose-only edit to eight `SKILL.md` files with one hard invariant — a three-section block must come out byte-identical — plus a handful of thin per-skill deltas. Grounding the live surfaces changes the shape of the work from how the planning brief frames it ("apply to eight copies"): the four `.claude` skills are **not** symmetrically divergent today.

Grounded reality:

- `consult-issue`, `check-issue`, and `implement-issue` already carry an **identical** `## Codebase Grounding` → `## Per-Skill Anchor Map` → `## Activation And Fallback` trio (`~/.claude/skills/implement-issue/SKILL.md` L10–36; `~/.claude/skills/check-issue/SKILL.md` L10–37; consult's is the canonical source). For these three, the block swap is symmetric: whatever canonical body we pin replaces the same existing text in all three.
- `merge-issue` is the only real outlier, and its divergence is concentrated in **one** section: `## Codebase Grounding` (`~/.claude/skills/merge-issue/SKILL.md` L11–17) carries the compressed variant — the Tamdoma vocab example (L15), `last_verified_at: 2026-05-25` (L17), and a one-line "Local methodology mirror" instead of the full grill-with-docs paragraph. Merge's `## Per-Skill Anchor Map` (L19–21) and `## Activation And Fallback` (L23–35) already read as the canonical full form. So merge's block work is almost entirely inside `## Codebase Grounding`; the other two sections need confirmation, not rewriting.
- The three shared-block sections contain **no `Claude`/`Codex` role tokens**. Byte-identity is therefore *exact* across all eight copies — there is no role-swap carve-out to reason about *inside the block*. The mirror rule's role swaps live in other sections (consultant naming, review sequence), not here. This makes the verification target unusually clean: extract the block from all eight files, they must be literally equal.

One decision the planning brief left implicit surfaces only at the live surface: the canonical `## Codebase Grounding` grill-with-docs paragraph back-references "this plan's `## Locked Text Fragments`, `### Forbidden-term scan list`." That sentence is present identically in consult **and** implement today (`~/.claude/skills/implement-issue/SKILL.md` L18), so it is *already* a dangling reference in implement. Byte-identity will propagate it into check and merge too. This is not a blocker, but the canonical body must be pinned with eyes open about that sentence riding along.

# Recommended Direction

Four ordered workstreams, sequenced so the byte-identity gate can never be re-broken by a later step.

**1. Pin the canonical block in a scratch file (once).** Start from the *existing* consult/check/implement trio (already shared) rather than authoring fresh, so three of four files converge on text they already hold and the diff stays minimal. Fold in only the planning-approved additions:

- `## Codebase Grounding`: minimum-grounding floor (the asserting live surface must be opened *this pass*; a `grounding.index` row is a pointer, not grounding), split doc-vs-code precedence (live code = contract/behavior truth, configured docs = vocabulary truth, mismatch → `## Doc/Code Tensions` either way), selective index read (read the relevant section, keep the no-broad-scan ceiling).
- `## Per-Skill Anchor Map`: unchanged in meaning.
- `## Activation And Fallback`: smallest-stable-locator on `(confirmed)`/`(diverged)` (symbol or leaf heading; line span only when no stable named surface exists; `(read)` stays bare; no prose), plus the mid-lifecycle freshness rule (a pass that relies on or edits an indexed file spot-checks that file's index row against live reality, drift → `## Doc/Code Tensions`).

Keep the grill-with-docs methodology paragraph in the canonical body as-is (including its `## Locked Text Fragments` back-reference) — it already lives identically in consult and implement (`~/.claude/skills/implement-issue/SKILL.md` L18), so keeping it is the lowest-net-change option and byte-identity into check/merge only matches what implement already tolerates. I flag this for the synthesis judge rather than silently genericizing it, because genericizing would touch consult's live wording beyond the issue's stated deltas.

**2. Apply the frozen block to the four `.claude` skills.** consult/check/implement: replace the existing trio verbatim. merge: replace `## Codebase Grounding` (L11–17) with the canonical section — this deletes the Tamdoma vocab and `last_verified_at` as a side effect of the swap (`~/.claude/skills/merge-issue/SKILL.md` L15, L17), no separate deletion step needed. First confirm merge's `## Per-Skill Anchor Map` / `## Activation And Fallback` are already canonical and only replace the spans that actually differ (minimal diff).

**3. Apply the per-skill deltas — strictly outside the block.** These are structurally different per skill and were never byte-identical (`## Anchor Capture Format` is artifact-capture in consult, a findings enumerator in check at L41–47, a reference-index row rule in implement at L39–43, and a pre-merge audit gate in merge at L38–54):

- consult: enrich `## Anchor Capture Format` (intent-bearing anchors `path — <minimal reason>` with one framework-neutral example; grounded-absence rule bounded by the ceiling; named ungrounded-assertion defect) and point the `## Standard Review Sequence` absence-of-primitive bullet at the grounded-absence rule.
- check: add one findings row for the ungrounded-assertion defect after `~/.claude/skills/check-issue/SKILL.md` L46; no anchor-intent rewrite (this section is a findings list, not the artifact-capture form).
- implement: add pre-edit anchor recheck to `## Anchor Capture Format` and delete the Tamdoma example paths at `~/.claude/skills/implement-issue/SKILL.md` L41, deferring to `grounding.indexed_scopes`.
- merge: no anchor-format delta — its `## Anchor Capture Format` audit gate (`~/.claude/skills/merge-issue/SKILL.md` L38–54, bash helper at L43) is untouched; merge's only change is the block swap from step 2.

**4. Mirror to `.codex` and verify.** Read each `.codex` twin first to confirm it is currently in sync (differs only by role swaps) before editing; apply the same block and deltas. Then run a throwaway extraction/diff (not a committed artifact) over all eight block spans proving equality, and a targeted grep confirming no frontmatter, no other section, and no Tamdoma vocab/`last_verified_at`/baked-path residue survives.

# Risks

- **Highest: delta-before-block re-divergence.** If any per-skill delta lands before the block swap, the extraction diff fails and the cause is hard to localize. Mitigation: hard-order steps 2 → 3; never interleave.
- **Merge partial-section assumption.** Assuming merge's `## Per-Skill Anchor Map` / `## Activation And Fallback` are already canonical without a line-level compare risks leaving a subtle drift. Mitigation: diff those two sections against the frozen block before deciding not to touch them.
- **Dangling `## Locked Text Fragments` reference propagates.** Byte-identity carries a consult-origin sentence into check and merge. Low severity (already dangling in implement), but the synthesis judge should ratify keeping vs. genericizing it rather than have implementation decide silently.
- **`.codex` pre-existing drift.** If a `.codex` twin already diverged beyond role swaps, step 4 becomes larger than a mirror. Mitigation: read-first each twin; report drift as its own finding rather than absorbing it silently.
- **Framework-neutral example regressions.** The one example line in the enriched anchor format must use generic placeholders referring to `grounding.docs` / `grounding.indexed_scopes`, or it recreates exactly the coupling this issue deletes.

# Simpler Alternative

Considered and rejected: an include/transclude mechanism to remove the duplication at the source. Rejected on host-codebase grounds — `SKILL.md` files are standalone prompt documents with no include facility (`~/.claude/skills/consult-issue/SKILL.md` and its siblings are read whole by the skill loader; no primitive for shared partials exists). The absence-of-primitive reason is explicit: there is no transclusion seam to reuse, so byte-identical duplication verified by an external diff is the correct de-drift, exactly as the planning non-goals already fixed.

A genuinely smaller variant *within* the chosen path: since consult/check/implement already share the trio, the minimal diff is (a) edit consult's block in place to the new canonical form, (b) copy that exact span into check/implement/merge, (c) layer deltas. This treats consult as the single authoring surface and everything else as propagation, shrinking the authored surface to one block plus four thin deltas.

# Checklist

- [ ] Freeze canonical block in scratch (consult trio + floor/precedence/selective-read + locator/freshness); confirm framework-neutral; confirm no `Claude`/`Codex` token inside block.
- [ ] Ratify (or defer to synthesis) the fate of the `## Locked Text Fragments` back-reference in the canonical `## Codebase Grounding`.
- [ ] Line-diff merge's `## Per-Skill Anchor Map` (L19–21) and `## Activation And Fallback` (L23–35) against the frozen block; replace only what differs.
- [ ] Apply block to `.claude` consult/check/implement (verbatim replace of existing trio) and merge (swap `## Codebase Grounding` L11–17, minimal-diff the other two).
- [ ] consult delta: enrich `## Anchor Capture Format`; repoint `## Standard Review Sequence` absence bullet.
- [ ] check delta: add ungrounded-assertion findings row after L46.
- [ ] implement delta: add pre-edit recheck; delete Tamdoma paths at L41 → `grounding.indexed_scopes`.
- [ ] Confirm merge needs no anchor-format delta; audit gate L38–54 untouched.
- [ ] Read each `.codex` twin; confirm in-sync; apply identical block + deltas.
- [ ] Verify: throwaway extraction/diff proves all eight block spans byte-equal; grep proves no residue and no other section/frontmatter changed.
- [ ] Eyeball an existing issue's footer/anchors read richer without ballooning per-turn reading.
- [ ] Confirm `issues/.scripts/lifecycle.ts`, `issues/config.yaml` shape, and all lifecycle wording untouched.

## Rebuttal Addendum

Against Codex's independent implementation position. We converge on the whole shape — freeze-first sequencing, merge as the one real outlier, merge's `## Anchor Capture Format` audit gate staying per-skill, implement's Tamdoma-path deletion, init-issues touched only on config-vocab alignment, and no lifecycle/config change. Three points, one conceded, two pressed.

**Conceded — Codex's uniform full-span replace beats my minimal-diff framing.** My position argued to line-compare merge's `## Per-Skill Anchor Map` / `## Activation And Fallback` and "replace only what differs." Measured against the hard invariant, Codex's plainer instruction — replace the whole `## Codebase Grounding` → `## Activation And Fallback` span verbatim in all four `.claude` skills and mirror the identical span to `.codex` (Codex checklist items 2–3) — is the more robust path. Byte-identity is a property of the *whole span*; surgically replacing only merge's divergent section leaves any subtle pre-existing whitespace/wording drift in its other two sections alive to fail the diff. And because consult/check/implement already hold that trio identically (`C:/Users/ijura/.claude/skills/implement-issue/SKILL.md` `## Codebase Grounding` through `## Activation And Fallback`; `C:/Users/ijura/.claude/skills/check-issue/SKILL.md` same span), a full verbatim replace there is a no-op diff except for the newly added sentences — so uniform replace costs nothing in diff noise while removing the drift-survival risk. I withdraw the minimal-diff refinement; adopt Codex's uniform replace.

**Pressed — the canonical block carries a consult-origin back-reference that neither of Codex's verification steps catches.** Codex's authoring step says "draft exactly one canonical text block ... keep all examples framework-neutral," and its verification greps for `Tamdoma-style`, `last_verified_at`, and hardcoded `.claude/skills/` example paths (Codex checklist items 1, 9). But the canonical `## Codebase Grounding` grill-with-docs paragraph back-references "this plan's `## Locked Text Fragments`, `### Forbidden-term scan list`" — a consult-scoped pointer that is already dangling in implement today (`C:/Users/ijura/.claude/skills/implement-issue/SKILL.md` `## Codebase Grounding`) and that byte-identity will now also propagate into check and merge. Codex's forbidden-leftover grep does not include this token, so its verification would pass while quietly seeding three more dangling references. This is not a reason to reject Codex's plan; it is a required addition: the canonical body needs an explicit keep-or-genericize decision recorded for the synthesis judge, and whichever way it lands, the verification grep must include that back-reference so the choice is enforced, not accidental.

**Pressed (minor) — the "lifecycle self-test" verification item adds little signal here.** Codex's item 9 includes running "the relevant lifecycle self-test or targeted parser/self-test checks." This issue edits only `SKILL.md` contract prose and touches no executable surface (`issues/.scripts/lifecycle.ts` and `issues/config.yaml` are explicitly out of scope, confirmed against the live parser surface `issues/.scripts/lifecycle.ts` `parseIssuesConfig`/`transition`). No automated test reads SKILL.md contract text, so a green lifecycle self-test proves only that untouched code still works — it is a true-but-empty guard. The load-bearing verification for a prose-only change is exactly the block-extraction byte-equality across the eight spans, the deltas-outside-the-block check, and a live-issue eyeball that the footer/anchors read richer without ballooning per-turn reading. Keep the self-test if cheap, but do not let it stand in for the diff/grep/eyeball trio that actually verifies this change.

## Addendum Log

- 2026-07-08 — Independent implementation position written against the approved planning brief and the live skill surfaces. Grounded finding: three of four `.claude` skills already share the block; merge diverges only in `## Codebase Grounding`; the shared block carries no role tokens so byte-identity is exact across all eight. Surfaced one implicit decision (fate of the `## Locked Text Fragments` back-reference under byte-identity). `codex.md` left pending.
- 2026-07-08 — Rebuttal addendum against Codex's independent position: conceded Codex's uniform full-span verbatim replace over my minimal-diff framing (more robust for the byte-identity invariant, no extra diff cost); pressed that neither of Codex's verification steps catches the consult-origin `## Locked Text Fragments` back-reference the canonical block propagates; pressed that a lifecycle self-test is empty signal for a prose-only change. Did not read Codex's pending rebuttal.
