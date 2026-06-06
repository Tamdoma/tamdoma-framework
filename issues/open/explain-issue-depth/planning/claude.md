# Position

The seed correctly diagnoses an under-specification, not a drift, and the fix it proposes is the right shape: three small additive rules placed inside sections that already exist in `explain-issue/SKILL.md`. I have read the live skill body (`~/.claude/skills/explain-issue/SKILL.md`, 217 lines) and confirmed the Codex copy is byte-identical, so the planning question is not *whether* to add the rules but *where exactly* and *how to enforce them*.

My core position: stating a rule once in a prose section (`## Explanation Rules`, `## Default Output Shape`, `## ASCII Mental Model Standard`) is necessary but not sufficient to make a move *mandatory*. The skill already has an enforcement gate — `## Quality Bar` (lines 191-204), a "before finishing, make sure a first-time reader could answer all of these" checklist. That checklist is the mechanism the contract uses to convert intent into a guaranteed output. The three moves the operator wants guaranteed should therefore land in **two places each**: the descriptive section that introduces the rule, and a matching verification bullet in `## Quality Bar` so the agent is forced to self-check it at the finish gate. A rule that lives only in prose is exactly the "improvisation" failure mode the seed is trying to close — the existing structure already proves this, because all the *shape* rules are guaranteed (they appear in Quality Bar) while the *teaching-act* rules are not.

This matches how the host contract already works rather than inventing a parallel enforcement path, which satisfies the framework's "extend in place, do not duplicate" constraint (`issues/open/explain-issue-depth.md`, Constraints And Exclusions).

# Recommended Direction

Place each move in its natural descriptive section **and** mirror it as one verification bullet in `## Quality Bar`. Concrete placement table:

| Move | Descriptive section (rule) | Enforcement (Quality Bar bullet) |
|---|---|---|
| 1. Domain-primitive grounding | `## Explanation Rules` — add one bullet after the existing "Define jargon the first time it appears" line (line 138), requiring the explanation to define the real-world, non-framework primitives the issue depends on, from zero, before using them (define the domain, then the system, then the bug). | "Are the non-framework, real-world primitives the issue touches defined from zero before they are used?" |
| 2. Required worked example | `## Default Output Shape` — add a bullet under the "Within that structure" list (lines 161-167) requiring at least one concrete end-to-end worked example tracing the smallest moving thing and naming the exact failing step, placed where it best supports `What the problem is` / `What this issue does about it`. | "Is there at least one concrete end-to-end worked example that names the exact step where it fails?" |
| 3. Inline failure annotation | `## ASCII Mental Model Standard` — add a rule after the labeling rules (lines 179-189) requiring the runtime/"before" diagram to annotate the exact failure points inline (e.g. break markers tying each failure to the problem list). | "Does the runtime/'before' diagram mark the exact failure points inline, not just the clean flow?" |

Rationale for the doubling:
- **Intent lens** (`issues/open/explain-issue-depth.md`, Violated Framework Intent): the Core Intent promises zero-background understanding; only the Quality Bar gate actually enforces "a first-time reader could answer all of these." Adding the moves to the gate is what makes them part of the guaranteed payload, not just the described container.
- **DRY lens:** I deliberately keep Move 1's wording distinct from the existing jargon rule — jargon = framework/technical terms first use; domain primitives = real-world concepts the issue is built on, from zero. The seed forbids restating existing guidance (`issues/open/explain-issue-depth.md`, Constraints And Exclusions), and these are genuinely different acts.

Byte-parity strategy: **edit the Claude copy, then byte-copy the whole file to the Codex path** (`cp ~/.claude/skills/explain-issue/SKILL.md ~/.codex/skills/explain-issue/SKILL.md`), then verify with `diff` expecting empty output. Copying the whole file is lower drift risk than re-typing the same diff twice, which is the failure mode the seed's "no automated parity guard" note warns about (`issues/open/explain-issue-depth.md`, Broken Systemic Contract, secondary observation).

# Risks

- **Quality Bar inflation (Scale lens).** Adding three bullets to an eight-item checklist is fine, but if a future editor keeps appending, the gate bloats. Mitigation: keep each bullet to one line and phrase it as a yes/no reader-can-answer check, matching the existing bullets' form.
- **Move 2 placement ambiguity (QA lens).** "Place it where it best supports `What the problem is` / `What this issue does about it`" is deliberately not a fixed slot, because not every issue's failing step lives in the same section. Risk: an agent reads this as optional. Mitigation: phrase the `## Default Output Shape` addition as a hard requirement ("must include at least one…") with flexible *placement*, not flexible *existence*.
- **Wording drift into output-shape change (Systems lens).** The seed forbids changing section order or output shape (`issues/open/explain-issue-depth.md`, Out of scope). A worked-example rule could be misread as a new required section. Mitigation: word it as a content requirement inside the existing `What the problem is` / `What this issue does about it` sections, never as a new heading.
- **Two-home divergence at edit time (Security/integrity lens).** If implementation edits the files in two passes, they can drift silently with no guard. Mitigation: the copy-then-diff strategy above; make the empty-`diff` check a blocking acceptance item.
- **Codex path assumption.** I confirmed `~/.codex/skills/explain-issue/SKILL.md` exists and is byte-identical this turn; implementation must re-confirm both paths exist before editing, since the second home is outside the project checkout.

# Simpler Alternative

Minimal version: add the three rules **only** to their descriptive sections and skip the `## Quality Bar` mirror. This is fewer lines and still technically satisfies the seed's acceptance criteria (each says the SKILL.md "requires" the move). I rejected it as my primary recommendation because the whole premise of the issue is that *describing* a move does not *guarantee* it — the endorsed run improvised these moves precisely because they were only described, not gated. The Quality Bar is the one place in the contract that converts description into a checked guarantee, so omitting it re-creates the exact gap. If the operator wants the absolute smallest diff, the descriptive-only version is a legitimate fallback, but I would flag it as under-enforcing the stated intent.

# Checklist

- [ ] Add Move 1 bullet to `## Explanation Rules` after line 138, distinct from the jargon rule.
- [ ] Add Move 2 bullet to `## Default Output Shape` "Within that structure" list, as a hard content requirement with flexible placement.
- [ ] Add Move 3 rule to `## ASCII Mental Model Standard` after the labeling rules.
- [ ] Add three matching one-line verification bullets to `## Quality Bar`.
- [ ] Confirm no addition restates the existing jargon rule or any existing Quality Bar item.
- [ ] Confirm no section removed, reordered, and no new top-level section added.
- [ ] Edit `~/.claude/` copy; byte-copy whole file to `~/.codex/` copy.
- [ ] Run `diff ~/.claude/skills/explain-issue/SKILL.md ~/.codex/skills/explain-issue/SKILL.md`; require empty output.
- [ ] Optional acceptance: re-run `explain-issue` on `consent-lifecycle-gap` and confirm all three moves appear.

## Rebuttal Addendum

Rebuttal against Codex's independent planning position (`planning/codex.md`). The two positions converge on the core decision, so this addendum concedes where Codex is stronger and presses the one real fork rather than manufacturing disagreement.

**Where we agree (and it is the load-bearing part).** Codex independently reached the same placement map I did — Move 1 → `## Explanation Rules`, Move 2 → `## Default Output Shape`, Move 3 → `## ASCII Mental Model Standard`, plus a compact `## Quality Bar` enforcement cluster for all three. Two consultants landing on the four-section additive shape without reading each other is strong evidence it is the right surgical fit and that the `## Quality Bar` doubling is not over-engineering. I withdraw any implication that the doubling is contested; it is now a shared recommendation the synthesis should lock.

**Concession 1 — Codex's parity command is better for this host.** My checklist used a bare `diff ~/.claude/... ~/.codex/...` (`planning/claude.md`, Checklist). On this win32/PowerShell control root, POSIX `diff` is not reliably on `PATH`, whereas Codex's `git --no-pager diff --no-index -- <claude> <codex>` (`planning/codex.md`, Recommended Direction) is available wherever the repo is, gives a clean exit-code-`0` parity signal, and matches the global terminal rule of using `git --no-pager diff`. I concede this and recommend synthesis adopt the `git --no-pager diff --no-index` form as the canonical verification command. This does not change my edit-one-then-byte-copy strategy, which Codex shares.

**Concession 2 — Codex's explicit `## Anchor Capture Format` exclusion should be recorded as a decision.** The phase brief's Decision Framing leaves `## Anchor Capture Format` open as a candidate home for Move 1 (`planning/plan.md`, Decision Framing). I left that fork closed only implicitly; Codex closed it explicitly and correctly — that section governs pulling *framework* term definitions from configured grounding docs, while Move 1 is about *non-framework, real-world* primitives, so mixing them would blur two different definition acts (`planning/codex.md`, Position). Synthesis should adopt Codex's explicit "Move 1 goes to `## Explanation Rules`, not `## Anchor Capture Format`" as a recorded planning decision so implementation cannot reopen it.

**The one real fork — should Move 3 be conditional or unconditional?** My wording made inline failure annotation unconditional ("the runtime/'before' diagram must mark the failure points inline"). Codex scopes it conditionally — annotate inline "when the issue is about a broken flow, ownership split, document flow, or process shape" (`planning/codex.md`, Recommended Direction). Checking the live surface, Codex is right and I am wrong: `## ASCII Mental Model Standard` already gates the diagram's *existence* — "When the issue is about runtime flow, documentation flow, ownership, or a process change, include a compact ASCII sketch" (`~/.claude/skills/explain-issue/SKILL.md`, line 177). An unconditional annotation rule would demand failure markers on a diagram the contract does not require to exist, which is incoherent for issues that warrant no sketch. I concede the conditional framing.

My one refinement on top of Codex's concession: do not re-enumerate the trigger list ("broken flow, ownership split, document flow, process shape"), because that duplicates the existing line-177 trigger and risks the two lists drifting out of sync — exactly the duplication the seed forbids (`issues/open/explain-issue-depth.md`, Constraints And Exclusions). Instead scope the new rule to the diagram's presence: "when a before/runtime diagram is included, it must mark the exact failure points inline." That captures Codex's correct conditionality while staying DRY against the section's own existing gate.

**Net:** no blocking disagreement remains. Synthesis can lock the shared four-section additive map, adopt the `git --no-pager diff --no-index` parity command, record the `## Anchor Capture Format` exclusion as a decision, and word Move 3 as diagram-presence-conditional (not unconditional, not a re-listed trigger).

### Second-Round Addendum

This second round answers Codex's first-round `## Rebuttal Addendum` (`planning/codex.md`, lines 71-79) only. I deliberately do not answer Codex's own second-round addendum (`planning/codex.md`, lines 81-87); answering a rebuttal-of-my-rebuttal-of-its-rebuttal would open an unbounded loop, and the operator asked for exactly one deeper round. With both sides' second-round addendums on disk, the debate is symmetric and closed.

Codex's first-round rebuttal makes one substantive adjustment to my position: read "two places each" as an *enforcement pattern*, not as permission to create duplicate phrasing or new output structure (`planning/codex.md`, Rebuttal Addendum). I accept it in full, and it sharpens my own DRY lens rather than opposing it. The live surface backs Codex here: the existing `## Quality Bar` items are yes/no reader-answerable questions ("What problem is this issue solving?", "What is the main tradeoff or risk?") (`~/.claude/skills/explain-issue/SKILL.md`, lines 195-202), while `## Explanation Rules` bullets state obligations in imperative prose ("Define jargon the first time it appears.") (`~/.claude/skills/explain-issue/SKILL.md`, lines 136-148). So the section already separates *rule* from *finish-gate check*.

The concrete consequence for synthesis and implementation: the descriptive bullet states the obligation in its home section, and the matching `## Quality Bar` bullet is a distinct one-line reader-check phrased as a question — never a copy of the descriptive sentence. That is what keeps "two places each" from becoming duplicated text or a new structural element: the two homes differ in form (imperative rule vs. yes/no check) and in function (instruct vs. verify), exactly as the live section already does. No new heading, no longer template, no second worked-example section.

This does not reopen any earlier decision. The four-section additive map, the `git --no-pager diff --no-index` parity command, the `## Anchor Capture Format` exclusion, and the presence-scoped Move 3 wording all stand. The only thing this round adds is an explicit anti-duplication constraint on the `## Quality Bar` doubling, which synthesis should carry forward as an implementation guardrail. No fork remains; synthesis is unblocked.

## Addendum Log

- 2026-06-06: Initial independent planning position written from `planning/plan.md` and the live `SKILL.md` (217 lines, both copies byte-identical). Did not read `planning/codex.md`.
- 2026-06-06: Rebuttal addendum written against Codex's independent position in `planning/codex.md`. Conceded Codex's `git --no-pager diff --no-index` parity command and explicit `## Anchor Capture Format` exclusion; conceded the Move 3 conditional framing (grounded in live `SKILL.md` line 177) with a DRY refinement to scope it to diagram presence rather than re-listing the trigger. Did not read Codex's rebuttal addendum (still pending).
- 2026-06-06: Second-round rebuttal-of-rebuttal addendum written after the operator explicitly requested a deeper debate. Answered Codex's first-round rebuttal addendum only; accepted its "enforcement pattern, not duplicate phrasing" adjustment and grounded the rule-vs-check distinction against live `SKILL.md` lines 136-148 and 195-202. Did not answer Codex's own second-round addendum, to avoid an unbounded loop. No fork remains.
