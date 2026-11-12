# Design: mini-blueprint-entry

## Binding decisions, verbatim

Source: chart dispatch-contract (issues/chart/dispatch-contract/). The fork was answered by slot A under full autopilot, and its `## Taken` says so. Operator words are marked as the operator's. Slot tags inside a copied text name the slots that hold that point.

**forks/signposts.md (original in issues/chart/form-delivery/forks/signposts.md), A's picks under autopilot 2026-11-12 and the operator's words that bind this leaf:**

- Operator, 2026-11-12, verbatim: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- 1a. Remove a whole class of failures first, ranked by harm: silent production loss (forms, billable records), then failures that stop a run late, then run time, then tokens. Tie-break one: a fix other fixes depend on goes first. Tie-break two, the operator's 2026-11-12 words: of two fixes, the one that leaves fewer parts wins.
- 3a. Replace a fragile or duplicated part with one simpler part that does the same job. A doc, test or check that encodes the defect is changed with the fix, not kept as a proof. Removing an entry an operator types goes to the needs sheet first. Guards that existed only for a removed part go with it, and the leaf names what still catches the failure.
- 4a. Fix the producer so the bad output cannot be made. Every change to what blocks stays the operator's decision (2026-10-16, issues/chart/agent-latitude/forks/check-retirement.md Taken 2a) and goes to the needs sheet.
- 5a. A real reply or real platform behavior, recorded once and kept as a fixture; documented shapes alone never count. Every paid or model-judged proof names its run limit. N1 (paid budget) is pending, so this leaf makes no paid call and launches no model.
- 7a. For an internal fact, one named record wins and every other place derives from it.
- N4 item "typed entry stops refusing user-invocable skills (#585)" is not consumed: the refusal stays (forks/signposts.md Needs, A's note 2026-11-12). This leaf changes nothing that blocks.

**forks/typed-entry.md, `## Taken`, copied whole:**

A's pick, 2026-11-12, under full autopilot (round printed in A's terminal; not operator words): a.

- New inline positional skill `admin-mini-blueprint` (`user-invocable: true`, `argument-kind: positional`, no `context: fork`, `effort`, `output-type` or `lane`). It tells the main agent to draft the admin-design-mini-blueprint handoff through the existing drafting steps (`invoke-contract.md`, `handoff-drafting.md`) with `inputs.operator_prompt` set to the typed text as literal data, taking `outputs.log_path` from the planner log location `mini-blueprint-plan.md` already names (a pointer, no path rule of its own; log-path-rule's fix replaces it), dispatch the unchanged planner through the Skill tool, then follow `mini-blueprint-plan.md`, whose approval step runs before any phase handoff.
- Unchanged: typed-entry.ts and its refusal text, the planner, its log and parser, the agent route. Changed with the fix: `admin-select-extensions/SKILL.md` (attach-point stop text and checklist line) and `extension-selection-flow.test.ts` name `/admin-mini-blueprint`; `workflow/skill-shape-contract.md` names the inline dispatching-entry shape (D).
- Reason: signpost 3a (the same job with one small part, nothing removed), 1a tie-break (fewer parts than b). Under inline-completion f the entry needs no completion.
- Rejected: b (loses log, crash resume, gates; still needs a rename); c alone (no typed start); d (host probe); alias only (hook refuses it); naming the short entry in the long-name refusal (C: a one-skill special case in a generic hook; the docs carry the short name).
- Binding pitfall removers, carried into the leaf: (1) a done-criterion shows the planner log location the entry points at passes `decideSpecPath` and `decideSkillOutputPath` (D R2); (2) the entry routes through the runbook approval step, checked by function, not wording (B,C); (3) contracts-verify and `bun run hooks:verify` pass with the new folder (C,D); (4) a `typed-entry.test.ts` case shows `admin-mini-blueprint` passes and the planner name still refuses (B,D); (5) the typed text is passed as data, with quotes, newlines and path-looking text kept as text (B).
- Cut: a live typed run of `/admin-mini-blueprint` on the real host needs a model launch (N1 and a grant, pending). Cut from the done-criteria under signpost 5a; landing: Off route. The host expansion property rests on probe H1 with its limits.
- Recorded only, for the operator (signpost 3a needs-sheet territory, not needed for #585's outcome): `user-invocable: false` on admin-design-mini-blueprint, admin-create-resume-state, dev-lens-connector and the handoff skills that omit the key; C asks for a host probe of what `user-invocable: false` and `aliases:` do before any such edit; their typed workflows (resume parking, Lens) are not served by this entry (B).
- Final-shape check, 2026-11-12 (slots/typed-entry-final-check-{B,C,D}.md): B and D accept with corrections, C accepts as taken (C ran `decideSpecPath` and `decideSkillOutputPath` at HEAD on `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-12-pricing-page.md`: allowed). Adopted as binding (peer-proposed, no further check):
  - T1 (B,D): the runbook location the entry points at names only the workspace form, and a direct draft resolves with no workspace (B probe). The leaf makes `mini-blueprint-plan.md`'s log-location step name both supported locations (active workspace and root) with the date and slug form the judges accept (`YYYY-MM-DD`, lowercase letters, digits, hyphens); the entry stays a pointer.
  - T2 (D): pitfall remover (1) tests filled paths for both locations built by that step's rule from requests with capitals, spaces and underscores against both judges, not one hand-picked path.
  - T3 (D): remover (5) passes the typed text in a handoff file (`--existing-handoff`), not inside a shell `--overlay` argument, unless the plan shows an equally safe form.
  - T4 (B,D): named limit in the leaf: probe H1 proves expansion and the skipped PreToolUse only; that the agent dispatches the planner rather than planning in its own context is unproved by the done-criteria. The live typed run is named as the first use of N1 if the operator grants it.
- Dissent standing at pick: D's live-run dissent reduced to T4 at the final check; C wants the long-name refusal to name the short entry (rebuttal D2).

- Leaf review, 2026-11-12 (slots/leaf-review-{B,C,D}.md), corrections adopted as binding (peer findings, no new mechanism):
  - L1 (C): the runbook has no log-location step today; T1 becomes a new `## Planner Log Location` section with the slug rule (lowercase, each run outside `a-z0-9` to one hyphen, ends trimmed), and Session-Crash Resume step 1 points at it.
  - L2 (C,D): the skill carries `model: claude-opus-5-5` (contracts-verify requires it); the all-skill lists gain it (`skill-effort-pins.test.ts`, `context-loading-coverage.md`, `docs/commands.md`, `docs/llm-context.md`); `skill-shape-contract.md`'s `lane` paragraph is corrected (D).
  - L3 (B): criterion 1's deliberate break is `argument-kind: handoff`, since the hook does not read `user-invocable`. Resolver proof is direct mode with and without an active workspace (B,C).
  - L4 (B, A's base run): hooks:verify is red at the base (10 failures outside the leaf), so remover (3) reads: contracts-verify passes and hooks:verify adds no failure beyond the base.
```text
1a
/admin-mini-blueprint "add a pricing page"
  -> agent drafts planner handoff
  -> Skill call (record + window open)
  -> planner writes plan log
  -> operator approves -> phases run
```

**Held disagreement, carried from the fork:** slot C wants the long-name refusal in `typed-entry.ts` to name the short entry. Slot A keeps the refusal text: a one-skill special case in a generic hook, and the docs that send the operator to the planner carry the short name. This leaf does not edit `typed-entry.ts`.

**Excluded binding decisions:** the "Recorded only" line (`user-invocable: false` on other handoff skills, the host probe of `user-invocable: false` and `aliases:`) belongs to no leaf; it is on the chart's Off route for the operator. The cut live typed run is on Off route.

**Related leaf, no dependency:** log-path-rule (#594) will derive `outputs.log_path` from the registry. The entry points at the runbook step, so that fix replaces the step's content without editing the entry. The inline-completion issue (`inline-dispatch-finish`) makes posttool print nothing for an inline positional skill. Before it lands, a typed `/admin-mini-blueprint` may print today's false NO_LOG notice at launch (#586); the planner dispatch is forked and unaffected.

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. How its rules apply here:

- No auth, backend, secret or outside call is involved. Those lines do not apply.
- New behavior: each criterion shows one deliberate break turning its test red (the new skill's `argument-kind` set to `handoff`, which `typed-entry.ts` refuses (B), a log-location rule that keeps capitals, a draft that interpolates the text into a shell argument, a SKILL.md step that skips the runbook), shown once and reverted.
- Cheapest sufficient proof at the real boundary: criterion 1 is a case in `typed-entry.test.ts` through the hook's real input. Criterion 2 builds the paths from the runbook step's rule in a test, feeds them to the real `decideSpecPath` and `decideSkillOutputPath`, and runs the real `handoff-resolver.ts draft admin-design-mini-blueprint` with `--existing-handoff` in a temporary root with and without an active workspace. Criterion 3 drafts the handoff from a file holding the hostile text and compares bytes. Criterion 4 is checked by function: the SKILL.md names the runbook, and the runbook's approval section precedes its handoff-writing section. Criterion 5 runs the existing verify scripts.
- Tests run from the repo root: `typed-entry.test.ts` and `extension-selection-flow.test.ts` depend on the working directory and fail from /tmp (observation O1).
- Recorded-output rule: SKILL.md and the runbook are model-facing. No recording reads them, and the planner's own inputs do not change. The leaf claims the drafted handoff and the admitted dispatch path, not what a model writes. A live typed run is cut (N1 pending, no grant).
- Writer and checker share one rule definition: the log-location step states the form the two judges check. The test reads the judges and the step's rule and keeps independent expected results; it holds no copy of the category list.
- No machinery is built.

## Leaf architecture

Owned surfaces:

- `.claude/skills/admin-mini-blueprint/SKILL.md` (new).
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`: a new `## Planner Log Location` section (both locations, the date and slug rule), and Session-Crash Resume step 1 (line 119 at aeb0b7f825, workspace form only) repointed to it. (C)
- `.claude/skills/admin-select-extensions/SKILL.md`: description line, attach-point stop text (line 69) and checklist line (line 129).
- `.claude/hooks/tests/extension-selection-flow.test.ts`: the expectation at line 52 names `/admin-mini-blueprint`. The old expectation encoded the defect (signpost 3a) and changes with the fix.
- `.claude/hooks/tests/typed-entry.test.ts`: the criterion 1 case.
- `.claude/workflow/skill-shape-contract.md`: the inline dispatching-entry shape, and the `lane` paragraph (line 73) corrected (D).
- `.claude/hooks/tests/skill-effort-pins.test.ts`: the unpinned list gains `admin-mini-blueprint` (D).
- `.claude/hooks/tests/context-loading-coverage.md`: regenerated row (C,D).
- `docs/commands.md`, `docs/llm-context.md`: the skill lists (D).
- A test file for criteria 2 to 4 beside the hook tests, named by the plan.

Literal interfaces, unchanged:

- `typed-entry.ts` and its refusal message.
- `handoff-resolver.ts draft <skill> --mode <blueprint|direct> [--existing-handoff <json-file>]`.
- `decideSpecPath`, `decideSkillOutputPath` and their messages.
- The planner `admin-design-mini-blueprint`, its log's `## Phase Plan` block and the runbook's parser and approval.

State the change alters, and who relies on it:

- The skill registry gains one inline positional skill. contracts-verify (which requires `model`), the host menu, `typed-entry.ts`, the effort-pin test and the context-loading scan read it (C,D). It declares no `lane`, so it is not in `SCRIPT_LANE_SKILLS`; inline-completion's rule keys on the registry's forked fact and covers it.
- The planner log location text in the runbook. The orchestrator reads it when drafting and at crash resume.

Exclusions, with their owners:

- `user-invocable: false` on other handoff skills, aliases: Off route, operator.
- The registry derivation of `outputs.log_path`: log-path-rule.
- Completion of inline skills: inline-completion.

Dependencies: none. No `blocked-by`, no input, no grant.
