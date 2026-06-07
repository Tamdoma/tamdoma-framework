# Position

Encode the surgical doc-update doctrine by **extending the one section that already owns post-merge documentation behavior**, not by inventing a new doctrine surface. The `merge-issue` skill already has a `Documentation and Index Maintenance` reference section that says *when* to update vs skip (`~/.claude/skills/merge-issue/SKILL.md` line 110); the gap is purely the *how*. Add a tight "how" rule there — smallest organic edit, integrate into existing prose, remove/replace superseded text in the same edit — and keep `FINALIZE` step 4 pointing at it (`~/.claude/skills/merge-issue/SKILL.md` line 76). This restates the framework's own global doctrine ("Store knowledge as current state, not a changelog"; "Never duplicate documentation") at merge time, so it is an extension of existing policy, not a new philosophy.

The real work is not the wording — it is keeping the two global copies identical and the coverage gate green, because the skill has no repo source: `merge-issue/SKILL.md` exists only in `~/.claude` and `~/.codex`, validated by `docs:check-merge-recipe-coverage` against a fixture (`package.json`).

# Recommended Direction

1. **Fork A → A1.** Put the doctrine in the existing `Documentation and Index Maintenance` section (`~/.claude/skills/merge-issue/SKILL.md` lines 106-110), not duplicated into `FINALIZE`. Duplicating it across two sections would itself violate "never duplicate documentation" — the exact anti-pattern this issue fights. `FINALIZE` step 4 already references the post-merge documentation review, so a one-clause pointer is enough.

2. **Fork B → B1.** A one-line principle is the same under-specification that lets a run cram content, so give the principle plus 3-4 concrete, testable rules: (a) make the smallest edit that records the new truth; (b) integrate it into the existing relevant passage rather than appending a parallel block; (c) in the same edit, delete or rewrite text the merge made stale or untrue; (d) never leave new content standing next to old content it contradicts. Keep the existing separate-`docs:`-commit convention (`~/.claude/skills/merge-issue/SKILL.md` line 86).

3. **Fork C → C1 (prose-only), diff-verified.** The skill is overwhelmingly LLM-judgment prose; this doctrine belongs in that same lane, and `docs:check-merge-recipe-coverage` validates merge *recipes*, not behavioral doctrine, so bending it to assert a doctrine string is a category mismatch and added surface for little gain. Instead, make the two-copy alignment a hard implementation step: edit both copies and diff them to byte-confirm the doctrine text matches. Treat machine enforcement (C2) as a later hardening only if drift actually bites.

4. **Lock-step + verify.** Apply identical text to `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`, then run `bun run docs:check-merge-recipe-coverage` to confirm both copies still pass.

# Risks

- **Two-copy drift.** The two global copies are hand-synced; an edit to one and not the other leaves the doctrine half-shipped. `docs:check-merge-recipe-coverage` covers the *recipe* tokens but would not necessarily catch a missing doctrine paragraph in one copy. Mitigation: explicit diff of the two files in implementation (`package.json`).
- **Doctrine drifts toward a checklist of its own.** Over-specifying the "how" could itself bloat the skill — ironic for an anti-bloat rule. Mitigation: cap at one principle plus a few rules (B1, not a sub-procedure).
- **Coverage fixture coupling.** If implementation chooses C2, touching `check-merge-recipe-coverage.ts` and the fixture under `.claude/workflow/fixtures/tamdoma-merge-issue/` widens blast radius into `framework:verify`. Avoid unless drift is demonstrated.
- **Boundary creep into the trigger.** The doctrine governs *how* to edit, not *whether* to review; it must not restate or alter `classify-merge-for-docs-review` trigger logic (`.claude/workflow/scripts/classify-merge-for-docs-review.ts`).

# Simpler Alternative

A single sentence appended to line 110: "Make doc updates surgically — integrate into existing text and remove what the merge made stale, rather than appending new content." It is the lowest-cost change and still names the core behavior. I do not recommend stopping there, because the operator's specific failure mode (cramming content on top of content) is exactly what a one-liner under-constrains — the 3-4 concrete rules of B1 are what make the doctrine actionable rather than aspirational.

# Checklist

See `plan.md` Workstreams 1-3. Position-specific emphasis:

- [ ] Resolve Fork A (recommend A1 — extend existing section, no duplication).
- [ ] Resolve Fork B (recommend B1 — principle + 3-4 concrete rules).
- [ ] Resolve Fork C (recommend C1 — prose-only, diff-verified; C2 only if drift bites).
- [ ] Edit both global copies identically; diff to confirm byte-match of the doctrine text.
- [ ] Run `docs:check-merge-recipe-coverage` green against both copies.
- [ ] Keep the doctrine to the "how" of editing; do not touch trigger logic or any script.

## Rebuttal Addendum

Pending rebuttal — to be written against Codex's independent planning position once it exists.

## Addendum Log

- Initial independent planning position written from `planning/plan.md` and the grounded live surfaces (`~/.claude/skills/merge-issue/SKILL.md`, `package.json`, `.claude/docs/reference-index.md`; confirmed the skill has no repo source and is validated by `docs:check-merge-recipe-coverage`).
