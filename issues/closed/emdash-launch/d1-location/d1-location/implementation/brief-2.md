# Sub-brief U2: restore drill location

## 1. Goal

Make the restore drill carry the site's location hint to its `d1 create` and evidence, refusing before mutation when absent. Plan decisions D6, D10.

## 2. Numbered acceptance criteria

- AC1: `DrillInput` gains `location?: EmdashLocationHint` (imported from `dev-cf-workers-deploy/scripts/libraries/contracts.ts` — check the existing cross-skill import convention in this file or `emdash-profile.ts` uses; if run-restore-drill.ts has no contracts import, use the same relative import style the test/helpers already use).
- AC2: `runDrill`'s first statement in `steps()` refuses `input.location === undefined` with `DeployHalt("INVALID_CONFIG", ...)` naming `worker.emdash.location`, before the manifest read, the worktree and every create. The existing `catch` still records `status: "failed"` + the error code in `restore-drill.json`; no resources exist so cleanup proves everything absent.
- AC3: The create becomes `args: ["d1", "create", name, "--location", input.location]` (runner call site ~:339). `DrillEvidence` gains `d1_location: string | null` recording the requested hint, `null` on the refused path.
- AC4: `main()` passes `location: ctx.config.worker.emdash?.location` into `runDrill`'s input builder (mirroring `backup_location`'s plumbing).
- AC5: `subroutines/phases/restore-drill.md` — the step-5 create wording names `--location <hint>` and the evidence list gains `d1_location`, matching the file's own style.

## 3. Read-first list

- `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts` — `DrillInput` (~:35-50), `DrillEvidence` (~:60-80), `steps()` and the create (~:330-345), the evidence write, `main()` input plumbing (~:540-590), imports at top.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `EmdashLocationHint` (U1 lands it; confirm the import path another admin-emdash-fleet file uses for contracts, e.g. `emdash-profile.ts`'s import in this same script already comes from `dev-build-emdash` — use `../../../../dev-cf-workers-deploy/scripts/libraries/contracts.js` if no convention exists; grep first).
- `.claude/skills/admin-emdash-fleet/subroutines/phases/restore-drill.md` — step 5 + evidence field list.
- `.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts` — committed `describe("d1-location (criterion 3)")` (~:490-525) is the spec; `input()` already defaults `location: "eeur"`.
- `learnings/LESSONS.md`; `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Chunks that must land first: U1 (deploy-core bundle) — `EmdashLocationHint` must exist in contracts.ts before your import compiles. Paths this unit owns:

- `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts`
- `.claude/skills/admin-emdash-fleet/subroutines/phases/restore-drill.md`

Interfaces consumed: `EmdashLocationHint` from U1's contracts.ts change; the `p3-d1-create-location` recording U1 declared (your tests replay `d1 create <name> --location <hint>` against it via `helpers/fake-runner.ts`).

No test files owned — the committed `describe("d1-location (criterion 3)")` is spec. Never edit `test/` paths.

## 5. Do-not, reasons and exceptions

- Do not edit any `test/` file or add cases: committed tests are the spec; a red or wrong planned test is a mismatch return to A.
- Do not touch `deploy-core.ts`, `launch-core.ts` or schemas: U1/U3 own them.
- Do not add a default location or infer one from the manifest/database: brief forbids it; the refused path must fail before any mutation.
- Do not widen the refusal: `input.location` present but not a hint is `main()`'s schema concern (`EmdashConfig` type), not the drill's; the drill only refuses `undefined` — matching the planned test which passes `location: undefined`.
- Do not restructure `steps()`, `main()` or the cleanup beyond the listed changes: minimal diff.
- A real conflict between this brief and the code returns a mismatch with evidence; the exception is a revised brief from A authorizing the change.

Restated: mismatches come back as returns, never as scope or interface changes; only A's revised brief authorizes otherwise.

## 6. Ordered steps

1. `run-restore-drill.ts` imports: add `EmdashLocationHint` via the established relative path. (AC1)
2. `DrillInput.location?`, `DrillEvidence.d1_location`. (AC1, AC3)
3. `steps()` head: undefined-location `DeployHalt INVALID_CONFIG` naming `worker.emdash.location`. (AC2)
4. Create argv + `d1_location` in the evidence write. (AC3)
5. `main()`: `location: ctx.config.worker.emdash?.location`. (AC4)
6. `restore-drill.md` wording. (AC5)
7. Run section-7 commands; green before returning.

Advisory size: ~2 files, under 15 turns.

## 7. Commands

From the worktree root, through `akrogon run-check`:

- `akrogon run-check --name 'u2-d1-location' -- bun test ./.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts -t 'd1-location'` — target green (the committed criterion-3 describe).
- `akrogon run-check --name 'u2-drill-suite' -- bun test ./.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts` — regression on the whole drill suite (`input()` default keeps old tests creating with `--location eeur`; verify none assert the old three-element argv).

No `akrogon verify` — A runs those.

## 8. Done-when, evidence and report

Done when AC1–AC5 hold and both section-7 commands exit 0. Commit only your owned files as one commit on the detached HEAD, message `feat(d1-location): restore drill location hint`, and return the commit ID. No `Test-Change:` trailer unless a `src/test-files.ts`-matched file changed (must not — mismatch instead).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
