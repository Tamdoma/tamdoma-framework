# Planning Brief

Issue root: `issues/open/surgical-doc-updates/`

## User Intent Snapshot

- **Requested change**: Encode an explicit documentation-update doctrine into the `merge-issue` skill so that post-merge doc maintenance is small, surgical, and current-state-preserving — not additive bloat.
- **Outcome sought**: When `merge-issue` updates documentation after a merge, it integrates the change organically into existing prose where it fits, makes the smallest edit that captures the new truth, and **removes or replaces** content that is now stale or no longer true instead of layering new content on top of old.
- **Why this matters now**: Updating docs at merge time was an original goal of `merge-issue`, but the skill today encodes only *when* to update vs skip (`~/.claude/skills/merge-issue/SKILL.md` line 110) and a row-key union rule for row-structured indexes (line 74). It does not encode *how* to write prose updates, so a compliant run can cram contradictory content together and let docs drift into a changelog-shaped pile.
- **Constraints and exclusions**: Edit the `merge-issue` skill prose only. Keep both global copies (`~/.claude`, `~/.codex`) byte-aligned for the tokens `docs:check-merge-recipe-coverage` checks. Do not change any script, the audit/classifier helpers, or the lifecycle gates. Separate from the in-flight `portable-merge-helpers` issue.
- **Decision trigger**: A post-merge documentation update performed by `merge-issue` makes the smallest organic edit that records the new truth and deletes the superseded text, and `docs:check-merge-recipe-coverage` stays green against both skill copies.

## Scope

In scope:

- The `merge-issue` skill's documentation-update behavior: `FINALIZE` step 4 (`SKILL.md` line 76), `Automatic Actions` #2 (line 86), and the `Documentation and Index Maintenance` reference section (lines 106-110).
- Both global skill copies: `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`, kept in lock-step.
- The coverage gate `docs:check-merge-recipe-coverage` (`package.json`) and its fixture under `.claude/workflow/fixtures/tamdoma-merge-issue/`.

Out of scope:

- The `portable-merge-helpers` issue (deterministic gate-script promotion).
- `audit-reference-index-drift.ts`, `classify-merge-for-docs-review.ts`, `classify-merged-issue-roots.ts`, and every other script — no behavior change.
- The `classify-merge-for-docs-review` *trigger* logic (decides *whether* a merge needs doc review; this issue governs *how* the resulting edit is written).
- The lifecycle gates, `reference-index.md` row structure, and the existing row-key union rule for shared registries.

## Non-Goals

- No new doctrine document or doc-style guide file; reuse the existing `merge-issue` section.
- No script that auto-rewrites prose; the doctrine governs the LLM-authored edit, not a new tool.
- No change to the separate-`docs:`-commit convention or push/broadcast flow.

## Deliverables

- A surgical-update doctrine added to `merge-issue`'s `Documentation and Index Maintenance` section (and referenced from `FINALIZE` step 4 if needed), present identically in both global copies.
- Confirmation that `docs:check-merge-recipe-coverage` passes against both copies after the edit.

## Inputs Reviewed

- `~/.claude/skills/merge-issue/SKILL.md` (full) — current doc-maintenance behavior.
- `package.json` — `docs:check-merge-recipe-coverage` wiring (validates both copies against a fixture).
- `.claude/docs/reference-index.md` — confirms the index exists "for merge-time documentation maintenance"; the `Documentation` section and the merge fixture / classifier rows.
- Global rules in `CLAUDE.md`: "Store knowledge as current state, not a changelog of modifications"; "Never duplicate documentation across files"; "Code is the primary documentation."

## Findings

1. **`merge-issue` is the doc author; the audit is only a detector.** The reference-index audit emits a read-only drift report; `merge-issue` performs the actual prose/index edit in `FINALIZE` and commits it separately as `docs: update documentation after merge of <slug>` (`SKILL.md` lines 76, 86).
2. **The "how" is unspecified.** Line 110 lists *when* to update vs skip; there is no instruction to integrate organically, keep edits small, or remove superseded content. The only anti-overwrite rule (line 74) is about union-merging row-structured indexes during conflict resolution, not about prose freshness.
3. **No repo source for the skill.** `merge-issue/SKILL.md` exists only in the two global trees (`~/.claude`, `~/.codex`); the repo validates them via `docs:check-merge-recipe-coverage` against a fixture but ships no source copy. Edits land in both global files directly, in lock-step.
4. **The intent already has framework backing.** The doctrine restates, at merge time, the global principles "current state, not a changelog" and "never duplicate documentation" — so it extends existing doctrine rather than inventing a new philosophy.

## Decision Framing

### Fork A: Where does the doctrine live inside the skill?

- **A1 — extend the existing `Documentation and Index Maintenance` section** (lines 106-110) with the surgical/organic/remove-stale rule, and keep `FINALIZE` step 4 pointing at it. Single source, no duplication.
- **A2 — add the rule to `FINALIZE` step 4 prose directly.** Closer to the action, but risks duplicating doctrine across two sections (against "never duplicate documentation").

### Fork B: How operational should the doctrine be?

- **B1 — a tight principle plus 3-4 concrete rules** (smallest edit that records the new truth; integrate into the relevant existing passage; delete or replace superseded text in the same edit; never append content that contradicts text left standing).
- **B2 — a one-line principle only.** Lower token cost, but under-specified — the same gap that lets a run cram content.

### Fork C: Is the doctrine machine-enforced or prose-only?

- **C1 — prose-only doctrine**, relying on the LLM running `merge-issue` to honor it (consistent with how the rest of the skill's judgment lanes work).
- **C2 — add a coverage recipe/token** so `docs:check-merge-recipe-coverage` asserts the doctrine's presence in both copies. Guards against silent removal/drift between the two trees, at the cost of touching the fixture and the checker.

## Detailed Checklist

### Workstream 1 — Author the doctrine

- [ ] Draft the surgical-update doctrine: smallest organic edit that records the new truth; integrate into the existing relevant passage rather than appending; remove or replace stale/no-longer-true content in the same edit; keep docs as current-state truth; preserve the separate-`docs:`-commit convention.
- [ ] Resolve Fork A (placement) and Fork B (operational depth) before editing.

### Workstream 2 — Apply to both copies in lock-step

- [ ] Edit `~/.claude/skills/merge-issue/SKILL.md`.
- [ ] Edit `~/.codex/skills/merge-issue/SKILL.md` identically.
- [ ] Diff the two copies to confirm the doctrine text matches.

### Workstream 3 — Coverage and verification

- [ ] Resolve Fork C (prose-only vs machine-enforced).
- [ ] If C2: add the recipe token to the fixture under `.claude/workflow/fixtures/tamdoma-merge-issue/` and the checker `check-merge-recipe-coverage.ts`.
- [ ] Run `bun run docs:check-merge-recipe-coverage`; confirm green against both copies.
- [ ] Run `bun run framework:verify` if the fixture/checker changed.

## Acceptance Criteria

- Both `merge-issue` skill copies contain, identically, a doctrine requiring post-merge doc edits to be small, organically integrated, and to remove/replace superseded content rather than stack new content on old.
- `docs:check-merge-recipe-coverage` is green against both copies.
- No script, lifecycle gate, or `portable-merge-helpers` artifact is changed.

## Done Means

`merge-issue` carries an explicit, portable doctrine that post-merge documentation maintenance is surgical and current-state-preserving — removing stale truth and integrating new truth organically — present identically in both global skill copies and passing the merge-recipe coverage gate, with no script or gate behavior changed.

## Grounding Anchors

- `~/.claude/skills/merge-issue/SKILL.md`
- `~/.codex/skills/merge-issue/SKILL.md`
- `package.json`
- `.claude/docs/reference-index.md`
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts`
- `.claude/workflow/fixtures/tamdoma-merge-issue/`

## Doc/Code Tensions

- **Intent vs encoded behavior (diverged).** The operator's goal — surgical, remove-stale doc updates — is not present in `merge-issue`; the skill encodes only when-to-update (line 110) and a row-key union rule for indexes (line 74). This issue closes that gap.
- **No repo source for the skill (confirmed).** `merge-issue/SKILL.md` lives only in `~/.claude` and `~/.codex`; edits must be made to both and are validated by `docs:check-merge-recipe-coverage` against a fixture, not stamped from a repo origin.

## Addendum Log

- Created via consult-issue create flow from an operator clarification during the `portable-merge-helpers` discussion. Single-issue (one skill-prose change, not a parallelizable series). Grounded against the live `merge-issue` skill, `package.json` coverage wiring, and the reference index.
