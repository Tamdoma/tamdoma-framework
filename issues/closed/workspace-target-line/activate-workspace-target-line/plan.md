# Plan: activate-workspace-target-line

Date: 2026-11-29. Seat: A, plan.synthesis.

## Scope read

Brief done-criterion (one criterion, two halves):

1. In `admin-activate-workspace/SKILL.md` the argument appears on the labelled line `Target: $ARGUMENTS` in `## Input`, and no Process step contains `$ARGUMENTS`.

Design bindings honored: 1a (edit only `admin-activate-workspace`; other positional skills excluded), 2a (no structural test — a wording test is never written; the failure is a model reading, proven only by a live run, which the handoff review cut to Off-route), 3a (the literal text contract is the locked criterion; the reviewing seat reads the diff against it). The design preserves a real open limitation: this leaf does not claim the #927 misreading is proven gone — the live fork-run proof exists nowhere and is out of scope.

Brief/design alignment: no conflict. The design's acceptance of the brief's literal wording stands, including "no Process step contains `$ARGUMENTS`".

## Decisions

- D1: the labelled line is the bare line `Target: $ARGUMENTS` on its own line, placed as the first content line of `## Input`, before the existing bullets. The brief words "its own labelled line" carry the bullet-form input-convention signposts (the argument stands alone apart from the input-kind prose, readable as a key-value line for any value including empty — the design's reason for 1a/2a/3a); a bullet prefix would re-embed the value in list prose. Exact placement within `## Input` is immaterial to the criterion; first position matches how a fork reads the section top-down.
- D2: Process step 1 names "the target" instead of `$ARGUMENTS`: `Validate the target and resolve it through /.claude/hooks/infrastructure/blueprint-resolution.ts, or locate the package manifest directly when the input is already a workspace/package name.` — the minimum edit that removes every `$ARGUMENTS` occurrence from `## Process` while keeping the step's instruction intact. Steps 2-7 contain no `$ARGUMENTS` (verified live), so step 1 is the only edit. No other section changes: `$ARGUMENTS` outside `## Process` is not prohibited by the criterion, and the design's "reducing the lines" signpost rules out gratuitous edits elsewhere.
- D3: proof is a mechanical awk command over the two section slices (below), not a committed test file — design decision 2a excludes the wording test, and the criterion is a verbatim text contract on one file, so the proof command is the leaf's own evidence for review, rerun on demand. The command asserts both halves in one run: a line containing `Target: $ARGUMENTS` inside the `## Input` slice, and zero occurrences of `$ARGUMENTS` inside the `## Process` slice.
- D4: no consumer doc edits. Checked live: `docs/`, `.claude/guides/creating-skills.md` (mandates only that an Input section exists), `.claude/workflow/orchestrator.md`, `orchestrator/blueprint-call.md` (invokes `/admin-activate-workspace <package>/<blueprint>`) and `orchestrator/startup.md` (`/admin-activate-workspace <name>`) reference the skill by name and invocation form only — both invocation forms stay valid because the skill's input contract is unchanged (the design states this). No other doc or agent file embeds the skill's body text.

## Interface needs

- No new package, no new env input, no new proof machinery: awk exists at `AKROGON_BASE` and the proof command is one direct invocation of a standard tool on the product file.
- `akrogon status activate-workspace-target-line` shows no `Missing:` lines and `env_names` is empty; nothing paid, no operator blocker, no credential the design names.
- No model-choice reading applies: the criterion is a verbatim text contract with one right answer, not a count, share or similarity over model output.

## Read-first list

- `.claude/skills/admin-activate-workspace/SKILL.md` — the only edited surface; `## Input` and `## Process` step 1.
- `issues/chart/framework-small-fixes/CHART.md` — the Off-route record of the cut live fork-run proof (context only; no proof obligation).
- `docs/reference-index.md` — grounding index (no additional relevant area for this leaf; skills AREA covers SKILL.md conventions).
- `.claude/guides/creating-skills.md` — skill section contract; confirms no doc mandate governs how `$ARGUMENTS` is surfaced, so no guide edit.
- `.claude/workflow/orchestrator/blueprint-call.md` and `.claude/workflow/orchestrator/startup.md` — the two invocation-form references the design says stay valid.
- `learnings/LESSONS.md` — no lesson governs skill-argument wording; nothing applied beyond standard leaf hygiene.
- Tamdoma/tamdoma-framework#927 — the original failure report (bare `website` read as "no target").

## Waves and units

One implementation unit: U1 `target-line` owns `.claude/skills/admin-activate-workspace/SKILL.md` (D1+D2). No test files are written (D3/2a), no other paths touched, no shared test resource. Every wave holds exactly one unit, so the run is serial-solo: implement-issue's rule has A implement the plan itself with no workers.

Affected docs: none beyond the owned SKILL.md itself — the skill file is the product surface, and no other agent or human doc references its Process text (D4, checked live).

This is not a slow-run leaf: the edit is two lines in one file, no live or paid stage exists, so no restart boundaries are needed. No paid-test budget applies: nothing in this leaf launches a model or outside call.

## Criterion proofs

### Criterion 1 — target line in Input, no `$ARGUMENTS` in Process

- Mechanical behavior proven at the real boundary: the rendered body of `.claude/skills/admin-activate-workspace/SKILL.md` — the exact text a forked session substitutes and reads. State before: the unfixed body (line missing in `## Input`, `$ARGUMENTS` present in Process step 1). State after: the fixed body. Product failure it catches: Tamdoma/tamdoma-framework#927 — the bare workspace name appearing only inside a substituted Process sentence, read as a word of the instruction, so the fork reports "no target"; the proof fails if the labelled line is missing from `## Input` or if any `$ARGUMENTS` survives in `## Process`.
- Command (one direct invocation of awk on the product file, exists at `AKROGON_BASE`):

  `awk '/^## Input/{ininput=1; inprocess=0; next} /^## Process/{inprocess=1; ininput=0; next} /^## /{ininput=0; inprocess=0} ininput && index($0, "Target: $ARGUMENTS") {target=1} inprocess && index($0, "$ARGUMENTS") {inproc=1} END {printf "target-line=%s process-arguments=%s\n", target ? "present" : "missing", inproc ? "present" : "absent"; exit (target && !inproc) ? 0 : 1}' .claude/skills/admin-activate-workspace/SKILL.md`

  run through `akrogon run-check --name criterion1-target-line -- <the awk invocation>`.
- Size: seconds. Rerun trigger: any edit to `admin-activate-workspace/SKILL.md` — no model or outside stage is involved, so no recording/replay trigger applies.
- No committed test file exists for this criterion (design 2a: no wording test). Accordingly there is no test commit; the implement diff is the only commit and is judged by review against the locked text contract.
- Green-shape validation at planning: the command exited 0 on a simulated fixed copy (line added, step 1 reworded as D2) and exited 1 on degenerate inputs (empty file, file with no matching sections), confirming it is not vacuously green.

### Red evidence at planning (natural red on the unfixed base state)

`check plan-red-criterion1: 1` — `implementation/check-plan-red-criterion1-1795912381398-3528803.log`, exit 1, output `target-line=missing process-arguments=present`: both halves of the criterion violated on the base file. This base state is itself the violation shape — `$ARGUMENTS` embedded in a Process step is exactly the defect #927 reports — so it doubles as the condition-violation red for D2, and no temporary edit was needed or made. The missing-line half (D1) is red in the same run.

### Decision-condition check (per plan rule)

- D1 placement against the criterion's `## Input` condition: the awk slices sections by `^## ` headings, so a line placed outside `## Input` (e.g. in Purpose or frontmatter) does not satisfy the proof — reachable violation, covered by the proof command's section scoping; red shape: placing the line in `## Purpose` exits 1 with `target-line=missing`. No separate case needed: the proof command itself is the case, and its negative arm was shown green-shape-invalid on degenerate input at planning.
- D2 rewording against the criterion's no-`$ARGUMENTS` condition: the proof scans the whole `## Process` slice, not step 1 alone, so a violation in any step (reachable only by edit) fails the run. Red shape is the base state itself (step 1 violation), recorded above.
- No decision involves freshness, retry, refusal windows, cross-invocation state, loops or batches: the artifact is static markdown. No count-over-passing-cases evidence is used.
- The criterion states no condition about the rest of the file (Purpose, Output, Acceptance Criteria), and the design forbids edits beyond the owned surfaces, so no further cases.

## Open limitation (preserved, per design)

The live fork-run proof that a nested fork no longer misreads the argument was cut at the handoff review and recorded Off-route in `issues/chart/framework-small-fixes/CHART.md`. This leaf delivers the text contract only; it does not claim the model-reading failure is proven gone. The reviewing seat reads the diff against the locked criterion.

## Notes for review

- Design/brief alignment: none in conflict.
- `checks.cheap` (`bun run framework:verify:cheap`) is the standard implement-end gate per `issues/config.yaml`; the brief names no whole-run requirement and this plan adds none.
