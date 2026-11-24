# Sub-brief 1: apply-gtm-api.ts — each run proves itself

Worktree: /home/ivan/.akrogon/worktrees/framework/apply-proves-its-run-u1
Creation commit: fba993dc9c (leaf HEAD at wave-1 launch)
Unit owns: `.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts` only.
Shared test resource: none. Prerequisites: none (wave 1).

## 1. Goal

Implement plan decisions D1 and D2 in the apply script (leaf apply-proves-its-run, plan.md D1/D2). The script's own file: `.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts`.

## 2. Acceptance criteria

1. `runApply` removes `<deliverableDir>/outputs.json` as its first statement (`rmSync`, `{ force: true }`), so every halt inside it leaves no stale file.
2. The `import.meta.main` block removes `<dir>/outputs.json` before `createGoogleClient()` is called (after `dir` is resolved), so credential and pre-run halts (`MISSING_ENV`, `OAUTH_REFRESH_FAILED`) also leave no stale file.
3. One exported `runSummary(outputs: ApplyOutputs): string` returns the run summary:
   - `run` `"built"` or `"published-existing"` → `published version ${outputs.version.published_version} on ${outputs.container.public_id}; readback matched`
   - `run` `"readback-only"` → `readback-only: live version ${outputs.readback.live_version} on ${outputs.container.public_id} matched the import file; no writes` (must contain `readback-only`, must not match `/publish/i`)
4. `appendApiLog` is exported and its `- Published version: ...` line is replaced by `- ${runSummary(outputs)}`; all other lines unchanged.
5. The console line becomes `console.log(\`analytics-apply: ${runSummary(outputs)}\`)`.
6. The planned criterion tests in `.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts` (the two `// ---` sections near the end before `shared google-api client`) all pass; the file's other 31 tests still pass.

## 3. Read-first

- `SK/scripts/apply-gtm-api.ts` — `runApply` (~line 378), `appendApiLog` (~line 449), `import.meta.main` (~line 463). SK = `.claude/skills/arch-create-analytics-config`.
- `SK/test/apply-gtm-api.test.ts` — new tests "a rerun halted on ..." (5), "the run summary for a readback-only run ..." and "... a built run ...", "the api log writes the run summary ..."; they import `runSummary` and `appendApiLog` (currently not exported → the file fails at import).
- `ponytail.md` in this skill folder (read it).

## 4. Change list and interfaces

- Import `rmSync` from `node:fs` (same import statement as `appendFileSync`/`existsSync`/`readFileSync`/`writeFileSync`).
- Add `rmSync(path.join(deliverableDir, "outputs.json"), { force: true });` as the first statement inside `runApply`.
- In `import.meta.main`: after `const dir = path.resolve(deliverableDir);` add `rmSync(path.join(dir, "outputs.json"), { force: true });` before `createGoogleClient()`.
- Add and export `runSummary` (shape above). Export `appendApiLog` (add `export`). Replace the `- Published version:` list entry with `` `- ${runSummary(outputs)}` ``. Update the `console.log`.
- Keep the file's existing style (single-expression helpers, no comments beyond what exists; a one-line comment for the removal is allowed only if it reads like the file's own comment voice — the file's top comment already explains "no halt leaves an earlier success behind" is NOT there; keep the diff minimal, the deletion speaks via the line itself. Actually do add nothing more than the required lines.)

## 5. Do-not, reasons and exceptions

- Do not edit any test file: the planned tests are A's; a test that is wrong or stays red once your code is correct is a mismatch, returned with evidence.
- Do not change `contentDiff`, `resolveTargets`, `exchange`, `build`, `publish`, halts, or any resource logic — the brief's lock is "only what is removed before the run and what the summary says".
- Do not reorder anything else in `runApply` or `appendApiLog`.
- Do not run `git stash` (shared ref across worktrees). To set work aside: WIP-commit, then `git reset --soft fba993dc9c` and make the single returned commit.
- Do not stop processes by command-line pattern (`pkill -f` etc.); use `akrogon stop-run <run-id>`.
- A scope or interface conflict: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from A.

Restated: tests and other units' files are off-limits; a red planned test after correct code is a mismatch, never your fix.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read `apply-gtm-api.ts` `runApply`, `appendApiLog`, `import.meta.main`; read the new test section in the test file to see the expected strings.
3. Edit the file per section 4 (criteria 1–5).
4. Run the criterion command below; expect 39 pass 0 fail. If a planned test is red after correct code, return a mismatch with the failing output.

Advisory size: 1 file, ~15 lines, under 8 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts`
- Keep output through `akrogon run-check --name u1-apply-tests -- <cmd>` and cite the `check <label>: <exit> <path>` line. `akrogon log <path>` reads it back.
- `bun run lint` and `bun run skills:typecheck` if you want a quick self-check (not required; A runs checks).

## 8. Done-when, evidence and report

Commit ONE commit on the detached HEAD in this worktree, message `feat(analytics-apply): remove stale outputs and name the run kind` or similar; the commit touches only `SK/scripts/apply-gtm-api.ts`. All 39 tests in the file pass. Report the commit hash and the fill-in lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
