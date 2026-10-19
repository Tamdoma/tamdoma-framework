# Sub-brief U3: launch wiring

## 1. Goal

Carry `worker.emdash.location` through the launch boundary: partial-config validation, the preflight write, the prep handoff `emdash_location`, and a test seam for injected bring-up deps. Plan decisions D7, D8.

## 2. Numbered acceptance criteria

- AC1: `validateDeployConfig` (launch-core.ts ~:108-132) validates `worker.emdash` when present: it must be an object (non-null, not array), and `location` when present must be one of the six `EMDASH_LOCATION_HINTS` — import the constant from `dev-cf-workers-deploy/scripts/libraries/contracts.ts` (check how `run-restore-drill.ts`/other skills import it for the path style) — else throw `CodedError("LAUNCH_PREFLIGHT_FAILED", ...)` naming `worker.emdash.location`. One gate serves both the preflight write and `runLaunch`.
- AC2: `runLaunch`'s prep handoff inputs (~:594-605) spread `emdash_location: config.worker.emdash.location` only when defined — absent stays absent, never `emdash_location: undefined` written to the file.
- AC3: `LaunchDeps` gains `bringUpDeps?: BringUpDependencies` (type imported from `dev-cf-workers-deploy/scripts/deploy-core.js`), and the `deps.bringUp` call site (~:614) becomes `deps.bringUp(resolved.handoffPath, { accessHeaders: bringUpHeaders, ...(deps.bringUpDeps ?? {}) })`. Production callers unchanged (they never set `bringUpDeps`).
- AC4: The committed tests pass: `launch-preflight.test.ts` invalid-hint case (`location: "moon"` → `LAUNCH_PREFLIGHT_FAILED` naming `worker.emdash.location` before the preflight write) and `launch-sequence.test.ts` criterion-6 case (real `runPrepReal`/`runBringUpReal` with injected `bringUpDeps`: written handoff inputs carry `emdash_location: "wnam"`, allocation argv is `d1 create <worker>-emdash --location wnam`, run halts `INVALID_CONFIG` at `repo_connection_uuid` post-allocation, rerun keeps stored `wnam` and creates nothing).

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — imports (~:1-40), `validateDeployConfig` (~:108-132), `runLaunchPreflight` (~:135-250, the preflight write at :232-239), `LaunchDeps` (~:500-530), `runLaunch` handoff construction + bringUp call (~:576-620).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `EMDASH_LOCATION_HINTS`, `EmdashLocationHint` (U1 lands them).
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runPrep`, `runBringUp`, `BringUpDependencies` exports.
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — committed criterion-6 test (~:890-1010) is the spec: it injects `bringUpDeps` (a `BringUpDependencies` with a `wrangler` runner replaying `data/recordings/wrangler-4.143.1/emdash` recordings via `wranglerAnswer`/`wranglerProc` from `dev-cf-workers-deploy/test/wrangler-replay.ts`) plus real `deps.runPrep = runPrepReal`.
- `.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` — committed invalid-hint test (~:300-320).
- `learnings/LESSONS.md`; `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Chunks that must land first: U1 — `EMDASH_LOCATION_HINTS`, `EmdashLocationHint`, `PrepHandoff.inputs.emdash_location`, the `p3-d1-create-location` recording. Paths this unit owns:

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts`

Interfaces consumed: `EMDASH_LOCATION_HINTS` + `PrepHandoff.inputs.emdash_location` (U1); `BringUpDependencies` (deploy-core export); the recording (U1). Interface produced: `LaunchDeps.bringUpDeps` (test seam, D8).

Sibling-leaf note: launch-inputs also edits `runLaunch`; add your lines, never restructure the function.

No test files owned — the committed tests are spec. Never edit `test/` paths.

## 5. Do-not, reasons and exceptions

- Do not edit any `test/` file or add cases: committed tests are the spec; a red or wrong planned test is a mismatch return to A.
- Do not touch deploy-core, the drill, schemas or `deploy-handoff.schema.json`: U1/U2 own them.
- Do not widen the launch gate into a full emdash-schema check: criterion is only the location hint (objectness + six values); the seven required fields belong to prep's own schema, not this partial intake.
- Do not write `emdash_location` into the handoff when the intake field is absent: absent stays absent (brief: no default, no inference).
- Do not add other dep seams or restructure `runLaunch`/`runLaunchPreflight`: `bringUpDeps` is the only added seam, per D8.
- A real conflict between this brief and the code returns a mismatch with evidence; the exception is a revised brief from A authorizing the change.

Restated: mismatches come back as returns, never as scope or interface changes; only A's revised brief authorizes otherwise.

## 6. Ordered steps

1. `launch-core.ts` imports: `EMDASH_LOCATION_HINTS` (+ type if used) and `BringUpDependencies`. (AC1, AC3)
2. `validateDeployConfig`: `worker.emdash` objectness + hint-membership check throwing `LAUNCH_PREFLIGHT_FAILED` naming `worker.emdash.location`. (AC1)
3. `runLaunch`: conditional `emdash_location` spread in the prep handoff inputs. (AC2)
4. `LaunchDeps.bringUpDeps?` + the bringUp call spread. (AC3)
5. Run section-7 commands; green before returning.

Advisory size: ~1 file, under 15 turns.

## 7. Commands

From the worktree root, through `akrogon run-check`:

- `akrogon run-check --name 'u3-d1-location' -- bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t 'd1-location'` — target green (criterion 6).
- `akrogon run-check --name 'u3-d1-location-preflight' -- bun test ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts -t 'd1-location'` — target green (invalid hint).
- `akrogon run-check --name 'u3-launch-sequence' -- bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — regression on the launch suite; note sibling tests are red at base on the [slug].astro fit defect (see below) — report which failures are pre-existing vs yours.

Baseline defect to expect: other launch-sequence/launch-preflight tests that run `runLaunchPreflight` on the unmodified fixture fail `LAUNCH_PREFLIGHT_FAILED` with `REPLACED_FILE_EXTRA src/pages/locations/[slug].astro` — a fixture/kit drift present at base, NOT yours. The new d1-location tests drop that import in their copied fixture. If a `-t 'd1-location'` test fails for a reason other than your code, or an unrelated test newly fails from your diff, report it.

No `akrogon verify` — A runs those.

## 8. Done-when, evidence and report

Done when AC1–AC4 hold and the two `-t 'd1-location'` commands exit 0. Commit only `launch-core.ts` as one commit on the detached HEAD, message `feat(d1-location): launch boundary location hint`, and return the commit ID. No `Test-Change:` trailer unless a `src/test-files.ts`-matched file changed (must not — mismatch instead).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
