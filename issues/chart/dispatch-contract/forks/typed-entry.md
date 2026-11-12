# Typed entry

## Question

Q1: How does the operator start the mini-blueprint planner by typing, with a free-text request and a short name, while the agent keeps dispatching it through the Skill tool (#585 expected behavior)? And what happens to the other declarations and docs that promise a typed entry the hook refuses?

Today `.claude/hooks/userprompt/typed-entry.ts` refuses every typed command whose skill (alias included, `resolveSkillAlias`) has `argument-kind: handoff`, because a typed command skips the Skill PreToolUse that opens the dispatch record and declared-output window. `skill-registry.ts` never reads `user-invocable`. Three skills declare `user-invocable: true` with `argument-kind: handoff`: admin-design-mini-blueprint, admin-create-resume-state, dev-lens-connector; about 68 more handoff skills omit the key, which the host reads as typeable. `admin-select-extensions/SKILL.md` (attach-point refusal) and `extension-selection-flow.test.ts` tell the operator to type `/admin-design-mini-blueprint`. The operator in #585 also asks for a shorter name (for example `admin-mini-blueprint` or `admin-custom-blueprint`).

Options on the table from the opening map (slots/map-merged.md, Forks and picks):
- a: a thin inline positional operator entry under a short new name takes the free-text request, drafts the planner's handoff and dispatches the unchanged forked planner through the Skill tool (B).
- b: the planner itself becomes positional and forked and returns its plan in its reply instead of a log (D).
- c: hide typed entry for handoff skills (`user-invocable: false`) and tell the operator to ask the agent in words (A fallback, C O2, D O3).
- d: the hook synthesizes a handoff or hands the typed text to the agent (A, C O1): ruled out by the 2026-10-17 host probe (issues/chart/dispatch-records/forks/typed-skill-entry.md): no hook can rewrite a typed command into a Skill call.

### Carries

- inline-completion Taken (forks/inline-completion.md, A's pick f, 2026-11-12): posttool completes nothing and prints nothing for an inline skill (bookkeeping kept); an inline handoff skill completes its own dispatch through recheck-completion's inline kind. Any new inline entry falls under it.
- The typed-entry refusal is A's autopilot pick of 2026-10-17 (issues/chart/dispatch-records/forks/typed-skill-entry.md Taken) with the host probe on Claude Code 2.1.302.
- Signposts 3a: removing an entry an operator types (a user-invocable skill name or route) goes to the needs sheet first; a doc or test that encodes the defect changes with the fix. 4a: no new block; every change to what blocks is the operator's (N4). 1a tie-break: fewer parts wins.
- The planner's contract: `.claude/workflow/orchestrator/mini-blueprint-plan.md` (the orchestrator parses the planner's execution log `## Phase Plan`; the log sits at `.spec/workspaces/<active>/logs/administration/admin-design-mini-blueprint/<date>-<slug>.md`).
- Registry aliases (`aliases:` frontmatter, `resolveSkillAlias`) are framework-internal; whether the host offers an alias as a typed name is unchecked.
- Related chart: issues/chart/log-path-rule (#594) will make the resolver fill `outputs.log_path`; an entry that drafts a handoff should not hand-write the log path.

## Findings

Blind notes slots/typed-entry-{A,B,C,D}.md, merged in slots/typed-entry-merged.md, rebuttals slots/typed-entry-rebuttal-{B,C,D}.md, all read 2026-11-12.

- better-than-training, `typed-entry.ts` `main`: refuses only `argumentKind === 'handoff'` after `resolveSkillAlias`; a positional entry passes unchanged (A,B,C,D).
- better-than-training, draft-then-dispatch through the resolver and the Skill tool already lives in admin-satellite-decommission (and abort, stage2), admin-satellite-publish-cadence, admin-satellite-status, all forked (B,C,D); no inline skill does it yet (A,B,C,D).
- better-than-training, resolver: a direct draft for the planner leaves `operator_prompt` and `outputs.log_path` MISSING; overlaying both resolves (C). B ran the real `draft` in a disposable root with no `.spec` workspace: `status:RESOLVED`, `missing:[]`; temporary files removed (B rebuttal F2).
- better-than-training, nothing fills `outputs.log_path` today: `invoke-contract.md` Step 5 only says write it under `/.spec/` or `/.temp/`; the planner's concrete location is named only in `mini-blueprint-plan.md` (locate step); `admin` prefix vs `administration` category is the #594 case (C D1, D R2).
- better-than-training, option b breaks the planner's log, crash resume, Step 0 and forked positional completion (A,B,C,D).
- Aliases: the hook would refuse an alias resolving to the handoff planner, so alias-only fails whatever the host does; the host skill list shows no registry aliases (D E3), which does not prove a typed alias fails (B F3). Limit kept; a uses a real folder.
- better-than-training, 2026-10-17 host probe H1 (Claude Code 2.1.302): a typed command fires UserPromptExpansion, expands the skill's instructions and skips PreToolUse. This is the pre-existing host property the entry relies on; limits: that host version, not re-run today.
- The session's N4 lists "typed entry stops refusing user-invocable skills (#585)"; under a the refusal is unchanged, so that item is not consumed (A, B, C, D).

### Observations (free, local, 2026-11-12)

- O1 base tests: `bun test ./.claude/hooks/tests/{typed-entry,extension-selection-flow,handoff-resolver}.test.ts` from the repo root, local user (A), repo aeb0b7f825, bun 1.4.4: 5, 12 and 119 pass, 0 fail; cleanup none needed; limits: the typed-entry and extension-selection files fail when run from /tmp (cwd-dependent), so the leaf runs them from the repo root.
- O2 resolver draft (C, slots/work-C-typed-entry.md, and B rebuttal F2): `bun .claude/hooks/infrastructure/handoff-resolver.ts draft admin-design-mini-blueprint --mode direct` at HEAD: MISSING `operator_prompt`, `outputs.log_path`; with `--overlay` of both: RESOLVED; B's run in a disposable root with no `.spec` workspace: RESOLVED, `missing:[]`; temporary files removed; limits: one request text each.
- O3 path judges (A, scratchpad script importing `decideSpecPath` and `decideSkillOutputPath`, categories from `PREFIX_TO_CATEGORY` values, repo aeb0b7f825): `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-12-pricing-page.md` (workspace website) allowed by both; root form `.spec/administration/logs/admin-design-mini-blueprint/2026-11-12-pricing-page.md` allowed by both; `.spec/logs/administration/...` refused "Malformed structured logs path"; slug `Pricing_Page` refused by `decideSpecPath`; cleanup: scratch script deleted, checkout untouched; limits: these four paths only.
- O4 host typed expansion: probe H1, 2026-10-17, Claude Code 2.1.302 (issues/chart/dispatch-records/probes/EVIDENCE.md H1): a typed skill command fires UserPromptExpansion with `command_name` and `command_args`, a block decision stops it with `num_turns: 0`; limits: that host version; expansion of an allowed positional skill into instructions is the host's normal slash-command behavior, not re-run today.

## Taken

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
