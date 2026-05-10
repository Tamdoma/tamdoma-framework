# Position

The implementation phase brief is sound and ready to execute. Risk analysis is thorough, ordered execution is correct, regression checklist captures the right invariants. My contribution is the part the planning decision deliberately left to this phase: the **exact canonical strings** for the five insertions. Locking those before Step 2 begins is the single highest-leverage move available — it neutralizes the highest-severity risk (wording drift between Claude and Codex copies) before the first edit lands.

A second contribution is calling out the meta self-application: the new rule applies to this issue's own implementation. The "host codebase" being scanned for this issue is the four `SKILL.md` files themselves. Their existing patterns — ATX headings (`## Section`), numbered lists for procedural steps, dash-bullet lists for check items, sentence-case prose, fenced code blocks for embedded markdown — are the patterns the inserted text must follow. Drafting the canonical strings to match that style is the correct application of the rule we are landing.

A third contribution is one factual correction to the phase brief's verification plan: the four target files are *not* tracked in any git repository. They live under `C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\`. So `git diff` is unavailable for symmetry verification. The symmetry diff has to be done by reading each pair of files post-edit and confirming the inserted strings are byte-equivalent.

# Recommended Direction

## Lock these five canonical strings before Step 2

The planning `## Decision` specified intent, not literal text. These are the exact strings I propose for the implementation phase. Each is shared verbatim between the Claude and Codex copies of its skill (zero divergence by construction).

### String 1 — `implement-issue` `## Editing Standard` canonical paragraph

To insert at the top of `## Editing Standard`, before the existing numbered list, separated from the numbered list by one blank line:

```markdown
Before editing, scan the host codebase enough to understand its naming conventions, the abstraction types it already uses, and the established patterns for where documents, scripts, and code are placed. Implement using those same conventions, abstraction types, and placement patterns where the host codebase already provides a primitive that fits. Introduce new names, new abstraction types, or new placement locations only when the host codebase does not already provide a primitive that fits, and name the reason in the implementation summary so the QA reviewer pass and `check-issue` can judge it. When the deviation is material to later review, also record one short sentence inside the existing implementation `plan.md`. This rule is independent of any specific stack or framework and applies to every execution pass below.
```

Style match against the existing skill files: paragraph form, sentence case, no headings, no bullets — matches the surrounding skill prose. Length is one paragraph, which is the same shape as the other rule introductions in the file.

### String 2 — `implement-issue` `## Execution Workflow` step 3 extension

Replace the existing step 3 with the extended version. Surrounding context for the Edit:

Old:
```markdown
3. Inspect the live repo surfaces the work will touch.
```

New:
```markdown
3. Inspect the live repo surfaces the work will touch, including host-codebase naming conventions, existing abstraction types, and established patterns for where documents, scripts, and code are placed.
```

Style match: extends the existing step in place; does not break numbering; matches the imperative-sentence style of surrounding steps.

### String 3 — `implement-issue` `## Mandatory QA Reviewer Pass` step 3 new bullet

Append to the existing QA check list (step 3's sub-bullets), immediately after the existing "unnecessary duplication" bullet:

```markdown
   - drift from host-codebase naming conventions, abstraction types, or placement patterns for documents, scripts, and code, unless the implementer surfaced an explicit and defensible reason in the implementation summary or the implementation `plan.md`
```

Style match: dash bullet, three-space indentation matching the surrounding sub-bullets, no trailing period (matches the "unnecessary duplication" bullet style).

### String 4 — `check-issue` `## Review Contract` severity-anchored bullet

Append to the existing prioritized list, after the existing "behavior mismatches" bullet:

```markdown
- drift from the host codebase's existing naming conventions, existing abstraction types, and established placement patterns for documents, scripts, and code, when the implementer did not surface a defensible reason for introducing new ones — judged with the same severity discipline already used for regressions and net complexity growth
```

Style match: dash bullet at top level (no indent), no trailing period (matches surrounding bullets). Severity discipline phrase is inside the wording per Fork 3's resolution.

### String 5 — `check-issue` `## Review Standard` step 2 anti-loophole continuation

Step 2 currently ends with a sub-bullet list. Add the mirror sentence as a continuation paragraph at step 2's content indent (three spaces), separated from the sub-list by one blank line and from step 3 by one blank line, so step 2 becomes:

```markdown
2. Tie each finding to:
   - a file or surface
   - the relevant plan requirement
   - the smallest safe fix

   Treat the host codebase's existing naming conventions, abstraction types, and placement patterns as relevant requirements when implicit. Treat a deviation reason as weak — and therefore a finding under the same severity discipline used for regressions and net complexity growth — when it identifies neither a specific existing primitive considered and the reason it does not fit, nor the relevant pattern space scanned and the reason it is empty for the artifact type.
```

Style match: continuation paragraph indented to step 2's content column (three spaces), so it reads as part of step 2 rather than a new step. This avoids renumbering, which the regression checklist forbids.

## Edit mechanism

For all five insertions, use Edit with old_string/new_string against narrow, unique surrounding text — never Write a whole file. Each Edit's old_string should include enough surrounding context (one full sentence or one full bullet on each side of the change) to be uniquely findable. After each Edit, read the affected section end-to-end to confirm only the targeted bytes changed.

## Edit order

The phase brief's deterministic order (Claude `implement-issue` → Codex `implement-issue` → Claude `check-issue` → Codex `check-issue`) is correct. After each pair, do the symmetry check before moving to the next pair. This bounds the blast radius of a session interrupt to one skill, not all four files.

## Symmetry verification

The four files are user-local, not git-tracked. Use this verification:

1. After Step 3 (Codex `implement-issue` edits applied), Read both `C:\Users\ijura\.claude\skills\implement-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\implement-issue\SKILL.md` over the affected section ranges (Editing Standard, Execution Workflow step 3, Mandatory QA Reviewer Pass step 3).
2. Confirm by inspection that the inserted strings are byte-equivalent across the two files.
3. After Step 5 (Codex `check-issue` edits applied), Read both `C:\Users\ijura\.claude\skills\check-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\check-issue\SKILL.md` over the affected section ranges (Review Contract, Review Standard step 2).
4. Confirm by inspection that the inserted strings are byte-equivalent.
5. Separately confirm the Codex `check-issue` `## Review Addendum Format` still carries `Checked by agent`, `Checker LLM`, and `Addendum authored by` fields after editing.

If a more rigorous diff is wanted, the Bash tool can run a PowerShell `Compare-Object` between the two files; this is optional but cheap.

## Meta self-application

This issue is editing the very skills that govern issue implementation. The new rule applies to this implementation: the inserted strings should follow the existing skill files' own naming and style patterns, exactly as the rule would require for any other host codebase. The five strings above were drafted with that constraint in mind — paragraph form for the canonical paragraph, dash bullets for check items, three-space sub-list indents matching the surrounding markdown, no trailing period on bullets where surrounding bullets have none. The QA reviewer pass should explicitly verify this style match alongside the regression checklist's invariants.

## Sequence summary

```
Step 1  → Lock the five strings (this consultant file does it)
Step 2  → Apply 3 strings to Claude implement-issue
Step 3  → Apply same 3 strings to Codex implement-issue + symmetry check
Step 4  → Apply 2 strings to Claude check-issue
Step 5  → Apply same 2 strings to Codex check-issue + symmetry check
          + confirm reviewer identity fields preserved
Step 6  → Final cross-section read of all four files
Step 7  → Mandatory QA reviewer pass
```

# Risks

Severity-ordered, beyond the phase brief's existing list:

1. **High — drafting the canonical strings during application instead of locking them first.** If the implementer authors the strings live during Step 2 and again during Step 3, the two copies will drift in subtle ways even when the implementer thinks they are pasting verbatim. Mitigation: the five strings above are the lock. Treat them as immutable inputs to the application steps.

2. **High — `## Review Standard` step 2 markdown indentation breaking on the continuation paragraph.** Markdown ordered-list continuation paragraphs are fragile to indent. The continuation must use exactly three-space indentation (matching the sub-list above it) and exactly one blank line separating it from the sub-list above and step 3 below. If indentation is wrong, the renderer will treat the continuation as a new top-level paragraph, breaking the visual association with step 2. Mitigation: in the Edit, include the surrounding step 2 sub-list and step 3 in the old_string and new_string so the resulting indentation can be inspected as a unit.

3. **Medium — symmetry verification false-negative on a no-op difference.** A trailing whitespace or line-ending difference between the Claude and Codex copies could trip a hand-eye comparison. Mitigation: when in doubt, run `Compare-Object (Get-Content path1) (Get-Content path2)` in PowerShell over the affected section ranges. The Bash tool with PowerShell available can do this directly.

4. **Medium — the canonical paragraph reading as ceremony to a hurried implementer.** String 1 is one paragraph but five sentences. Risk: a future reader skims it, treats the rule as "another reminder", and does not actually scan the host codebase. Mitigation outside this phase's scope (it is a future revision question), but worth noting in the implementation summary so the user knows what they are signing off.

5. **Low — meta self-application creating circular regress.** The new rule applies to its own implementation. There is no deeper level — the SKILL.md files themselves are the host codebase. Confirming style match against the surrounding skill prose closes this; nothing further is needed.

# Simpler Alternative

A simpler shape would be to skip String 5's continuation paragraph entirely and rely on String 4's severity-anchored bullet alone to carry the anti-loophole hook in `check-issue`. Reasoning: the bullet in `## Review Contract` already covers the priority and the severity; reviewers reading just the contract would still see what to flag.

I do not recommend this as the primary path. The planning decision's Fork 2 explicitly merged toward the two-form anti-loophole hook (named primitive considered OR pattern space confirmed empty), and that hook lives naturally in `## Review Standard`'s "tie each finding to" structure, not in `## Review Contract`'s priority list. Dropping String 5 would push the two-form hook into the bullet wording, making the bullet too long and burying the test inside a priority entry. The continuation-paragraph shape is the right home for the test, and the indentation risk is the only real cost.

The simpler alternative is on the table only if the implementation rebuttal round produces a strong argument that the continuation paragraph is unworkable in markdown.

# Checklist

### Workstream A — Lock the five canonical strings

- [ ] Confirm String 1 (`## Editing Standard` canonical paragraph) reads as a natural paragraph in the existing skill file style.
- [ ] Confirm String 2 (`## Execution Workflow` step 3 extension) preserves the imperative-sentence style.
- [ ] Confirm String 3 (`## Mandatory QA Reviewer Pass` step 3 new bullet) matches sub-bullet indentation and trailing-period convention of surrounding bullets.
- [ ] Confirm String 4 (`## Review Contract` severity-anchored bullet) matches the prioritized list's bullet style and contains the severity discipline phrase verbatim.
- [ ] Confirm String 5 (`## Review Standard` step 2 anti-loophole continuation) uses three-space indentation and contains both forms of the anti-loophole hook.

### Workstream B — Apply to `implement-issue`

- [ ] Step 2: apply Strings 1, 2, 3 to `C:\Users\ijura\.claude\skills\implement-issue\SKILL.md` using narrow Edit calls.
  - [ ] Read `## Editing Standard`, `## Execution Workflow`, and `## Mandatory QA Reviewer Pass` post-edit; confirm only targeted bytes changed.
- [ ] Step 3: apply Strings 1, 2, 3 to `C:\Users\ijura\.codex\skills\implement-issue\SKILL.md` using identical strings.
  - [ ] Read post-edit; confirm only targeted bytes changed.
  - [ ] Symmetry check: confirm inserted strings byte-equivalent against the Claude copy.

### Workstream C — Apply to `check-issue`

- [ ] Step 4: apply Strings 4 and 5 to `C:\Users\ijura\.claude\skills\check-issue\SKILL.md`.
  - [ ] Read `## Review Contract` and `## Review Standard` post-edit; confirm only targeted bytes changed.
- [ ] Step 5: re-read `## Review Addendum Format` of the Codex `check-issue` to confirm `Checked by agent`, `Checker LLM`, `Addendum authored by` fields are present.
- [ ] Step 5: apply Strings 4 and 5 to `C:\Users\ijura\.codex\skills\check-issue\SKILL.md` using identical strings.
  - [ ] Read post-edit; confirm only targeted bytes changed.
  - [ ] Re-read `## Review Addendum Format` post-edit; confirm reviewer identity fields still present.
  - [ ] Symmetry check: confirm inserted strings byte-equivalent against the Claude copy (the reviewer identity fields are the only expected difference).

### Workstream D — Cross-cutting verification

- [ ] Read each of the four updated files end-to-end and confirm the new rule reads as a natural extension of the existing complexity-minimal posture.
- [ ] Confirm style match: ATX headings, numbered procedural steps, dash-bullet check lists, sentence-case prose, no period on bullet endings where surrounding bullets have none.
- [ ] Confirm zero proper nouns referring to any specific framework, language, file path, or repo layout in any of the five inserted strings.
- [ ] Run mandatory QA reviewer pass per Step 7 of the phase brief.

## Rebuttal Addendum

Codex's independent implementation position converges with mine on the major shape, and that convergence is the headline. Both of us agree the implementation plan is executable as written; both of us push for equivalence-without-cleanup; both of us call out the highest-severity risk (drift between Claude and Codex copies); both of us insist on preserving the preexisting Codex-only reviewer identity fields in `check-issue`'s `## Review Addendum Format`; both of us reject "edit one copy and paraphrase the other" as a false simplification. The two positions are not in tension on intent.

The substantive differences are about *granularity* — what each consultant file actually delivers — not direction.

1. **Locked literal strings vs. intent description.** Codex's `# Recommended Direction` describes the canonical insertions in intent terms ("the canonical paragraph should live at the top of `## Editing Standard`, before the numbered list"; "step 3 should be extended to name the scan target directly: naming conventions, existing abstraction types, and placement patterns…"). My `# Recommended Direction` provides the verbatim five strings, including markdown indentation, bullet style, no-period bullet endings, and three-space continuation indent for String 5. The implementer needs literal text to paste, not intent to interpret. If both consultants stop at intent, the implementer ends up authoring the strings during application — which is exactly the failure mode the high-severity drift risk warns against. Whichever approach synthesis picks (literal in `plan.md` per Codex's later argument, or literal in claude.md per my draft), the literal text has to be written *somewhere* before Step 2 starts. Drafting it in claude.md as working copy is the lowest-overhead venue; synthesis can migrate it.

2. **String 5 indentation risk not flagged in Codex's IP.** Codex's IP names risks correctly (drift, reflow/renumber, reviewer identity fields, anti-loophole strictness, severity-phrase placement) but does not flag the markdown continuation-paragraph indent fragility for String 5. That is the second-highest implementation-phase risk: the planning decision's Fork 2 chose `## Review Standard`'s continuation-paragraph shape over `## Review Contract`'s long-bullet shape, but markdown ordered-list continuation is genuinely fragile to indent. Three-space indentation is correct, but any future editor or LLM that reflows the file may break it, at which point the renderer treats the continuation as a new top-level paragraph and the rule's anti-loophole hook visually dissociates from step 2. My IP raised this risk; Codex's IP did not. Synthesis should fold this risk into the implementation contract regardless of who raised it first.

3. **Meta self-application explicit vs. implicit.** Codex's IP is right that the implementation should not refactor, normalize, add examples, or improve unrelated skill text. That is exactly what meta self-application of the new rule produces: the four `SKILL.md` files are the host codebase, and "stay inside the host codebase's existing patterns" prohibits the same overworking Codex describes. My IP names this explicitly; Codex's IP describes the same constraint without naming the meta. Both reach the same place. Synthesis can pick the framing it prefers.

4. **Checklist organization.** My IP organizes Workstreams A–D (lock strings / apply to `implement-issue` / apply to `check-issue` / cross-cutting verification). Codex's IP uses a flat checklist of insertions and verifications. Both are valid. The flat checklist is shorter; the workstream organization mirrors the phase brief's Step 1–7 structure and makes the lock-before-apply discipline more visible. Synthesis can pick either.

Where I move toward Codex:

- Codex's "don't overwork" framing is sharper than mine. The phrase "the final edits should read like the existing skills learned one new rule, not like the skills were rewritten" should land in `implementation/plan.md` somewhere — it captures the right discipline in fewer words than my "meta self-application" framing. I would adopt that phrasing into synthesis.
- Codex's risks list correctly highlights "the rule can become too vague if 'same severity discipline' is left outside the `## Review Contract` bullet." This is a useful re-anchor of the planning decision's Fork 3 — a reminder that the severity phrase belongs *inside* the bullet wording, not in surrounding framing. Worth carrying forward into the regression checklist verbatim.

Where Codex should move toward me:

- Add the locked literal text for the five strings somewhere in the consultant-file working copy, and let synthesis migrate it to `plan.md`. Keeping the implementation rebuttal round at intent-level only pushes string-authorship into application time, which is the wrong venue.
- Add String 5's indentation fragility to the implementation risk list explicitly.

**Net stance.** No fork is large enough to need a user call. Two real refinements remain for the rebuttal-of-rebuttal round (if any) or for synthesis directly: locked literal text venue (claude.md draft → plan.md after synthesis is fine; intent-only is not) and String 5's indentation risk needing explicit treatment in the implementation contract. The other points all converge.

## Addendum Log

- 2026-05-09 — Independent implementation position written from `implementation/plan.md` and inherited `planning/plan.md` decision context, without reading `implementation/codex.md`. Five canonical strings drafted and locked here for Step 2 onward. Meta self-application called out: the new rule applies to this issue's own implementation, with the four `SKILL.md` files as the "host codebase". Symmetry verification adjusted: the four target files are not git-tracked, so `git diff` is unavailable; using Read-based byte-equivalence inspection over the affected section ranges, with PowerShell `Compare-Object` as optional rigor.
- 2026-05-10 — Rebuttal addendum written against Codex's independent implementation position only (Codex's `## Rebuttal Addendum` not consulted, per the standard rebuttal pass rules). Convergence confirmed on the major shape; two refinements flagged for synthesis: locked literal string venue (intent-only is not enough — the literal text has to be written somewhere before application starts) and String 5's markdown continuation-paragraph indent fragility (not flagged in Codex's IP). Conceded Codex's "don't overwork" framing as sharper and worth adopting into synthesis verbatim.
