# Implementation Brief

Issue root: `issues/open/surgical-doc-updates/`

## Inherited Intent Snapshot

- **Requested change**: Land the approved surgical-update doctrine (planning decision A1/B1/C1) into the `merge-issue` skill's `### Documentation and Index Maintenance` section, identically in both global copies.
- **Execution outcome sought**: Both `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` carry, byte-identically, a compact required-language doctrine making post-merge documentation/index edits small, organically integrated, and current-state-preserving (remove/replace stale content), proven byte-identical and passing the coverage gate.
- **Why this implementation matters now**: Planning is approved with no open fork; the gap is encoded behavior, and the only execution risk is landing identical bytes in two out-of-repo files and proving it on a CRLF-capable platform.
- **Constraints and exclusions**: Edit the `merge-issue` skill prose only. Keep both global copies byte-aligned. Do not change any script, the audit/classifier helpers, the coverage checker, its fixtures, `package.json`, the trigger logic, the row-key union rule, the separate-`docs:`-commit convention, or any lifecycle gate. Separate from the in-flight `portable-merge-helpers` issue.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: The doctrine ships identically to both copies (post-edit whole-file diff/hash equal), `docs:check-merge-recipe-coverage` is green against both copies, and no out-of-scope surface changed.

## Implementation Scope

- One compact surgical-update doctrine appended as a third paragraph at the end of the `### Documentation and Index Maintenance` section (after the line-110 post-merge when-to-update paragraph, before `### Stale Managed Cleanup` at line 112), in required (merge-runner imperative) language. `~/.claude/skills/merge-issue/SKILL.md`
- Identical application to both global copies in lock-step: `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`.
- Verification only (no change) of the coverage gate `docs:check-merge-recipe-coverage`. `package.json`

## Non-Goals

- No rewrite of the existing line-108 (pre-merge drift) or line-110 (when-to-update) paragraphs; the doctrine attaches as a discrete new paragraph and leaves both byte-untouched.
- No new subheading, doctrine file, or doc-style guide; reuse the existing section (Fork A1).
- No script, checker, fixture, `package.json`, trigger, lifecycle-gate, or row-key-union-rule change.
- No change to the separate-`docs:`-commit convention (line 86) or the push/broadcast flow.
- No coverage-token model for the doctrine (Fork C1; C2 held back unless cross-copy drift is later observed).

## Deliverables

- The doctrine paragraph present identically in both global `merge-issue/SKILL.md` copies under `### Documentation and Index Maintenance`.
- A post-edit whole-file SHA256/diff confirming the two copies are byte-identical (presence/identity proof).
- `docs:check-merge-recipe-coverage` green against both copies (regression guard).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Doctrine Text To Land

Append this paragraph (principle + the four concrete rules from decision B1, required/imperative voice matching the surrounding skill prose) as the final paragraph of `### Documentation and Index Maintenance`, immediately after the line-110 when-to-update sentence:

> When that rule calls for a documentation or index update, perform it surgically. Make the smallest edit that records the merge's new current truth, and integrate it into the existing relevant passage rather than appending a detached or dated note. In the same edit, delete or rewrite any prose the merge made stale or no longer true, and never leave new content standing next to the old content it contradicts. This governs how the prose update is written; it does not change the row-key union rule for row-structured indexes.

The closing clause fences the doctrine off from the `SHARED-REGISTRY` row-key union rule (line 74) so the two never blur. The text carries no `## Operator Actions` / `### Edge Cases` literal or recipe D-token, so it cannot perturb the coverage scanner. `package.json`

## Risks

- **EOL drift defeats the whole-file hash.** The two copies live outside the repo; if one is CRLF and the other LF, identical logical text yields different SHA256 even though the doctrine landed — the skill itself flags Windows CRLF as edge case D6. `~/.claude/skills/merge-issue/SKILL.md` Mitigation: a **pre-edit** hash compare establishes the copies already share an EOL style; preserve it by letting the edit mechanism match each file's existing endings without normalizing, so the post-edit match is trusted rather than assumed.
- **Wrong-paragraph attachment.** Anchoring after the *pre-merge* drift paragraph (line 108) instead of the *post-merge* when-to-update paragraph (line 110) would misorder the section. The edit must anchor on the line-110 sentence tail, not line 108. `~/.claude/skills/merge-issue/SKILL.md`
- **Silent one-copy edit.** If the second copy's anchor fails to match (pre-existing drift), the doctrine could land in only one copy. The post-edit hash compare is the catch; treat a mismatch as a hard stop, not a warning.
- **Over-trusting the coverage gate.** `docs:check-merge-recipe-coverage` is fixture-token driven and structurally blind to tokenless prose under this section, so it proves only that no existing recipe regressed — not that the doctrine shipped or matches across copies. Byte identity is the presence/alignment proof. `package.json`
- **Over-wording into a sub-procedure.** Letting the anti-bloat doctrine grow past one principle + the rule group would itself add the bloat the issue fights. Cap at the paragraph above.
- **Scope creep into scripts/fixtures.** The planning decision excludes checker, fixture, lifecycle, trigger, and helper-script edits; keep the change prose-only.

## Ordered Execution Structure

The execution contract is the invariant, not a specific editor: apply byte-identical doctrine text to both global copies without incidental normalization, then prove the resulting files match. The concrete recommended path that satisfies the invariant is two `Edit`-tool calls sharing one `old_string`/`new_string` (the Edit tool preserves each file's existing line endings); any mechanism that preserves scope and EOL and yields a clean post-edit identity check is acceptable.

1. **Confirm no active worktree** and that edits target the global copies under `~/.claude` and `~/.codex`, not the `main` checkout.
2. **Pre-edit precondition.** `Get-FileHash -Algorithm SHA256` on both copies; confirm they match. This establishes a shared EOL style and a known-identical baseline before editing.
3. **Edit copy 1.** Apply the doctrine paragraph to `~/.claude/skills/merge-issue/SKILL.md`: anchor `old_string` on the line-110 when-to-update sentence tail; `new_string` = that tail + paragraph break + the doctrine paragraph. Leave line-108 and line-110 prose byte-untouched.
4. **Edit copy 2 identically.** Apply the same `old_string`/`new_string` to `~/.codex/skills/merge-issue/SKILL.md`. Because the copies are identical pre-edit, the same anchor matches and the same text lands.
5. **Post-edit identity proof (first).** `Get-FileHash -Algorithm SHA256` on both copies; assert equal. **Hard-stop on mismatch** — do not treat as a warning.
6. **Regression guard (second).** `bun run docs:check-merge-recipe-coverage`; assert green. It runs `--self-test` then once per copy.
7. **Pre-existing-drift branch.** If step 2 shows the copies do not already share a hash: do not absorb unrelated cleanup. Apply the doctrine hunk identically anyway, compare the doctrine hunk directly between copies, report the pre-existing whole-file divergence, and keep the issue surgical.

## Review Addendum

QA reviewer pass: pass.

- [x] Contract compliance: the doctrine paragraph is present in both global `merge-issue/SKILL.md` copies, byte-identical by SHA256 and raw-content comparison, and matches the approved paragraph.
- [x] Placement and scope: the doctrine is after the post-merge docs-update paragraph and before `### Stale Managed Cleanup`; the row-key union rule, FINALIZE text, separate-`docs:` convention, checker, fixtures, `package.json`, and lifecycle script remained untouched.
- [x] Verification: inspected the main-agent pre-edit hash evidence, reran post-edit SHA256, reran `bun run docs:check-merge-recipe-coverage`, and checked that the doctrine paragraph carries no fixture token or D-token literal.
- [x] Duplication and placement drift: no new redundant surface, helper, subheading, fixture, or naming/placement deviation was introduced.

Open findings: none.

## Regression Checklist

- [x] Pre-edit `Get-FileHash -Algorithm SHA256` on both copies matches (shared-EOL/identity precondition). `~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md`
- [x] Doctrine appended after the line-110 when-to-update sentence, inside `### Documentation and Index Maintenance`, before `### Stale Managed Cleanup` (line 112) — not after line 108. `~/.claude/skills/merge-issue/SKILL.md`
- [x] Identical text applied to `~/.codex/skills/merge-issue/SKILL.md`. `~/.codex/skills/merge-issue/SKILL.md`
- [x] Post-edit `Get-FileHash -Algorithm SHA256` on both copies equal (identity proof); hard-stop on mismatch.
- [x] `bun run docs:check-merge-recipe-coverage` green against both copies. `package.json`
- [x] Untouched: line 74 row-key union rule, line 76 FINALIZE, line 86 separate-`docs:`-commit convention, the checker, `package.json`, and `.claude/workflow/fixtures/tamdoma-merge-issue/`. `~/.claude/skills/merge-issue/SKILL.md`
- [x] Doctrine carries no fixture token / D-token literal the coverage scanner could read.

## Rollout Notes

The doctrine is documentation prose with no runtime or gate behavior; rollout risk is confined to cross-copy byte alignment and EOL, both covered by the pre/post hash checks. No migration residue: the change is additive prose in an existing section with no superseded text to remove.

## Done Means

`merge-issue` carries an explicit, portable doctrine — present identically in both global skill copies (proven by a post-edit two-copy diff/hash) — that post-merge documentation maintenance is surgical and current-state-preserving, with `docs:check-merge-recipe-coverage` green and no script, fixture, gate, trigger, or `portable-merge-helpers` artifact changed.

## Grounding Anchors

- `~/.claude/skills/merge-issue/SKILL.md`
- `~/.codex/skills/merge-issue/SKILL.md`
- `package.json`
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts`
- `.claude/workflow/fixtures/tamdoma-merge-issue/`

## Doc/Code Tensions

- **Coverage gate vs doctrine presence (confirmed).** `docs:check-merge-recipe-coverage` runs once per copy but is fixture-token driven, so it cannot verify a tokenless prose doctrine reached or matches both copies. The post-edit two-copy diff/hash is the real cross-copy safeguard; the gate is a regression guard only. `package.json`; `.claude/workflow/scripts/check-merge-recipe-coverage.ts`
- **Whole-file hash vs EOL (confirmed).** A whole-file SHA256 is sensitive to line endings; edge case D6 confirms Windows CRLF handling in the skill. The pre-edit hash compare turns "the copies share an EOL style" from an assumption into a verified precondition. `~/.claude/skills/merge-issue/SKILL.md`

## Addendum Log

- Placeholder scaffold created during issue creation; awaiting planning approval before implementation planning begins.
- Implementation synthesis: both consultants converged with no fork. Rewrote this brief from placeholder into an execution contract carrying the exact doctrine text, the line-110 landing site, the pre-edit/post-edit SHA256 checks (hard-stop on mismatch), the coverage-gate regression guard, and the no-script/no-fixture boundary. Resolved the one precision tension by making the execution contract tool-agnostic (the invariant is byte-identical text + clean identity check) while recording two `Edit` calls sharing one `old_string`/`new_string` as the concrete recommended path. Folded in Claude's two corrections (discrete appended paragraph, not a line-110 rewrite; pre-edit EOL/hash precondition) and Codex's tool-agnostic and row-key-fence corrections.
- QA reviewer pass: verified the implemented doctrine against the brief, checked the cross-copy identity proof and coverage gate, confirmed the excluded repo surfaces remain untouched, and found no open implementation issues.
