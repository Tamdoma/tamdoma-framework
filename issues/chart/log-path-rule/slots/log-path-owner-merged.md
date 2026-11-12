# Merged notes: log-path-owner

Merged by A, 2026-11-12, from log-path-owner-A.md, -B.md, -C.md, -D.md (HEAD aeb0b7f825). Tags name the slots that wrote the line.

## Q1 Who produces the path, what dispatch does with a bad one

- (a) builder + resolver fill + dispatch judge (A,B,C,D). Reason: the producer stops guessing (4a), and every producer the resolver does not cover (batch handoffs, ≈25 proof scripts, hand-written handoffs, the 2026-09-19 fixture case) meets the write rule before side effects (7a). The resolver's `outputOverlayError` copy goes; it calls the shared `validateOutputPaths` (A,B,C,D). Cost: a dispatch refusal is a change to what blocks under N4 (A,B,C,D).
- (b) fill only: leaves non-resolver producers in the late failure (A,B,C,D).
- (c) remove the field: about 20 runtime readers (window exact paths, log-collision, completion and NO_LOG, evidence gate default, phase DONE, recheck, effort reconcile), every worker Step 0 and stored handoffs move; the forked worker reads the path from the handoff file, so admission would have to rewrite it; more parts (A,B,C,D). B: dispatch/window map keys are normalized handoff paths, not log paths; log paths are association fields.
- Which judges run at dispatch — slots differ:
  - Both `decideSpecPath` and `decideSkillOutputPath` (B,C). C's probe: an undated filename is refused only by `decideSpecPath`, wrong category by both, so "both are complementary".
  - `validateSpecPath` only (A,D). `validateWritePath` (validate-orchestrator-work.ts) lifts the `decideSkillOutputPath` block when the caller has an agent id and the declared-output window covers the path, so for a forked worker's declared log only the spec-path lane blocks. Running `decideSkillOutputPath` at dispatch blocks paths the write allows today: a registered-but-wrong category folder (D probe: `.spec/testing/logs/admin-add-business-records/…` spec allowed, skill blocked) and batch logs in the parent skill's folder (D: prepare-briefs.ts writes `writing/logs/<parent skill>`, parallel.md:171). Call the exported wrapper `validateSpecPath` so workspace (`activeWorkspace() ?? packageWorkspaceOf`) and the registry category set are the write lane's own (A,D).
- `pretool-skill.ts:517-529` mkdirs the log folder after validation, so a refused path never creates a folder; a test can show it (B,D).

## Q2 Builder parts

- Layout: `activeWorkspace()` set → `.spec/workspaces/<ws>/logs/<category>/<skill>/`, unset → `.spec/<category>/logs/<skill>/`; category from the registry entry; frontmatter `workspace:` never read (A,B,C,D). D probe: a `workspaces/seo/…` path under active `website` is refused, so `--workspace`/`inputs.workspace` must not feed it either.
- Date — slots differ: UTC (A,B,C: matches proof scripts and hook timestamps); local (D: the one runtime producer, `batch-size-fit.ts` `logBasename(id)` = local date + slug of id, already exported; reuse it rather than writing a second rule). Judges check only the `\d{4}-\d{2}-\d{2}` shape and the worker writes the declared string, so no flip either way (A,B,C,D).
- Task: from the handoff `id` (A,B,C,D; resolver mints `existing.id || randomUUID()`), so same-skill same-day runs do not hit the log-collision refusal; variants: drop a leading timestamp and cap length (A), `direct-<id>` (B), phase plus batch id, then unit, then mode plus short id (C), `logBasename(id)` as is, or `<phase>-<id first 8>` (D).
- A caller-supplied valid `log_path` stays (A,B,C,D): batch, gate and proof producers name logs deliberately, and the planner crash resume finds its log by request slug (D).
- Emit one form with the leading slash, because collision and record lookups compare strings (D, pretool-skill.ts:408,419).
- Fill only when `getRequiredOutputKeys` names `outputs.log_path`, so inline skills with `outputType` null are never filled (C,D).
- Batch and proof producers: move `batchHandoffJson`'s folder to the builder (B,C) or leave them, the dispatch judge covers them (A,D). D: a batch handoff's skill is the slot worker while its log sits in the parent's folder, so the builder keyed on the handoff skill would give the wrong folder.

## Q3 Another skill's folder

- Accept, as the write hook does (A,B,C,D). Batch logs sit in the parent skill's folder on purpose (D); no harm is reported (C); refusing is a new rule under N4 (A,B,C,D).

## Q4 Leaves

- One leaf (A,B,D). D withdrew its earlier split: with the dispatch check a single `validateSpecPath` call, the second leaf is too small to carry its own proof.
- Two leaves, producer first (C): N4 as written covers only the fill, so a refusal or delay on the dispatch item strands the producer.

## Q5 (new at merge, A) Which log paths does the dispatch judge cover?

A probe 2026-11-12, `decideSpecPath` with the registered categories: BLOCK `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-12-run.log.json` (Malformed structured logs path), BLOCK `.spec/broadcasting/logs/client-changelog/run.json` (the documented default of cast-draft-changelog, whose script writes a JSON log at `outputs.log_path`, SKILL.md step 7), BLOCK `.spec/orchestrator/logs/batch-003.md` (batch-lane's `--log-dir` default, Malformed framework-owned orchestrator path), BLOCK `.spec/test/logs/path-policy.md`, ALLOW the canonical `.md` path. The spec-path lane runs only on Write/Edit (`hooks/index.ts` `validatePathStateAndBatch`); a script writing through Bash meets no judge. So JSON logs written by scripts work today and a dispatch judge on every `.spec/` log path would newly refuse them (C raised the script-written `.log.json` case).
- Options: (i) judge every `.spec/` log path (breaks script-written JSON logs); (ii) judge `.spec/` paths ending in `.md`, the only log shape a worker's Write can create in a log lane, and leave `.json` and other script-written logs as today; (iii) judge only the canonical skill-log shape (C), which misses malformed `.md` paths such as `.spec/test/logs/path-policy.md` that still fail at Write.
- A leans (ii). Open: whether any script writes a non-canonical `.md` log for a real dispatched handoff (it would be newly refused), and whether batch-lane's `/.spec/orchestrator/logs` default is used by a real flow.

## Pitfalls and what removes them

- Rule drift: dispatch calls the write lane's own wrapper, never a copy; a done-criterion feeds the builder's path for every registered handoff skill, with and without an active workspace, to the write judges (A,B,C,D). D: the reachability lint (`validate-write-lane-reachability.ts:164`) calling the builder is a cheap agreement proof.
- Hook-test fixtures with malformed `.spec/` `.md` log paths go red under the dispatch judge: change them to valid paths; deliberately invalid cases stay (A,B).
- `.temp/` logs: the write lane says "Not a .spec/ path", so they stay exempt with no new code (A,B,C,D).
- The refusal names the builder's path for this skill (A,B,C,D).
- Docs that spell a log path (halt.md:118, batching.md:116, handoff-schema.md, parallel.md:171, input-resolution.md:209, `_shared/common-boilerplate.md:160`, `_shared/subroutines/logging/execution-log.md:19`, `_template/SKILL.md:350`) become "omit `outputs.log_path`; the resolver fills it", keeping the judge's own display pattern (B,C,D). Skill docs naming alias folders, phase-actor.ts:709 and the copied map in unit-execution-lanes.test.ts stay out (B,D).
- Lesson 2026-09-19 retires when dispatch refuses an undated `.md` log path before side effects (A).
- The open leaf mini-blueprint-entry adds a `## Planner Log Location` rule: this leaf replaces whatever doc spelling exists at its base (A,C,D); its crash resume reads the plan log path from the saved handoff or dispatch record (B,D). B asks who updates that already handed-off contract: a contract change after handoff is new intake, so this leaf owns only the doc text at its own base.

## Open questions

- B: keep the parent-dir WARN at admission? Admission creates the folders anyway.
- C: should the builder live in `skill-registry.ts` (category) or `paths.ts` (workspace)?
- D QD1: should the declared-output window stop lifting `decideSkillOutputPath` for log paths? Not this chart.
- C: a live flow that declares a log under another skill's folder on purpose (gate repairs)? D's batch case answers it.

## Points where slots differ

1. Judges at dispatch: both (B,C) or `validateSpecPath` only (A,D).
2. Date: UTC (A,B,C) or local via the existing `logBasename` (D).
3. Batch producer to the builder (B,C) or left (A,D).
4. One leaf (A,B,D) or two (C).
5. Q5 scope, new: A leans `.md` only.
