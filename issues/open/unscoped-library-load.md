# Seeded Issue

## Observed Behavior

When the framework hires a specialist worker for one named job, two things go wrong together: it packs every methodology manual that skill owns, and it cannot put that bag into the worker’s received context. The worker then pays a second, mandatory full read of the same bag from disk.

The job slip can already name a slice of work (`handoff.subroutines`) or leave planning to the skill. Either way, loading does not follow the work the skill actually runs. The spawn-time packer sees the skill marked `legacy_full` and concatenates every `default_load` library plus the domain principles file into the handoff’s `.libraries.md` sibling.

The packer also mirrors that same block onto the spawn call as `updatedInput.prompt`, which is the channel that is supposed to deliver text into the hired worker without a tool call. Claude Code does not deliver that mutation on `Agent` spawns. The original report (#39814, 2026-03-27, CC 2.1.85+) is explicit: from the **same** hook response, `permissionDecision` is honored, `additionalContext` is delivered, and `updatedInput` is silently dropped — the subagent receives the original prompt verbatim. The reporter’s workaround is SubagentStart `additionalContext` wrapped in `hookSpecificOutput`; a bare `{"additionalContext": "..."}` without that wrapper is also ignored on SubagentStart. #39814 was closed 2026-05-21 as `not_planned` by the stale bot, with no engineer comment that prompt rewrite works.

Later tickets re-state the same hole rather than close it:

- #44412 (2026-04-06) is the same bug (hook fires, `updatedInput` dropped on `Agent`). Auto-closed as a duplicate of #39814.
- #56151 (2026-05-04) is a worse sibling: `matcher: "Agent"` never runs at all on parent spawn. Auto-closed as a duplicate. The same report also tried `matcher: "Task"` (the old spawn-tool name); that did not fire either.
- #69545 (2026-06-19, CC **2.1.183**) is the newest empirical re-test. The author wrote that #39814 and #44412 were **still reproducible on 2.1.183**. Their matrix: PreToolUse `matcher: "Agent"` did not fire; SubagentStart fired; SubagentStart `additionalContext` was injected; SubagentStart `updatedInput.model` and `decision: block` were silently ignored. Closed 2026-08-04 as `not_planned` by the stale bot.
- #58967 (2026-05-14, CC 2.1.141) shows the danger if `updatedInput` is applied as a **replace**: a hook that returned only `{model: "opus"}` crashed Agent with `K.length` because required fields vanished. Do not treat a later “it applied” report as a safe prompt-injection path.
- #76999 (2026-07-12, CC 2.1.207, still open) implies `updatedInput.model` can now be applied and then fail schema on `sonnet[1m]`. That is the **model** field, not the spawn prompt. It does not mean library text lands in the worker’s first context.

Two nearby tickets are **not** this bug and must not be treated as a substitute fix: #21460 (do subagent Write/Edit/Bash hooks fire) and #16126 (put agent identity on hook stdin). A collaborator closed #21460 as already working and noted `agent_id` / `agent_type` shipped in v2.1.69+. That is inheritance and identity, not prompt rewrite.

`Task` is not a second spawn lane. Claude Code renamed the spawn tool from `Task` to `Agent` in v2.1.63 (#29677). Current docs still accept `Task` as an alias; hook payloads use `tool_name: "Agent"`. Tamdoma recognizes only `Agent` (`normalize.ts` has no `Task` case). Switching the spawn tool would not make `updatedInput` work, and it would skip this repo’s injection, spawn gates, and declared-output windows.

The invoke contract already records that worker delivery must not rely on the `updatedInput` mirror. So every hire still writes a dead prompt mutation, then falls through to the workaround: SubagentStart and the canonical spawn prompt tell the worker that if `<!-- BEGIN INJECTED LIBRARIES -->` is absent from received context, it must read the sidecar sibling **in full** before any subroutine work.

That extra read is not optional. The skill-shape contract’s Step 0 library discovery makes it mandatory whenever the marker is missing, which is every current `Agent` hire, because the ignored mutation is why the marker never arrives. The sidecar text itself tells the worker “the files below are already loaded in this fork,” but they are not: the worker is about to load them by reading the file.

That dump does not depend on which work the skill will actually run. A one-line class edit, a font-setup pass, a mobile-check, and a from-scratch site build of the same skill all receive the same bag.

Measured on this repo’s current skill manifests:

- Site-build skill, 13 always-loaded libraries: about 134 KB of methodology on every spawn, including a 29 KB content-separation guide and a 24 KB performance checklist, even when the job is “apply one change.”
- Mockup skill, 4 always-loaded libraries: about 95 KB, including a 50 KB design-classification manual, even when the job is “validate mobile.”
- Information-architecture skill: about 51 KB of ecommerce, product, industry, and geo guides together.
- Technical-SEO skill: about 44 KB across all eight guides.
- Writing skill: about 37 KB (SEO conversion blueprint plus humanizer index) even for a one-line copy tweak.

The worker then still reads the skill’s own entry file (12–29 KB catalogs of every advertised subroutine) and the one subroutine it actually runs. Unused manuals stay in context for the whole hire. Tokens are billed for those words. The worker also plans and tool-calls against procedure that does not apply.

The two defects amplify each other. Unsliced packing makes the sidecar huge. The ignored spawn-prompt mutation makes that huge sidecar a required first tool call on every hire, including the one skill already on `conditional`.

The existing `conditional` mode is **not** the intended fix. It still keys the spawn-time bag off `handoff.subroutines`. When that list is empty, it loads `targets.full` — the whole inventory. That keeps the orchestrator in the librarian seat and turns “no subroutine list” into `legacy_full` with extra steps. Filling those maps would still make the handoff suggest which work to pack for, and still dump unused manuals whenever the skill local-plans after spawn.

It is also not an unknown platform bug. The invoke contract, the injection rule, and SubagentStart are already written around #39814. The later comment record (#44412, #56151, #69545) confirms the prompt-rewrite hole was still live through at least CC 2.1.183. What the framework has not done is stop using a discarded mutation as if it were delivery, or stop treating the handoff as the place that decides manuals and subroutine order.

## Expected Behavior

The orchestrator writes a thin job slip: skill identity, objective, inputs, outputs, log path. It does not list libraries. It does not list which subroutines to run, or when. `handoff.libraries.force_load` and `handoff.subroutines` are not the packing or planning signal on the normal path.

The skill owns two deterministic declarations:

1. **Always-load** on the skill: domain principles plus the few manuals every run of that skill needs.
2. **Per-subroutine load** on the subroutine file itself: zero or more library paths, declared next to the procedure.

Loading follows execution, not the handoff:

- At spawn, the worker’s received context contains only the always-set. That set is small. If “always” is still a dozen guides, the spend problem is not fixed.
- After spawn, the skill local-plans from `handoff.objective` plus resolved inputs. It chooses advertised subroutines or the whole-skill path, or it halts. That choice is internal.
- When the skill opens `subroutines/<partition>/<name>.md`, it then reads only the libraries that file declares, then runs the procedure. No second `Agent` spawn. No orchestrator follow-up.

A worker hired to change one class starts with the always-set, picks `targeted/apply-change` from the objective, and reads only that leaf’s manuals. It must not be required to read CSP, view-transitions, islands, and test-setup first. A worker hired to validate a mockup on mobile must not be required to read the full design-classification manual first.

Delivery of the always-set must not depend on `updatedInput.prompt`. That channel is known-dead for `Agent` prompt rewrite through the #39814 / #44412 / #69545 comment record. On the happy path the worker’s **received** context already contains the always-set and the injection marker, so Step 0 does not fire a full-sidecar read of unused manuals. The sidecar, if kept, is only the durable always-set copy. The “read the sibling in full if the marker is absent” rule stays as a fallback for a lost always-set, not as a dump of the skill corpus.

Comment-confirmed received channels for the always-set:

- The spawn prompt the controller writes (not a hook mutation).
- SubagentStart `additionalContext` **inside** `hookSpecificOutput` (#39814 workaround; #69545 re-confirmed on 2.1.183).

Not received, or unsafe:

- `updatedInput.prompt` on PreToolUse `Agent`.
- Bare `additionalContext` without the `hookSpecificOutput` wrapper on SubagentStart.
- Partial `updatedInput` that replaces the whole Agent input (#58967 crash).
- `updatedInput.model` succeeding or failing (#76999) as proof that prompt text is delivered.
- Renaming the spawn tool back to `Task`.

If some phases still need a controller-forced slice (batch IDs, an exact verify leaf), that is a separate, explicit dispatch exception. Even then the list must not select libraries. Libraries still come from the always-set plus the subroutine files that actually run. Prefer stating the job in the objective (“apply this class change”) and letting the skill pick the leaf.

## Where It Happened

Framework spawn and skill-dispatch machinery, on every `Agent` hire of a library-bearing skill.

The surface is the invoke path: write a handoff (today often with subroutine lists and implied library duty), spawn the worker through `Agent`, let PreToolUse publish the full sidecar **and** attempt `updatedInput.prompt`, watch that mutation get dropped, let SubagentStart tell the worker to read the sidecar in full.

It shows up in Direct mode (operator names a skill and a narrow objective) and in Blueprint mode (a phase may pin subroutines today). The packing waste is most visible when the real work is a targeted or prep/finalize slice of a large skill: site build, mockup, writing, information architecture, technical SEO. The delivery waste is visible on **every** library-bearing `Agent` hire, including the already-conditional subroutine-updater.

It is not a defect in one project’s deliverables. The same packing rule, the same handoff-as-librarian shape, and the same ignored mutation fire for any workspace that invokes those skills.

## Reproduction Context

Two stacked reproductions, plus a third that shows why “just use conditional maps” is the wrong repair. No special project data is required.

**Unsliced packing** — every spawn of a `legacy_full` skill:

1. Ask for a bounded edit that an existing skill already advertises as a targeted subroutine (one class swap, one copy tweak, one token edit).
2. The manager writes a handoff. Today it may list that subroutine; the intended future slip would list only the objective.
3. PreToolUse writes a `.libraries.md` sibling containing every default-load library for that skill, and also writes `updatedInput.prompt` with the same block.
4. The worker’s received context does not contain `<!-- BEGIN INJECTED LIBRARIES -->`.
5. Before any edit, the worker reads that sibling in full.
6. The same dump appears if the next hire is a different slice of the same skill.

**Dead delivery** — every library-bearing `Agent` spawn, including the one `conditional` skill:

1. Spawn any mapped skill through the canonical `Agent` lane with a valid handoff.
2. Confirm PreToolUse published the sidecar and set `updatedInput.prompt`.
3. Inspect the worker’s first context. The injection marker is absent.
4. The worker’s first substantive act is a full Read of the sidecar, as SubagentStart and the spawn prompt instructed.

**Wrong existing slice** — the one `conditional` skill, or any skill migrated the current way:

1. Omit `handoff.subroutines` so the skill must local-plan.
2. Spawn-time collection loads `targets.full` (the whole inventory).
3. Or name the subroutines on the handoff so the hook can pack. That makes the orchestrator the librarian and the planner, which is the coupling this issue rejects.

Packing waste is the mismatch: sliced or locally planned execution, unsliced spawn-time loading. Delivery waste is independent of that mismatch: even a correctly small always-set is still loaded by an extra full-file read if the intended prompt mutation never arrives.

What makes packing appear: any library-bearing skill whose frontmatter still says `context_loading.mode: legacy_full`, and any `conditional` skill whose spawn-time bag is keyed off the handoff.

What makes delivery appear: any `Agent` hire of a library-bearing skill while prompt rewrite stays undelivered and the only live delivery path is “read the sibling.” Re-confirmed by #69545 on CC 2.1.183 (2026-06-19). Closures of #39814, #44412, and #69545 were stale-bot or duplicate, not an engineer “fixed” note.

What does not make packing appear: skills that declare no libraries.

What does not prove delivery is fixed: #21460 / #16126 (different bugs; collaborator said Write hooks fire and `agent_id` shipped); #76999 applying `updatedInput.model`; #23901 shipping SubagentStart `additionalContext` (already the Tamdoma fallback instruction channel, not a prompt rewrite); switching the spawn tool to `Task`.

What does not make delivery appear: nothing in the current invoke path. The ignored prompt mutation is the documented Agent behavior through the comment record above.

## Urgency

It does not halt a run. Every hire still completes, just heavier and slower than the job requires.

It taxes every subsequent hire twice. First the bag is too big, and the orchestrator is in the loop for manuals and often for subroutine IDs. Then the worker must Read that bag from disk because the intended in-prompt injection is discarded. Parallel waves multiply both (each page-writer or variant-builder currently gets the same full bag **and** the same extra Read). There is no honest operator workaround that keeps the canonical spawn lane: skipping the sidecar read violates the skill-shape discovery rule while the marker is absent; forcing a smaller bag by deleting `default_load` flags breaks `legacy_full`; filling `conditional` maps still dumps `full` on omitted-target local planning; and no operator flag can make Claude Code honor `updatedInput` on `Agent`.

Work continues. Spend and latency stay inflated until always-load is small and received, subroutine manuals load only when that file runs, and the handoff stops being the planner of libraries or of routine subroutine order.

## Recommended Direction

Stop treating the hook and the handoff as librarians. Put always-load on the skill, put the rest on the subroutine file, and let the skill plan from the objective.

**Ownership**

1. Thin the normal handoff to skill, objective, inputs, outputs, log path. Remove library lists from the slip. Do not use `handoff.subroutines` as the signal for what to pack, or as the normal signal for what to run.
2. Skill frontmatter declares the always-set (principles plus the few manuals every run needs). Keep that set small.
3. Each subroutine file declares its own library list, including `[]` when none are needed. A library is listed only when that subroutine’s procedure, or a rule it owns, names it. Catalog mention in `SKILL.md` is not enough.
4. The skill local-plans from `objective` plus resolved inputs, then reads each chosen subroutine file, then reads that file’s libraries, then runs the procedure inline. No extra `Agent` spawn.

**Spawn-time hook**

5. PreToolUse injects **only** the always-set. It must not read `handoff.subroutines` to build a bag. It must not treat omitted targets as `targets.full`.
6. Deliver that always-set on a comment-confirmed received channel so the first context already contains the injection marker. Prefer the controller-authored spawn prompt (not hook-dependent; survives #56151). If the block must come from a hook, use SubagentStart `hookSpecificOutput.additionalContext`. Do not use a bare `additionalContext` object. Do not return a partial `updatedInput` object (#58967). Do not count `updatedInput.prompt` as delivery. Do not treat #21460, #16126, #23901, or #76999 as closing the hole.
7. If a sidecar remains, it is the durable always-set only. Stop wording it as “already loaded in this fork” when the worker still has to read unused manuals. The “read the sibling if the marker is absent” rule, if kept, is fallback for a lost always-set, not a corpus dump.
8. Stay on `Agent`. Do not switch to `Task`.

**Existing `conditional` machinery**

9. Do not migrate the 19 `legacy_full` skills onto today’s handoff-keyed `conditional` maps. That is the wrong slice: it still makes the orchestrator choose the bag, and empty `handoff.subroutines` still loads `full`.
10. Retire or stop using spawn-time `targets.subroutines` / `targets.full` / `force_load` as the packing path. Per-subroutine coverage lives on the subroutine file. Adding a subroutine without a library declaration (including explicit empty) must still fail closed.

**Dispatch exception, if any**

11. Retiring `handoff.subroutines` as the normal planner is an explicit contract change, separate from packing. Today a non-empty list is mandatory exact dispatch (blueprint pins, parallel batches). Keep a pinned list only if some phases still need a controller-forced slice. Even then it must not select libraries. Prefer encoding the job in the objective.

Do not wait for a later `SKILL.md` slim-down to get the packing win. Do not wait for Anthropic to reopen #39814. Unused process text in skill entry files is a related leftover, not this defect.

## Constraints And Exclusions

- Do not change what the worker may write, spawn authorization, declared-output windows, or the `Agent` lane requirement.
- Do not switch the spawn tool to `Task`. It is the old name of `Agent` (v2.1.63), not a lane that honors `updatedInput`. Tamdoma’s normalizer has no `Task` case.
- Do not put library lists or routine subroutine plans on the handoff. Do not keep `force_load` as the way to get the right manuals.
- Do not migrate skills onto current `context_loading.mode: conditional` maps keyed by `handoff.subroutines`, and do not treat omitted targets as `targets.full`.
- Do not inject the full skill library inventory at spawn. Spawn injects only the always-set.
- Do not spawn a second `Agent` worker to load a subroutine’s libraries.
- Do not remove a fallback for a lost always-set if one is still needed. Do not use that fallback to dump unused subroutine manuals.
- Do not treat a future Claude Code fix of #39814 as required. Do not design delivery so that it only works if `updatedInput` starts being honored. Do not treat #21460 / #16126 or #76999 as substitutes.
- Do not delete methodology files. This is when and who loads them, not a content rewrite.
- Do not require `default_load: true` on every required library after a skill leaves `legacy_full`.
- Do not fold leftover full-process walkthroughs inside skill entry files into this issue. Those violate the shape contract’s “procedure lives in the subroutine file” rule and can be a follow-on.
- Do not split large skills into smaller skills as part of this work.

## Acceptance Criteria

- A normal handoff for a library-bearing skill carries no library list and, on the default path, no subroutine list. The orchestrator is not the librarian and is not the routine subroutine planner.
- Skill frontmatter declares a small always-set. Each advertised subroutine file declares its own library list, including explicit empty.
- PreToolUse / sidecar / received spawn context for that skill contain only the always-set (plus principles). They do not contain unused subroutine manuals (for the site-build skill: not CSP, view-transitions, islands, or testing-setup on a class-change job).
- A worker given only an objective such as “apply this one class change” local-plans the matching leaf, reads that leaf’s libraries after opening the subroutine file, and does not receive the rest of the skill corpus at spawn.
- Omitting `handoff.subroutines` no longer causes a `full` inventory dump at spawn.
- Adding a subroutine without a library declaration (including explicit empty) fails closed.
- Existing injection tests are updated to the always-set-only spawn contract; new fixtures cover always-only spawn, a leaf that declares libraries, a leaf that declares none, and a missing declaration.
- A correct `Agent` spawn delivers the always-set in the worker’s received context (controller spawn prompt and/or SubagentStart `hookSpecificOutput.additionalContext`). The worker’s first tool call is not a Read of a full-corpus sidecar.
- Invoke-contract and skill-shape wording name the thin handoff, skill-owned local planning, always-set vs per-subroutine load, `updatedInput.prompt` as non-authoritative for `Agent` (still reported on CC 2.1.183, #69545), and the sidecar/`Task` non-fixes.
- If a pinned `handoff.subroutines` exception remains for batches or an exact verify leaf, tests show it does not change which libraries are packed at spawn.

## Grounding Anchors

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (spawn-time bag; `conditional` uses `handoff.subroutines` or `targets.full`)
- `.claude/hooks/infrastructure/enforcement/normalize.ts` (`Agent` only; no `Task` alias)
- `.claude/hooks/subagentstart/subagentstart-libraries.ts`
- `.claude/hooks/tests/context-loading-coverage.md`
- `.claude/hooks/tests/scan-context-loading.ts`
- `.claude/workflow/orchestrator/invoke-contract.md` (Default-Load Libraries; `updatedInput` ignored on `Agent`; Task→Agent rename)
- `.claude/workflow/skill-shape-contract.md` (Step 0 Library Discovery; `handoff.subroutines` exact dispatch vs omitted local planning)
- https://github.com/anthropics/claude-code/issues/39814 (original: same hook honors permission and additionalContext, drops updatedInput; SubagentStart wrapper required; closed stale `not_planned`)
- https://github.com/anthropics/claude-code/issues/44412 (same bug; auto-closed as duplicate of #39814)
- https://github.com/anthropics/claude-code/issues/56151 (PreToolUse `matcher: "Agent"` and `"Task"` never fire on parent spawn)
- https://github.com/anthropics/claude-code/issues/58967 (partial Agent `updatedInput` replace crashes dispatch)
- https://github.com/anthropics/claude-code/issues/69545 (newest empirical re-test, CC 2.1.183: #39814 still live; SubagentStart additionalContext works; closed stale 2026-08-04)
- https://github.com/anthropics/claude-code/issues/29677 (Task renamed to Agent in v2.1.63; payload `tool_name` is `Agent`)
- https://github.com/anthropics/claude-code/issues/23901 (SubagentStart additionalContext path; not a prompt-rewrite fix)
- https://github.com/anthropics/claude-code/issues/21460 (different bug: subagent Write hooks; collaborator said already working)
- https://github.com/anthropics/claude-code/issues/16126 (different request: agent identity on hook stdin; later noted as `agent_id` in v2.1.69+)
- https://github.com/anthropics/claude-code/issues/76999 (open; `updatedInput.model` schema — not prompt delivery)
- `.claude/skills/meta-update-skill-subroutines/SKILL.md` (the one `conditional` skill; handoff-keyed maps — the slice this issue rejects)
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/arch-create-ia/SKILL.md`
- `.claude/skills/test-audit-technical-seo/SKILL.md`
