# Sub-brief U1: deploy-core location bundle

## 1. Goal

Make the deploy-core surface carry the EmDash D1 location hint end to end: shared hint type, config field, handoff input, owned region, allocation flag + refusal, evidence field, schema entries, recording. Plan decisions D1, D2, D3, D4, D5, D9, D10.

## 2. Numbered acceptance criteria

- AC1: `contracts.ts` exports `EMDASH_LOCATION_HINTS` (const tuple `"wnam" | "enam" | "weur" | "eeur" | "apac" | "oc"`) and `EmdashLocationHint` (union from it). `EmdashConfig` gains `location?: EmdashLocationHint`. `PrepHandoff["inputs"]` gains `emdash_location?: EmdashLocationHint`. `PROJECT_DEPLOY_OWNED_REGIONS` gains a region `{ path: "worker.emdash.location", presence: "optional", owner: "prep", writers: ["prep"] }`. `BringUpEvidence` gains `emdash_d1_location: string | null`.
- AC2: `project-deploy.schema.json` admits `worker.emdash.properties.location` as an enum of the six hints; `worker.emdash.required` unchanged (seven fields). `deploy-handoff.schema.json` prep arm admits an optional `inputs.emdash_location` enum of the six hints. `deploy-log.schema.json` admits `emdash_d1_location` per that file's existing evidence-property convention (null-or-string if it mirrors drill evidence fields).
- AC3: `readProjectDeployOwnedProjection`/`projectConfigFromPrep` handle the new region: the rewritten config sets `worker.emdash.location` to the stored value when present, else the handoff's `emdash_location`, else omits the field (absence stays absent — never write `null`).
- AC4: `allocateEmdashResources` — at the single point where a new `d1 create` is unavoidable (name lookup misses and no reusable id), `emdash.location === undefined` halts `DeployHalt("INVALID_CONFIG", ...)` at phase `bring_up/allocation` with `config_path_hint: "worker.emdash.location"` in context, before any create (D1, KV, R2). The create call becomes `runWrangler(deps, "d1", ["d1", "create", name, "--location", hint], ...)`. Reuse paths (existing `d1_database_uuid` or name hit) never require the field. `BringUpEvidence.emdash_d1_location` records the create's requested hint and `null` on a no-create run — follow how `emdash_d1_database_name` is populated.
- AC5: `subroutines/prep/emit-deploy-config.md` gains one optional-input line naming `emdash_location` in the inputs list, matching the file's own style.
- AC6: The recording case `data/recordings/wrangler-4.143.1/emdash/p3-d1-create-location/` and its `cases.json` declaration already exist on the branch (committed at planning). Verify `cases.json` declares argv `d1 create {db} --location {hint}` matching the new allocation call, `runnable: false`; fix only if it does not match what you implement.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `EmdashConfig` (~:32), `PrepHandoff` (~:270-290), `PROJECT_DEPLOY_OWNED_REGIONS` (~:180-200), `BringUpEvidence` (~:130-150), `Hint`/`HintValues` pattern (~:95-115). Pattern to copy: the `Hint` const+type pair and existing owned regions.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `readProjectDeployOwnedProjection` (~:299-340), `projectConfigFromPrep` (~:426-490), `allocateEmdashResources` (~:2600-2790), `runEmdashBringUp` evidence return (~:2788-2820).
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` (`worker.emdash` block ~:160-180), `deploy-handoff.schema.json` (prep arm `emdash` inputs ~:290-330), `deploy-log.schema.json` (emdash evidence fields ~:115-135).
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` (inputs block ~:25-40).
- `.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/cases.json`.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — committed `describe("d1-location")` (~:6400-6520) is the spec; `writeEmdashPrepHandoff` (~:5860-5895) already sets `emdash_location = "wnam"`.
- `learnings/LESSONS.md`; `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Chunks that must land first: none (wave 1). Paths this unit owns:

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`
- `.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/{cases.json,p3-d1-create-location/}` (verify only; already committed)

Interfaces downstream units consume: `PrepHandoff.inputs.emdash_location` (U3 reads it into `runLaunch`'s handoff; the launch test reads the written handoff file), `EmdashConfig.location` and `EmdashLocationHint` (U2's `DrillInput.location` and `main()` plumbing), the `p3-d1-create-location` recording (U2/U3 tests hit it via recorded argv).

No test files owned — the committed test edits are spec. Never edit `test/deploy-core.test.ts` or any `test/` path; a red or wrong planned test is a mismatch return.

## 5. Do-not, reasons and exceptions

- Do not edit any file under `test/` or add cases: tests are the committed plan spec; a test that stays red once your code is correct is a mismatch, returned to A with evidence, never fixed by you.
- Do not touch `run-upgrade.ts`, `backup-site.ts`, `admin-emdash-fleet/`, `dev-build-emdash/` or anything outside the owned list: sibling units own those; scope creep breaks the wave.
- Do not add a default, infer a location, or make the field required: the brief forbids it and every stored config must stay valid.
- Do not restructure `projectConfigFromPrep`, `allocateEmdashResources` or `runEmdashBringUp` beyond the listed changes: minimal diff; other leaves edit the same file.
- Do not add `location` to `wrangler d1 create` anywhere but the two sites this leaf names (allocation here, drill in U2): criterion 1's reuse-without-location is part of the contract.
- A real conflict between this brief and the code returns a mismatch with evidence; the exception is a revised brief from A authorizing the change.

Restated: mismatches come back as returns, never as scope or interface changes; only A's revised brief authorizes otherwise.

## 6. Ordered steps

1. `contracts.ts`: add `EMDASH_LOCATION_HINTS` + `EmdashLocationHint` (copy the `Hint`/`HintValues` pattern), `EmdashConfig.location?`, `PrepHandoff["inputs"].emdash_location?`, `BringUpEvidence.emdash_d1_location`, the owned region entry. (AC1)
2. `project-deploy.schema.json`: `location` enum under `worker.emdash.properties`. `deploy-handoff.schema.json`: `emdash_location` enum in the prep arm's `inputs.properties`. `deploy-log.schema.json`: `emdash_d1_location` in the emdash evidence properties. (AC2)
3. `deploy-core.ts`: owned-projection region, `projectConfigFromPrep` emdash-object `location` (stored wins, handoff seeds, absent stays absent), `allocateEmdashResources` refusal + `--location` argv, `emdash_d1_location` in the runEmdashBringUp evidence. (AC3, AC4)
4. `emit-deploy-config.md`: one optional input line. (AC5)
5. Verify the recording declaration matches your argv. (AC6)
6. Run the section-7 commands; all green before returning.

Advisory size: ~7 files, under 35 turns.

## 7. Commands

Run each from the worktree root through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` lines:

- `akrogon run-check --name 'u1-d1-location' -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'd1-location'` — target green (the committed `describe("d1-location")` covers C1, C2, C4, C5).
- `akrogon run-check --name 'u1-emdash-prep' -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'emdash'` — regression on the sibling emdash suites your changes touch.

No `akrogon verify`, no other suites — A runs those.

## 8. Done-when, evidence and report

Done when AC1–AC6 hold and both section-7 commands exit 0. Commit only your owned files as one commit on the worktree's detached HEAD, message `feat(d1-location): deploy-core location hint surface` or clearer, and return the commit ID. No `Test-Change:` trailer needed unless a `src/test-files.ts`-matched file changed (it must not — report as mismatch instead).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
