# Design: resolver-log-path

## Binding decisions, verbatim

Source: chart log-path-rule (issues/chart/log-path-rule/). The fork was answered by slot A under full autopilot, and its `## Taken` says so. Operator words are marked as the operator's. Slot tags inside a copied text name the slots that hold that point.

**forks/signposts.md (original in issues/chart/form-delivery/forks/signposts.md), A's picks under autopilot 2026-11-12 and the operator's words that bind this leaf:**

- Operator, 2026-11-12, verbatim: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- 1a. Remove a whole class of failures first, ranked by harm: silent production loss (forms, billable records), then failures that stop a run late, then run time, then tokens. Tie-break two, the operator's 2026-11-12 words: of two fixes, the one that leaves fewer parts wins.
- 3a. Replace a fragile or duplicated part with one simpler part that does the same job. A doc, test or check that encodes the defect is changed with the fix, not kept as a proof. Guards that existed only for a removed part go with it, and the leaf names what still catches the failure.
- 4a. Fix the producer so the bad output cannot be made. Every change to what blocks stays the operator's decision (2026-10-16, issues/chart/agent-latitude/forks/check-retirement.md Taken 2a) and goes to the needs sheet.
- 5a. A real reply or real platform behavior, recorded once and kept as a fixture; documented shapes alone never count. Every paid or model-judged proof names its run limit. This leaf makes no paid call and launches no model. (C)
- 7a. Every outside prerequisite is checked at the first cheap point by the same code the late step uses. For an internal fact, one named record wins and every other place derives from it.
- Needs row N4, answered yes by the operator 2026-11-12 (signposts "Operator answers", n4f and the log-path-rule late item): the dispatch-contract item "the handoff resolver fills `outputs.log_path` from the registry, so the write hook's refusal is never reached (#594)", and the late item naming the dispatch judge (criterion 3).

**Excluded binding decisions:** 2a (this repo only) is met and asks nothing of the leaf. 6a (fix forward, name the path to built networks): the change is framework hook, script and doc code that consumer repos receive through `framework:update`; it changes no network artifact, so no built-network fixture proof applies. (C)

**forks/log-path-owner.md, `## Taken`, copied whole:**

A's picks, 2026-11-12, under full autopilot (operator's words in INTAKE.md, Source: operator 2026-11-12). These are A's answers, not operator words. Round written in A's terminal.

- Q1: (a), with the dispatch judge being `validateSpecPath` only. One builder makes the canonical path; the resolver fills `outputs.log_path` when the drafted handoff has none; `validateOutputPaths` runs `validateSpecPath` on the log path (scope per Q5) after the existing security and prefix checks and refuses with the builder's path for the handoff's skill named; `outputOverlayError` is deleted and the resolver calls the shared `validateOutputPaths`; orchestrator docs that spell a log path say "omit `outputs.log_path`; the resolver fills it". Reason: signposts 4a (producer first) and 7a (the same code the late step uses, at the first cheap point); the operator's "do more with less" (one copy of the check goes). Rejected (b): non-resolver producers stay in the late failure (LESSONS 2026-09-19 was a fixture producer). Rejected (c): about 20 readers, every Step 0 and stored handoffs move for no failure (a) leaves. Rejected running `decideSkillOutputPath` too: a new block on paths the write allows (B and C withdrew it in rebuttal).
- Q2: (a). Layout: `activeWorkspace()` set gives `/.spec/workspaces/<ws>/logs/<category>/<skill>/`, unset gives `/.spec/<category>/logs/<skill>/`; category from the registry entry; skill frontmatter `workspace:`, `--workspace` and `inputs.workspace` never feed it. Basename: `logBasename` moves beside the builder with a UTC date and normalizes the full id (no timestamp dropped, no truncation); `batch-size-fit.ts` and the `run-unit-outcome-proof.ts` copy import it. Leading-slash form. Batch callers keep passing their log folder; a caller-supplied valid `log_path` wins. Reason: one basename and one date rule (3a, D and B rebuttals), the id is unique so same-day runs do not meet the log-collision refusal. Rejected local date: kept by C; UTC matches the handoff id and hook timestamps, and the move makes it one rule either way. Rejected moving the batch folder to the builder: the caller's folder is deliberate and the dispatch judge already covers it (C, D). Rejected a phase/batch/unit slug chain: extra branches beside a unique id.
- Q3: (a) accept a valid path under another registered skill's folder, as the write hook does. Reason: no reported harm; refusing is a new block under N4 (A,B,C,D).
- Q4: one leaf; the dispatch judge is its own done-criterion marked as waiting on N4, cut at the handoff review if the operator refuses it, the fill shipping alone. Reason: about five lines in the files the fill already edits; a second leaf doubles plan, review and merge (do more with less). Standing dissent (C): two leaves, producer first, because N4 as written covers only the fill.
- Q5: (ii) judge `.spec/` log paths ending in `.md`. Reason: the only log shape a worker's Write can create in a log lane; script-written JSON logs stay as today. Stated limit: `.md` stands in for "written by the Write tool", so a script given a malformed `.md` path (cast-draft-changelog) is newly refused, and a worker writing a `.json` log in a log lane still fails late as today. Rejected (i): breaks script-written JSON logs. Rejected (iii): misses malformed `.md` paths that still fail at Write (`.spec/test/logs/path-policy.md`, the 2026-09-19 undated case).

Binding avoidance mechanisms, carried into the leaf: dispatch calls the write lane's own `validateSpecPath`, never a copy; a refused path creates no folder; the refusal names the builder's path; the fill runs only in the resolver's draft; deliberately invalid test cases stay and fixtures carrying malformed `.md` log paths as valid change with the fix (3a); `.temp/` paths stay exempt with no new code; skill docs naming alias folders, `phase-actor.ts`'s category array and the copied map in `unit-execution-lanes.test.ts` stay out (no failure: alias folders pass the spec judge).

Final-shape check, 2026-11-12 (slots/log-path-owner-final-check-B.md: no defect; -C.md F1, F2; -D.md X1-X3). Clarifications adopted by A, none adds a mechanism or changes the contract:

- Builder home: `.claude/hooks/infrastructure/skill-registry.ts`, beside `PREFIX_TO_CATEGORY` (it already imports `./paths`; `paths.ts` would cycle and the resolver would pull drafting into the batch fit check) (C).
- A skill with no registry entry, an `uncategorized` category or a null `outputType` gets no fill: the draft keeps today's MISSING field and next step, and a dispatch refusal for it carries the judge's message alone (C,D).
- `hooks/tests/batch-scripts.test.ts` compares batch log names with `date +%F`; it takes its date from the moved `logBasename` (or a UTC date) with the UTC move; `run-residue-triage-proof.ts`'s own seed date stays out (D).
- `validateOutputPaths` becomes exported for the resolver (D).
- Q5 limit restated: cast-draft-changelog's default `run.json` is not judged; the newly refused case is any script handed a malformed `.md` log path, none known (D, B).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, interpreted for this leaf: every criterion is proven at the real boundary with the repo's own test runner (`bun:test`) and the existing hook-test helpers: the resolver through its `draft` entry, dispatch through the PreToolUse Skill hook as `pretool-skill.test.ts` drives it, the judges as the pure functions they are. Temporary roots with and without an active workspace are test setup, not machinery. Criterion 2 reads the skill list from the registry, never a hand-copied list. Each changed behavior shows one deliberate break turning its test red (the fill removed, the judge call removed, the basename date switched back to local). No live run, no model call, no outside call, no secret.

## Leaf architecture

Owned surfaces:

- `.claude/hooks/infrastructure/skill-registry.ts`: the builder and `logBasename` (with its UTC date). Interface: a pure function taking the skill name, the handoff id and a workspace or none (the resolver passes `activeWorkspace()`; criterion 2 passes both), returning the leading-slash path, or nothing for a skill it cannot serve. (D)
- `.claude/hooks/infrastructure/handoff-resolver.ts`: the draft fills `outputs.log_path` after outputs are merged and before the missing-output loop; `outputOverlayError` is deleted and replaced by `validateOutputPaths`; a refused caller path throws with the judge's message and the expected path, as `outputOverlayError` throws today.
- `.claude/hooks/validation/validate-handoff-schema.ts`: `validateOutputPaths` exported; the `validateSpecPath` call for `.spec/` `.md` log paths; the error text names the builder's path. The parent-dir warning stays.
- `.claude/skills/_shared/scripts/batch-size-fit.ts`: imports `logBasename`; `batchHandoffJson` keeps the caller's folder.
- `.claude/workflow/scripts/run-unit-outcome-proof.ts`: its copy of `localToday` and `logBasename` goes; it imports `logBasename`.
- Tests under `.claude/` that draft or dispatch a handoff: `hooks/tests/handoff-resolver.test.ts`, `pretool-skill.test.ts`, `validate-handoff-schema.test.ts`, `batch-scripts.test.ts`, and fixtures in hook and skill tests that carry a malformed `.spec/` `.md` log path as a valid dispatch (3a), for example `write-satellite-content/test/phase-close.test.ts`, `batch-admission.test.ts`, `batch-sentinel-instruction.test.ts` and `test-audit-satellite-network/test/run-fixtures.ts` (D, not yet run with the judge in place).
- The docs named in the brief's What, `.claude/skills/admin-mini-blueprint/SKILL.md` and `hooks/tests/mini-blueprint-entry.test.ts`, and `learnings/LESSONS.md` plus the 2026-09-19 history file (criterion 4).

State and preconditions the change alters:

- Dispatch refusal: `pretool-skill.ts` runs handoff validation before it creates the declared folders (`pretool-skill.ts`, the mkdir of `dirname(outputs.log_path)`), so a refused path never creates one. `Open for the plan:` confirm that every Skill dispatch path calls `validateOutputPaths` before that mkdir, including batch handoffs.
- Log-collision refusal and dispatch-record lookups in `pretool-skill.ts` compare `record.log_path` with the declared string, so the builder emits the leading-slash form the docs and batch-lane use.
- Workspace: `validateSpecPath` reads `activeWorkspace() ?? packageWorkspaceOf(path)` and the registry's category set itself; dispatch passes only the path.
- Hook and skill tests that dispatch handoffs with malformed `.spec/` `.md` log paths as valid cases (for example `.spec/test/logs/path-policy.md`) go red under criterion 3. `Open for the plan:` list them by running the hook and skill suites with the judge in place; each malformed fixture meant as valid changes to a valid path, and each deliberately invalid case stays.
- `batch-scripts.test.ts` builds its expected date with `date +%F`; with the UTC basename it reads the date from `logBasename`.
- `mini-blueprint-plan.md` Session-Crash Resume step 1 locates the planner log per its `## Planner Log Location` section, which spells `<date>-<slug>.md` under both supported folders (landed with the mini-blueprint-entry leaf, commit 7ec8aee5c6, after the leaf review). `admin-mini-blueprint/SKILL.md` sets `outputs.log_path` from that section, and `hooks/tests/mini-blueprint-entry.test.ts` asserts the section names both locations and that the crash step points at it. A planner handoff the resolver fills is named by handoff id, so the rebuild finds nothing: the section says the resolver fills the path, the entry skill leaves `outputs.log_path` out, the crash step reads the saved planner handoff's `outputs.log_path` (criterion 7), and the test assertions that encode the section's rule change with it (3a); its passthrough case for a caller-supplied path stays. `Open for the plan:` confirm the `--existing-handoff` lane reaches the fill when the handoff file has no `outputs.log_path`. (B,C,D; landed-entry update A)

Exclusions, with owners:

- `decideSkillOutputPath` or a folder-equals-skill rule at dispatch: not added (log-path-owner Q1, Q3).
- Proof and replay scripts that compose their own log paths, skill docs naming alias log folders, `phase-actor.ts`'s category array, the copied map in `unit-execution-lanes.test.ts`: unchanged; the dispatch judge covers dispatched paths (chart Off route).
- The declared-output window's lift of `decideSkillOutputPath`: unchanged.
- Changes under `issues/`: none.

Dependencies: none. The typed planner entry (#585) landed on main (commit 7ec8aee5c6) before handoff.
