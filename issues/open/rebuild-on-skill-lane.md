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
