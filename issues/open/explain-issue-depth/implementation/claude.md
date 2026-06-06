# Position

The planning brief locked *what* changes and *where*; implementation is now purely about *exact wording* and *safe execution order*. The locked placement map (Move 1 → `## Explanation Rules`, Move 2 → `## Default Output Shape`, Move 3 → `## ASCII Mental Model Standard`, plus one matching `## Quality Bar` check each) is correct and needs no re-litigation. I re-read the live skill this turn (`~/.claude/skills/explain-issue/SKILL.md`) and confirmed the four insertion points exist exactly where the brief says: the jargon line is line 138, the "Within that structure" list is lines 161-167, the ASCII `Rules:` list ends at line 189, and the `## Quality Bar` reader-question list is lines 195-202.

My core implementation position: the only real risk left is **wording that quietly changes shape or duplicates an existing rule**, so each of the seven additions must be a single bullet that reads like the bullets already around it, and the edit must be one-file-then-byte-copy so the two homes cannot drift. The execution is small enough that the discipline — not the difficulty — is what determines success.

# Recommended Direction

Edit the `~/.claude/` copy with four insertions, byte-copy the whole file to the `~/.codex/` copy, then verify parity. Proposed exact text for each insertion (final wording is a synthesis decision; this is my concrete starting draft):

**Move 1 — `## Explanation Rules`, new bullet immediately after line 138 ("Define jargon the first time it appears."):**

> - Define the real-world, non-framework primitives the issue depends on from zero before relying on them — explain what the domain thing itself is (a tracker, a consent record, an order) in plain terms, separately from defining framework jargon.

This sits next to the jargon rule but stays distinct from it: jargon = framework/technical terms at first use; domain primitives = the real-world concepts the issue is built on, explained from scratch (`~/.claude/skills/explain-issue/SKILL.md`, line 138).

**Move 2 — `## Default Output Shape`, new bullet appended to the "Within that structure" list (after line 167):**

> - Include at least one concrete end-to-end worked example that traces the smallest moving thing through the system and names the exact step where it fails; place it inside `What the problem is` or `What this issue does about it`.

Worded as a hard content requirement ("Include at least one…") with flexible *placement*, never as a new heading, so it cannot be misread as a structural change to the fixed section order (`~/.claude/skills/explain-issue/SKILL.md`, lines 152-159).

**Move 3 — `## ASCII Mental Model Standard`, new bullet appended to the `Rules:` list (after line 189):**

> - When a before/runtime diagram is included, mark the exact failure points inline so the diagram shows what breaks, not only the clean flow.

Scoped to the diagram's *presence* so it does not re-list the existing trigger words on line 177 and risk the two lists drifting (`~/.claude/skills/explain-issue/SKILL.md`, line 177).

**`## Quality Bar` — three new yes/no bullets appended to the list (after line 202):**

> - Are the non-framework, real-world primitives the issue touches defined from zero before they are used?
> - Is there at least one concrete end-to-end worked example that names the exact step where it fails?
> - When a before/runtime diagram is included, does it mark the exact failure points inline?

Each is a one-line reader-check phrased as a question, matching the eight existing items ("What problem is this issue solving?") and never copying its descriptive sentence (`~/.claude/skills/explain-issue/SKILL.md`, lines 195-202).

**Execution order (one direction only, lowest drift):**

1. Confirm both paths exist and are byte-identical *before* editing: `git --no-pager diff --no-index -- C:\Users\ijura\.claude\skills\explain-issue\SKILL.md C:\Users\ijura\.codex\skills\explain-issue\SKILL.md` → expect empty.
2. Apply all four insertions to `C:\Users\ijura\.claude\skills\explain-issue\SKILL.md` only.
3. Byte-copy the whole file to the Codex home: `Copy-Item C:\Users\ijura\.claude\skills\explain-issue\SKILL.md C:\Users\ijura\.codex\skills\explain-issue\SKILL.md -Force`.
4. Verify parity: re-run the `git --no-pager diff --no-index` from step 1 → expect empty output, exit code `0`.
5. Structural regression check: confirm the only delta versus the pre-edit file is the seven added bullets inside existing sections (diff each copy against its git/backup baseline, or eyeball the section headings count is unchanged).

# Risks

- **Wording drift into shape change (Systems lens).** Move 2 is the highest-risk addition because a "worked example" can read like a new required section. Mitigation: keep it a bullet inside the existing list, requiring *existence* with flexible *placement*; never a heading.
- **Silent two-home drift (Security/integrity lens).** If a future edit touches one copy only, nothing catches it. Mitigation within this issue's scope: the copy-then-`git diff --no-index` step is a blocking acceptance item; the planning non-goal explicitly defers building an automated guard.
- **Duplication inflation (DRY lens).** The Move 1 bullet must not restate the jargon rule, and the three Quality Bar bullets must not restate their descriptive sentences verbatim. Mitigation: the rule states the obligation in imperative prose; the check asks a yes/no question — different form, different function.
- **Codex path existence (QA lens).** The `~/.codex/` copy is outside the project checkout. Mitigation: step 1 re-confirms both paths and byte-parity before any edit, so a missing or already-drifted Codex copy is caught up front, not after a one-sided edit.
- **Line-number staleness.** The insertion line numbers above are from this turn's read; implementation must anchor on the section *text* (the jargon line, the end of the "Within that structure" list, the end of the `Rules:` list, the end of the Quality Bar list), not hardcoded line numbers, since earlier insertions shift later ones.

# Simpler Alternative

Apply the same four insertions but skip step 1's pre-edit parity confirmation and step 5's structural regression check — just edit, copy, and run one final diff. I reject this as the primary path: the pre-edit check is what distinguishes "the copies were identical and still are" from "I made them identical by overwriting an unrelated drift," and the issue treats byte-parity as an acceptance criterion. The two extra verification runs cost seconds and are the only evidence the change is exactly the intended delta.

# Checklist

## Execution
- [ ] Pre-edit: confirm both copies exist and are byte-identical via `git --no-pager diff --no-index`.
- [ ] Insert Move 1 bullet in `## Explanation Rules` after the jargon line.
- [ ] Insert Move 2 bullet at the end of the `## Default Output Shape` "Within that structure" list.
- [ ] Insert Move 3 bullet at the end of the `## ASCII Mental Model Standard` `Rules:` list.
- [ ] Insert three Move-verification bullets at the end of the `## Quality Bar` list.
- [ ] Byte-copy the edited `~/.claude/` file to the `~/.codex/` path with `Copy-Item … -Force`.

## Verification
- [ ] Post-edit parity: `git --no-pager diff --no-index` between the two copies returns empty output, exit code `0`.
- [ ] Structural check: only delta versus baseline is the seven added bullets; no section removed, reordered, or added.
- [ ] DRY check: Move 1 bullet does not restate the jargon rule; no Quality Bar bullet copies its descriptive sentence.
- [ ] Optional acceptance: re-run `explain-issue` on `consent-lifecycle-gap` and confirm all three moves are visibly exercised.

## Rebuttal Addendum

Targeting Codex's independent implementation position only (not its rebuttal). The two positions are almost fully aligned: same four-placement patch, same locked homes, same one-direction edit-Claude-then-byte-copy strategy, same `git --no-pager diff --no-index` parity command. There is no architectural fork and nothing for the user to decide. The differences are wording and execution-discipline details, and on the one that matters most I concede against my own draft.

**1. Quality Bar question form — Codex is right; I was wrong.** My independent position phrased the three new `## Quality Bar` bullets as yes/no author checks ("Are the primitives defined…?", "Is there a worked example…?"). Codex phrased them as content questions ("What real-world domain concepts does the reader need…?", "Which concrete example shows the smallest moving thing failing end to end?", "Where does the diagram mark the exact failure point?"). Re-reading the live section settles it: the preamble is "Before finishing, make sure a first-time reader could **answer** all of these:" and every existing item is a reader-answerable content question — "What problem is this issue solving?", "What is the main tradeoff or risk?" (`~/.claude/skills/explain-issue/SKILL.md`, lines 193-202). A yes/no quality gate cannot be "answered" by a first-time reader, so my form would have clashed with the section's own grammar. Codex's content-question form is the correct host fit. The planning synthesis called these a "yes/no reader-check"; that phrasing should yield to the live preamble at synthesis — adopt Codex's content-question wording.

**2. Explicit `## Anchor Capture Format` negative guard — fold Codex's in.** Codex's checklist carries "Confirm `## Anchor Capture Format` was not changed for domain primitives," which turns the planning Move-1-home lock (Move 1 → `## Explanation Rules`, never `## Anchor Capture Format`) into an explicit verification step. My checklist asserted the home but did not check the exclusion. The merged execution checklist should keep Codex's negative guard.

**3. Move 1 wording — Codex's terseness is the better base.** Codex's Move 1 bullet ends with "keep this distinct from framework jargon definitions," baking the DRY guard against the existing jargon rule (`~/.claude/skills/explain-issue/SKILL.md`, line 138) directly into the rule text while staying short. My version's parenthetical examples ("a tracker, a consent record, an order") add teaching value but cost length against the surgical no-bloat constraint. Lean: take Codex's terser bullet as the base; the examples are optional, not load-bearing.

**4. Pre-edit parity check and structural regression check — keep mine on top of Codex's sequence.** Codex's sequence is edit → copy → diff → review-diff and omits a *pre-edit* parity confirmation, resting on the copies being "currently byte-identical" — but that is a prior-turn observation, and parity here is held only by manual lockstep (planning Findings #1 / Doc-Code Tension #2). Without a fresh pre-edit diff, a wholesale copy silently laundering an unrelated drift that crept into one home would still produce an empty post-copy diff, because the copy forces equality. My step 1 (pre-edit parity) and step 5 (structural regression check) are the only steps that prove the net delta is exactly the intended bullets. They cost seconds; synthesis should layer them onto Codex's sequence rather than drop them.

**5. Move 2 output-placement clause — keep a short version.** My Move 2 bullet pins the worked example "inside `What the problem is` or `What this issue does about it`," directly mitigating the highest-rated risk that a "worked example" reads as a new required section against the fixed output order (`~/.claude/skills/explain-issue/SKILL.md`, lines 152-159). Codex's wording omits that clause. It is a few words guarding a real shape-change risk; recommend keeping a trimmed version.

Net: adopt Codex's content-question Quality Bar form and its Anchor-Capture-Format guard and terser Move 1; keep my pre-edit and structural-regression verification steps and a short Move 2 placement clause. No user-facing fork remains for synthesis.

## Addendum Log

- 2026-06-06: Placeholder file created during seed import.
- 2026-06-06: Initial independent implementation position written after reading `implementation/plan.md`, inherited `planning/plan.md`, and the live `~/.claude/skills/explain-issue/SKILL.md` (four insertion points confirmed). Did not read `implementation/codex.md`. Proposed exact rule wording for all seven additions and a one-direction edit-then-byte-copy execution order with pre- and post-edit `git --no-pager diff --no-index` parity checks.
- 2026-06-06: Rebuttal addendum written against Codex's independent implementation position after re-reading the live `## Quality Bar` (lines 191-202). Did not read Codex's rebuttal addendum (still pending). Conceded Codex's content-question Quality Bar form (mine was yes/no, which clashes with the "could answer all of these" preamble), its explicit `## Anchor Capture Format` negative guard, and its terser Move 1 wording; held my pre-edit parity check, structural regression check, and a short Move 2 output-placement clause. No user-facing fork.
