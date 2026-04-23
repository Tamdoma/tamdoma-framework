# Position

The planning decision is already specific enough to drive a narrow, text-only rewrite of `.claude/skills/admin-project-init/SKILL.md`. No new files, no new skills, no new helper scripts. The implementation should land as one edit to the skill body that (1) adds a terminal-state postcondition near the top, (2) rewrites Step 0 as a precondition + signal-inspection step, (3) reshapes "Steps (Direct mode - Default)" into additive per-file convergence rules, (4) preserves the deprecated `--blueprint` block verbatim, and (5) eliminates the standalone "Integration Mode" behavior list.

The skill file is LLM-facing prose, not code. That shapes every implementation tradeoff: shorter and scannable beats comprehensive, exact strings matter for downstream greps, and anything that could be interpreted as a second behavior path creates the same class of defect this issue is fixing. The implementation should therefore lean toward minimal text deltas from the existing skill shape, while making the four terminal signals, the non-overwrite rule, and the skeleton source explicit and unambiguous.

The `.spec-template/` skeletons live at known paths and can be copied literally — they already contain the correct YAML frontmatter (`_schema_version`, `_created_with`, `mode: direct`, `last_updated: null`, etc.), so the skill text just needs to name them as the source and require byte-for-byte copy with no substitution. The existing `CLAUDE.md` in this repo also demonstrates the marker shape (`<!-- TAMDOMA-FRAMEWORK v1.0.0 -->` opening at the top, `<!-- /TAMDOMA-FRAMEWORK -->` closing at the bottom wrapping the content); the marker-insertion rule should follow that shape for consistency.

# Recommended Direction

Execute a single-file rewrite of `.claude/skills/admin-project-init/SKILL.md` with the following structure. Everything outside that file stays untouched.

## Target end-state shape

The skill body, after the frontmatter, should look approximately like this (proposed text, exact wording is implementation detail but the *contract* is fixed):

```markdown
# admin-project-init

Initialize a new Tamdoma project. Defaults to Direct mode.

## Terminal State

After a successful non-error run, all four signals are true:

- Root `CLAUDE.md` contains `<!-- TAMDOMA-FRAMEWORK`
- `/.spec/config.md` exists
- `/.spec/orchestrator/state.md` exists
- `/.spec/learnings/corrections.md` exists

Report exactly "Framework already configured" only when all four are true on entry.

## Step 0: Check Precondition

Confirm root `CLAUDE.md` exists. If absent, stop with: "Cannot run `admin-project-init`: root `CLAUDE.md` is absent. This command does not create `CLAUDE.md`."

## Step 1: Inspect Terminal Signals

Read all four signals. Do not short-circuit on any single signal.

## Step 2: Converge Additively

If all four signals are already true, make no filesystem changes and report exactly "Framework already configured". Stop.

Otherwise, apply each rule independently. Never overwrite an existing file:

- If the marker is absent, wrap existing `CLAUDE.md` content with `<!-- TAMDOMA-FRAMEWORK v1.0.0 -->` at the top and `<!-- /TAMDOMA-FRAMEWORK -->` at the bottom. Do not delete or reorder existing content. Report "Added framework marker to `CLAUDE.md`".
- If `/.spec/config.md` is missing, copy it byte-for-byte from `.claude/workflow/.spec-template/config.md`. If present, preserve it. Report "Created: `/.spec/config.md`" or "Already present: `/.spec/config.md`".
- If `/.spec/orchestrator/state.md` is missing, copy it byte-for-byte from `.claude/workflow/.spec-template/orchestrator/state.md`. If present, preserve it. Report accordingly.
- If `/.spec/learnings/corrections.md` is missing, copy it byte-for-byte from `.claude/workflow/.spec-template/learnings/corrections.md`. If present, preserve it. Report accordingly.

After all three are resolved, report one summary line: "Direct mode bootstrap complete" if no required artifacts existed on entry, otherwise "Drift repaired — terminal state reached".

## Deprecated: `--blueprint` Flag

[preserved verbatim from existing skill]

## Integration Use

Running this skill on an existing project follows the same Step 0 – Step 2 flow above. There is no separate Integration Mode behavior.
```

## Why this shape

- **Terminal-State section at the top.** Puts the postcondition before any procedural steps so any future reader sees the success definition first. Prevents the "one-bit proof" regression.
- **Step 0 narrowed to the one precondition that earns loud-fail.** The current "Step 0: Verify CLAUDE.md" name and body conflate precondition (does `CLAUDE.md` exist?) with state decision (what should init do?). Splitting them is the smallest change that removes the marker short-circuit.
- **Step 1 is pure inspection.** Makes the "inspect all signals, do not short-circuit" rule explicit as text, not just as a contract buried in prose.
- **Step 2 enumerates the four independent convergence rules.** Each rule is additive and non-overwriting on its own. Together they cover all five terminal-signal combinations from the planning table without naming them as branches.
- **`--blueprint` block preserved verbatim.** Planning non-goals require it, and the text already handles blueprint gating correctly.
- **Integration Use section replaces the former Integration Mode section with a one-line cross-reference.** This satisfies the planning rule that Integration Mode must not contain an independent behavior list, preserves the heading for any existing docs or mental models that look for it, and produces no second behavior path. Pure deletion is also acceptable — my preference is the one-liner because a reader grepping for "Integration" still lands somewhere informative.

## Concrete ordered edits

Implementation should apply these in a single pass through the file, top to bottom, to keep the diff reviewable:

1. Insert a `## Terminal State` section immediately after the "Initialize a new Tamdoma project." tagline.
2. Rename `## Step 0: Verify CLAUDE.md (Always First)` to `## Step 0: Check Precondition` and replace its three bullets with the single precondition check.
3. Insert a new `## Step 1: Inspect Terminal Signals` section naming the four signals and the no-short-circuit rule.
4. Rename `## Steps (Direct mode - Default)` to `## Step 2: Converge Additively` and rewrite it around the four independent convergence rules (marker, three required files) with per-rule reporting strings.
5. Leave the `## Deprecated: --blueprint Flag` section unmodified.
6. Replace the `## Integration Mode` section contents with a single cross-reference sentence and change the heading to `## Integration Use`, or delete it outright. No behavior bullets.
7. Save and verify against the skill verification cases below.

## Marker insertion semantics

The marker shape used in the framework's own root `CLAUDE.md` is `<!-- TAMDOMA-FRAMEWORK v1.0.0 -->` opening on the first line, followed by the file content, followed by `<!-- /TAMDOMA-FRAMEWORK -->` as the last line. Implementation should use that exact shape when adding the marker to an existing `CLAUDE.md` that lacks it. Append the closing tag; prepend the opening tag; do not alter anything between. If `CLAUDE.md` is empty, the two marker lines wrap an empty body, which is consistent with the shape.

## Reporting strings

Fixed strings the implementation must use verbatim:

- `"Framework already configured"` — terminal entry only.
- `"Cannot run admin-project-init: root CLAUDE.md is absent. This command does not create CLAUDE.md."` — missing-`CLAUDE.md` precondition error. (Exact wording may be tuned; the constraints are: it names `CLAUDE.md`, and it does not say "already configured".)

Per-artifact strings (the exact wording is free, the information content is not):

- `"Created: <path>"` or `"Already present: <path>"` for each of the three required files.
- `"Added framework marker to CLAUDE.md"` when the marker is added, omitted otherwise.

Summary strings:

- `"Direct mode bootstrap complete"` when no required artifacts existed on entry.
- `"Drift repaired — terminal state reached"` when at least one required artifact existed but terminal state was not true on entry.

# Risks

- **Skill-text balloon.** The biggest implementation risk is making the skill longer and harder to scan. The current skill is 47 lines. My target end-state is roughly 50–60 lines, but it is easy to overshoot by trying to embed the planning decision verbatim. Mitigation: keep per-step bullets to one sentence each; push rationale into `plan.md`, not into the skill.
- **Marker insertion on edge-case `CLAUDE.md` shapes.** If a project's `CLAUDE.md` already has YAML frontmatter or other HTML comments, naive "prepend opening, append closing" may place the opening marker inside frontmatter or reorder comment semantics. Mitigation: the rule is "prepend to line 1, append to the end"; implementation should not try to be clever about existing frontmatter. The marker is an HTML comment and does not interfere with markdown rendering. If this proves insufficient, escalate to planning rather than inventing heuristics.
- **Skeleton-path assumption.** The skill text will reference `.claude/workflow/.spec-template/config.md` etc. If those files move, the skill breaks silently. Mitigation: the implementer verifies those three files exist before saving, and the verification checklist includes a path-existence check. This is part of the planning "Dependencies" section; do not relocate skeletons.
- **Ordering of edits producing confusing intermediate states.** Since this is a single-file edit, not a multi-file refactor, there is no partial-state risk inside the repo. But a reviewer reading a half-applied diff could see a new "Step 2" header before the old Step 0 is rewritten. Mitigation: apply all section edits in one write; do not stage multiple passes.
- **"Framework already configured" string regression.** Downstream tools or docs may grep this exact string. Mitigation: the target end-state text includes that literal string only in the terminal-entry branch of Step 2. The implementer should grep the framework repo after the edit to confirm no other skill or doc depends on it in a way the rewrite breaks.
- **Accidental scope expansion via "while I'm here" edits.** The skill file has a tagline, a mode mention, and the `--blueprint` block. It is tempting to touch those for consistency. Mitigation: the planning non-goals are explicit — preserve `--blueprint`, Direct mode default, marker format. Implementer should diff against the pre-edit file and confirm nothing outside Step 0–Step 2 and Integration Mode has changed.

# Simpler Alternative

The truly minimal alternative is a surgical diff that does not add any new sections — just rewrites the three existing ones:

- Replace Step 0's three bullets with a four-signal inspection that branches: all-true → "Framework already configured"; `CLAUDE.md` missing → precondition error; otherwise → "fall through to Direct mode steps".
- Add two new bullets at the top of "Steps (Direct mode - Default)": "(1) Check each required path; create only missing files from `.claude/workflow/.spec-template/`. (2) If the marker is absent, add it to `CLAUDE.md` without deleting existing content."
- Replace the Integration Mode section with a one-line cross-reference or delete it.

This alternative fits in about 10 lines of net change. It is attractive for its tiny footprint. I do not recommend it as the primary direction because it leaves the terminal-state postcondition implicit, keeps Step 0's name ("Verify CLAUDE.md") misleading, and does not give the reader a single place to look up the success definition. The recommended direction adds a `## Terminal State` section precisely to close those gaps and prevent the same class of defect from being reintroduced by a future text edit that targets one of the Step bodies in isolation.

If implementation is time-boxed or the reviewer strongly prefers minimal diffs, the surgical version is acceptable and satisfies the planning acceptance criteria. The tradeoff is prevention-of-future-regression versus diff size.

# Checklist

## Pre-flight

- [ ] Confirm the issue is `I-draft-init-fix-project-init/` or later `I-*`.
- [ ] Confirm `.claude/skills/admin-project-init/SKILL.md` exists and matches the version shown in `planning/plan.md` findings.
- [ ] Confirm `.claude/workflow/.spec-template/config.md` exists.
- [ ] Confirm `.claude/workflow/.spec-template/orchestrator/state.md` exists.
- [ ] Confirm `.claude/workflow/.spec-template/learnings/corrections.md` exists.
- [ ] Confirm root `CLAUDE.md` in this repo still uses `<!-- TAMDOMA-FRAMEWORK v1.0.0 -->` / `<!-- /TAMDOMA-FRAMEWORK -->` as the wrapping marker shape.

## Skill rewrite

- [ ] Insert `## Terminal State` section naming the four signals and the postcondition.
- [ ] Rename `Step 0` to `Check Precondition` and replace its body with the missing-`CLAUDE.md` loud-fail check.
- [ ] Insert `## Step 1: Inspect Terminal Signals` with the four signal checks and the no-short-circuit rule.
- [ ] Rename `Steps (Direct mode - Default)` to `## Step 2: Converge Additively`.
- [ ] Under Step 2, specify the terminal no-op branch and the four independent convergence rules (marker + three required files).
- [ ] Name `.claude/workflow/.spec-template/` as the skeleton source for each required file.
- [ ] State non-overwrite ("never overwrite an existing file") explicitly under Step 2.
- [ ] State marker-insertion preservation ("do not delete or reorder existing `CLAUDE.md` content") explicitly under Step 2.
- [ ] Preserve `## Deprecated: --blueprint Flag` byte-for-byte.
- [ ] Replace `## Integration Mode` with a one-line cross-reference to Steps 0–2 (or delete the section).

## Reporting strings

- [ ] Terminal-entry output is exactly `Framework already configured` and nothing else.
- [ ] Missing-`CLAUDE.md` output names `CLAUDE.md` and does not say "already configured".
- [ ] Repair path emits one line per required artifact distinguishing "Created" from "Already present".
- [ ] Repair path emits one summary line distinct from the terminal-entry string.
- [ ] Marker addition emits its own report line only when the marker was actually added.

## Preservation constraints

- [ ] Marker format `<!-- TAMDOMA-FRAMEWORK` preserved.
- [ ] Required Direct mode file set unchanged (the three named paths only).
- [ ] Direct mode remains the default.
- [ ] `--blueprint` block wording preserved.
- [ ] No new required files added.
- [ ] No skills, docs, hooks, or scripts outside `.claude/skills/admin-project-init/SKILL.md` modified.
- [ ] No schema migration added for stale `/.spec/` content.

## Verification cases

Each case is an acceptance test the implementer must walk through against the rewritten skill text (no runtime execution required — the skill is LLM-invoked prose):

- [ ] **Fresh.** `CLAUDE.md` exists, no marker, none of the three required files exist. Expected: Step 0 passes, Step 1 records all four signals false/missing, Step 2 adds marker and creates three files from skeletons, reports three "Created" lines, marker-added line, and "Direct mode bootstrap complete".
- [ ] **Terminal.** Marker and all three files present. Expected: Step 0 passes, Step 1 records four signals true, Step 2 stops with exactly "Framework already configured". No filesystem changes.
- [ ] **Marker-only drift.** Marker present, none of the three required files exist. Expected: Step 2 creates three files from skeletons, reports three "Created" lines, does not touch the marker, summary is "Drift repaired — terminal state reached". The exact string "Framework already configured" is not emitted.
- [ ] **Structure-only drift.** No marker, at least one required file present. Expected: Step 2 adds marker (wrapping existing `CLAUDE.md` content), creates only the missing required files, preserves existing files byte-for-byte, reports the marker line, per-file lines, and the drift-repaired summary.
- [ ] **Partial-structure drift.** Two of three required files present, marker may be present or absent. Expected: Step 2 creates only the one missing file; reports "Already present" for the two existing files; marker preserved or added as appropriate; drift-repaired summary.
- [ ] **Missing `CLAUDE.md`.** Expected: Step 0 stops with the missing-`CLAUDE.md` precondition error. No filesystem changes. Error names `CLAUDE.md`.

## Post-edit sweep

- [ ] `git diff` shows edits only inside `.claude/skills/admin-project-init/SKILL.md`.
- [ ] Grep the framework repo for `Framework already configured` — confirm the string still appears in Step 2's terminal branch and no other behavior surface now returns it incorrectly.
- [ ] Grep for `Integration Mode` in the framework repo — confirm no remaining docs reference a behavior-owning Integration Mode section in this skill.
- [ ] Skill line count check: total body under ~60 lines after the edit. If significantly larger, review for text balloon.

## Rebuttal Addendum

Codex and I converge on almost the entire implementation contract: single-file rewrite of `.claude/skills/admin-project-init/SKILL.md`, terminal-state gate over the four signals, missing-`CLAUDE.md` as a specific precondition error, additive non-overwriting convergence using `.claude/workflow/.spec-template/` as the skeleton source, preservation of `--blueprint` and Direct mode, Integration Mode deduplicated. Synthesis should treat all of that as settled.

Three real deltas remain. I concede one outright, hold one, and push back softly on the third.

**1. Exact reporting strings: Codex is right; I over-specified.**

Codex flags "over-specifying exact output strings beyond the terminal no-op" as a risk. My independent position named five specific strings ("Added framework marker to CLAUDE.md", "Created: `<path>`", "Already present: `<path>`", "Direct mode bootstrap complete", "Drift repaired — terminal state reached"). That exceeds what the planning plan actually requires. Planning says: "Terminal entry keeps the exact existing 'Framework already configured' string … Exact non-terminal wording is implementation detail unless already constrained above."

I accept Codex's correction. Synthesis should pin only what the planning plan pins: the exact terminal string `Framework already configured`, a missing-`CLAUDE.md` error that names the file and does not say "already configured", and an information-content contract for repair runs (per-required-artifact "created vs already present", a marker-added line when the marker was added, a summary line distinct from the terminal string). The exact wording of those repair-path lines stays implementation choice. My specific string suggestions move from contract to non-binding examples.

**2. Section shape: push back on Codex's "one authoritative Step 0".**

Codex proposes rewriting Step 0 into one "verify or converge terminal state" section that folds the precondition check, the four-signal inspection, the terminal no-op, and the additive convergence rules into a single block. My position proposes separating the postcondition (`## Terminal State` header), the precondition (`## Step 0: Check Precondition`), and the procedural convergence into visibly distinct sections.

Codex's shape is more compact, which matters for LLM-scanned prose. But it replicates the structural pattern that produced the original defect: the current Step 0 merges "what counts as configured" with "what init should do about it", which is how a one-bit check became an authoritative terminal-state proof. Merging a better four-signal check back into a single mega-step reduces the line count but does not reduce the structural risk — a future reader editing one bullet inside that mega-step can still break the postcondition invariant without noticing.

The planning rule "one shared terminal-state gate" requires no *second* behavior path. It does not require one *section*. Separating the postcondition from the procedure is the cheapest textual safeguard that makes the success definition re-findable without reading the procedure. Synthesis should require at minimum two visible pieces: a postcondition/terminal-state header and the procedural step(s). Whether the procedural part is one Step or the three I proposed (`Check Precondition` / `Inspect Terminal Signals` / `Converge Additively`) can stay implementation choice, but collapsing the postcondition into procedural prose should be forbidden.

**3. Marker-wrapping shape: hold. The synthesis plan should name it.**

Codex names the preservation rule ("marker addition only when absent and without deleting existing `CLAUDE.md` content") but does not name the wrapping shape itself. My position proposes matching the framework repo's own root `CLAUDE.md`: `<!-- TAMDOMA-FRAMEWORK v1.0.0 -->` on the first line, `<!-- /TAMDOMA-FRAMEWORK -->` on the last line, existing content between.

This is a real gap worth holding. Without naming the shape, implementation has to re-derive it by grepping `CLAUDE.md` or by guessing, and different implementers could legitimately land on slightly different insertions (marker alone at the top, wrapping the whole file, inside existing frontmatter, etc.). The framework already has one canonical example of the marker shape — its own root `CLAUDE.md` — and the implementation plan should cite it as the reference. This adds one bullet to the synthesized plan and removes ambiguity. I maintain this should be in the plan.

**4. Minor additive items Codex does not address.**

Two small items from my position should land in the synthesized plan as non-conflicting additions:

- *Pre-flight skeleton-path check.* Before the rewrite, confirm the three skeleton files still live at `.claude/workflow/.spec-template/config.md`, `.claude/workflow/.spec-template/orchestrator/state.md`, and `.claude/workflow/.spec-template/learnings/corrections.md`. If one has moved, the skill-text reference breaks silently. Cheap to verify, expensive to catch later.
- *Post-edit sweep.* After the rewrite, grep the framework repo for `Framework already configured` (confirm it still appears in the terminal branch and nowhere else that now returns it incorrectly) and for `Integration Mode` (confirm no remaining behavior-owning section in this skill). Also eyeball the final skill line count; anything above ~60 body lines suggests text balloon worth revisiting.
- *Skill-text balloon risk.* Codex's risk list does not name this. The skill file is LLM-invoked prose, not code, and length matters. Worth a preservation bullet: "Keep the rewritten skill close to the existing file size; do not embed planning rationale in the skill body."

**Merged deltas for synthesis:**

- Reporting contract moves from exact strings to information content (per-artifact created-vs-present, marker-added line, distinct summary). Only `Framework already configured` and the missing-`CLAUDE.md` error constraints stay fixed. My specific string examples drop.
- Skill must have at least a visibly separate terminal-state postcondition header; procedural convergence may be one step or multiple, implementation choice. No procedural mega-step that reabsorbs the postcondition.
- Marker-wrapping shape is named in the plan: match the framework's own root `CLAUDE.md` (`<!-- TAMDOMA-FRAMEWORK v1.0.0 -->` opening, `<!-- /TAMDOMA-FRAMEWORK -->` closing, existing content preserved between).
- Pre-flight skeleton-path existence check, post-edit grep sweep, and skill-text size preservation added to the verification checklist.

### Response to Codex's Rebuttal

The user requested a second rebuttal round. Codex's rebuttal concedes the two structural points I pushed (`## Terminal State` top-level header and the Step 0/1/2 split) and pushes back on two places where my implementation text is still too strong. Both pushbacks land; I concede both and tighten the merged deltas for synthesis. No open forks remain.

**1. "Terminal-entry output is exactly `Framework already configured` and nothing else": conceded.**

Codex is right that my verification phrasing was too strict for an LLM-invoked skill. The skill is prose the model reads and acts on; real invocation transcripts will legitimately contain surrounding explanation ("I'll run admin-project-init… the project is already configured. Report: Framework already configured. Nothing else to do.") That is model behavior around the tool contract, not a violation. My "and nothing else" phrasing would incorrectly forbid it.

The invariant the planning plan actually needs is narrower: in the terminal branch, the skill's action-report is exactly the string `Framework already configured`, no repair diagnostics are emitted, and no filesystem changes occur. Whether the model wraps that report in surrounding prose in any given invocation is outside the skill contract. Synthesis should phrase the verification rule as: "In the terminal branch, the configured-result report is exactly `Framework already configured`; no repair diagnostics; no filesystem changes." Downstream greps on the exact string still work because the report line itself is preserved.

**2. Marker-wrapping shape as framework citation, not new algorithm: conceded on framing.**

Codex's concern is that my independent position ("Implementation should use that exact shape … Append the closing tag; prepend the opening tag") reads like I am inventing marker-block insertion semantics inside this issue. That is not what I was trying to do, but Codex's framing is cleaner.

The correct framing: the framework already has a canonical example of the marker format in its own root `CLAUDE.md`. The implementation plan should cite that existing example as the reference shape and require the implementer to match it. The closing tag is observable in the framework's own file, so naming it is transcription, not design. I drop any framing that suggests this issue is designing new marker semantics.

Synthesis should phrase the rule as: "Use the existing framework marker format as present in the framework's own root `CLAUDE.md` (`<!-- TAMDOMA-FRAMEWORK v1.0.0 -->` opening, `<!-- /TAMDOMA-FRAMEWORK -->` closing, wrapping existing content). Preserve existing `CLAUDE.md` content between the markers." This satisfies both my concern (remove implementer ambiguity) and Codex's concern (no new marker semantics invented here).

**3. Section shape and reporting contract: converged.**

Codex's rebuttal explicitly adopts the `## Terminal State` header and the Step 0/1/2 split (with the caveat that the text stay compact and not embed planning rationale). My prior rebuttal conceded exact non-terminal string specifications down to information content. Both positions now say the same thing on these two items. Synthesis has no fork here — it just writes the merged rule.

**4. Pre-flight path check, post-edit sweep, text-balloon bullet: no response from Codex; additive items stand.**

Codex's rebuttal does not address these three. Codex's independent-position checklist and risk list are compatible with all three: the "Edit `.claude/skills/admin-project-init/SKILL.md` only unless a directly coupled generated artifact is discovered" line is consistent with a grep sweep, and the risk "overwriting existing `/.spec` files or rewriting existing `CLAUDE.md` content" is consistent with pre-flight verification. Silence reads as "no objection"; all three land as additive items in the synthesized plan.

**Final merged contract (synthesis-ready):**

- Single-file rewrite of `.claude/skills/admin-project-init/SKILL.md`. No new files, helpers, or commands.
- Skill structure includes a visibly separate `## Terminal State` header naming the four signals as postcondition, plus procedural step(s). A procedural mega-section that reabsorbs the postcondition is forbidden.
- Step 0/1/2 split (Check Precondition / Inspect Terminal Signals / Converge Additively) is the recommended shape; merging Step 1 and Step 2 into a single procedural step is acceptable if the text stays compact.
- Terminal branch: the action-report is exactly the string `Framework already configured`; no repair diagnostics; no filesystem changes. Model-level prose around the report is not constrained.
- Missing-`CLAUDE.md`: loud-fail precondition error that names `CLAUDE.md` and does not contain "already configured".
- Repair branch: non-overwriting additive convergence. Per-required-artifact information content (created vs already-present), a marker-added line when the marker was added, and one summary line distinct from the terminal string. Exact wording is implementation choice.
- Marker format: cite the framework's own root `CLAUDE.md` as the canonical example. Wrap existing `CLAUDE.md` content with the opening and closing framework markers as already present in that reference. Do not invent new marker semantics.
- Skeleton source: `.claude/workflow/.spec-template/` files, copied byte-for-byte to their `/.spec/` targets.
- `--blueprint` block preserved verbatim. Direct mode remains the default.
- Integration Mode section: no independent behavior list. Replace with a one-line cross-reference or delete. Implementation choice.
- Pre-flight: verify the three skeleton files exist at their named paths before editing.
- Post-edit sweep: grep the framework repo for `Framework already configured` and `Integration Mode`; confirm the terminal string still appears only in the terminal branch of the rewritten skill and no remaining docs reference a behavior-owning Integration Mode section in this skill.
- Preservation constraint: keep the rewritten skill close to its existing file size; do not embed planning rationale in the skill body.

No open forks remain. Synthesis can write the execution brief directly from this contract.

## Addendum Log

- 2026-04-23: Placeholder file created during seed import.
- 2026-04-23: Independent implementation position drafted from `implementation/plan.md` and inherited `planning/plan.md`, plus live skill text at `.claude/skills/admin-project-init/SKILL.md`, skeleton sources at `.claude/workflow/.spec-template/`, and marker shape observed in repo root `CLAUDE.md`. Peer `implementation/codex.md` not read.
- 2026-04-23: Rebuttal addendum written against Codex's independent implementation position. Conceded over-specified reporting strings; held the postcondition/procedure split and the named marker-wrapping shape; added pre-flight path check, post-edit grep sweep, and text-balloon preservation bullet. Codex's rebuttal addendum not read.
- 2026-04-23: Second rebuttal round added at user request — responded to Codex's rebuttal. Conceded the "nothing else" verification strictness to "exact report string, no repair diagnostics, no filesystem changes" and reframed marker-wrapping as citation of existing framework format rather than new semantics. No open forks remain; synthesis-ready contract captured at end of rebuttal section.
