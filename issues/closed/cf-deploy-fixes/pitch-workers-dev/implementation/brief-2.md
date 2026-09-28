# Brief 2: pitch workers.dev code (green)

## 1. Goal

Implement plan D1-D4 in `deploy-core.ts`: host-class routing for the wrangler config plus the pitch first-label guard. The brief-1 tests are landed in this worktree; this brief turns their red to green without touching them.

## 2. Numbered acceptance criteria

- AC1: `writeWorkersWranglerConfig` takes `isWorkersDev: boolean`. True forces `workersDev: true` and `customDomains: []` (emits `workers_dev: true`, `routes: []`). False keeps `workersDev: false` with the passed domains.
- AC2: The satellite `runSingleSiteDeploy` call passes `isWorkersDev: false` unconditionally; satellite behavior is byte-identical to before.
- AC3: The pitch path passes `isWorkersDevHost(run.domain)`; a workers.dev host whose lowercased first label differs from the lowercased worker name halts `INVALID_HANDOFF` in phase `validation/pitch-preflight` before the config write and before any wrangler invocation.
- AC4: `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` is fully green including the three brief-1 tests, and the section 7 command is green.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` lines 205-245 (`preparePitchRun`, `writeWorkersWranglerConfig`) and 515-530 plus 698-716 (satellite and pitch call sites).
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` `renderWorkersStaticAssetsConfig` only (maps `customDomains: []` plus `workersDev: true` to `routes: []`).
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` `halt` signature only.
- The three brief-1 tests in `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (read, do not edit).
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns only: `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`.
- Landed prerequisites: brief-1 (tests present in this worktree for the green run). Brief-3 runs in the same wave on disjoint files; no shared state.
- Needed interfaces (copy): `isWorkersDevHost(host: string): boolean` defined as `host.toLowerCase().endsWith(".workers.dev")`; writer input gains `isWorkersDev: boolean`; satellite call adds `isWorkersDev: false`; pitch check placed in `preparePitchRun` after handoff parsing: `if (isWorkersDevHost(handoff.inputs.target_host) && handoff.inputs.target_host.toLowerCase().split(".")[0] !== handoff.inputs.target_project_name.toLowerCase()) halt("INVALID_HANDOFF", ..., "validation/pitch-preflight", { target_host, target_project_name })`; `runPerPitchDeploy` passes `isWorkersDev: isWorkersDevHost(run.domain)`.
- Shared test resource: none modified; the test file is read-only for this brief.

## 5. Do-not, reasons and exceptions

- Do not edit the test file: brief-1 owns it and this brief proves green against its untouched assertions. Exception: none.
- Do not add a new halt code, schema enum entry, or quickref line: D4 reuses `INVALID_HANDOFF`, and a new code would trip the pinned schema-equals-codes test. Exception: none.
- Do not classify satellite domains or add options, flags, or config knobs: satellite is forced false per D2. Reason: locked behavior, smallest diff. Exception: none.
- Do not touch docs or `package.json`: brief-3 owns them. Exception: none.
- Do not change scope or any interface on conflict: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from B authorizing the change.
- Restated: tests read-only, no new halt code, satellite forced false with no new surface, no docs or packaging; mismatches return to B and only a revised brief authorizes deviation.

## 6. Ordered steps

1. Read the section 3 paths and the brief-1 tests to fix the expected green behavior (file AC1-AC4).
2. Edit `deploy-core.ts`: add the helper, extend the writer input and branch, pass false at the satellite site, add the pitch guard in `preparePitchRun`, pass the classification at the pitch call site (file AC1, AC2, AC3).
3. Run `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`; confirm fully green including the three new tests (AC4).
4. Install dependencies in the worktree if needed, then run the section 7 command (AC4).
5. Commit only `deploy-core.ts`.

Advisory size: 1 file, under 6 turns.

## 7. Commands

```bash
export AKROGON_BASE=807730e90727a6c2323243255d8ee2e5d9ad4891
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. The targeted file run in step 3 is evidence, not a substitute.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold, the full test file is green, the section 7 command is green, and only `deploy-core.ts` is committed. Paste the test file result and the section 7 result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
