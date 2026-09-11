# Intake: skill-lane-rebuild

## Scope
Destination: the framework runs every skill on the Skill lane (forked skills with subcommands that load their subroutines dynamically at dispatch) and the Agent lane is deleted. Proposed grouping: an epic. Issue split not yet settled, see CHART.md.

Core sources (subject is the Agent to Skill swap): rebuild-on-skill-lane, forked-skill-worker-with-injected-libraries, skill-model-effort-not-wired-to-spawn.
Referenced sources (cost reports the rebuild seed cites in its References section as evidence): execution-batch-size-context-growth, orchestrator-session-cost, prep-phase-cost.
Referenced artifact, not copied: issues/history/learnings-2026-09-08/forked-skill/write-batch.SKILL.md.

## Provenance
- Legacy path: issues/open/rebuild-on-skill-lane.md
- Legacy path: issues/open/forked-skill-worker-with-injected-libraries.md
- Legacy path: issues/open/skill-model-effort-not-wired-to-spawn.md
- Legacy path: issues/open/execution-batch-size-context-growth.md
- Legacy path: issues/open/orchestrator-session-cost.md
- Legacy path: issues/open/prep-phase-cost.md
- Legacy path: issues/open/execution-manifest-update-churn.md (joined 2026-09-12, operator Q2a)
- Legacy path: issues/open/execution-worker-context-load.md (joined 2026-09-12, operator Q2a)
- Legacy path: issues/open/execution-worker-exploration-instead-of-read-list.md (joined 2026-09-12, operator Q2a)
- Legacy path: issues/open/libraries-injection-sidecar-size.md (joined 2026-09-12, operator Q2a)
- Legacy path: issues/open/tool-result-spill-files-double-cost.md (joined 2026-09-12, operator Q2a)
- Legacy path: issues/open/killed-worker-leaves-units-in-progress.md (joined 2026-09-12, operator Q2a)
- Legacy path: issues/open/dispatch-lane-mismatch.md (joined 2026-09-12, operator Q2a)
- Operator: 2026-09-12 chart-issues round 2 answers (below)

## Source: operator 2026-09-12
"2 - look at all the issues that are in there about swapping from Agent to Skill system with subcommands that load dynamically the subroutines. See if it has anything to do with that."

"2a - but can you also chart all those related issues for me that turn Agent into skill with subcommands? It can also be an epic if needed."

## Source: issues/open/rebuild-on-skill-lane.md
# Rebuild the framework on the Skill lane (forked skills, `!` injection, script-generated batches)

Status: seed, advisory. Nothing here was copied into the framework. It records what was built and measured in the D & R Maintenance website repo on 2026-09-08/09 and the exact steps to rebuild the framework the same way.

Operator decision: the orchestrator moves work. It never names subroutines or libraries. The skill is the expert: it selects its own subroutines from facts on disk, owns its output shape, and receives only roots, inputs and an objective. Everything below follows from that.

## Why

Measured on the same 188-page content phase, same client, same quality bar (all service pages carry the geo accordion, 0 failed units):

| Lane | All-in cost per page | Workers-only per page |
|---|---|---|
| Agent lane, r1 (original framework) | $2.23 | $1.74 |
| Skill lane, r3 (fork + injection) | $1.01 | $0.49 |
| Skill lane, r4 (conditional injection, hooks fixed) | $0.71 | |
| Skill lane, r5/r6 (8 units per worker) | ~$0.40 | |

Remaining fork cost is about 46% output tokens and 47% cache creation. The Agent lane cannot pin the model (alias only), needs the `.libraries.md` sidecar, SubagentStart, spawn-authority ledger and library-injection rule, and each of those produced a nuisance (see `2026-09-08/forked-skill-worker-with-injected-libraries.md`, nuisances 1 to 16).

## Harness facts (Claude Code 2.1.263)

- The Skill tool honors `context: fork`, `model`, `effort` in skill frontmatter. Only skill files expand `` !`cmd` `` lines; they run once at dispatch with `$ARGUMENTS` and `${CLAUDE_PROJECT_DIR}` substituted. Docs: https://code.claude.com/docs/en/skills.md
- Forked skills run at most 2 concurrently, whatever `background` says. Probe: 5 forks dispatched in one message ran bg, sync, bg, sync, sync. Undocumented. `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS` (default 20, https://code.claude.com/docs/en/sub-agents.md) applies to the Agent tool, not to forked skills.
- Consequence: worker count no longer bounds context. Batch size does. 5 to 8 units per worker keeps a worker at 86 to 90k tokens.

## Parallelization sites in the framework (F1 to F4)

F1. Skills declaring `parallelizable: true` with `unit_execution.batching`: `arch-create-wireframe` (batch/template-build-batch), `design-create-components` (batch/shape-extraction-batch), `design-create-mockup` (batch/variant-batch), `design-create-compositions` (batch/composition-batch), `dev-build-astro` (batch/content-extraction-batch, batch/page-assembly-batch), `test-audit-technical-seo` (batch/meta-tag-batch, batch/schema-batch), `test-audit-deliverable` (batch/check-batch), `write-content` (batch/batch-writer). All carry `parallel_max: 5` (deliverable audit 3) and round-robin batch math with rounds.

F2. Blueprint phases marked `parallelizable: true`: website `local-business-website` (content-writing-execution, composition-maps, development-data-extraction, development-page-assembly), `ecommerce-website`, `national-brand-website`, seo `satellite-network`, landing-pages `advertising-landing-page`, and `global/_template`.

F3. Old-lane markers still in subroutine text (`INJECTED LIBRARIES`, `.libraries.md`, round-robin, `total_rounds`): `design-create-components/subroutines/prep/compute-batch-assignments.md`, `dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`, `_template/subroutines/_example-prep.md`, `test-audit-backlink-portfolio/subroutines/report/render-client-report.md`, `write-content/subroutines/batch/batch-writer.md`, `_shared/subroutines/batch/batch-writer-base.md`.

F4. Orchestrator docs that describe the Agent lane: `orchestrator.md` (Runtime Model), `orchestrator/invoke-contract.md` (Step 6, Harness Probe Protocol, anti-Skill paragraphs, `skill-invocation-non-canonical`, `SPAWN_LANE_UNAVAILABLE`), `parallel.md` (rounds, spawn pattern), `batching.md`, `compact-boundary-resume.md`, `interaction-checkpoints.md`, `delegation.md`, `mini-blueprint-plan.md`, `patterns.md`, `halt.md`, `skill-shape-contract.md`, `resume-round-trip-example.md`, `handoff-schema.md`, `input-resolution.md`. Hooks: `pretool-agent.ts`, `library-injection.ts`, `spawn-gate.ts`, SubagentStart hook, `parallel_phase_tracker`.

## What was done in the website repo (reference implementation, do not copy blindly)

- `.claude/skills/write-batch/SKILL.md`: forked worker (`context: fork`, `model: claude-opus-4-6`, `effort: medium`, `allowed-tools: Read, Write`). Injects handoff, principles, libraries, quickref, one unit subroutine per unit type present in the batch (`jq ... | sort -u | while read t; cat units/$t.md`), and the geo directive only when the batch has service pages. Two-turn task: read specs in one message, write pages plus log in one message. Copy in `2026-09-08/learnings/forked-skill/write-batch.SKILL.md`.
- Same shape for the three remaining parallel phases of the website blueprint: `design-compose-batch`, `dev-extract-batch`, `dev-assemble-batch`. Each injects principles, the libraries the parent skill's `context_loading` listed for that batch subroutine, the kit quickref and the per-page phase document. Conditional injection: `page-composition.md` only when the batch has CUSTOM pages, `template-composition.md` only for template pages, `html-artifact-fidelity.md` only when a unit carries `fidelity_source`. Handoff `inputs.units[]` carries per-unit paths; shared roots sit in `inputs`.
- Blueprint: each parallel phase split into `<phase>-prep` (parent skill, explicit prep subroutine), `<phase>` (batch skill, `parallelizable: true`), `<phase>-finalize` (parent skill, explicit finalize subroutine). `parallel-with` keeps pointing at the execution phase.
- `write-content/scripts/make-batch-handoffs.sh`: chunks pending manifest units into contiguous batches of `units_per_agent_per_round`, writes one handoff JSON per batch (objective from a text file, passed through `ENVIRON`, since `awk -v` re-interprets escapes). `scripts/sync-manifest.sh` marks a unit complete when its page exists on disk.
- Batch math (`extract-unit-specs.md` Step 8, `kit/contracts.md`): `total_batches = ceil(total_units / units_per_agent_per_round)`, contiguous assignment, no rounds, `parallel_max: 2` documents concurrency only.
- Hooks: `pretool-skill.ts` opens the declared-output window (was Agent-only); `pending-log-read.ts` skips dispatches into a parallelizable phase; `posttool-core.ts` never auto-advances a parallelizable phase and no longer uses `parallel_phase_tracker`. Copies in `2026-09-08/` of this issues folder.
- Orchestrator docs (`orchestrator.md`, `invoke-contract.md`, `parallel.md`) rewritten for the Skill lane.

## Advisory rebuild steps (A1 to A12)

A1. Delete the Agent lane: `pretool-agent.ts`, `library-injection.ts`, `spawn-gate.ts` and the provisional/finalized spawn ledger, the SubagentStart hook, `.libraries.md` sidecar publication, `parallel_phase_tracker`, `skill-invocation-non-canonical`, `SPAWN_LANE_UNAVAILABLE`, `Harness Probe Protocol`. Keep: handoff schema validation, user-authority classification (checkpoint gates), declared-output window on the Skill lane, pending-log-read (with the parallel-phase skip), analytics.

A2. Make every skill a forked skill. Frontmatter: `context: fork`, `agent: general-purpose`, `background: true`, `model` and `effort` pinned per skill, `allowed-tools` minimal (batch workers: Read, Write, at most Glob/Grep; never Bash). Migrate the 8 admin skills that lack `context: fork` (`admin-select-extensions`, `admin-factory-update`, `admin-project-init`, `admin-pre-update-check`, `admin-fetchmerge`, `admin-project-status`, `admin-schema-sync`, `admin-select-blueprint`) or decide they stay inline and say so.

A3. Injection replaces `context_loading`, `libraries.required`, `libraries.force_load`, `targets.full`, `targets.subroutines`. Each `SKILL.md` carries `` !`cat` `` lines for its principles, libraries and quickref, and conditional `` !`if jq ...` `` lines that select subroutines from the handoff and disk (unit type present, input present, directive file exists). Delete the `context_loading` frontmatter and the hook code that reads it.

A4. Handoff carries work only: `id`, `mode`, `blueprint`, `phase`, `skill`, `objective`, `inputs` (roots and per-unit paths), `verified_inputs`, `outputs.deliverable_dir`, `outputs.log_path`. Drop `subroutines` and `libraries` from the handoff schema. Output shape belongs to the skill; only roots come from outside. Hooks check "never write outside the declared roots" instead of path schemas.

A5. Batch model for every F1 skill: one forked batch skill per batch subroutine (`<prefix>-<verb>-batch`), a `prep/*` subroutine that writes the manifest and `_batch-assignments.yaml` (contiguous batches of `units_per_agent_per_round`, `total_batches = ceil(units / per)`, no rounds), a `finalize/*` subroutine, and two scripts per parent skill: `make-batch-handoffs.sh` and `sync-manifest.sh`. Delete `batch/*` subroutines and `_shared/subroutines/batch/batch-writer-base.md`; the batch skill's Task section is the contract. Workers never touch the manifest.

A6. Set `parallel_max: 2` everywhere and `units_per_agent_per_round` 5 to 8 (audit checks may stay at 3). Re-probe the fork concurrency after every Claude Code upgrade with a 5-fork dispatch and record the result in this issue.

A7. Orchestrator dispatch for a parallelizable phase: run the parent skill's `make-batch-handoffs.sh`, invoke every handoff with the Skill tool in one message, wait, run `sync-manifest.sh`, dispatch again only for units still pending, advance the phase by hand. PostToolUse never advances a parallelizable phase.

A8. Blueprints: split every `parallelizable: true` phase into prep, execution (batch skill), finalize, as in the website blueprint. Update `global/_template.md` so new blueprints start that way.

A9. Rewrite the F4 docs. Delete the ones that only existed for the Agent lane (probe protocol, sidecar, spawn ledger). `invoke-contract.md` Step 6 becomes "Invoke with the Skill tool, argument = handoff path".

A10. Generalize `make-batch-handoffs.sh` once: arguments `<manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>`, unit fields read from the manifest (`unit_id`, `unit_type`, `path`, plus any per-unit keys the prep wrote). The website copy is write-content specific.

A11. Worker prompt rules that measured well: exactly two turns (read everything in one message, write everything in one message), no verification re-read, no manifest writes, HALT with the exact hook message on a blocked Write. Every request re-sends the whole context, so turns are the cost driver after batch size.

A12. Bash pretool hook: `$(...)` inside an inline command crashes it (`2026-09-08/bash-pretool-command-substitution-crash.md`), and a heredoc that mentions `.spec/` is blocked as an opaque interpreter. Both push script work into scratchpad files. Decide whether these rules still earn their keep once workers cannot run Bash.

## References

- `2026-09-08/forked-skill-worker-with-injected-libraries.md` (nuisances 1 to 16, cost tables, operator decisions D1, D2)
- `2026-09-08/learnings/forked-skill/write-batch.SKILL.md`
- `2026-09-08/execution-batch-size-context-growth.md`, `orchestrator-session-cost.md`, `prep-phase-cost.md`
- Claude Code docs: https://code.claude.com/docs/en/skills.md, https://code.claude.com/docs/en/sub-agents.md

## F5. `disable-model-invocation: true` blocks the Skill lane (found 2026-09-09)

All 69 framework skills carry `disable-model-invocation: true`. On the Skill lane the harness refuses the call before any hook runs: "cannot be used with Skill tool due to disable-model-invocation. Ask the user to run /<skill> themselves." Only the batch workers, created without the flag, could be dispatched. The website repo removed the flag from every `SKILL.md`. Skill frontmatter is snapshotted at session start, so the change applies in the next session; in the current one the user runs `/test-verify <handoff path>` by hand.

A13. Drop `disable-model-invocation` from every skill and from `_template`. The flag guarded against inline replication on the Agent lane; on the Skill lane the forked skill is the only executor, and hooks still validate the handoff. Keep it only on skills the operator wants user-only (destructive admin actions such as decommission or domain purchase).

## F6. Log-only skills still need a deliverable path (found 2026-09-09)

`test-verify` is `output-type: log`, yet `validate-handoff-schema.ts` demanded `outputs.deliverable_dir` because the exemption requires either no subroutine selection or `handoff_output_mode: log-only` on every selected subroutine, and the verify subroutines carry none. Fix in the website repo: a skill with `outputType === 'log'` is exempt outright; `hasCatalogFreeLogSkillPosture` and the per-subroutine mode check for log skills are gone.

A14. Output posture comes from the skill (`output-type`), never from per-subroutine frontmatter. Delete `handoff_output_mode` and the subroutine-mode walk from the handoff validator.

## F7. One injector script replaces per-skill `!` cat lists (found 2026-09-09)

The first test-verify run on the Skill lane cost about $6.5 (Opus 5, 31 turns, 2.07M cache-read tokens) because the worker read its own `SKILL.md`, subroutines and inputs at runtime, one tool call per file, and each call re-sent the whole context. The write-batch pattern (everything injected at dispatch, two turns) fixed that for writing, but hand-writing a `!` cat list per skill does not scale to 69 skills and drifts from the frontmatter.

The website repo now carries one script, `.claude/skills/_shared/scripts/inject-context.ts` (about 60 lines, bun + js-yaml). Called from a single `!` line in `SKILL.md` with the skill name and the handoff path, it reads the skill's own frontmatter and the handoff on disk and prints: the workspace principles, `kit.quickref`, `kit.contracts`, the libraries mapped to the selected subroutines (`context_loading.always` + `targets.subroutines[<s>].libraries`, or `targets.full` when the handoff selects none, or `libraries.required` for skills without `context_loading`), then the selected subroutine documents. Thirteen skills were converted with one block inserted after the H1: handoff path, handoff JSON, the injector line, and four cost rules (read inputs in one message, one Bash script per mechanical check printing counts and failing paths only, write outputs in one message, HALT with the exact hook message). Frontmatter gained `agent: general-purpose`, `background: true`, and `model: claude-opus-4-6` (effort unchanged).

Measured on dev-build-astro with `phases/content-extraction` selected: the injector emits astro-syntax-quickref, content-separation-patterns and seo-structured-data only, not the 13-library full set.

A15. Ship `inject-context.ts` under `_shared/scripts/` and give every skill the same injected block. Keep `context_loading` as the single map from subroutine to libraries (it is now data the injector reads, so A3's "delete context_loading" is withdrawn; delete only the hook code that loads libraries from it). The skill body must not tell the worker to read files the injector already printed.

A16. Add `agent: general-purpose` and `background: true` to `_template` frontmatter and pin a price-tier model per skill. Quality-critical skills can opt up; the default is the cheapest model that passed the phase.

## F8. Bash pretool hook crashed on `$(...)` containing a pipe (fixed in website repo 2026-09-09)

`classify-spec-bash-mutation.ts` split a command with `splitShellSegments` (from `browser-policy.ts`), which knows quotes but not command substitutions, so `f=$(grep ... | head -1)` was cut at the inner `|`. `splitAdditionalSegments` then saw an unterminated `$(` and returned a truncated segment list. `shellSeparators` re-derived separator positions by summing segment lengths, landed mid-text, and dereferenced a null match: `null is not an object (evaluating 'command.slice(offset).match(...)[0]')`. The hook reported `browser-pre-enforcement-error` and blocked every command that assigned a substitution result to a variable. This is the crash logged as `2026-09-08/bash-pretool-command-substitution-crash.md`.

Fix: one `splitPipelineSegments` walk that steps over quotes, comments, `$(...)`, backticks and `${...}` with the existing `inputExpansionEnd`, and records each segment's preceding separator (`pipe` or `other`) as it goes. `shellSeparators`, `hasPipeConnectedInterpreter` and `isInterpreterSeparator` are deleted. Two regression cases added to `test-write-lane-reachability.ts` (substitution with inner pipe is allowed; pipe into an interpreter after a substitution stays blocked). Suite: 33 passed.

A17. Port `splitPipelineSegments` and delete the offset re-derivation. Never reconstruct positions from segment lengths; carry positions out of the single scan that produced the segments. Give `browser-policy.ts`'s `splitShellSegments` the same substitution awareness or retire it in favour of the shared splitter.

## F9. Batch skills can only produce whole units; verification findings have no repair lane (found 2026-09-09)

Content-writing verification flagged 9 of 188 pages for missing spec sections (`photo-set`, `testimonials`, `industries-served`). The only remedy the batch skill offered was a full rewrite of each page (about $0.40 each), which discards copy that already passed every other check and can reintroduce defects that were fixed by hand (the EPA claim strip). The same gap exists in every batch skill: compositions, data extraction, page assembly, audits. A verifier says "unit X lacks Y", and the framework answers with "regenerate X".

Fix in the website repo: `write-content/subroutines/targeted/insert-missing-sections.md` (repair subroutine: read spec and existing page, insert only the flagged sections at their spec position, keep every other byte). `write-batch` injects it with one conditional `!` line when any unit in the handoff carries `missing_sections`, and its Task section treats such units as repairs in the same two turns. A handoff mixes full units and repair units freely, so the repair reuses the batch generator, the manifest sync, and the cost shape.

A18. Repair lane as a general pattern, one shape for every batch skill:
- The unit record in a batch handoff carries an optional `repair` field (for writing it is `missing_sections`; for compositions `missing_slots`; for extraction `missing_fields`; for assembly `failing_checks`). A unit without it is a full unit.
- Each parent skill owns a `targeted/<repair>.md` subroutine that reads the existing artifact plus its contract and changes only the flagged parts. The batch skill injects it with a conditional `!` line keyed on the repair field, so a batch without repairs pays nothing for it.
- Verification logs carry a machine-readable block (`repairs: [{unit_id, <repair-field>: [...]}]`) and `make-batch-handoffs.sh` accepts it as an alternative unit source, so verify FAIL feeds a repair round without hand-built handoffs.
- The finalize/sync step treats a repaired unit like a written unit (status complete, same log row shape with an `(inserted: ...)` suffix).
- Rule of thumb for the docs: regenerate only when a unit fails its own contract broadly; repair when a verifier names the missing parts.

## F10. Cost of the converted test-verify, and two operator slips (2026-09-09)

Same phase, same 188 pages, same two subroutines, before and after the injected shape:

| run | model | turns | tool calls | cache read | output | minutes |
|---|---|---|---|---|---|---|
| verify r1 (runtime reads) | opus-5 low | 31 | 32 | 2.07M | 22.7k | 5.2 |
| verify r2 (injected) | opus-4-6 low | 23 | 48 | 1.50M | 23.6k | 7.3 |

Cache-read tokens fell 28% and the model is a cheaper tier, but turns did not collapse to two the way write-batch did, because a verifier iterates scripts against findings. The remaining lever is a fixed script per verify subroutine (`scripts/verify-<name>.ts` already exists for some) so the worker runs one command and writes one log.

Two orchestrator slips worth a guard: `sync-manifest.sh` was called with the log dir as the second argument and set all 188 units to pending (the script takes `<manifest> <output_dir>`; it recovered on the correct call). Batch workers wrote logs under a dated name instead of the verbatim `outputs.log_path`, which the pending-log gate then could not find; the generator now dates the name itself.

A19. Each verify subroutine ships a runnable script and the subroutine text is "run it, write the log"; the worker never composes its own checks. Title-keyword and similar comparisons normalize before comparing (case, punctuation, parenthetical qualifiers, state abbreviations, `(none)` sentinels).
A20. `sync-manifest.sh` derives the output dir from the manifest's own location and takes one argument. Batch workers write logs to `outputs.log_path` verbatim, and the batch skill says so in one line.

## F11. `!` expansion does not run from the repo root (2026-09-09)

A skill dispatched while the orchestrator's shell cwd sat in a log directory expanded its `!` line there, and `CLAUDE_PROJECT_DIR` was not set in that expansion. The injector fell back to `process.cwd()` and failed to find `SKILL.md`. Fix: the injector derives the repo root from its own file location (`import.meta.dir` up four levels), never from cwd or env.

A21. Every script called from a `!` line resolves paths from its own location. Handoff paths stay repo-absolute (`/.spec/...`) and are joined to that root.

## F12. The content-quality gate wrote its report into a `home/...` tree inside the repo (2026-09-09)

`resolveReportDir` split an absolute path on `/` and spread the pieces into `join(...)`, which drops the leading slash. The report landed at `<repo>/home/ivan/.../report.json` and the log recorded that relative path, so nothing downstream could find it. The forked `test-content-quality` agent then spent 30 minutes and 110k tokens tracing the same bug instead of reporting it, and had to be killed. Fix in the website repo: `join(match[1], ...)` on the captured absolute prefix. Layer: skill script.

A22. A script that derives one repo path from another never re-splits an absolute path; it joins onto the captured prefix. Add a fixture that asserts the report dir is absolute and under `.spec/`.
A23. A skill whose subroutine is one deterministic script is not a fork target. The orchestrator runs the script and reads its log (two Bash calls, seconds, no agent tokens). Reserve forks for work that needs judgment. Mark such skills `lane: script` in the skill frontmatter so the blueprint runner knows. Layer: skill, blueprint.

## F13. Deterministic validators flag content that is correct by contract (2026-09-09)

First gate run: 364 violations. 18 were verbatim Google-review blockquotes (`> "..."`) flagged as `paragraph_too_long`; the writing contract requires those quotes byte-for-byte, so the rule cannot apply to them. 1 was the `Terms of Service` H1 flagged as `taxonomy-particle-leak` because the parent slug is `terms`; `privacy` already had a `Privacy Policy` exemption and `terms` did not. Fixes in the website repo: the paragraph splitter tags a paragraph whose lines all start with `>` as `kind: blockquote` and the paragraph-structure rule skips it like a table; `render-ready-prohibitions.json` gains `terms: [Terms of Service]`. Layer: shared library, shared constants.

A24. Every deterministic rule states what it exempts (tables, blockquotes, headings, frontmatter) in its YAML and the splitter carries the paragraph kind so rules can honour it. Anything the writing contract forces verbatim is exempt by construction, not by a skip marker in every page.
A25. Conventional-title exemptions are derived from the standard pages the IA skill emits (privacy, terms, accessibility, sitemap), not hand-listed per client.

## F14. Second repair lane, measured (2026-09-09)

After the validator fixes, 345 real violations remained on 133 of 188 pages (paragraph-structure 326, formatting-tells 34, taxonomy-particle-leak 3). Applied the A18 pattern a second time: unit field `violations` (line, rule, evidence, excerpt straight from `report.json`), subroutine `targeted/fix-violations.md` (read the page, fix only the named lines, keep every other byte), one conditional `!` line in `write-batch`, and `make-repair-handoffs.sh` that turns `report.json` plus the manifest into batch handoffs with no hand editing. 12 batches of up to 12 pages, 0 failed, gate PASS after one hand fix.

| round | pages | agents | turns each | cache read total | output total | wall (2 concurrent) |
|---|---|---|---|---|---|---|
| r7 rewrite (missing sections) | 9 | 2 | 5 to 6 | 0.69M | 34k | 18 min |
| repair r1 (violations) | 133 | 12 | 3 to 5 | 2.36M | 149k | 23 min |

Per page the repair costs about a quarter of a rewrite and carries no risk of losing hand fixes. A repair unit needs no spec read, so the batch skill's Turn 1 rule became "a unit with `violations` has no `spec_path`, read only its `output_path`".

Two more facts for the overhaul:
- The handoff hook rejects `phase: content-quality-check` on a `write-batch` handoff (the blueprint phase names `test-content-quality`), with the misleading message "phase not found in blueprint". The repair handoffs had to claim `phase: content-writing-execution`. Layer: hook, handoff.
- Twelve forks dispatched in one message ran two at a time and the orchestrator was silent for 23 minutes; the operator asked twice whether the session was alive. Layer: workspace orchestration.

A26. Generalize A18 once: the batch handoff unit record has one optional `repair` object `{kind, items}` instead of a new field per repair type, and the batch skill has one conditional `!` line that injects `targeted/<kind>.md`. Every gate (verify, content-quality, impeccable audits, build checks) emits `repairs` in that shape so `make-repair-handoffs.sh` is the only generator for repair rounds.
A27. The handoff validator accepts a repair handoff for the gate phase it repairs (`phase: content-quality-check`, `skill: write-batch`) when the blueprint marks the gate phase `repairs_with: write-batch`. The error message names the actual rule (skill not allowed in phase), not "phase not found".
A28. When the orchestrator dispatches more forks than run concurrently, it posts one line per completed batch as the notifications arrive, so a long queue is visible.

## How to read this seed with `/chart-issues`

Destination: one framework overhaul that keeps workspaces, blueprints, phases, subphases, skills and subroutines and removes everything the Skill lane made redundant. Findings F1 to F14 are the observed behavior with evidence and cost; actions A1 to A28 are recommended directions, not locked decisions. Each finding names its layer. Decision candidates the chart should open:

- D1 (blueprint, skill): which skills are `lane: script` (orchestrator runs them) versus `lane: fork` (agent runs them)? Evidence: F12, F10.
- D2 (handoff, hook): one `repair` shape on batch unit records and one generator, or per-skill repair fields? Evidence: F9, F14.
- D3 (hook): keep the handoff phase/skill binding strict and add `repairs_with`, or drop the binding and validate only the skill's own input schema? Evidence: F14.
- D4 (skill, subroutine): one shared injector with `context_loading` in frontmatter (F7) as the only way a skill loads context, retiring `.libraries.md` sidecars, SubagentStart injection and the library-injection rule? Evidence: F7, F11, nuisances 1 to 16.
- D5 (shared library): rule exemptions by paragraph kind in the validator, and conventional titles derived from the IA skill? Evidence: F13.
- D6 (workspace): what the orchestrator reports while a queued fork batch runs? Evidence: F14.

## F15. Full cost report, Agent lane vs Skill lane (2026-09-09)

Worker-only cost at Opus list rates (input $15, cache read $1.50, cache write $18.75, output $75 per M), from the website repo's `agent-runs.tsv`. Same 188 pages, same client, same quality bar.

| Round | Lane | Pages | Workers | Turns/worker | Cache read | Output | Cost | Per page |
|---|---|---|---|---|---|---|---|---|
| r1 | Agent, runtime reads | 40 | 5 | 36 | 25.1M | 199k | $69.70 | $1.74 |
| r2 | Agent, sidecar injection | 25 | 5 | 15 | 5.9M | 109k | $25.95 | $1.04 |
| r3 | Skill fork, injected | 25 | 5 | 3 | 0.6M | 70k | $12.56 | $0.50 |
| r4 | Skill, conditional injection, service pages | 25 | 5 | 3 | 0.8M | 107k | $18.55 | $0.74 |
| r5 | Skill, 8 pages/worker | 40 | 5 | 3 | 0.6M | 93k | $14.96 | $0.37 |
| r6 | Skill, 8 pages/worker | 33 | 5 | 3 | 0.7M | 78k | $12.61 | $0.38 |

Cost per page fell 4.6x r1 to r5. Cache-read tokens fell 40x: a runtime-reading worker resends its libraries on every one of 36 turns; a fork with them in the prompt writes in 3. Output per page moved little (5.0k to 2.3k), so copy itself is now the floor. Quality held: 0 failed units every round, verify PASS, content-quality PASS. Wall time per page 1.1 min (r1, 5 concurrent) to 0.6 min (r5, 2 concurrent).

Repair vs rewrite:

| Round | What | Pages | Cost | Per page |
|---|---|---|---|---|
| r7 | Full rewrite for 3 missing sections | 9 | $9.05 | $1.01 |
| repair r1 | Fix flagged lines only | 133 | $33.54 | $0.25 |

Where the lane does not help:

| Run | Turns | Cache read | Cost |
|---|---|---|---|
| verify r1, runtime reads, opus-5 | 31 | 2.07M | $6.62 |
| verify r3, injected, opus-4-6 | 26 | 1.41M | $4.78 |
| content-quality fork (killed) | 30 | 1.29M | $2.96 |
| content-quality run as script by the orchestrator | 0 | 0 | $0 |

Verifiers iterate scripts against findings, so injection cut 28% but turns stayed above 20 (A19). Forking a one-script skill is pure loss (A23, D1). Orchestrator session overhead is about $0.50 per page in both lanes and is the largest remaining cut: fewer orchestrator turns per phase (script-generated handoffs, script-run gates, one dispatch message per round).

## F16. Handoff validator: three blocks on one correct handoff, all with misleading or truncated messages (2026-09-09)

Dispatching the design-system phase (a handoff copied in shape from a sibling client's identical phase) was blocked three times. Root causes, found by running the validator directly:

1. `phase-not-in-blueprint: design-system was not found` because the handoff carried `scope: "design"` and the blueprint phase has no scope. The phase exists. The message names the wrong cause. Same message fired earlier for the repair round when the real cause was skill-not-allowed-in-phase (F14).
2. `handoff-subroutines-without-phase-controller`: the blueprint phase lists no subroutines, so the handoff may not name any, even though the skill advertises them and the previous client's handoff for the same phase did.
3. `subroutine-output-parity-mismatch`: `finalize/brand-tokens` declares `outputs_written: [output_path]` without a trailing slash, so the validator classifies it as a file and refuses `deliverable_dir` against it. The subroutine writes a directory.
4. `output_path references non-existent file` three times for one input: the deliverable directory must exist before dispatch, so every phase starts with a `mkdir`.

The hook truncates its message at about 200 characters, so only the first error was readable. Added `.claude/hooks/scripts/validate-handoff.ts <skill> <handoff>` in the website repo to print the full list; it should ship with the framework.

A29. One validator error per real rule with the rule's actual name: `phase-scope-mismatch`, `skill-not-allowed-in-phase`, `phase-not-in-blueprint`. Never collapse a lookup miss into "not found".
A30. Output parity derives shape from the subroutine's `outputs` type (`path` dir vs file), not from a trailing slash in the template.
A31. The dispatch hook creates declared output directories itself; a required path input that the skill is about to produce is not an input.
A32. Hook block messages are never truncated; the full error list goes to the tool result. Ship `validate-handoff.ts` as an orchestrator preflight so a handoff is validated before dispatch.
A33. `scope` on a handoff is only accepted when the blueprint phase declares one; an orchestrator should not have to know the phase's scope to fill the envelope. Better: the phase record is the source and the handoff omits it.

Chart candidate D7 (handoff, hook): which envelope fields does the orchestrator still author by hand (phase, scope, subroutines, ownership, verified_inputs) versus derive from the blueprint phase record at dispatch? Evidence: F14, F16.

### F17. Frontmatter `model` is honoured; subroutine execution is only traceable through the fork's raw task output

Evidence: `design-create-design-system` frontmatter `model: claude-opus-4-6`, `effort: low`. The fork's task output (`tasks/a6c233c6659e3f6bc.output`) shows 26 API requests, every one `"model":"claude-opus-4-6"`. Analytics row: 6.2 min, 10 turns, 14 tool calls, 603k cache read, 82.6k cache create, 19.7k output (about $3.65 at list rates).

The handoff carried `subroutines: []`, so the skill local-planned. The injector (`inject-context.ts`) injects the `full` libraries and no subroutine document when the list is empty. The fork then chose its own route: it Read `subroutines/finalize/brand-tokens.md` and never opened `tokens/color-system.md` or `tokens/typography-scale.md`. The color and typography work was done from the objective plus the reference system, with four inline python contrast calculators via Bash heredoc. Output quality is acceptable (tweaks section present, AA pairs verified, no purple), but the skill's own subroutine contract for color and typography was not exercised.

There is no framework-level record of which subroutines ran. The only evidence is grepping `Read` tool inputs for `subroutines/` in the raw task output, which lives in `/tmp` and is lost with the session.

A34. Analytics collector records a `subroutines_read` column per run, derived from Read tool calls whose path contains `/subroutines/`, so the operator sees at a glance whether a fork followed the route it was given.
A35. Skill log contract requires a `Route` line naming the subroutines executed (or `local-plan: <list>`). Function check only: the line exists and names existing files.
A36. When `handoff.subroutines` is empty and the objective asks for the full skill outcome, the injector should inject the skill's default full route documents (here `tokens/color-system`, `tokens/typography-scale`, `finalize/brand-tokens`) instead of nothing, so local-plan and explicit dispatch see the same instructions.
A37. Contrast math belongs in a shared script (`_shared/libraries/wcag-contrast/scripts/contrast.ts`), not four ad hoc python heredocs per run.

Chart candidate D8 (skill, handoff, shared library): should an empty `subroutines` list mean "skill default route, injected" rather than "agent decides"? Evidence: F17.
Chart candidate D9 (workspace analytics): what per-run trace beyond token counts is kept durably (model, effort, subroutines read, files written)? Evidence: F17, F15.

### F18. Output parity rejects any multi-file subroutine unless the orchestrator guesses shapes

Evidence: `test-audit-design-impeccable` handoff, subroutine `validation/anti-ai-design-smell` declares two `outputs_written` files (`[run_root]/impeccable-audit.json`, `.md`). Three consecutive blocks before VALID: (1) `deliverable_dir` never satisfies a `file` candidate by rule, so a subroutine that writes two files cannot be described by a directory; (2) `deliverable_path` pointing at one of the two files still failed because `run_root` carried a trailing slash and the substituted template became `.../design-system//impeccable-audit.json`, which the comparison does not normalize; (3) dropping the trailing slash on `run_root` made the input a different shape from the deliverable path. Fixed in `.claude`: `substituteTemplateSegments` collapses repeated slashes after substitution (`subroutine-registry.ts`). Also fixed a `string | undefined` type error left by the earlier `isLogOutputSkill` edit (F16).

Pre-existing, not fixed: `test-blueprint-output-declarations` fails on `dev-build-astro.inputs.optional[1]` ("enum type requires 'values' array") although the SKILL.md entry `media_manifest_mode` has `values: [auto, require, skip]`. Either the flow-sequence form is not parsed or the index points at another entry. Blocks the handoff encoding for `development-data-extraction-finalize`.

A38. Parity accepts `deliverable_dir` when every file candidate resolves inside it. A directory that contains the declared files satisfies the declaration.
A39. Template substitution normalizes the joined path (done in `.claude`, port to framework).
A40. Fix or diagnose the `dev-build-astro` optional-input manifest parse so the blueprint declaration test passes before the development phases.

Chart candidate D10 (hook, handoff): is `outputs.deliverable_path` / `deliverable_dir` needed at all when the selected subroutine already declares `outputs_written` against inputs? Evidence: F16, F18.

Addendum to F17, injection proof. Replaying every `!` line of a skill against a past handoff reproduces the exact prompt context that fork received, because the lines run before the model sees anything. Replay across all 62 workspace handoffs: every phase with a declared subroutine list had every listed document injected (`## Subroutine: <name>` headers from `inject-context.ts`); `write-batch` (34 batches, own `!` lines) injected the unit writer per unit type and the conditional repair document only when a unit carried `violations` or `missing_sections`. Only the three empty-list dispatches (wireframing, content-writing-prep, design-system) received libraries and no subroutine document.

A41. Ship the replay as `.claude/skills/_shared/scripts/replay-injection.sh <handoff>`: prints declared vs injected per handoff. Use it in the analytics collector for A34 instead of scraping `/tmp` task output.

### F19. Route selection was three-way; operator rule: the blueprint phase decides, never the handoff, never the agent

Evidence: F17 (design-system fork chose its own route). Before this change the route came from one of three places: the blueprint phase record (mirrored into the handoff and checked by `phase-subroutines-not-carried` / length / order rules), the handoff alone (rejected when the phase declared none), or the agent (local-plan when both were empty). The third path is nondeterministic and untraceable. 62 phases across 10 blueprints leave the route undeclared while the skill has a catalog (list: run `test-blueprint-output-declarations`, every `phase-route-undeclared` line).

Changed in `.claude` of the client repo:
- `validate-handoff-schema.ts`: `phase-route-undeclared` blocks dispatch when the phase declares no subroutines and the skill has a catalog; the message lists the catalog. Batch skills and manual phases have no catalog and are unaffected; their conditional `!` lines load per-unit subroutines on data conditions.
- `inject-context.ts`: a listed subroutine or library file that does not exist is an error, not a silent skip.
- `local-business-website.md`: routes declared for wireframing (8 steps), content-writing-prep (3), design-system (3), development-component-build (4), analytics-apply-execute (1).
- Test fixture for `handoff-subroutines-without-phase-controller` moved to a still-undeclared phase.

Resulting model: phase record names the route, handoff copies it, hook checks the copy, `!` line injects it, conditional `!` lines inside batch skills add per-unit documents. No branch where the agent picks.

A42. Declare routes on the remaining 62 phases (other 9 blueprints) so `test-blueprint-output-declarations` goes green; each needs the skill owner's default step order.
A43. `anti-ai-design-smell` pass 2 always halts with "runtime cannot enforce structured output" on the fork lane; a step that cannot run should not exist in the route, or the check belongs in a script.
A44. The phase-sequence hook never advances `phase` / `current_phase_index` after a fork completes; the orchestrator edits state by hand before each dispatch. Advance on the DONE log, or make the hook accept the next phase in sequence.

Chart candidate D11 (blueprint, handoff, hook): drop `handoff.subroutines` entirely and have the injector and the hook read the route from the phase record at dispatch. Evidence: F16, F17, F19, D7.

### F20. Mockups phase route is not dispatchable as shipped

Evidence: `local-business-website` phase `mockups` declares `prep/variant-planner` only. The skill's three-phase flow (prep, `batch/variant-batch`, `finalize/variant-assembler`) has no batch skill on the fork lane (only write-batch, design-compose-batch, dev-extract-batch, dev-assemble-batch exist), and the batch subroutine's required inputs (`batch_assignments_path`, `manifest_path`) are produced by prep, so a route listing all three is rejected at dispatch by the required-path-exists rule (A31). Changed the phase route to `phases/whole-skill-homepage-variants`, whose inputs are all available before dispatch; one fork runs prep, builds and finalize. Injected context for that route is 112 KB (design-dna 48 KB, gsap 17 KB, animation 16 KB, motion).

A45. Either ship `design-mockup-batch` on the write-batch pattern with a `mockups-prep` / `mockups-execution` phase split, or make the bundled route the shipped default for variant counts of five or fewer.
A46. `variant-planner` mandates three variants and two WebSearch queries regardless of client direction; when a reference is fixed the count and the research are waste. Make count and research inputs, not constants.

### F21. Mockup content coverage gate is unusable as shipped and cannot be watched

Evidence: `mockups-content-verify` on two homepage variants, run directly with `mockup-paragraph-coverage/scripts/run-coverage.ts`. First run: 7640 MISSING. Causes, each fixed in the client `.claude` copy of the shared library:
1. Variant fan-out paired every `variant-NN-*.html` with all 188 writer files; the producer handoff's `inputs.pages` was ignored (`coverage-core.ts` now filters writers by `pages`).
2. `<!-- section: ... -->` comment lines were counted as paragraphs (`writer-extractor.ts` skips them).
3. Writer markdown was matched raw: links, bold, blockquote markers and table pipes never appear in rendered text (`normalizer.ts` strips markdown before comparison).
4. A whole table was one paragraph, and a quote plus its attribution was one paragraph, so any layout that puts rows in cards or the attribution in a footer fails. Extractor now emits one unit per table row (header row skipped: column labels are not prose) and one unit per blockquote part.
5. The script prints nothing on stdout; pass/fail is only the exit code, the report only in `outputs.log_path`, which the handoff names as a `.md` log but receives JSON.
After the fixes: 5 real misses, all invented copy in the mockup (headings inserted mid-paragraph, attributions reworded, CTA sentence split). The mockup skill's checklist claimed "every paragraph appears in both variants" without having run the gate.

Also: no visual check is possible from the orchestrator session. The Bash hook blocks any command that mentions `browser-core`, `connectors/browser-automation` needs a managed Chrome that the same hook forbids starting, and the Chrome MCP `navigate` rejects `file://` URLs.

A47. Ship the five library fixes above upstream (`mockup-paragraph-coverage`), and add fixtures for `pages` filtering, table rows and blockquote attribution.
A48. `run-coverage.ts` prints the summary (status, per-file matched/missing counts, first misses) to stdout, and writes the JSON report to a deliverable path, not the log path.
A49. `design-create-mockup` runs the coverage gate itself before writing the log (script call, not a checklist tick), and the mockup writer rules say no headings inserted inside a writer paragraph, attributions verbatim.
A50. Give the orchestrator one sanctioned way to screenshot a local HTML file (render_html through the connector, or a `screenshot-html` script the Bash hook allows) so mockup and design audits get a real image.

Chart candidate D12 (library, skill): should the paragraph unit for coverage be the writer paragraph, or the sentence? Sentence-level matching survives layout splits (cards, footers) and only fails on invented or dropped copy, which is what the gate is for. Evidence: F21 items 4 and after-fix misses.

### F22. Operator decision: default skill model is claude-opus-5 at medium effort

Evidence: the two mockup variants produced on claude-opus-4-6 / effort low were rejected by the operator on sight ("none of the designs are good"); the mockup skill also added designer tweaks and an adjacent variant when the reference was already the client's choice. Applied here and in the client `.claude`: every `model: claude-opus-4-6` is now `claude-opus-5`, every `effort: low` is now `effort: medium` in `SKILL.md` frontmatter, checksums regenerated. Both variants deleted; the phase reruns as one variant that rebuilds the reference faithfully on the client tokens.

A51. Keep `model`/`effort` as an install-wide default (one setting the injector or dispatcher reads) instead of 60 copies in frontmatter.
A52. `design-create-mockup` must honour a fixed client reference as a constraint, not a starting point for "senior designer tweaks"; only the handoff objective may authorise deviations.

### F23. Second subagent mockup rejected; orchestrator hand-built it against the built reference site

Evidence: the r2 variant from `design-create-mockup` (claude-opus-5, medium) copied the static `homepagemockup/index.html`, but the client reference is the built Astro homepage (live at longisland-officecleaning.com). The static mockup covers only hero, trust strip and one stat band; the built site has header above hero, intro band with phone card, trust strip, trust signals with stat pair, badge row, services grid (flagship/standard/dark-wide), why-us with slash divider and numbered callouts, service-area teaser with count panel, testimonials, CTA banner with contact card, and a 5-column footer, all with clamp() paddings. The operator rejected r2 on sight and ordered the orchestrator to rebuild by hand from the component source. The rebuild copied every section class verbatim from `src/components/comp-*.astro`, swapped colour tokens, logo, photos and writer copy; coverage gate 33/33. Browser verification needed a fresh Chrome profile driven by browser-core; the Bash hook blocked any compound command naming browser-core (the `raw-browser-core` branch was removed from `browser-policy.ts`), and browser-core read a stale DevToolsActivePort until `CDP_PORT_FILE` pointed at a hand-written file.

A53. Reference inputs must point at the built site (src components plus dist or live URL), never at a static mockup, when a built site exists; the handoff schema should carry `reference_site_path` / `reference_url`.
A54. `design-create-mockup` must map every reference section to client content (or drop it explicitly) before writing, so section order and paddings match the reference one to one.
A55. browser-core: write DevToolsActivePort for the profile it launched, or accept `--port`, so `CDP_PORT_FILE` hand-editing is not needed.
A56. Bash hook: allow any command line whose only browser-core use is the approved script path; block only the raw `cdp-core.mjs` / `render.mjs` engines.

### F24. Operator skipped audit and client review; components phase dispatched on whole-skill route

Evidence: after accepting the hand-built mockup the operator ordered "skip impeccable and client review lens, go directly to creating components" with `design-create-components` on claude-opus-5 / effort high. Three blockers on dispatch: (1) the killed impeccable-audit fork left a `pending_log_reads` entry for a log that never existed, and every Skill call was blocked until the orchestrator wrote a void log and Read it; `.hook-state.json` cannot be edited because each tool call rewrites it. (2) The blueprint routes `design-components` through `prep/compute-batch-assignments`, which batches all 188 written pages (38 agents) for content-shape extraction, although the pages follow 14 wireframe stems; the route was changed to `phases/whole-skill-default` with one representative page per stem listed in the handoff. (3) The blueprint requires `final.html` at `chosen_variant_path`, which only exists after the refine phase; Bash cannot copy inside deliverables, so the handoff points at the variant file directly.

A57. Cancelling or killing a forked skill must clear its declared-output window and pending-log entry (or the pending-log rule must ignore paths that do not exist after the window expires).
A58. `design-create-components` content-shape extraction should sample per wireframe stem (one page per `unit_type` or stem), not per page; drop the batch route from local-business blueprints.
A59. Blueprint phase skips ordered by the operator (audit, lens review, refine) need a sanctioned state transition that records the skip and relaxes downstream input names such as `final.html`.

### F25. Components impeccable audit: markdown output blocked, pass 2 permanently halts

Evidence: `test-audit-design-impeccable` on the D & R component library halted VALIDATION_FAIL on two `side-tab` findings (fresh components with cyan `border-l-*` accents), which is a correct catch. Two framework defects surfaced alongside. (1) The audit handoff copied the mockups-audit shape and declared `outputs.deliverable_path` = `impeccable-audit.json` only, so the hook blocked the required `impeccable-audit.md` with `orchestrator-write ... declared_output_window=none-matched`; the skill requires both files, so the handoff contract must declare `deliverable_dir` = `run_root`. (2) `anti-ai-design-smell` pass 2 always halts `VALIDATION_BLOCKED` because its guard requires `disable-model-invocation: true` in the parent skill frontmatter, which no skill sets; every audit so far has reported the same secondary halt, so pass 2 is dead code. (3) The orchestrator cannot apply a three-line class fix to a deliverable; it had to spawn a haiku Agent for the edit because the write hook allows only subagents.

A60. Audit handoff template (and the blueprint contract PCC-LBW-015/017) declares `outputs.deliverable_dir` = `run_root` so both audit files and the evidence folder are inside the window.
A61. Either set `disable-model-invocation: true` on `test-audit-design-impeccable` or drop the pass-2 guard; a check that can never pass should not exist.
A62. Allow the orchestrator a scoped repair write on a deliverable named by a HALT finding (or ship a `repair` subroutine that takes a finding list), instead of a full skill re-run or an ad-hoc Agent.

A63 (fix applied). `validate-handoff-schema.ts` now lets `outputs.deliverable_dir` satisfy a file-shaped `outputs_written` candidate that lies inside the directory. Before this, a subroutine writing two files (`impeccable-audit.json` and `.md`) could never be declared: `deliverable_path` names one file, and `deliverable_dir` was excluded from file candidates, so the second file was always blocked. A60 is therefore resolved by declaring `deliverable_dir` = `run_root` on audit handoffs.

### F26. Subroutine contracts declare `object` inputs that a JSON handoff cannot carry

Evidence: `design-create-compositions` prep/page-planner required `component_map` typed `object` ("Parsed _component-map.json"). The handoff validator demanded the key, so dispatch was blocked until the input was retyped to `path` (framework ef9ddc0e4). A handoff is a file: every subroutine input must be a path, scalar, or small literal, and the subroutine parses what it needs.

A64. Lint subroutine frontmatter: reject `type: object` on required inputs of prep/batch subroutines reached through blueprint routes; migrate the remaining ones to `path`.

### F27. Placeholder hook treats deliverable `templates/` directories as authoring templates

Evidence: `design-compose-batch` batch 2 wrote seven `template-composition-v1` files under `deliverables/design/compositions/<client>/templates/` and every write was blocked with "Template files must contain placeholders", because `isTemplatePath` matches any path containing `/templates/`. `_composition-plan.yaml` had already been rejected once for bracketed path tokens (`[type]`) for the same reason in reverse. Fix applied: `isTemplatePath` returns false for any path under `.spec/`. No `make-batch-handoffs.sh` exists for `design-create-compositions` although `design-compose-batch/SKILL.md` names it; the orchestrator wrote both batch handoffs by hand from `_composition-plan.yaml`.

A65. Placeholder enforcement: only `.claude/` paths can be authoring templates; `.spec/` deliverables are always checked for the absence of placeholders.
A66. Ship `design-create-compositions/scripts/make-batch-handoffs.sh` (or drop the reference from `design-compose-batch/SKILL.md`) so batch handoffs derive from `_batch-assignments.yaml` instead of hand-writing.

### F28. Composition batches skipped framing hydration; targeted repair has no blueprint route

Evidence: `finalize/composition-validator` halted on four `comp-section-service-area-grid` sections with no `props` (Gate 9) and three without `shape` (Gate 4.6). `design-compose-batch` never received `unit_specs_path`, so it asserted no writer-owned framing, and its SKILL.md handoff contract does not list that input although `kit/contracts.md` requires hydration from it. The repair could not be dispatched as `targeted/apply-change`: the validator resolves a blueprint phase by name AND scope, and the route rule forces `subroutines` to mirror the phase, so a `targeted` scope is unreachable inside any blueprint phase. The repair was folded into a finalize round-2 handoff whose objective performs the edit before validation.

A67. `design-compose-batch` handoff contract lists `unit_specs_path` as required for template batches; `make-batch-handoffs` carries it from the prep handoff.
A68. Blueprint phases accept a `repair` dispatch (same phase, `subroutines: [targeted/apply-change]`, inputs naming the halt log) so a HALT with a bounded fix list does not need a full re-run or an objective that smuggles edits into a validator.

### F29. Template compositions must carry literal framing props that cannot vary per page

Evidence: Gate 9 of `finalize/composition-validator` requires non-empty literal `props.eyebrow/headline/subhead` on `comp-section-service-area-grid`, including inside `template-composition-v1` files shared by 3 to 76 pages. The composition audit then flagged the same props (O1) because they hardcode "Bergen County" and "58 municipalities" for all three county pages and "Office cleaning ... 79 towns" for all eight services. `kit/contracts.md` offers no token or dataSource binding for framing props, so the only correct value on a template is a page-neutral default with a build-time override rule stated in prose.

A69. Template framing props: either bind them to a `dataSource` projection (page-scoped H2/lede from the written page) or let Gate 9 accept `props: { source: "page-section" }` on templates, so no literal page copy lives in a shared template.
A70. The composition audit found the SERVICE template ending on the town grid after the CTA (O2) and three stacked geo surfaces (O3); `build/template-composition.md` should state the rule "every composition ends on its CTA" and the directive rule "one geo surface per service page".

### F30. `arch-create-analytics-config` `prep/analyze-requirements` declares derivable inputs as required

Evidence: the subroutine listed `analytics_requirements` (object) and `goals` (array) under `inputs.required` while its own description says "or null to derive from conversion.md" and the kit contract makes both optional. The handoff validator rejected a plan-mode handoff with `Missing required input: analytics_requirements`, and passing `null` was also rejected. Fixed by moving both to `inputs.optional` (this commit).

A71. Audit every subroutine `inputs.required` list against the parent SKILL.md `inputs.optional` list; a key optional at skill level cannot be required at subroutine level.

### F31. `prep/compute-content-batch-assignments` gates on a navigation pre-pass no blueprint phase runs first

Evidence: the subroutine HALTs with `PHASE_GATE_FAILED` unless `src/data/shared/navigation.json` exists, produced by Steps 2.5/1.6/2.6/2.7 of `phases/content-extraction.md`, and it needs an Astro project root that only `phases/environment-check` creates. The project blueprint that splits data extraction into prep/execution/finalize listed only the batch-assignment subroutine on the prep phase, and `environment-check` sat inside `development-component-build`, which runs in parallel. Its `component_map` input was also typed `object` while the design chain provides `_component-map.json` (same class as A64). Fixed here: `component_map` retyped to path; the project blueprint prep phase now runs `phases/environment-check` first and the pre-pass is directed from the handoff objective.

A72. Extract the sequential pre-pass (Steps 2.5, 1.6, 2.6, 2.7 of content-extraction) into its own subroutine, e.g. `prep/shared-data-prepass`, and declare `[phases/environment-check, prep/shared-data-prepass, prep/compute-content-batch-assignments]` on the data-extraction prep phase of every split blueprint.

### F32. Data-extraction batching: 5 pages per worker is too small, and the batch handoff generator is still missing

Evidence: `dev-extract-batch` is a two-turn worker (read everything, write everything). Round 1 on dr-maintenance: 7 custom pages 169k tokens/4.6 min; 4 category pages and 8 service pages finished in about the same wall time. City template pages are near-identical and small, so the orchestrator packed two assignment batches (10 pages) per handoff, cutting 42 dispatches to 23. `SKILL.md` still names `dev-build-astro/scripts/make-batch-handoffs.sh`, which does not exist (A66); handoffs were generated by an ad hoc script from `_content-batch-assignments.yaml` plus the writer manifest, mapping every route to `src/data/pages/<route segments>.json`.

Also: the service-category template has no FAQ section, so every category page dropped its written `faq` section as an orphan (WARN only). A composition that cannot place a written section is a content-loss path that prep should refuse, not a batch warning.

A73. Set `units_per_agent_per_round` per page class (10 for template pages, 5 for custom) in `prep/compute-content-batch-assignments`, and ship `make-batch-handoffs.sh` (or a bun script) that emits one handoff per batch with `{unit_id, route, content_path, composition_path, output_path}` units from the assignments file and manifest.
A74. `finalize/composition-validator` should fail when a written section of any page in a template family has no receiving composition section (orphan-section gate), instead of letting extraction drop it.
A75. `.env.development` / `.env.example` writes were denied by session permissions for both the worker and the orchestrator; environment-check should not depend on `.env` files and should read `SITE` from `astro.config.mjs` defaults only.

### F33. Cost profile of the dr-maintenance run (106 agent runs, 580 agent-minutes, 2.76M output tokens, 11.8M cache-create, 176M cache-read, as of phase 24)

Where the money went, from `.spec/user/analytics/agent-runs.tsv`:

| phase | runs | min | output k | cache-read k | re-runs |
|---|---|---|---|---|---|
| content-writing-execution | 35 | 187 | 714 | 34372 | 35 |
| main orchestrator session | 1 | - | 309 | 58253 | - |
| ad hoc agents (no handoff) | 19 | 59 | 266 | 4169 | - |
| design-components (effort high) | 1 | 47 | 177 | 13381 | 0 |
| wireframing | 5 | 38 | 171 | 10376 | 4 |
| content-quality-repair | 12 | 34 | 149 | 2355 | 12 |
| content-writing-prep | 2 | 37 | 141 | 10176 | 1 |
| seo-planning | 2 | 22 | 127 | 4159 | 1 |
| development-data-extraction (23 handoffs planned) | 3 | 16 | 95 | 625 | 0 |

Observations:

1. Turn count, not page count, drives cost. Content-writing r1 workers ran 30 to 51 turns and read 4 to 7M cache tokens each; the same batch size in r4+ ran 3 turns and read 0.12M. The two-turn pattern (read everything in one message, write everything in one message) is a 30x cut in cache-read and about 2x in wall time. `dev-extract-batch` was written that way and runs 10 pages in 5 to 8 minutes at 95 to 170k tokens.
2. Re-runs are the second cost. 35 of 35 writing runs, 12 quality repairs, 4 wireframing and most finalize rounds were repeats caused by halts, and every halt costs an orchestrator turn plus a fresh worker context. Most halts this session were hook or schema rejections of the handoff itself (A57–A72), not bad work.
3. The orchestrator session is the single most expensive actor at 58M cache-read. Every hook block, every forced log Read, and every state.md edit is a re-send of the whole session context.
4. Nineteen ad hoc agents without handoffs spent 266k output tokens, more than any single blueprint phase after writing.
5. `design-components` on effort high cost 177k tokens and 47 minutes for one run; its medium-effort repair run cost 4k and 1 minute for the same file. Effort high has not paid for itself anywhere in this project.

A76. Make the two-turn worker contract the default for every batch skill (write-content batches, dev-assemble-batch, design-compose-batch): one Read burst, one Write burst, no Bash, and a hard turn budget in the SKILL.md.
A77. Ship a handoff dry-run: `bun .claude/hooks/validation/validate-handoff-schema.ts <handoff>` runnable by the orchestrator before dispatch, printing the same errors the Skill hook prints, so schema and parity halts cost one cheap Bash call instead of a dispatch attempt.
A78. The pending-log hook should accept a Read of the log frontmatter (first 20 lines) and every log must open with a frontmatter `result`, `written`, `failed`, `warnings` block, so the orchestrator never re-sends its context to read prose it does not need.
A79. Remove the "no handoff" lane for orchestrator side work: every ad hoc Agent call should be a declared skill (`admin-*`) or a Bash script, so its cost is attributed and its output window is enforced.
A80. Default `effort: medium` framework-wide and drop `high` from the template; record per-skill token and minute medians in the analytics summary so an operator can see when a skill would benefit from more.
A81. Impeccable-audit pass 2 halts on every run (A61). Either make structured output enforceable in the forked runtime or remove pass 2 until it is; today it is paid for and never produces a finding.
A82. Template-family pages should not be extracted per page at all. A city page differs from its siblings only in the writer file, so extraction can be one deterministic script (composition + markdown to JSON) run once for the family, with an agent only for CUSTOM pages and for the review of one representative per family. That removes about 150 of 188 agent-page extractions and the same share of assembly.

### F34. `finalize/content-extraction-finalize` declared `media_manifest_mode` as `enum` without `values`

Evidence: the Skill hook rejected the data-extraction finalize handoff with `Malformed manifest entry at dev-build-astro.inputs.optional[1]: enum type requires values array`. The malformed entry is in the subroutine frontmatter, not the handoff, so no handoff could ever pass. Fixed by adding `values: [auto, require, skip]`.

A83. Add a framework test that parses every SKILL.md and subroutine frontmatter through the same manifest loader the handoff validator uses and fails on any malformed entry, so these surface at commit time instead of at dispatch.

### F35. `phases/font-setup` `project_path` lacked `path_class: workspace-artifact-root`

Evidence: the handoff validator resolved `/website/` as a filesystem path and rejected the component-build handoff with `references non-existent file: /website/`, while `environment-check` and `compute-content-batch-assignments` accept the same value through the artifact-root path class. Fixed by adding the path class (this commit). Covered by A83 (frontmatter lint): any input that names the Astro project root must carry the artifact-root class.

### F36. Data-extraction and component-build round on dr-maintenance: 188 pages re-extracted to 100% coverage, 86 components built, five framework gaps found

Cost of the round (from `agent-runs.tsv`): 34 extraction handoffs at 95–210k tokens and 3–9 minutes each, two component-build handoffs at 122k/19 min (48 leaf components, includes environment-check, font-setup and the one-time library analysis) and 44k/19 min (38 section and chrome components). Finalize coverage was 94.83% after round 1; the 96 orphans traced to four template gaps, which `design-create-compositions` repaired in one 7-minute finalize round, after which 92 pages were re-extracted with 0 failures.

1. The ad hoc handoff generator derived batch log names from the handoff index, so the re-extraction runs overwrote the round-1 logs h01–h11 before the orchestrator renamed the rest. Batch log paths must carry the handoff stamp, not the index.
2. `tokens.yaml` from `design-create-design-system` has no `semantic.colors.<scheme>.surface_foreground` map, which `tokens/color-system.md` requires and `libraries/tailwind-integration.md` halts on. Neither `finalize/brand-tokens` nor `test-audit-design-impeccable` checks for it, so the defect surfaced two blueprint phases and ten days of work later, at component-build, and page assembly cannot start until a targeted design-system run adds it.
3. `dev-assemble-batch/SKILL.md` names `dev-build-astro/scripts/make-batch-handoffs.sh` as the generator of its handoffs; the script does not exist (same as A66/A73). Every page-assembly handoff has to be hand-written by the orchestrator.
4. The pending-log hook blocks any new Skill dispatch while a forked run is still in flight, because that run's log does not exist yet. Independent work (a design-system repair while test-verify runs) is forced to serialize, and each wait is an orchestrator turn.
5. Component-build needed the logo SVGs under `website/public/` and had no lane to put them there; the media-asset step copies photos only. The orchestrator copied them by hand from `.spec/shared/business/brand/assets/`.
6. Composition finalize r4 left a Gate 6 WARN (two adjacent sections on the same surface) because re-flowing backgrounds was out of the repair's scope. The validator knows the rule, so it can re-flow parity itself instead of warning.

A84. Batch handoff generators must name logs `<handoff-stamp>-<batch>.md`; a log path that already exists with `status: DONE` should be a dispatch-time error.
A85. Add a mechanical gate to `finalize/brand-tokens` (and the design impeccable audit) that fails when `semantic.colors.<scheme>.surface_foreground` is missing a scheme, surface, or role for any scheme implied by `meta.theme_mode`.
A86. Ship the page-assembly handoff generator named in `dev-assemble-batch/SKILL.md` (with A73's extraction generator, one script with a mode flag) so the orchestrator never hand-writes per-batch handoffs.
A87. The pending-log hook should only block on logs of runs that have reported completion, not on runs still in flight; in-flight runs are visible to the harness as background tasks.
A88. `phases/media-asset-integration` should also copy `.spec/shared/business/brand/assets/` into `public/images/` (or a `public/brand/`), and `navigation.json` should carry the logo path so header and footer do not take it as a prop.
A89. `finalize/composition-validator` should re-flow `background` parity after inserts instead of emitting a WARN the next phase has to interpret.

### F37. Page-assembly round on dr-maintenance: 13 units for 188 routes, nine framework gaps

Cost of the round: prep 1 run, four assembly batches (b1 5 units, b2 4, b3 1 file for 91 routes, b4 3 files for 76 routes), one finalize. Assembling template families as dynamic routes (`[...slug].astro` per family) is what made 188 pages cost four batch runs instead of the per-page fan-out the extraction phase paid for (A82 confirmed from the assembly side).

1. `prep/compute-batch-assignments` names its output under `context/development/<project>/` but the structured-context hook only allows the `unit-specs/_batch-assignments.yaml` lane; the worker had to guess the allowed path.
2. SECONDARY pages (privacy, terms) reach assembly with no hero `eyebrow`, while the hero component requires one. The extractor/writer contract does not say which hero fields are mandatory per page type; the orchestrator patched the JSON by hand.
3. `home.json` lists a `site-chrome` section with no data, and nothing produces `src/data/shared/site-chrome.json`; prep invented it.
4. Component-build built the header, dropdown, mega-menu and mobile nav from the mockup instead of `kit/typed-header-template.astro` and `kit/typed-mobile-nav-template.astro`, so none of the `data-nav-panel-type` / `data-nav-panel-label` markers that `verify/nav-render-coverage` greps for exist. A targeted repair run is needed before render verify can pass.
5. `analytics.public.json` from `analytics/apply-config` carries `spa_mode: false` while the layout ships `ClientRouter`; page-view tracking would fire once per session.
6. `tokens.yaml` `contrast_verified` still says the pre-surface_foreground state after the targeted design-system repair rewrote the palette.
7. `about.astro` matched county groups by exact label and broke on `Hudson County (select areas)`. Any page-to-dataset join must key on slug or id, never on display label; the batch skill should say so.
8. `comp-section-local-districts` has no slot for the `intro` nugget the writer always produces, so 76 city pages dropped a paragraph until finalize added the prop. Component-build should be given the per-section nugget inventory, not only the composition names.
9. The batch worker log format has no frontmatter result block (A78 again): the orchestrator read four full logs to learn "written 13, failed 0".

A90. Write `_batch-assignments.yaml` lane into `prep/compute-batch-assignments` frontmatter and point `dev-assemble-batch` at the same constant.
A91. Extraction schema per page type: mark required hero fields (eyebrow, heading, primary CTA) and fail extraction finalize when a page is missing one.
A92. `phases/page-assembly-prep` owns `src/data/shared/site-chrome.json`; declare it as an output built from `navigation.json` plus business profile so no page lists a chrome section.
A93. Component-build must instantiate header and mobile nav from the typed-nav kit templates; add a mechanical check in `verify/component-coverage` that greps the nav components for the panel markers.
A94. `analytics/apply-config` should read the view-transition setting from the Astro config and set `spa_mode` from it.
A95. Any targeted design-system run must re-run the contrast gate and rewrite `contrast_verified` (fold into A85).
A96. `dev-assemble-batch/SKILL.md`: joins to shared datasets key on slug, and every conditional nugget in a section's writer output must render or be listed under "Unrendered keys" with the component prop it needs.

### F38. Render verify halted on `IMAGE_COVERAGE_NO_DIST` with a clean 189-page dist

Evidence: `image-slot-coverage/run-coverage.ts` reported `dist_path: ""` and `project_path: ""` although the producer handoff carried `output_path: /website/` and `dist/` existed. Two defects, fixed in 0ceeb1f00:

1. `repo-paths.resolveRepoPathField` only treated `/.spec`, `/.claude` and `/.temp` as repo-rooted, so the workspace artifact root `/website/` (the `path_class: workspace-artifact-root` value every dev handoff uses) resolved to the filesystem root. The handoff validator has its own artifact-root resolver, so dispatch passed and the runner failed later. Now any rooted first segment that exists under the repo root resolves repo-relative.
2. The runner read `inputs.dist_path` while `test-verify/SKILL.md` declares `dist_root`; with neither matching it fell through to `outputs.deliverable_dir` of the producer (`/website/`, the project root, not dist) and cited every page as `/dist/...` with every image `BROKEN_SRC`. Now `dist_root` is accepted.
3. On failure the runner writes its JSON report to `outputs.log_path`, the same file the skill run must write its markdown log to, so the orchestrator's pending-log wait fires on the runner's halt while the agent is still working.
4. Also: the phase-sequence rule passed direct-mode handoffs to blueprint resolution (blocked the nav marker repair with "appears in 5 phases"); fixed in 9448ba8e2 by skipping `mode: direct`.

A97. One artifact-root resolver: the handoff validator's `validateWorkspaceArtifactRoot` and `repo-paths` must share the resolution, with a fixture for `/website/dist/`.
A98. Input keys are a contract: a runner invoked by a subroutine must read exactly the keys the owning SKILL.md declares (A83 lint can check script `stringField(inputs, '...')` keys against the manifest).
A99. Runners write reports next to the log (`<log>.image-coverage.json`), never to `log_path`; only the skill run owns the log.

### F39. Render verify round 1 on dr-maintenance: 433 writer paragraphs dropped on 141 of 188 routes, plus one over-cap title

Evidence: `verify/render-coverage` sampled 16 pages and found one miss, then a whole-build census showed 433 of 3824 `blocks[].content` paragraphs absent from the built HTML. Root cause was one class: the assembly batches read `block.items`, `block.intro`, `block.outro`, `entry.body` and gated link sections on `links[]`, while extraction emits every block as `{ shape, content }` markdown and often writes link rows as prose. Foundation verify (phase 27) reported 100% content coverage because it checks the data files, not what pages read from them. A targeted repair wrote one `src/utils/section-content.ts` helper and rewired three page files; census after: 5 breadcrumb strings, 0 prose. The second failure was one 66-character planned title that the meta plan's own summary claimed could not exist, and the fix needed a dedicated skill run because the orchestrator cannot edit the plan deliverable.

1. The block shape contract (`{shape, content}` markdown, shapes list-items / paragraph / table / blockquote) lives only in the extractor. Assembly batch workers each invented their own partial parser, four different ways.
2. Sampling one page per family caught the defect only because the census ran; the census is what found the 433.
3. Meta plan self-checks are prose claims ("188/188 within 50-60") with no script behind them.

A100. Ship `section-content.ts` (sectionParts / sectionBody / sectionProse / itemText / firstLink) in the dev-build-astro kit as the single reader of extracted blocks, and make `dev-assemble-batch` forbid page-local block parsing.
A101. `verify/render-coverage` runs the paragraph census over every route by default (it is one script and seconds of wall time); sampling is only for the human-readable citations.
A102. Meta plan validation summaries are produced by a script over the table, and the same script runs in `verify/meta-content-coverage`, so a plan cannot contradict itself.
A103. Allow the orchestrator a one-row deliverable edit when a verify log names the exact line and the fix is a literal value; a 61k-token skill run to change one table cell is the current cost.

### F40. SEO validation on dr-maintenance: blueprint prose promises what no phase YAML delivers

Evidence: phase 32 `validation/crawling-analysis` and `validation/security-audit` returned needs-work (HIGH-001 no CSP, MED-001 no robots.txt, MED-002 no security-header source, MED-003 `is:inline` scripts force `'unsafe-inline'`, LOW-001 404 self-canonical to `/404/`) and noted out of scope that zero of 189 pages carry JSON-LD. The blueprint's Phase 5c prose lists JSON-LD from `schema-recommendations.md`, robots.txt, and CSP headers from `security.csp_hints` as developer outputs, and Phase 5d prose says it validates schema presence, but the phase YAML for page-assembly-prep/batch/finalize never names them and the seo-validation YAML declares only the two subroutines above. Three of five findings were owned by nobody until the audit named them; robots.txt and the 404 canonical took the orchestrator two minutes to fix by hand.

1. Blueprint prose and phase YAML disagree; prose is never executed, so the promise is silently dropped.
2. `BaseLayout` emitted a canonical on `noindex` pages; the kit layout should tie the two together.
3. `Analytics.astro` island uses six `is:inline` blocks per page, so the CSP the audit derives must carry `'unsafe-inline'` unless `experimental.csp` hashes are enabled; nothing in the framework decides this.
4. `deploy-accounts.yaml` and `infrastructure/deploy.yaml` do not exist at phase 33 and nothing earlier collects them; the checkpoint fires with all 19 required inputs missing.

A104. Phase YAML is the only contract: move JSON-LD (from `schema-recommendations.md`), `public/robots.txt` with the Sitemap line, and the 404 noindex/no-canonical rule into `page-assembly-finalize` outputs, and add `validation/schema-validation` to the seo-validation phase subroutines. Lint (A83) rejects blueprint prose outputs that no phase YAML declares.
A105. Kit `BaseLayout`: `noIndex` suppresses the canonical and `og:url`; robots meta lives only in the layout, never in page-level `slot="head"`.
A106. `analytics/apply-config` decides the CSP posture once (hash via `experimental.csp` or `'unsafe-inline'`) and writes the full header set to `analytics-config.yaml`, so `prep/emit-deploy-config` copies rather than re-derives it.
A107. Add a `deployment-intake` step (or fold into project-init) that writes `deploy-accounts.yaml` and `infrastructure/deploy.yaml` from operator answers before the build phases start, so phase 33 never opens with zero inputs.

## Source: issues/open/forked-skill-worker-with-injected-libraries.md
# Seeded Issue

## Operator intent

A dispatched worker starts with exactly two things in context: what the framework injects (handoff, libraries, principles) and the skill content. Pinned model and effort from the skill file. No orchestrator history, no exploration, no reliance on the worker choosing to read anything.

## Observed Behavior

The framework reaches that intent today through the Agent lane: a PreToolUse rule publishes a `.libraries.md` sidecar, a SubagentStart hook asks the worker to read it, and the Skill lane is blocked by `skill-invocation-non-canonical`. Consequences measured on 2026-09-08 in the D & R consumer project:

- Model and effort in `write-content/SKILL.md` (`claude-opus-4-6`, `medium`) are ignored. The Agent tool takes an alias, and round 2 ran on `claude-opus-5` with no effort setting (all five transcripts, `"model":"claude-opus-5"`).
- The worker must spend a turn reading the sidecar, and nothing guarantees it does.
- Baseline context for an Agent-lane general-purpose worker is about 50k tokens.

Claude Code 2.1.263 has two features that make the intent reachable directly:

1. `context: fork` honors skill frontmatter `model` and `effort`. Docs: https://code.claude.com/docs/en/skills#run-skills-in-a-subagent and the `model` row at https://code.claude.com/docs/en/skills#frontmatter-reference. Upstream #17283, which the invoke contract cites as the reason fork cannot be used, was closed on 2026-01-10.
2. Dynamic context injection: a line `` !`command` `` in SKILL.md runs before the content is sent and is replaced by its output. Docs: https://code.claude.com/docs/en/skills#inject-dynamic-context. `$ARGUMENTS` and `${CLAUDE_PROJECT_DIR}` are substituted before the command runs (proven below).

## Proof

Consumer project, Claude Code 2.1.263, 2026-09-08. Skill `.claude/skills/write-batch/SKILL.md` (copy in `learnings/forked-skill/write-batch.SKILL.md`):

```yaml
---
name: write-batch
context: fork
agent: general-purpose
background: false
model: claude-opus-4-6
effort: medium
allowed-tools: Read, Write
---
Handoff path: $ARGUMENTS

!`cat "${CLAUDE_PROJECT_DIR}$ARGUMENTS"`

<!-- BEGIN INJECTED LIBRARIES -->
!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/_principles/principles-write.md"`
!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/libraries/seo-conversion-blueprint.md"`
!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/_shared/libraries/humanizer-contract/INDEX.md"`
!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md"`
!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/kit/quickref.md"`
!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/subroutines/units/location-page.md"`
<!-- END INJECTED LIBRARIES -->
## Task
... (read each spec_path, one Write per output_path, log, return DONE)
```

Invoked as `Skill("write-batch", args="/.spec/workspaces/website/orchestrator/handoffs/2026-09-08T20-15-00Z__content-writing-execution-r3-b1.json")`. Transcript at `~/.claude/projects/<slug>/<session>/subagents/agent-aeb309cdf93e268e0.jsonl`.

| Measure | Agent lane, round 2 (5 workers, 5 pages each) | Fork lane, round 3 batch 1 (5 pages) |
|---|---|---|
| Model / effort | claude-opus-5 / none | claude-opus-4-6 / medium, every request |
| Turns | 22 to 24 | 16 |
| Tool calls | 17 (Read 12, Write 5) | 11 (Read 5, Write 6) |
| Max context | 102k to 105k | 76k |
| Cache read | 1.31M to 1.51M | 0.70M |
| Cache create | 0.11M to 0.15M | 0.50M |
| Output tokens | 19k to 22k | 29k |
| Pages written | 5, 0 failed | 5, 0 failed |

Facts the transcript proves:

- The handoff JSON was inlined. The worker's five Reads were the five unit specs only, no Read of the handoff, sidecar, or any library. So `$ARGUMENTS` is substituted inside `!` commands.
- The injected block was present in the prompt (`BEGIN INJECTED LIBRARIES` and the SEO conversion blueprint text appear in the transcript before the first tool call).
- Total processed tokens per page: about 0.24M against 0.29M on the Agent lane. Cache creation was higher on the fork lane (0.50M against 0.12M) and needs a second look; it may be the inlined prompt being re-created per request rather than read from cache.

Earlier probe, same day (learnings L22): a fork worker starts at 29k tokens, holds CLAUDE.md, the skill body, git status and the SubagentStart sentence, and nothing from the orchestrator conversation.

## Nuisances hit on the way, each one a rule doing its job against an unregistered skill

Each of these blocked the Skill call with the exact text shown. None is a bug. Together they mean a forked skill cannot be tried without editing three registries.

1. `skill-invocation-non-canonical` (priority 19): "Native Skill invocation is non-canonical for framework skill "write-batch"". Blocks every skill under `.claude/skills/` with a framework prefix. Removed in the consumer project (rule file, engine priority, its test, pipeline-order entry, fixture expectations, checksums regenerated).
2. `handoff-schema`: "Handoff skill mismatch: handoff declares write-content but invoking write-batch". The handoff had to name the new skill.
3. `handoff-schema`: "Subroutine file not found for write-batch: batch/batch-writer". A forked skill inlines the subroutine, so `subroutines` had to be emptied.
4. `handoff-schema`: "phase-subroutines-not-carried: blueprint phase declares subroutines but handoff.subroutines is omitted or empty". The blueprint phase had to drop its subroutine list.
5. `phase-sequence` (after trying `mode: direct`): "Unknown scope "execution" for skill write-batch". The blueprint phase `content-writing-execution` had to change `skill: write-content` to `skill: write-batch`.
6. Registry: `isValidSkillName` treats any `write-*` directory as a framework skill, so a differently named directory escapes every rule and a framework-named one hits all of them. Renaming to dodge the rule also made the Skill tool report "Unknown skill" for two calls until live change detection caught up.
7. Skill frontmatter `disable-model-invocation: true` makes the Skill tool refuse the call outright ("cannot be used with Skill tool"), so a forked worker skill must not set it.
8. The analytics collector reads `/tmp/claude-*/.../tasks/*.output` and misses forked skill workers, whose transcripts live under `~/.claude/projects/<slug>/<session>/subagents/`.

## Guidelines for the framework version

1. One skill per worker role, `context: fork`, `model` and `effort` in frontmatter, `background: true` for parallel rounds (the orchestrator issues one Skill call per batch in one message), `background: false` only when the caller needs the result in the same turn.
2. Inject with `` !`cat "${CLAUDE_PROJECT_DIR}/..."` `` lines between the `BEGIN INJECTED LIBRARIES` and `END INJECTED LIBRARIES` markers. The `libraries.targets` table in SKILL.md and the `.libraries.md` sidecar become redundant for forked skills.
3. Inline the handoff with `` !`cat "${CLAUDE_PROJECT_DIR}$ARGUMENTS"` ``. Handoff paths are repo-relative with a leading slash, so concatenation is correct.
4. Conditional injection is a shell condition inside the command, for example `` !`jq -e '.inputs.units[0].unit_type=="service-page"' "${CLAUDE_PROJECT_DIR}$ARGUMENTS" >/dev/null && cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/subroutines/units/service-page.md"` ``, or one script that reads the handoff and prints every library it needs. Substitution runs only over SKILL.md; subroutine files are plain reads and get no substitution, so the condition has to live in the skill file. Output is inserted once and not re-scanned.
5. Register the forked skill where the rules look: the blueprint phase (`skill:` and no `subroutines:`), and the handoff (`skill:` and `subroutines: []`). Or teach `handoff-schema` and `phase-sequence` that a skill with `context: fork` carries its own subroutine.
6. Keep `handoff-schema` on the Skill lane (it already applies to `['Agent','Skill']`). Port spawn authority and the declared-output window to the Skill lane before removing them from the Agent lane.
7. Point the run analytics at `~/.claude/projects/<slug>/<session>/subagents/*.jsonl` as well as the tasks directory.

## Where It Happened

Consumer project D & R Maintenance, 2026-09-08 19:50 to 20:40. Framework learnings L22 has the earlier probe. Consumer-side changes: `.claude/skills/write-batch/SKILL.md` (new), `skill-invocation-non-canonical.ts` and its test removed, `engine.ts` priority entry removed, `test-rule-pipeline-order.ts` entry removed, `pretool-skill-baseline.json` expectations changed to "handoff", `checksums.json` regenerated, blueprint phase `content-writing-execution` now `skill: write-batch` with no subroutines.

## Urgency

High. This is the path to the operator's stated intent and the biggest measured cost lever after batch size.

## Grounding Anchors

- https://code.claude.com/docs/en/skills#inject-dynamic-context
- https://code.claude.com/docs/en/skills#run-skills-in-a-subagent
- https://code.claude.com/docs/en/skills#frontmatter-reference
- https://github.com/anthropics/claude-code/issues/17283 (closed 2026-01-10)
- `issues/open/2026-09-08/learnings/2026-09-08-session-learnings.md` L22
- `issues/open/2026-09-08/learnings/forked-skill/write-batch.SKILL.md`
- `.claude/workflow/orchestrator/invoke-contract.md` lines 10, 14, 166
- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts`
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` line 323 (`tools: ['Agent']`)
- `.claude/hooks/validation/validate-handoff-schema.ts` line 1265 (skill mismatch)
- `.claude/hooks/infrastructure/skill-registry.ts` `isValidSkillName`

## Round 3 result, five forked workers, 25 pages, 0 failed

Counting each API request once (the transcript repeats the usage object per streamed chunk; the collector in `learnings/analytics/` now keys by `message.id` and also reads `~/.claude/projects/<slug>/<session>/subagents/*.jsonl`). The round 2 Agent-lane numbers in the table above were overcounted the same way and are corrected here.

| Per worker, 5 location pages | Agent lane r2 (5 workers) | Fork lane r3 (5 workers) |
|---|---|---|
| Model / effort, every request | claude-opus-5 / low (session default) | claude-opus-4-6 / medium (skill frontmatter) |
| API requests | 18 | 3 to 4 |
| Tool calls | 17 | 11 |
| Cache read tokens | 1.16M to 1.18M | 0.10M to 0.18M |
| Cache create tokens | 0.08M to 0.10M | 0.06M to 0.08M |
| Output tokens | 19k to 22k | 13k to 15k |
| Max context | 102k to 105k | 73k to 76k |
| Wall time | 4.0 to 4.7 min | 3.5 to 4.6 min |
| Est. cost at Opus 4.6 list price | about $1.69 | about $0.84 |

Total input processed per 5 pages: about 1.26M against 0.19M, a factor of 6.6. Per page on the fork lane: about 38k input tokens and 2.7k output tokens. The floor is the first prompt (46k: about 30k Claude Code subagent baseline, system prompt, tool schemas, CLAUDE.md, git status; about 15k injected handoff, libraries and skill body) sent 3 times.

Two-turn instruction ("read all specs in one message, then write all pages and the log in one message") took the worker from 4 requests to 3.

## More nuisances from the parallel round

9. `pending-log` (priority 10) serializes Skill dispatch. It marks every launched handoff's `log_path` pending until the orchestrator reads it with the Read tool (a Bash `cat` does not count). Five Skill calls in one message: the first launches, a second may complete inside the call and create its log, and every later call in the same message is blocked with "Read pending logs before invoking more skills". Round 3 needed three dispatch messages and two log-reading rounds for five batches.
10. `background: true` did not hold for every fork. Batches 3 and 5 completed inside the Skill tool call while 2 and 4 ran in the background. The docs list cases where Claude Code waits regardless, none obviously applied; unresolved.
11. `posttool-skill` advanced the workspace phase from `content-writing-execution` to `content-writing-verify` after one batch completed, because it treats a completed Skill call as a completed phase. The blueprint marks the phase `parallelizable: true`; the hook does not consult that. Reset by hand.
12. Analytics: forked workers leave two transcripts, `tasks/<id>.output` and `subagents/agent-<id>.jsonl`; a collector must count one.

## Target architecture, operator decision 2026-09-08

Operator statement: "The orchestrator has no business telling what subroutines should be called. This is the job of the internal expert." and "The skill should know internally where it outputs."

### D1. The skill routes itself

The handoff carries a work description only: workspace root, project name, inputs (unit specs, config paths), objective. It does not carry `subroutines[]` and it does not carry a `library_routing` selection. The skill decides which subroutine and library files apply by reading facts on disk with `!` injection lines in SKILL.md before the agent starts.

Real case, `write-content`. Each unit spec already carries `unit_type`. The skill loads exactly the unit subroutines present in the batch:

```markdown
## Unit subroutines
!`jq -r '.inputs.units[].unit_type' "${CLAUDE_PROJECT_DIR}$ARGUMENTS" | sort -u | while read t; do cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/subroutines/units/$t.md"; done`
```

Real case, `dev-build-astro` analytics. The config file carries `provider: gtm|ga4`. The skill loads one provider subroutine, `analytics/apply-config.md` (a pure dispatcher) becomes unnecessary:

```markdown
!`p=$(yq -r .provider "$cfg"); case "$p" in gtm) f=gtm;; ga4) f=ga4-direct;; esac; cat ".../subroutines/analytics/$f.md"`
```

Rule for conditions: the `!` lines run once at dispatch and the prompt is then frozen. A condition must be decidable from files on disk before the agent starts (a config field, a unit type, a file existing). Anything the agent learns while working (build failed, broken link found) stays a Read inside the run.

Why this is the better pattern:
1. One place to change. Today a new unit type touches the skill, the `library_routing` table, the blueprint phase and the handoff shape. Hooks blocked this session every time those four disagreed.
2. The routing is testable. A bash `case` on a field can be run and checked. "Did the agent read the blueprint" cannot.
3. The orchestrator gets smaller. It moves work and reads logs.
4. Whole hook classes go away: `library-injection`, the handoff-schema subroutine checks, `phase-subroutines-not-carried` all police what the orchestrator named. If it names nothing, they have no job.

Targeted edits still fit: the handoff carries an `objective` string plus the target file, the skill maps that to `targeted/apply-change` itself. The audit trail of which subroutines ran moves from the handoff into the log the skill writes.

### D2. Output shape belongs to the skill, output root comes from outside

Two kinds of output information:
- Shape (file names, folder layout under the root, manifest format, log format) is the skill's. The orchestrator stops dictating `outputs.log_path` and per-unit `output_path`.
- Root (workspace artifact root, planning root, project name) is context the skill cannot know. One value each in the handoff.

The skill derives paths by convention, which it already declares in its frontmatter (`spec_path_pattern`, `manifest_path_pattern`). The orchestrator currently retypes that convention into every handoff and the hooks then check the copy against the original. The skill returns the log path in its final reply (`DONE / Log: ...`), or the orchestrator derives it from the handoff id.

Invariant a hook should check instead of path schemas: the skill never writes outside its root.

### What this replaces

`handoff.subroutines[]`, `library_routing` in SKILL.md frontmatter, `library-injection` rule, subroutine-carrying checks in `handoff-schema` and `phase-sequence`, per-path `outputs.*` in the handoff schema, `pending-log` keyed on a handoff-supplied log path.

## Nuisance 13, declared-output window never opened on the Skill lane (fixed)

Round 4 (2026-09-08T21:20Z) every page Write in the forked worker was blocked:

```
[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Agent tool path=... type=artifact declared_output_window=none-matched
```

Cause: `openDeclaredOutputAuthority` was called only from `pretool-agent.ts`. `pretool-skill.ts` ran enforcement and allowed the call without opening a window, so the worker's Write hit `validate-orchestrator-work.ts` with no matching window. Round 3 passed only because an Agent-lane window from round 2 was still inside its one-hour TTL (`.hook-state.json` `active_declared_output_windows` was empty at round 4).

Fix in `pretool-skill.ts`: after enforcement allows, open the same window from the parsed handoff, identical to the Agent lane. Probe after fix: the hook exits 0 and `active_declared_output_windows` holds the handoff with `exact_paths` = log path and `directory_roots` = deliverable_dir.

Side effect: the halted worker had already written its log claiming 5 written, and `pending_log_reads` held entries for a killed run and that false log. Both had to be removed from `.hook-state.json` by hand before any Skill call was accepted again. Rule: a worker must write its log last and only for what it actually wrote.

Also confirmed in this round: conditional `!` injection in `write-batch` (unit subroutines by `unit_type`, geo directive only when service pages are present) produced service pages carrying the `service-area-accordion` section on the first try.

## Orchestrator overhead, measured and fixed

All-in cost per page (workers plus the orchestrator turns of that round, Opus 4.x list prices, deduped by message id):

| round | lane | pages | workers | orchestrator | per page |
|---|---|---|---|---|---|
| r1 | Agent, original skill | 40 | $69.6 | $19.4 | $2.23 |
| r3 | fork, 5/worker | 25 | $12.6 | $12.7 | $1.01 |
| r4 | fork, 5/worker | 25 | $12.0 | $5.8 | $0.71 |
| r5 | fork, 8/worker, hooks fixed | 40 | $15.0 | ~$1 (4 requests) | ~$0.40 |

In r3 the orchestrator cost more than the 25 pages it dispatched: 36 requests at 110k+ context each, caused by two rules.

Nuisance 14, `pending-log-read` serialized parallel dispatch. It counts every Agent/Skill call after a log becomes pending and blocks at 5, so a 5-worker round needed three dispatch messages with Read calls between them. Fix: the rule returns early when the invocation's handoff names a blueprint phase with `parallelizable: true`. Siblings of a parallel phase are dispatched before any log exists by design. Proof: r5 dispatched 5 Skill calls in one message with 5 pending logs from r4, no block.

Nuisance 15, `posttool-core` auto-advanced a parallelizable phase after 2 of 5 workers. `getExpectedWorkerCount` fell back to `parallel_max || 2`, and the phase runs several rounds anyway, so the hook cannot know when the work is done. Every round so far moved `state.md` to the next phase and had to be reset by hand. Fix: `waitForParallelWorkers` always returns true for a parallelizable phase; the orchestrator advances when the manifest has no pending units. `getExpectedWorkerCount` and the tracker calls removed from that path. `test-parallel-tracker.ts` still passes (14/14).

Units per worker raised 5 to 8: per-worker context stayed under 90k, 3 requests, 8 pages in about 5 minutes. Output tokens per page 2.3k. Remaining per-page cost is 46% output and 47% cache creation, which is the page text and the injected libraries.

## Nuisance 16, forked skills run at most two at a time

Five Skill calls in one message, `background: true` in the skill frontmatter. Start and end times from the worker transcripts:

```
r5-b1 05:56:22 06:01:52   launched in background
r5-b2 05:56:23 06:01:32   ran synchronously, blocked the tool loop
r5-b3 06:01:32 06:06:33   started only when b2 returned
r5-b4 06:06:34 06:11:12
r5-b5 06:06:34 06:11:24
r6: same shape
```

The Agent lane with `run_in_background` started all five within 66 seconds (r1: 14:49:50 to 14:50:56, all ended 14:59). So the Skill lane gives concurrency 2, not 5. Claude Code appears to keep one forked skill in the background and run the next synchronously; the pattern is stable across rounds 4, 5 and 6 and the tool result text says "launched (background)" for the first and "completed" for the second.

Effect: cost is unchanged (tokens are per worker), wall clock is 15 minutes per round instead of about 6. Nothing in the framework can fix this; it is Claude Code behaviour. Candidates: bigger batches per worker (fewer workers, same concurrency), or an Agent-lane wrapper that invokes the forked skill, which has to be tested for model pinning.

### Nuisance 16 probe and decision

Probe: skill `probe-parallel` (`context: fork`, `background: true`, haiku, one Bash `sleep 60`), five calls in one message:

```
p1 06:45:28-06:46:28  background
p2 06:45:29-06:46:29  synchronous
p3 06:46:34-06:47:34  background
p4 06:46:34-06:47:34  synchronous
p5 06:47:39-06:48:39  synchronous
```

Docs say the subagent limit is `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS` (default 20, https://code.claude.com/docs/en/sub-agents.md) and `background: true` is the default for forked skills (https://code.claude.com/docs/en/skills.md). Neither is set here. The observed two-at-a-time scheduling is undocumented Claude Code behaviour.

Operator decision: keep units per worker at 5 to 8 (context stays under 90k, quality holds) and set `parallel_max: 2` for every skill that batches through forked Skill workers. Applied to `write-content` (SKILL.md, kit/contracts.md). Skills still on the Agent lane keep their `parallel_max`. Re-test when Claude Code changes fork scheduling.

## Source: issues/open/skill-model-effort-not-wired-to-spawn.md
# Seeded Issue

## Observed Behavior

`SKILL.md` frontmatter declares `model:` and `effort:` (write-content: `claude-fable-5-1`, `effort: low`; 56 skills declare `claude-opus-5`). On the framework's dispatch path these fields do nothing, and the five execution writers ran on the orchestrator's model and effort.

What the Anthropic docs say (code.claude.com/docs/en/skills, /sub-agents, /model-config, /env-vars, /hooks, fetched 2026-09-08):

- Skill frontmatter `model` and `effort` are real fields. `effort`: "Effort level when this skill is active. Overrides the session effort level. Options: low, medium, high, xhigh, max; available levels depend on the model." `model`: "With `context: fork`, the value sets the forked subagent's model."
- Subagent definitions (`.claude/agents/*.md`) accept the same two fields. `model` takes "sonnet, opus, haiku, fable, a full model ID such as claude-opus-5, or inherit". `effort` takes low, medium, high, xhigh, max. Opus 4.6 supports low, medium, high, max.
- The Agent tool's per-invocation `model` is documented as "Optional model alias to override the default". No per-invocation effort exists.
- `CLAUDE_CODE_SUBAGENT_MODEL` sets the default model for subagents that are not assigned one another way, and accepts a model ID. `CLAUDE_CODE_EFFORT_LEVEL` sets effort but is session-wide (orchestrator and workers alike).
- `/tasks` shows the effort "when the subagent's definition, or the skill it forked from, sets `effort`".

So the fields are honored only when the skill runs through the Skill tool with `context: fork` (the skill body becomes the subagent prompt and its `agent` field picks the definition), or when a subagent definition carries them. The framework does neither: skills set `disable-model-invocation: true`, `skill-shape-contract.md` states the native Skill tool ignores `context: fork`, and the orchestrator spawns `Agent` with `subagent_type: general-purpose` and a handoff path. `normalize.ts` copies only `tool_input.model` and the only rule that reads it is `haiku-model-guard`. No `.claude/agents/` definitions exist in the consumer project besides `_template`.

Net: the model and effort a skill declares never reach the worker on the framework's own spawn lane, and pinning a version or an effort per worker is only reachable through an agent definition, which the `subagent-skill-bypass` rule forbids for skill spawns, or through session-wide environment variables.

## Expected Behavior

The model and effort a skill declares are what its workers run on.

## Where It Happened

Consumer project D & R Maintenance, every spawn of the day. Noticed on `content-writing-execution` when cost was measured and the operator asked for Opus 4.6 at medium effort for writers.

## Reproduction Context

Set `model: claude-opus-4-6` and `effort: medium` in `write-content/SKILL.md`, dispatch through the framework's Agent lane, run `/tasks` or read `message.model` in the worker transcript.

## Urgency

High for cost. The writing phase is the largest spend and its model and effort are not controllable from the skill.

## Grounding Anchors

- `.claude/skills/write-content/SKILL.md:6-7` — `model`, `effort`
- `.claude/hooks/infrastructure/enforcement/normalize.ts:127-136` — `invocation.model`
- `.claude/hooks/infrastructure/enforcement/rules/haiku-model-guard.ts`
- `.claude/agents/_template/agent.md` — `model`, `effort` in agent frontmatter
- `.claude/workflow/skill-shape-contract.md:66` — permission posture, `context: fork` ignored by native Skill
- Docs: skills frontmatter table (`model`, `effort`, `context`, `agent`); sub-agents "Supported frontmatter fields" and "Choose a model"; model-config "Adjust effort level"; env-vars `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_EFFORT_LEVEL`

## Source: issues/open/execution-batch-size-context-growth.md
# Seeded Issue

## Observed Behavior

`units_per_agent_per_round: 15` is documented as a "context window safety limit". In practice no worker got past 9 units. Context grows with every page written (the page content, the manifest edit, the verification output all stay in the transcript), so the later pages cost more than the earlier ones and the worker hits the 200k limit before its batch is done.

Turn index at which each deliverable was written (from transcripts):

| worker | write turns |
|---|---|
| r1-b1 | 22, 24, 26, 28, 30, 32, 34, 36 |
| r1-b2 | 18, 20, 22, 24, 26, 28, 30, 32, 34 |
| r1-b3 | 16, 19, 22, 25, 28, 31, 34, 37, 40 |
| r1-b4 | 20, 29, 35, 40, 44, 49 |
| r1-b5 | 15, 17, 19, 21, 23, 25, 27, 29 |

The first page lands between turn 15 and 22. Max context at kill time was 193k to 201k for every worker. Extrapolated, page 10 to 11 is where every worker would have run out. With 188 units and this shape, round 1 would have ended with every batch incomplete and no worker reporting DONE.

`batch-writer.md` also states "Token budget: ~45K per batch (including all unit writes)". Measured: 5M to 10.6M cache-read tokens per batch, 280k to 365k cache-create.

## Expected Behavior

A worker finishes its assigned units inside its context budget, and the documented budget matches reality.

## Where It Happened

Consumer project D & R Maintenance, `content-writing-execution` round 1, all five batches.

## Reproduction Context

Any batch of 15 units of 1,100 to 1,900 words each with the current batch-writer read set.

## Urgency

High. Combined with `execution-worker-context-load.md` this is the cost driver of the phase.

## Grounding Anchors

- `.claude/skills/write-content/kit/contracts.md:396` — `units_per_agent_per_round: 15  # Context window safety limit`
- `.claude/skills/write-content/SKILL.md:187` — same setting
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:712-782` — round computation
- `.claude/skills/write-content/subroutines/batch/batch-writer.md` — Notes, "Token budget: ~45K per batch"
- `issues/open/2026-09-08/learnings/analytics/agent-runs.tsv`

## Source: issues/open/orchestrator-session-cost.md
# Seeded Issue

## Observed Behavior

The orchestrator session was the single largest token consumer of the day, larger than all 25 worker runs combined on cache reads:

| | turns | cache_read | cache_create | output | max context |
|---|---|---|---|---|---|
| orchestrator (one session) | 638 | 84.7M | 1.25M | 603k | 217k |
| all 25 worker runs | 1,289 | 120.3M | 11.8M | 917k | 222k |

Turns per hour (UTC): 10h 39, 11h 78, 12h 260, 13h 39, 14h 223, 15h 19. The two peaks are the hook-debugging stretches, not client work.

The orchestrator transcript contains 55 error tool results. Blocks by type, counted in the transcript:

| block | count |
|---|---|
| `orchestrator-write` (cannot write to skill output path) | 44 |
| `state.md requires YAML frontmatter` | 22 |
| `handoff-invalid` | 16 |
| `pretool-write-error` (Edit reconstruction) | 14 |
| `pending-log` | 10 |
| `spec-bash-write-unresolved` | 6 |
| `subagent-skill-bypass` | 4 |
| `browser-path-policy` | 4 |
| `spawn-duplicate-handoff`, `resume-dispatch`, `user-phase-write`, `yaml-schema-load` | 2 each |

Each block cost at least one retry turn at 150k to 217k context. Every hook fix cycle (read hook source, edit, run tests, sync to framework, write learnings) ran inside the orchestrator context too, so the client-work context and the framework-debugging context were the same window. The session was compacted once and reached 217k.

Worker runs that were killed or halted and re-dispatched with a new handoff id (wireframing r1 to r5, seo-planning r1 and r2, content-writing-prep r1 and r2) each cost a full context reload. See `learnings/2026-09-08-session-learnings.md` L5 and L10.

## Expected Behavior

Orchestrator turns are short dispatch and verification steps. Hook failures do not surface in the orchestrator's context at all, or fail once before any spawn.

## Where It Happened

Consumer project D & R Maintenance, session `ad2df127`, whole day.

## Reproduction Context

Run a full blueprint day on Claude Code 2.1.263 with the current hooks and count `is_error` tool results in the session JSONL.

## Urgency

High. Operator statement: "I'll spend the entire subscription if it continues like that."

## Grounding Anchors

- `issues/open/2026-09-08/learnings/analytics/agent-runs.tsv` — `orchestrator` row
- `issues/open/2026-09-08/learnings/2026-09-08-session-learnings.md` — L1 to L19
- `.claude/hooks/validation/validate-orchestrator-work.ts` — `orchestrator-write`
- `.claude/hooks/index.ts` — Edit reconstruction (`pretool-write-error`)

## Source: issues/open/prep-phase-cost.md
# Seeded Issue

## Observed Behavior

`content-writing-prep` (extract-unit-specs plus init-manifest) for 188 units cost two runs:

| run | minutes | turns | tool calls | cache_read | max context | result |
|---|---|---|---|---|---|---|
| prep r1 | 27.2 | 153 | 108 | 18.4M | 212k | killed (pending-log and window hooks, see learnings L1/L16) |
| prep r2 | 10.2 | 60 | 39 | 4.5M | 222k | DONE |

Output: 190 spec YAML files totalling 240k words (1.2k to 1.6k per spec) plus `internal-links.yaml` at 15,300 words, `_batch-assignments.yaml`, and a 188-entry `manifest.yaml`. The prep worker generated the specs with scripts, so output tokens were only 98k in r1 and 44k in r2. The cost was context: r1 read the IA (9,249 words), the wireframe notes, the full business tree, the reference IA (127k bytes) and the libraries sidecar (141k bytes), several of them more than once through spill files (see `tool-result-spill-files-double-cost.md`). r1 also produced the 34 MB spill file.

The specs themselves embed the business facts, SEO fields, internal links and constraints per page, which is the right shape, but each execution worker then re-read the same sources anyway (see `execution-worker-context-load.md`). The prep output is not trusted downstream.

The manifest written by prep is a single 4,867-word file that every execution worker reads and edits concurrently.

## Expected Behavior

Prep runs once, within one context window, and its output is the only input the execution phase needs.

## Where It Happened

Consumer project D & R Maintenance, handoffs `2026-09-08T16-20-00Z__content-writing-prep` and `2026-09-08T17-40-00Z__content-writing-prep-r2`.

## Reproduction Context

Dispatch `write-content` with `subroutines: [prep/extract-unit-specs, prep/init-manifest]` on a 188-page IA.

## Urgency

Medium. One-off per project, but 23M tokens for a scripted transformation is out of proportion.

## Grounding Anchors

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/skills/write-content/subroutines/prep/init-manifest.md`
- `issues/open/2026-09-08/learnings/analytics/agent-runs.tsv`

## Source: issues/open/execution-manifest-update-churn.md
# Seeded Issue

## Observed Behavior

Each page took 2 to 5 turns instead of one, and most of the extra turns were manifest bookkeeping. `batch-writer.md` requires a manifest status update before (`in_progress`) and after (`complete`) every unit. Every worker invented its own way to do it, and none was cheap:

| worker | manifest method | extra calls |
|---|---|---|
| r1-b1 | python3 script in scratchpad, blocked by `spec-bash-write-unresolved`, then repeated Bash with a sed helper | 24 Bash |
| r1-b2 | 10 separate `sed -i` Bash calls on the manifest | 21 Bash |
| r1-b3 | one Read of the 4,867-word manifest, then 19 Edit calls | 19 Edit |
| r1-b4 | Read + 19 Edit, plus python3 (blocked), plus humanizer-validator runs, plus 5 Edits on already written pages | 19 Edit, 20 Bash |
| r1-b5 | wrote its own `mstat.sh` helper in scratchpad and called it 8 times | 17 Bash |

Every one of those turns replays the full context (130k average). The manifest Read alone puts 4,867 words into context that the worker never needs, since it only touches its own 15 entries. Two workers were blocked by the Bash policy for using python to edit the manifest (`[BLOCK][spec-bash-write-unresolved] Opaque nested interpreter references .spec/`) and had to retry with another method, which cost a further turn each.

Unit subroutines repeat the same requirement (Step 2 "Update manifest (in_progress)", Step 14 "Update manifest (complete)"), so a worker reading both files sees the instruction twice.

The manifest is also the only progress signal the orchestrator has, and it is written by five parallel agents to the same file.

## Expected Behavior

One turn per page: read the spec, write the page. Status tracking should not cost the worker context or turns.

## Where It Happened

Consumer project D & R Maintenance, `content-writing-execution` round 1, all five batch-writers.

## Reproduction Context

Dispatch batch-writer and count tool calls between two consecutive deliverable Writes.

## Urgency

High. Directly multiplies the per-page cost described in `execution-worker-context-load.md`.

## Grounding Anchors

- `.claude/skills/write-content/subroutines/batch/batch-writer.md` — Step 2.3, 2.5, 2.6; "Manifest sync: Update manifest after each unit completes"
- `.claude/skills/write-content/subroutines/units/service-page.md` — Step 2 and Step 14
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` and `classify-spec-bash-mutation.ts` — `spec-bash-write-unresolved`
- `issues/open/2026-09-08/learnings/analytics/tool-calls.tsv`

## Source: issues/open/execution-worker-context-load.md
# Seeded Issue

## Observed Behavior

Every content-writing-execution batch-writer loaded roughly 100k tokens of inputs before writing its first page, then replayed that context on every later turn. Measured across the five round-1 workers (transcripts in `learnings/analytics/agent-runs.tsv`):

| worker | turns | pages | cache_read tokens | max context |
|---|---|---|---|---|
| r1-b1 | 59 | 8 | 8.2M | 201k |
| r1-b2 | 47 | 9 | 6.1M | 198k |
| r1-b3 | 56 | 9 | 7.9M | 200k |
| r1-b4 | 73 | 6 | 10.6M | 196k |
| r1-b5 | 40 | 8 | 5.0M | 193k |

Output tokens were 33k to 45k per worker. The cost is context size times turns, about 1M tokens processed per page. All five were killed by the operator at 190k to 200k context with 6 to 9 of 15 units done.

What each worker read before the first Write, in order, with sizes in words:

1. The handoff JSON, twice (two `cat` calls in every transcript).
2. The injected libraries sidecar `<handoff>.libraries.md`, 5,617 words, 87k to 141k bytes. See `libraries-injection-sidecar-size.md`.
3. `kit/quickref.md` 1,102, `kit/contracts.md` 3,699, `kit/templates.md` 2,327.
4. Two to four unit subroutines at 651 to 2,006 words each. Workers with mixed batches read `core-homepage`, `resource-page`, `industry-page`, `location-page`, `service-page` up front instead of per unit.
5. `libraries/seo-conversion-blueprint.md` 4,110, `humanizer-contract/INDEX.md` 509, `humanizer-seo-reconciliation.md` 612 (declared as batch-writer libraries in SKILL.md).
6. `/.spec/shared/business/` walk: `ls -R`, `voice.md`, `info.md`, `testimonials.md`, `services/*.md`, plus `find ... -iname '*testimonial*'`. `batch-writer.md` lists "Read shared files" as forbidden and states the unit spec is self-contained. The handoff also names `business_data_path` and `brand_voice_path` as verified inputs, which invites the walk.
7. `/.spec/user/directives/service-page-geo-sections.md`.
8. The full 188-entry `manifest.yaml`, 4,867 words, and `_batch-assignments.yaml`.
9. All 15 unit specs for the batch at once (one worker: 95k bytes in one `cat`), instead of one spec per unit.

Unit specs are 1.2k to 1.6k words each and already carry SEO, links, business facts and constraints. `internal-links.yaml` (15,300 words) was catted by at least one prep-phase worker although each page needs about nine lines of it.

## Expected Behavior

A batch-writer's context should be one unit spec plus one unit subroutine per page, with the skill contract loaded once. Context per turn should be in the 15k to 30k range, not 130k average.

## Where It Happened

Consumer project D & R Maintenance, workspace `website`, phase `content-writing-execution`, handoffs `2026-09-08T18-10-00Z__content-writing-execution-r1-b1..b5`, subroutine `batch/batch-writer`.

## Reproduction Context

Dispatch `write-content` with `subroutines: [batch/batch-writer]`, 15 units per batch, handoff inputs including `ia_path`, `business_data_path`, `brand_voice_path`. Watch the first 15 tool calls of the worker transcript.

## Urgency

High. This single phase would have spent more than the rest of the day combined. Operator stopped the run.

## Grounding Anchors

- `.claude/skills/write-content/subroutines/batch/batch-writer.md` — Allowed and Forbidden Operations tables; "From Kit (pre-loaded)"
- `.claude/skills/write-content/SKILL.md` — `libraries.targets.subroutines.batch/batch-writer`, Step 0.5 Business Data Discovery, Step 2 Load Kit Context
- `.claude/skills/write-content/kit/contracts.md` — `units_per_agent_per_round: 15`
- `issues/open/2026-09-08/learnings/analytics/summary.md` — per-run table and largest tool results

## Source: issues/open/execution-worker-exploration-instead-of-read-list.md
# Seeded Issue

## Observed Behavior

Batch-writers spent their first 10 to 20 turns discovering what to read rather than reading it. Observed in the round-1 transcripts:

- `cat` of the handoff twice in every worker.
- `ls -R .spec/shared/business/ | head -60` and `find .spec/shared/business -iname '*testimonial*' -o -iname '*review*'` in four of five workers.
- `grep -rl -i 'vaccaro' .spec/shared` (searching for a reviewer name across the whole shared tree).
- `wc -l` over all unit subroutines, then `cat` of several, to decide which ones apply.
- `ls .claude/skills/_shared/libraries/humanizer-validator/scripts/` then `head` of the script, then running it.
- `which python3`, then a python script, then the hook block, then a rewrite in sed.
- `sed -n '/^## Process/,$p'` over unit subroutines to trim them after having already catted them in full.

None of this is in the handoff or the subroutine. The handoff names directories (`business_data_path`, `spec_output_path`) rather than files, and the objective text repeats business facts that are already in every unit spec, which signals to the worker that facts live outside the spec.

## Expected Behavior

The worker opens exactly the files it is told to open and nothing else. The dispatch contract should make the read set explicit enough that exploration is unnecessary.

## Where It Happened

Consumer project D & R Maintenance, `content-writing-execution` round 1, handoffs r1-b1..b5.

## Reproduction Context

Dispatch batch-writer with directory-valued inputs and an objective that restates business facts. Inspect the Bash calls before the first Write.

## Urgency

Medium. Contributes to the context-load problem but is the cheapest part of it.

## Grounding Anchors

- `.spec/workspaces/website/orchestrator/handoffs/2026-09-08T18-10-00Z__content-writing-execution-r1-b1.json` (consumer project) — inputs block
- `.claude/skills/write-content/subroutines/batch/batch-writer.md` — Input section, "Derived" and "From Kit (pre-loaded)"
- `.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Source: issues/open/libraries-injection-sidecar-size.md
# Seeded Issue

## Observed Behavior

Every handoff gets a generated `<handoff-id>.libraries.md` sidecar ("BEGIN INJECTED LIBRARIES": domain principles, seo-conversion-blueprint, humanizer contract, reconciliation). For the execution handoffs it is 5,617 words, 87k bytes; for the prep handoff it was 141k bytes. Two effects:

1. The worker `cat`s the handoff and the sidecar together. The result exceeds the tool-result limit, so Claude Code spills it to `~/.claude/projects/<slug>/<session>/tool-results/<id>.txt` and the worker then `Read`s that file back. The same bytes enter context twice (once truncated, once in full). The four largest Read results in every execution transcript (39k to 61k bytes) are these spill files.
2. The sidecar content is identical for all five parallel workers and identical to the libraries the worker then loads again through `SKILL.md` `libraries.targets` (`seo-conversion-blueprint.md` 4,110 words, `humanizer-contract/INDEX.md`, `humanizer-seo-reconciliation.md`). The same library text is in context two or three times.

Five identical 87k sidecars were written for round 1, and there are eight `.libraries.md` files in the workspace handoffs folder for the day.

## Expected Behavior

Library text enters a worker's context once, in a form that does not overflow a single tool result.

## Where It Happened

Consumer project D & R Maintenance, every handoff of the day. Largest impact on `content-writing-prep` (141k) and `content-writing-execution` (87k times 5).

## Reproduction Context

Dispatch any `write-content` handoff. Compare `<id>.json` size to `<id>.libraries.md` size and count how many times its contents appear in the worker transcript.

## Urgency

High. Fixed cost per worker before any work starts, and it is duplicated by the skill's own library loading.

## Grounding Anchors

- `.claude/hooks/` — the code that writes `.libraries.md` next to the handoff (search "BEGIN INJECTED LIBRARIES")
- `.claude/skills/write-content/SKILL.md` — `libraries.mode: conditional`, `targets.subroutines.batch/batch-writer`
- `issues/open/2026-09-08/learnings/analytics/big-results.tsv` — spill-file Reads per worker

## Source: issues/open/tool-result-spill-files-double-cost.md
# Seeded Issue

## Observed Behavior

Documented Bash behavior (code.claude.com/docs/en/tools-reference, "Output limits"): a valid result is "inline up to roughly 30,000 characters by default; past that, the path of a file saved to the session directory and truncated past 64 MiB, plus a short preview from the start, and Claude reads or searches the file when it needs the rest." Claude Code 2.1.263 writes that file to `~/.claude/projects/<slug>/<session>/tool-results/<id>.txt`. Agents in this run read the whole file back every time, so the 30k inline cap never limited anything: the full output entered context through Read, plus the 2 KB preview. The earlier statement in this seed that bytes were counted twice was wrong; the cost is that the cap is bypassed, not doubled.

Numbers for the day, one session: 45 spill files, 36.5 MB total. The single largest is 34.3 MB, produced by the first `content-writing-prep` worker with one Bash call that `wc`'d and `cat`'d the IA, wireframe notes, the architecture manifest, the operator directive and the whole `.spec/shared/business/` tree in one command. The remaining files are 72k to 141k each: the libraries sidecar (five copies), `architecture.md` (three copies, 72k each), the reference IA under `.spec/user/reference/` (127k), and 15-spec `cat`s (95k).

Every worker follows the same pattern: one big `cat` with `echo =====` separators between files, then a Read of the spill file. The `Read` entries at the top of `learnings/analytics/summary.md` "Largest tool results" are all spill files.

Nothing in the skills or hooks discourages multi-file `cat`, and nothing caps a single tool result.

## Expected Behavior

A worker reads a file once, at its real size, and never through the spill path.

## Where It Happened

Consumer project D & R Maintenance, every worker phase of the day. Worst in `content-writing-prep` and `content-writing-execution`.

## Reproduction Context

Any Bash `cat a b c` whose output exceeds the inline limit. Check `tool-results/` in the session folder afterwards.

## Urgency

High. It is a multiplier on `execution-worker-context-load.md` and `libraries-injection-sidecar-size.md`.

## Grounding Anchors

- `~/.claude/projects/<slug>/<session>/tool-results/` — spill directory
- `issues/open/2026-09-08/learnings/analytics/big-results.tsv` — every result over 8 KB, per worker, with the tool and target
- `issues/open/2026-09-08/claude-code-async-agent-model.md` — related Claude Code version notes

## Source: issues/open/killed-worker-leaves-units-in-progress.md
# Seeded Issue

## Observed Behavior

When the operator stopped the five execution workers, each had one unit marked `in_progress` in `manifest.yaml` with no page file on disk:

- commercial-cleaning-elmwood-park-nj
- commercial-cleaning-franklin-lakes-nj
- commercial-cleaning-hasbrouck-heights-nj
- commercial-cleaning-leonia-nj
- commercial-cleaning-little-ferry-nj

Manifest state after the kill: 40 complete, 5 in_progress, 143 pending. Pages on disk: 40. The two agree only because every worker happened to mark `complete` after the Write, not before.

`batch-writer.md` Recovery Pattern says a re-run "skips units that are already complete or failed" and "only pending units are processed". Step 2.1 checks `status !== 'pending'` and skips. An `in_progress` unit is therefore skipped forever on re-run, even though nothing was written. The manifest has no way to distinguish "being written by a live worker" from "abandoned by a killed worker", and there is no completion event for async agents (learnings L1) that could reset it.

There is also no check that a `complete` entry has a file behind it, or that a file on disk has a `complete` entry. Status and artifact can drift in both directions and nothing reconciles them.

## Expected Behavior

Re-running a batch after a kill writes exactly the units that have no page file, and nothing else.

## Where It Happened

Consumer project D & R Maintenance, `content-writing-execution` round 1, after the operator stopped all five workers.

## Reproduction Context

Start a batch-writer, kill it after its first `in_progress` update and before its Write, re-dispatch the same batch.

## Urgency

High for the next step of this project: the operator wants to re-run only what is not written yet, and the manifest cannot express that.

## Grounding Anchors

- `.claude/skills/write-content/subroutines/batch/batch-writer.md` — Step 2.1, "Recovery Pattern"
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` — `unit-not-pending` block for unit execution
- `issues/open/2026-09-08/learnings/2026-09-08-session-learnings.md` — L1, L5

## Source: issues/open/dispatch-lane-mismatch.md
# Seeded Issue

## User Intent Snapshot

An operator ran the composed framework-update command to pull upstream changes as one gated operation, expecting it to carry the whole update through on its own — including the fetch-and-merge step it composes. Instead the automated run stalled at the merge step: the composing command's mandated way of reaching the merge unit could not be satisfied, and the only way to make forward progress was for the operator to invoke the merge command directly by hand. The operator asked whether this was their own mistake or a defect in the framework. Investigation confirmed the latter: no operator action could have satisfied the mandated path, because the composing command orders a dispatch lane the target unit's registration makes structurally impossible.

## Observed Symptom

The composed update command's merge step documents exactly one way to reach the merge unit: draft a handoff and spawn the unit through the agent lane, with native inline invocation "rejected by design." When that lane is exercised, the handoff never validates. The deterministic handoff validator rejects it with a missing-deliverable error, because the merge unit declares no file or directory deliverable and is not registered with the one frontmatter posture that would exempt it from the deliverable requirement.

The merge unit is also flagged so the model may not invoke it inline as a fallback. With the mandated agent lane failing validation and the inline lane forbidden, the composition names no reachable automated path. The step can only be completed by the operator invoking the merge command directly — the one lane the composing command's own text disclaims. Nothing in the composing command acknowledges that the operator has silently become a required actor.

## Expected Behavior

A composing command that mandates a specific dispatch lane for a unit it composes must mandate a lane that unit's registration can actually satisfy. Either:

- the target unit is registered so the mandated lane validates and is permitted, and the composition truly runs on its own; or
- the composition acknowledges that the target is operator-invoked, pauses with an explicit instruction to run it, and resumes afterward.

What must never happen is a composition that mandates a lane its target cannot honor, forbids the only fallback, and leaves the operator to discover by failure that manual invocation is the sole path forward.

## Violated Intent

The composed-update command exists precisely to make a multi-unit update *one gated operation* rather than a sequence of hand-run commands. Its whole value proposition is that the operator runs one thing and the machinery composes the rest through a canonical dispatch lane. This defect voids that promise at the very first composed unit: the operator must still hand-run the merge, exactly the manual step the composition was meant to absorb, and must first hit a validation failure to learn that.

There is a second, sharper irony. The composed-update machinery's stated job includes reconciling *framework registration drift* — units whose frontmatter has fallen out of alignment with the current contract. Here the update machinery is itself blocked by registration drift on the unit it composes: the merge unit is missing the frontmatter posture its sibling reconciliation unit carries. The tool that repairs drift is stopped by drift of the same class.

## Why This Is Systemic

The root cause is a contract mismatch between a composing unit and a composed unit, encoded in their registrations rather than in any one run:

- The composing command hard-mandates the agent-plus-handoff lane and explicitly disclaims inline invocation. That mandate is fixed text, independent of any operator input.
- The handoff validator requires every deterministic handoff to declare a file or directory deliverable, and grants exactly one exemption: a target registered with a log-output posture and no canonical subroutine files. This is a general rule applied to every handoff, not a one-off.
- The merge unit produces a *transaction* — a merge commit — not a file or directory. It has no deliverable to declare. It is also not registered with the log-output posture, so the sole exemption cannot fire. By construction its handoff can never validate.
- The merge unit is additionally registered non-inline-invocable, so the model cannot route around the failed handoff.
- The net of these fixed registrations is that the only reachable execution path is direct operator invocation — a lane the composing command's text rejects. No run, no argument, no configuration changes this outcome.

This generalizes beyond the one command pair. Any orchestration unit that composes a transaction-producing or otherwise deliverable-free unit through the mandated handoff lane will inherit the same wall, unless the target is registered for the deliverable exemption or the composition is rewritten to hand that step to the operator. The framework has a whole class of admin units that produce commits, merges, or side effects rather than files; each is a candidate for this failure the moment something composes it.

The contrast with the sibling reconciliation unit is the decisive evidence. The composed-update command spawns that reconciliation unit through the *same* log-only handoff shape, and it works — because that unit is registered with the log-output posture and is not flagged non-inline. The merge unit is registered with neither the exemption posture nor an inline-permitted flag. Whichever way the framework intends the merge unit to be reached, its registration is inconsistent with the lane the composition mandates, while the sibling's registration is consistent. That is a registration-level defect, not a runtime accident.

## Broken Systemic Contract

The contract as documented: "the composed-update command pulls upstream changes as one gated operation; it reaches its composed merge unit through the canonical agent-plus-handoff lane; native inline invocation is rejected by design."

The contract as implemented: the merge unit's registration makes the canonical agent-plus-handoff lane un-validatable and the inline lane forbidden, so the composed operation cannot complete automatically and silently depends on the operator hand-running the merge command.

Beneath that sits the deeper broken invariant: **a composing unit's mandated dispatch lane for a target must be consistent with that target's invocation registration.** The handoff validator's deliverable requirement models only file- and directory-producing work plus a single log exemption; it has no category for transaction-producing units. A composition built on top of that gap mandates a lane the transaction unit can never satisfy, and the two contracts silently contradict.

## Scope Of The Problem

- The composed-update command's merge step, which mandates a dispatch lane its target cannot satisfy and forbids the only fallback.
- The merge unit's registration, which declares no deliverable, carries no deliverable-exemption posture, and is flagged non-inline — the three facts that jointly make it unreachable by the mandated lane.
- The handoff validator's deliverable requirement, whose sole exemption covers a log-output posture and has no category for transaction- or side-effect-producing units.
- Every present or future orchestration unit that composes a deliverable-free unit through the mandated handoff lane, which will hit the same wall.
- The operator experience: manual invocation is the actual required path, discovered only through a validation failure, acknowledged nowhere in the composition's text.

## Recommended Direction

Resolve the contradiction at the registration/contract level, not by hand-editing a handoff to fake a deliverable. There are two coherent directions; the evidence leans toward the second, but the choice belongs to the maintainers:

- **Direction A — make the merge unit genuinely auto-spawnable.** Register it the way its sibling reconciliation unit is registered: give it the log-output posture so the deliverable exemption fires, and clear the non-inline flag if agent-lane spawning requires it. The composition then truly runs on its own. This is only correct if the framework *intends* the merge to run unattended inside the composition.

- **Direction B — make the composition honest about an operator-invoked step.** The merge unit's current registration — non-inline-invocable and user-invocable, with no deliverable — is internally consistent with "the operator runs this directly." If that posture is intentional (a merge is a consequential, abortable transaction a human may want to gate), then the defect is in the composing command's text: it should stop claiming an agent-lane crossing, and instead pause with an explicit instruction for the operator to run the merge command and then resume. The composition stays gated and honest; it simply names the operator as the actor for that one step.

Independently of A vs B, close the underlying modeling gap: the handoff validator's deliverable requirement should recognize transaction- or side-effect-producing units as a first-class output category, so a unit whose product is a commit is not forced to either fake a file deliverable or borrow the log-output exemption. And audit every orchestration unit that composes a deliverable-free unit for the same mandated-lane contradiction; fixing one composition leaves the same wall standing wherever else the pattern appears.

## Acceptance Criteria

- Running the composed-update command against real upstream changes either completes the merge step without any manual command, or pauses with an explicit, documented instruction to run the merge command and then resumes — never stalls on a validation failure with no stated path forward.
- The merge unit's registration and the composing command's mandated dispatch lane are mutually consistent: the lane the composition mandates is a lane the target can actually be reached through.
- If Direction A is chosen, the merge unit's handoff validates through the same mechanism its sibling reconciliation unit already uses, and the composition needs no operator hand-off for the merge.
- If Direction B is chosen, the composing command's text no longer claims an agent-lane crossing for the merge; it names the operator-invoked step explicitly and resumes cleanly afterward.
- The handoff validator recognizes a transaction / side-effect output category, so a commit-producing unit is neither forced to declare a phantom file deliverable nor to borrow the log-output exemption.
- Other orchestration units composing deliverable-free units have been audited for the same contradiction, and none silently depends on undocumented manual invocation.

## Constraints And Exclusions

- Do not resolve this by hand-authoring a handoff with a fabricated `deliverable_path`/`deliverable_dir` to slip past the validator; that hides the contract gap instead of closing it.
- Do not weaken the handoff validator's deliverable requirement for units that genuinely produce files; the goal is to add a category for transaction output, not to drop the guard.
- Do not clear the merge unit's non-inline flag as an incidental side effect if Direction B is chosen; under B that flag is correct and load-bearing.
- Any specific project's blocked update run, and any local state hand-fixed to get past this once, are local remediation and out of scope.
- The separate meta-package manifest drift observed in the same session is a distinct local reconciliation, not part of this systemic issue.

## Sanitized Evidence Summary

During a real composed-update run, the operation stalled at its composed merge step. The composing command documents a single dispatch lane for reaching the merge unit — draft a handoff and spawn through the agent lane, with native inline invocation rejected by design. Exercising that lane produced a handoff that the deterministic validator rejected with a missing-deliverable error: the handoff carried a log path but no file or directory deliverable, and the target was not registered for the one exemption that waives the deliverable requirement.

Inspection of the target confirmed the cause is registration, not the run. The merge unit produces a merge commit — a transaction — and declares no deliverable. Its frontmatter carries no output-type posture, so the deliverable exemption cannot fire, and it is flagged non-inline-invocable, so the model cannot route around the failed handoff. With the mandated lane un-validatable and the fallback forbidden, the only reachable path was the operator invoking the merge command directly, using its user-invocable flag — the exact lane the composition's text disclaims.

The decisive comparison was the composition's other composed unit: its reconciliation step is spawned through the identical log-only handoff shape and validates cleanly, because that unit is registered with the log-output posture and is not flagged non-inline. Two units, spawned by the same command through the same handoff shape; one is registered so the mandated lane works, the other is not. The merge unit's registration is inconsistent with the lane the composition mandates, and the update machinery — whose own remit includes reconciling registration drift — was stopped by registration drift of that same class.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/skills/admin-factory-update/SKILL.md
- .claude/skills/admin-fetchmerge/SKILL.md
- .claude/skills/admin-apply-framework-update/SKILL.md
- .claude/hooks/validation/validate-handoff-schema.ts

## Doc/Code Tensions

- The composed-update command's merge step mandates reaching the merge unit through the agent-plus-handoff lane and declares native inline invocation "rejected by design," while the merge unit's registration (no deliverable, no log-output exemption posture, non-inline flag set) makes that mandated lane un-validatable and the inline lane forbidden; the documented dispatch contract and the target's registration contradict (diverged).
- The handoff validator requires a file or directory deliverable unless a log-output exemption fires, and has no output category for transaction- or side-effect-producing units; a unit whose product is a merge commit cannot satisfy the contract as written (diverged).
- The composed-update command spawns its reconciliation unit through the same log-only handoff shape, and that unit is registered with the log-output posture and no non-inline flag, so its handoff validates; the merge unit spawned by the same command through the same shape is registered with neither, so its handoff fails — the two composed units are registered inconsistently against one composing contract (diverged).
- The merge unit's non-inline-invocable plus user-invocable posture is internally consistent with an operator-invoked transaction, which the composing command's agent-lane mandate does not acknowledge; the target's own registration and the composition's stated lane disagree about who invokes it (diverged).

## Agent findings
- Carried in from hooks-selftest-green (decisions/batch-writer-dispatch-contract.md): delete both the `subroutines: [batch/batch-writer]` declaration on content-writing-execution and the batch-route exemption in test-parallel-execution-mandate.ts when batch/* subroutines go.
- Not imported here: unscoped-library-load.md sits in hooks-reports-import. The seven Agent-lane execution reports above joined on operator answer Q2a and close with the epic.
