# Position

The approved planning decision (A1/B1/C1) is small enough that the implementation risk is not "what to write" but "how to land identical bytes in two out-of-repo files and prove it." I treat this as a single authored edit applied through one identical operation to both global copies, then two verifications in a fixed order. `issues/open/surgical-doc-updates/planning/plan.md`

The live skill confirms the exact landing site. `### Documentation and Index Maintenance` is one section with two paragraphs: a pre-merge reference-index drift paragraph, then the post-merge "when to update vs skip docs" paragraph that ends the section. `~/.claude/skills/merge-issue/SKILL.md` That trailing paragraph decides *whether* to edit docs; it never says *how* to write the edit. The doctrine belongs immediately after it, as a third paragraph in the same section — no new subheading, which keeps Fork A1 intact and keeps the coverage scanner (which reads recipe tokens only in the separate `### Edge Cases` block) structurally unaffected. `~/.claude/skills/merge-issue/SKILL.md`

The cleanest lock-step instrument is the byte-identity of the two copies *before* editing. Both currently share one SHA256, so a single Edit op with the same `old_string`/`new_string` applied to each file produces identical results by construction — identity is preserved by the method, then proven by the post-edit hash, not hoped for. `~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md`

# Recommended Direction

**Insertion point.** Append one new paragraph to the end of the `### Documentation and Index Maintenance` section, directly after the post-merge when-to-update sentence at line 110, before the `### Stale Managed Cleanup` heading at line 112. `~/.claude/skills/merge-issue/SKILL.md`

**Proposed doctrine text** (principle + 4 concrete rules, required/imperative voice matching the surrounding skill prose, B1):

> When that rule calls for a documentation or index update, perform it surgically. Make the smallest edit that records the merge's new current truth, and integrate it into the existing relevant passage rather than appending a detached or dated note. In the same edit, delete or rewrite any prose the merge made stale or no longer true, and never leave new content standing next to the old content it contradicts. This governs how the prose update is written; it does not change the row-key union rule for row-structured indexes.

The closing clause fences the doctrine off from the `SHARED-REGISTRY` row-key union rule at line 74 so the two never blur. `~/.claude/skills/merge-issue/SKILL.md` The text carries no `## Operator Actions` / `### Edge Cases` literal or recipe D-token, so it cannot perturb the coverage scanner. `package.json`

**Execution order:**

1. Apply the edit to `~/.claude/skills/merge-issue/SKILL.md` via the Edit tool: `old_string` = the line-110 sentence's tail, `new_string` = that tail + `\n\n` + the doctrine paragraph. The Edit tool preserves the file's existing line endings.
2. Apply the byte-identical Edit to `~/.codex/skills/merge-issue/SKILL.md`. Because both files are byte-identical now, the same `old_string` matches and the same `new_string` lands. `~/.codex/skills/merge-issue/SKILL.md`
3. **Identity proof (first):** `Get-FileHash -Algorithm SHA256` on both copies; assert equal. This is the lock-step presence/identity proof. `issues/open/surgical-doc-updates/planning/plan.md`
4. **Regression guard (second):** `bun run docs:check-merge-recipe-coverage`; assert green. It runs `--self-test` then once per copy against each global `SKILL.md`. `package.json`

**If pre-edit drift is found** (the two copies do not share a hash before editing): do not absorb cleanup. Apply the doctrine hunk identically anyway, compare the doctrine hunk directly between copies, report the pre-existing whole-file divergence, and keep the issue surgical — exactly the planning contract. `issues/open/surgical-doc-updates/planning/plan.md`

# Risks

- **EOL drift defeats the whole-file hash.** The two copies live outside the repo (`~/.claude`, `~/.codex`); if one is CRLF and the other LF, identical logical text yields different SHA256 even though the doctrine landed. The skill itself flags Windows CRLF as edge case D6. `~/.claude/skills/merge-issue/SKILL.md` Mitigation: the same-hash-now precondition already means both share an EOL style; preserve it by letting the Edit tool match each file's existing endings and not normalizing. Confirm the precondition with a pre-edit hash compare before trusting the post-edit one.
- **Wrong-paragraph attachment.** Appending the doctrine after the *pre-merge* drift paragraph (line 108) instead of the *post-merge* when-to-update paragraph (line 110) would misorder the section. The `old_string` must anchor on the line-110 sentence, not line 108. `~/.claude/skills/merge-issue/SKILL.md`
- **Silent one-copy edit.** If the second Edit's `old_string` fails to match (pre-existing drift), the doctrine could land in only one copy. The post-edit hash compare is the catch; treat a hash mismatch as a hard stop, not a warning. `~/.codex/skills/merge-issue/SKILL.md`
- **Over-wording into a sub-procedure.** Letting the anti-bloat doctrine grow past one principle + the rule group would itself add the bloat the issue fights. Cap at the proposed paragraph. `issues/open/surgical-doc-updates/planning/plan.md`

# Simpler Alternative

Author the doctrine once as a text block and paste it identically into both files with two `Write`-free `Edit` calls sharing one `new_string` — already the recommended path, so there is no simpler-but-weaker variant worth taking. The only genuinely smaller option is Codex's planning-stage single-sentence fallback, but that under-specifies the rules and reopens Fork B, so I do not recommend it for execution. `issues/open/surgical-doc-updates/planning/plan.md`

# Checklist

- [ ] Pre-edit: `Get-FileHash -Algorithm SHA256` both copies; record and confirm they match (precondition for whole-file proof). `~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md`
- [ ] Edit `~/.claude/skills/merge-issue/SKILL.md`: append the doctrine paragraph after the line-110 when-to-update sentence, inside `### Documentation and Index Maintenance`, before `### Stale Managed Cleanup`. `~/.claude/skills/merge-issue/SKILL.md`
- [ ] Apply the byte-identical Edit to `~/.codex/skills/merge-issue/SKILL.md`. `~/.codex/skills/merge-issue/SKILL.md`
- [ ] Post-edit: `Get-FileHash -Algorithm SHA256` both copies; assert equal (identity proof). Hard-stop on mismatch.
- [ ] `bun run docs:check-merge-recipe-coverage`; assert green (regression guard). `package.json`
- [ ] Confirm untouched: line 74 row-key union rule, line 76 FINALIZE, line 86 separate-`docs:`-commit convention, the checker, and `.claude/workflow/fixtures/tamdoma-merge-issue/`. `~/.claude/skills/merge-issue/SKILL.md`
- [ ] Confirm the doctrine carries no fixture token / D-token literal that the coverage scanner could read.

## Rebuttal Addendum

Written against Codex's independent implementation position (`issues/open/surgical-doc-updates/implementation/codex.md`), not its rebuttal addendum (still pending). The two positions converge on the substance — prose-only, two files, the doctrine under `### Documentation and Index Maintenance`, the same four required-language rules, an unconditional post-edit whole-file diff/hash as the identity proof, and `docs:check-merge-recipe-coverage` as the separate regression guard. The rebuttal is therefore narrow: one material precision on *how* the doctrine attaches, one execution risk Codex's list omits, and one process caveat I concede.

1. **Codex's "replacement/extension of that paragraph if the prose reads cleaner" is too loose — keep it a discrete appended paragraph (material).** Codex's step 2 authorizes editing the doctrine in "immediately after the existing 'when to update' paragraph **or as a replacement/extension of that paragraph if the prose reads cleaner**" (`codex.md` Recommended Direction). The replacement/extension option is the one place Codex's execution plan can quietly go wrong. The line-110 paragraph encodes *whether* to update docs ("Skip docs for minor fixes… Update docs/index when the merge changes agent- or user-facing contracts…"); the doctrine encodes *how* to write the edit. `~/.claude/skills/merge-issue/SKILL.md` The planning brief keeps these as distinct concerns by design — line 110 is the "when," and the gap the issue closes is the missing "how." `issues/open/surgical-doc-updates/planning/plan.md` Rewriting the existing when-to-update sentence to fold the doctrine in blurs that whether/how boundary and, worse, mutates prose the merge did not make stale — which is exactly the non-surgical, rewrite-what-you-didn't-need-to-touch move this very doctrine forbids. Attaching the doctrine as its own third paragraph after line 110, leaving the line-108 and line-110 paragraphs byte-untouched, is both the smaller diff and the one that practices what it preaches. I do not concede the "replacement if cleaner" latitude.

2. **Codex's risk list omits the EOL failure mode of the whole-file hash both sides rely on (material addition).** Codex endorses "an unconditional post-edit whole-file comparison or SHA256 pair" as the identity proof and asserts "the current pre-edit hashes match" (`codex.md` Recommended Direction, Risks). But a whole-file SHA256 is sensitive to line endings: if the two out-of-repo copies (`~/.claude`, `~/.codex`) carry different EOL styles, logically identical doctrine text yields different hashes and the proof fails for a reason unrelated to the edit — the skill itself flags Windows CRLF as edge case D6. `~/.claude/skills/merge-issue/SKILL.md` Codex's four risks (script/fixture creep, multi-section duplication, over-trusting the gate, executing the placeholder brief) do not name this, and it is the most likely way the agreed hash instrument misfires on this platform. The cheap guard is the one Codex's framing skips: a *pre-edit* hash compare establishing the copies already share an EOL style, so the post-edit match is trusted rather than assumed. Codex's "pre-edit hashes match" claim, like the same assertion in planning, was not shown verified this turn; the pre-edit compare is what turns it from assumption into precondition.

3. **Codex's placeholder-brief caveat is correct — conceded.** Codex's recurring point that `implementation/plan.md` is still a placeholder scaffold and the implementation synthesis must rewrite it into an execution-grade brief before `implement-issue` runs (`codex.md` Position, Risks, checklist) matches my own deliberate choice: I did not rewrite `implementation/plan.md` during this independent pass because plan migration is a synthesis-phase activity, not an independent-position one. `issues/open/surgical-doc-updates/implementation/plan.md` We agree the current brief is not yet runnable; that is a process fact, not a fork, and it resolves at synthesis.

Net: no fork — both positions land prose-only, one section, the same four required-language rules, unconditional post-edit whole-file diff/hash first and the coverage gate second. The two substantive corrections are (a) attach the doctrine as a discrete appended paragraph rather than rewriting the line-110 when-to-update sentence, and (b) add a pre-edit hash/EOL precondition so the whole-file hash both sides trust cannot misfire on CRLF drift.

## Addendum Log

- Wrote Claude's initial independent implementation position from the approved `planning/plan.md` decision and the live `merge-issue` skill. Confirmed insertion site (end of `### Documentation and Index Maintenance`, after line 110), proposed concrete doctrine text in required language, and fixed the execution order as identical two-copy Edit → post-edit SHA256 identity proof → coverage-gate regression guard. Did not read the peer implementation position.
- Wrote the rebuttal addendum against Codex's independent implementation position (`implementation/codex.md`). Both sides converge on prose-only, one section, the same four required-language rules, and the unconditional post-edit whole-file hash + coverage-gate ordering. Rebuttal narrows Codex's "replacement/extension of the line-110 paragraph if cleaner" latitude to a discrete appended paragraph (rewriting the when-to-update sentence blurs whether/how and is itself a non-surgical edit), flags the CRLF/EOL failure mode (D6) Codex's risk list omits for the whole-file hash and adds a pre-edit hash precondition, and concedes Codex's correct caveat that the placeholder `implementation/plan.md` must be resynthesized before execution. Did not read or answer Codex's pending rebuttal addendum. No fork moved.
