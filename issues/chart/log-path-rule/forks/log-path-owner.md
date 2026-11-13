# Log path owner

## Question

Q1. Which part produces a handoff's `outputs.log_path`, and what happens at dispatch to a path that the worker's log Write would refuse?
- (a) One registry function builds the canonical path; the handoff resolver fills `outputs.log_path` with it when the caller gives none; dispatch (`validateOutputPaths`) runs the write hook's own judges (`decideSpecPath`, `decideSkillOutputPath`) on any `.spec/` log path and refuses with the expected path; the resolver's duplicate overlay check calls the same validation; docs stop spelling log paths.
- (b) Fill only: the resolver fills, dispatch keeps today's security, prefix and parent-dir checks.
- (c) Remove `outputs.log_path` from handoffs; admission derives the path and records it on the dispatch record.

Q2. How does the builder pick each part of the path: the layout (root `.spec/<category>/logs/<skill>/` or workspace `.spec/workspaces/<ws>/logs/<category>/<skill>/`), the date (local or UTC) and the `<task>` slug in `<YYYY-MM-DD>-<task>.md`?

Q3. A caller-supplied log path that the write judges accept but that sits under another registered skill's folder: refuse at dispatch (a rule the write hook does not have), or accept as the write hook does?

Q4. One leaf, or two (the producer, then the dispatch check)?

### Carries

- Intake: issues/chart/log-path-rule/INTAKE.md (#594, verbatim, and the operator's words).
- Opening map (shared): issues/chart/dispatch-contract/slots/map-merged.md, #594 lines; per-slot maps map-A.md to map-D.md beside it.
- Signposts (A's picks, full autopilot): issues/chart/log-path-rule/forks/signposts.md, especially 3a (one simpler part, the same job), 4a (fix the producer first; every change to what blocks is the operator's, needs row N4), 7a (one named record per internal fact, outside prerequisites checked early by the same code the late step uses).
- Needs row N4 (pending), dispatch-contract item: "the handoff resolver fills `outputs.log_path` from the registry, so the write hook's refusal is never reached (#594)". A dispatch-time run of the write judges is a further change to what blocks.
- Operator instructions in force (2026-11-12, whole session): "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Lesson: learnings/LESSONS.md 2026-09-19 "a handoff `outputs.log_path` without a `YYYY-MM-DD-` filename prefix is blocked by the spec-path lane ..." (learnings/history/2026-09-19-handoff-log-path-date-prefix.md).
- Related handed-off leaf: issues/open/typed-planner-entry/mini-blueprint-entry (#585), opening map said its entry consumes the filled log path (B,C).

Q5 (added at merge, A). Which log paths does the dispatch judge cover: every `.spec/` log path, only `.spec/` paths ending in `.md`, or only the canonical skill-log shape?

## Findings

Full notes: slots/log-path-owner-A.md, -B.md, -C.md, -D.md; merged slots/log-path-owner-merged.md; rebuttals slots/log-path-owner-rebuttal-B.md, -C.md, -D.md.

- better-than-training, `validate-orchestrator-work.ts` `validateWritePath`, read 2026-11-12 (A,D; B,C after rebuttal): a `decideSkillOutputPath` block is lifted for a caller with an agent id whose path the declared-output window covers, so a forked worker's declared log is blocked at write only by the spec-path lane, `validate-spec-path.ts` `validateSpecPath` (workspace `activeWorkspace() ?? packageWorkspaceOf`, categories from the registry). Running `decideSkillOutputPath` at dispatch would refuse paths the write allows (registered wrong-category and alias folders).
- Probes (A, B, C, D), 2026-11-12, pure calls: `logs/admin/…` refused by both judges; undated `.md` refused by `decideSpecPath`; canonical paths allowed; another registered skill's folder allowed; `.temp/` not a `.spec/` path. A: `decideSpecPath` refuses `.spec/…/logs/…/2026-11-12-run.log.json`, `.spec/broadcasting/logs/client-changelog/run.json` (cast-draft-changelog's documented default, written by its script, SKILL.md step 7), `.spec/orchestrator/logs/batch-003.md` (batch-lane `fit`/`reconcile` default only, reaches no dispatched handoff, D) and `.spec/test/logs/path-policy.md`. The spec-path lane runs only on Write/Edit (`hooks/index.ts` `validatePathStateAndBatch`). D: non-log `.md` paths (`design-logs/h1.md`, `gate-runs/…md`) allowed with advisory.
- Readers of `outputs.log_path` (A's Haiku inventory; B, C, D): about 20 runtime readers (window exact paths, log-collision refusal, completion and NO_LOG, evidence gate default, phase DONE, recheck, effort reconcile), 51 SKILL.md files, ≈25 proof scripts composing paths, stored handoffs. Option (c) moves all of them.
- `handoff-resolver.ts` `outputOverlayError` duplicates the security and prefix checks of `validateOutputPaths`; resolver draft mints `id: existing.id || randomUUID()` and reports a missing `outputs.log_path` with no value; `getRequiredOutputKeys` names `outputs.log_path` for every handoff (B).
- `batch-size-fit.ts` `logBasename(id)` (local date + id lowercased, runs outside `a-z0-9` to `-`) is the one runtime basename producer; `run-unit-outcome-proof.ts` keeps a "replicated verbatim" copy; batch-lane callers pass the log folder (`<log-dir>`) on purpose (C, D). `batch-size-fit.ts` imports slot-rendering modules, so the resolver must not import it (C).
- `pretool-skill.ts` creates declared folders after validation (B, D).
- Real consumer logs (A, flexadur 2026-06): wrong guessed categories (`logs/admin/…`, `logs/deployment/…`) and undated names occurred before.
- `cast-draft-changelog/scripts/run-changelog.ts` writes JSON to whatever `log_path` it is given, any extension (B), so a supplied malformed `.md` path for it is a script-written case newly refused under Q5 (ii).

## Taken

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

Draft repair, 2026-11-12 (A, at the handoff audit after the N4 answer, no new mechanism): the mini-blueprint-entry leaf landed on main (7ec8aee5c6) after the leaf review. Its `## Planner Log Location` section in `mini-blueprint-plan.md` spells `<date>-<slug>.md`, `.claude/skills/admin-mini-blueprint/SKILL.md` sets `outputs.log_path` from it, and `hooks/tests/mini-blueprint-entry.test.ts` asserts the section. The brief already said the section, if present, says the resolver fills the path; the leaf now names the entry skill (it leaves `outputs.log_path` out) and that test (its section assertions change with the fix, 3a) as owned surfaces. N4 answered yes (signposts "Operator answers"), so criterion 3 and 4 no longer carry the cut note.
