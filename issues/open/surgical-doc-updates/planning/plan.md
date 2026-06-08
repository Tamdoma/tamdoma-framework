# Planning Brief

Issue root: `issues/open/surgical-doc-updates/`

## User Intent Snapshot

- **Requested change**: Encode an explicit documentation-update doctrine into the `merge-issue` skill so that post-merge doc maintenance is small, surgical, and current-state-preserving — not additive bloat.
- **Outcome sought**: When `merge-issue` updates documentation after a merge, it integrates the change organically into existing prose where it fits, makes the smallest edit that captures the new truth, and **removes or replaces** content that is now stale or no longer true instead of layering new content on top of old.
- **Why this matters now**: Updating docs at merge time was an original goal of `merge-issue`, but the skill today encodes only *when* to update vs skip (`~/.claude/skills/merge-issue/SKILL.md` line 110) and a row-key union rule for row-structured indexes (line 74). It does not encode *how* to write prose updates, so a compliant run can cram contradictory content together and let docs drift into a changelog-shaped pile.
- **Constraints and exclusions**: Edit the `merge-issue` skill prose only. Keep both global copies (`~/.claude`, `~/.codex`) byte-aligned. Do not change any script, the audit/classifier helpers, or the lifecycle gates. Separate from the in-flight `portable-merge-helpers` issue.
- **Decision trigger**: A post-merge documentation update performed by `merge-issue` makes the smallest organic edit that records the new truth and deletes the superseded text, and `docs:check-merge-recipe-coverage` stays green against both skill copies.

## Scope

In scope:

- The `merge-issue` skill's documentation-update behavior: `FINALIZE` step 4 (`SKILL.md` line 76), `Automatic Actions` #2 (line 86), and the `Documentation and Index Maintenance` reference section (lines 106-110).
- Both global skill copies: `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`, kept in lock-step.
- The coverage gate `docs:check-merge-recipe-coverage` (`package.json`) — run as a regression guard only, not changed.

Out of scope:

- The `portable-merge-helpers` issue (deterministic gate-script promotion).
- `audit-reference-index-drift.ts`, `classify-merge-for-docs-review.ts`, `classify-merged-issue-roots.ts`, and every other script — no behavior change.
- The `classify-merge-for-docs-review` *trigger* logic (decides *whether* a merge needs doc review; this issue governs *how* the resulting edit is written).
- The lifecycle gates, `reference-index.md` row structure, and the existing row-key union rule for shared registries.
- The coverage checker and its fixtures under `.claude/workflow/fixtures/tamdoma-merge-issue/` — not touched (Fork C resolved to prose-only; see Decision).

## Non-Goals

- No new doctrine document or doc-style guide file; reuse the existing `merge-issue` section.
- No script that auto-rewrites prose; the doctrine governs the LLM-authored edit, not a new tool.
- No change to the separate-`docs:`-commit convention or push/broadcast flow.

## Deliverables

- A surgical-update doctrine added to `merge-issue`'s `### Documentation and Index Maintenance` section, written in required (merge-runner imperative) language, present identically in both global copies.
- Confirmation via an unconditional post-edit two-copy diff/hash that the doctrine shipped byte-identically to both copies.
- Confirmation that `docs:check-merge-recipe-coverage` stays green against both copies (regression guard).

## Inputs Reviewed

- `~/.claude/skills/merge-issue/SKILL.md` (full) — current doc-maintenance behavior.
- `package.json` line 14 — `docs:check-merge-recipe-coverage` wiring (runs the checker once per copy).
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts` — the checker is fixture-token driven (`KNOWN_COVERAGE`, `## Operator Actions` tokens, `### Edge Cases` scan).
- `.claude/workflow/fixtures/tamdoma-merge-issue/` — merge-scenario fixtures (`clean-ff`, `conflict-stop`, `drift-ambiguity`).
- `.claude/docs/reference-index.md` — confirms the index exists for merge-time documentation maintenance.
- Global rules in `CLAUDE.md`: "Store knowledge as current state, not a changelog of modifications"; "Never duplicate documentation across files"; "Code is the primary documentation."

## Findings

1. **`merge-issue` is the doc author; the audit is only a detector.** The reference-index audit emits a read-only drift report; `merge-issue` performs the actual prose/index edit in `FINALIZE` and commits it separately as `docs: update documentation after merge of <slug>` (`SKILL.md` lines 76, 86).
2. **The "how" is unspecified.** Line 110 lists *when* to update vs skip; there is no instruction to integrate organically, keep edits small, or remove superseded content. The only anti-overwrite rule (line 74) is about union-merging row-structured indexes during conflict resolution, not about prose freshness.
3. **No repo source for the skill.** `merge-issue/SKILL.md` exists only in the two global trees (`~/.claude`, `~/.codex`); the repo validates them via `docs:check-merge-recipe-coverage` against fixtures but ships no source copy. Edits land in both global files directly, in lock-step.
4. **The coverage gate cannot prove the doctrine landed in both copies.** The checker runs once per copy (`package.json` line 14) but only asserts fixture-declared `## Operator Actions` tokens are present and scans the separate `### Edge Cases` block for D-tokens (`check-merge-recipe-coverage.ts`). The surgical doctrine is tokenless prose under `### Documentation and Index Maintenance`, so the gate is structurally blind to whether it shipped, or matches, across copies. A green gate proves only that no existing recipe regressed.
5. **The intent already has framework backing.** The doctrine restates, at merge time, the global principles "current state, not a changelog" and "never duplicate documentation" — so it extends existing doctrine rather than inventing a new philosophy.

## Judge Synthesis

Both consultants reached the same three fork resolutions independently from the same brief, and the one rebuttal round plus the operator-requested deeper round closed with full convergence. There is no open fork. The synthesis records the resolved decisions and the two verification refinements that surfaced during the debate.

- **Fork A → A1 (extend the existing section).** The doctrine goes into `### Documentation and Index Maintenance` (lines 106-110), the one section that already owns post-merge documentation policy. Duplicating it into `FINALIZE` step 4 would itself violate "never duplicate documentation" — the exact anti-pattern this issue fights — and `FINALIZE` step 4 already references the post-merge documentation review. A1 is also gate-safe: the coverage checker scans recipe tokens only inside the separate `### Edge Cases` block, never `### Documentation and Index Maintenance`, so tokenless prose there cannot break any recipe assertion.
- **Fork B → B1 (principle + 3-4 concrete rules), in required language.** A one-line principle is the same under-specification that lets a run cram content. The doctrine is a tight principle plus 3-4 concrete, testable rules, phrased as mandatory merge-runner instruction (matching the `FINALIZE`/`Automatic Actions` imperative voice), not aspirational "prefer to" wording — because docs/index maintenance is already an automatic post-merge action.
- **Fork C → C1 (prose-only), verification-ordered.** The skill is overwhelmingly LLM-judgment prose; this doctrine belongs in that lane. Modeling it as a coverage token (C2) is a category mismatch — the fixtures express merge-scenario operator actions, not standing writing doctrine — and would force a checker + fixture change against the issue's script-free boundary. C2 is held back as proportionate hardening only if cross-copy drift is actually observed later. The verification order is explicit: **(1)** an unconditional post-edit two-copy diff/hash is the lock-step *presence/identity* proof; **(2)** `docs:check-merge-recipe-coverage` is the separate *regression* guard. The diff/hash must run post-edit and must not assume the copies were identical beforehand; a whole-file hash is the chosen instrument because, run post-edit, it is strictly stronger than a text-fragment match and also catches incidental divergence elsewhere. If pre-existing drift is discovered before editing, the contract does not widen into unrelated cleanup — compare the doctrine hunk directly, report the drift, and keep the issue surgical.

## Decision

Add a compact surgical-update doctrine under `### Documentation and Index Maintenance` in both global `merge-issue/SKILL.md` copies, written as required merge-runner instruction: a principle plus 3-4 concrete rules — (a) make the smallest edit that records the new current truth; (b) integrate it into the existing relevant passage rather than appending a parallel block; (c) in the same edit, delete or rewrite text the merge made stale or untrue; (d) never leave new content standing next to old content it contradicts — while keeping the existing row-key union rule (line 74) intact and separate as index-conflict behavior, and preserving the separate-`docs:`-commit convention (line 86). Apply identical text to both copies, then verify with an unconditional post-edit whole-file diff/hash (presence/identity proof) and run `docs:check-merge-recipe-coverage` (regression guard). Do not touch any script, fixture, trigger logic, or lifecycle gate.

## Detailed Checklist

### Workstream 1 — Author the doctrine

- [ ] Draft the doctrine as a principle plus 3-4 concrete rules in required (imperative) language: smallest organic edit that records the new truth; integrate into the existing relevant passage rather than appending; delete or rewrite stale/no-longer-true content in the same edit; never leave new content standing next to contradicting old content.
- [ ] Cap it at one principle plus the rule group — do not let the anti-bloat doctrine become a sub-procedure of its own.
- [ ] Keep the doctrine scoped to *how* to write the edit; do not restate or alter the `classify-merge-for-docs-review` trigger (*whether* to review) or the row-key union rule (*index conflict* behavior).

### Workstream 2 — Apply to both copies in lock-step

- [ ] Edit `~/.claude/skills/merge-issue/SKILL.md` under `### Documentation and Index Maintenance` (lines 106-110).
- [ ] Edit `~/.codex/skills/merge-issue/SKILL.md` identically.
- [ ] Run an unconditional post-edit whole-file diff/hash of the two copies; confirm byte-identity. If pre-existing drift is found, compare the doctrine hunk directly, report the drift, and keep scope surgical — do not absorb unrelated cleanup.

### Workstream 3 — Regression verification

- [ ] Run `bun run docs:check-merge-recipe-coverage`; confirm green against both copies (regression guard, not a doctrine-presence proof).
- [ ] Do not change the checker or fixtures. Treat C2 (a coverage token) as out of scope unless cross-copy drift is actually observed in a later run.

## Acceptance Criteria

- Both `merge-issue` skill copies contain, identically, a doctrine in required language requiring post-merge doc edits to be small, organically integrated, and to remove/replace superseded content rather than stack new content on old.
- A post-edit whole-file diff/hash confirms the two copies are byte-identical.
- `docs:check-merge-recipe-coverage` is green against both copies.
- No script, fixture, lifecycle gate, or `portable-merge-helpers` artifact is changed.

## Done Means

`merge-issue` carries an explicit, portable doctrine that post-merge documentation maintenance is surgical and current-state-preserving — removing stale truth and integrating new truth organically — present identically in both global skill copies (proven by a post-edit two-copy diff/hash) and passing the merge-recipe coverage gate, with no script, fixture, or gate behavior changed.

## Grounding Anchors

- `~/.claude/skills/merge-issue/SKILL.md`
- `~/.codex/skills/merge-issue/SKILL.md`
- `package.json`
- `.claude/docs/reference-index.md`
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts`
- `.claude/workflow/fixtures/tamdoma-merge-issue/`

## Doc/Code Tensions

- **Intent vs encoded behavior (diverged).** The operator's goal — surgical, remove-stale doc updates — is not present in `merge-issue`; the skill encodes only when-to-update (line 110) and a row-key union rule for indexes (line 74). This issue closes that gap.
- **No repo source for the skill (confirmed).** `merge-issue/SKILL.md` lives only in `~/.claude` and `~/.codex`; edits must be made to both and are validated by `docs:check-merge-recipe-coverage` against fixtures, not stamped from a repo origin.
- **Coverage gate vs doctrine presence (confirmed).** `docs:check-merge-recipe-coverage` runs once per copy but is fixture-token driven, so it cannot verify a tokenless prose doctrine reached or matches both copies. The post-edit two-copy diff/hash is the real cross-copy safeguard; the gate is a regression guard only.

## Addendum Log

- Created via consult-issue create flow from an operator clarification during the `portable-merge-helpers` discussion. Single-issue (one skill-prose change, not a parallelizable series). Grounded against the live `merge-issue` skill, `package.json` coverage wiring, and the reference index.
- Synthesized after both independent positions, both owned rebuttal addendums, and an operator-requested rebuttal-of-rebuttal round. All three forks resolved with full convergence: A1 (extend existing section), B1 (principle + 3-4 rules, required language), C1 (prose-only). Folded in the two debate refinements — verification ordered as post-edit two-copy diff/hash first (presence/identity) and coverage gate second (regression), and required-language phrasing for the doctrine rules. No open fork; phase awaiting approval to advance to implementation planning.
