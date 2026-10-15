# Brief W1-U3: capture-failure-mode slim + driver writer exports + layouts

Worktree: /home/ivan/.akrogon/worktrees/framework/hook-replays-u3
Leaf plan: `plan.md` decisions D4, D8 — binding facts copied below.

## 1. Goal

Cut `capture-failure-mode.test.ts` (~71 s, 8 spawned driver runs) to its two real failure-mode runs and move per-driver evidence-layout assertions in-process. The seven drivers share ONE failure path (stub `claude` exits 1 → `launchSkillSession` throws → driver catch → `finishEvidenceRun` cleanup); only each driver's `writeRecording`/case-dir layout differs. (D4.)

## 2. Acceptance criteria

1. `capture-failure-mode.test.ts` keeps exactly two spawned runs, both on `capture-verify.ts` (smallest driver): caller mode (`--evidence-root` holder: sentinel survives, `website/error.txt` evidence kept, trust entries under the root removed, no consumer node_modules/.claude trees, checkout gains no entries, dirty-tree refusal branch intact) and default mode (printed `evidence root:` under TMPDIR kept as holder). The per-driver `CaptureSpec` table and the five non-verify spawned cases are deleted.
2. Each of the six other drivers (`capture-landing`, `capture-local`, `capture-research`, `capture-website`, `capture-review`, `capture-stage-4-pitch`) exports the failure-recording piece its layout needs — minimum-diff `export` keywords on the existing functions (`writeRecording`, `reduceToKeptSet`, or the driver's equivalent), following the `capture-stage-4-pitch.ts` precedent that already exports `cleanupSuccessfulCapture`/`parseArgs` for `pitch-capture-cleanup.test.ts`. No behavior change inside the drivers.
3. `.claude/hooks/tests/capture-failure-layouts.test.ts` (seed exists, green) gains one in-process case per driver asserting its failure evidence layout into a tmpdir: landing/research/website `<evidenceRoot>/failure-<case>-<stamp>/<case>/...`, local flat `scripts.json`/`meta.json`/`snapshots/hashes.json`, review `failures/<pin>-<lane>/error.txt` + kept `record/` tree, pitch `failure.json` + `consumer/.spec|.temp` reduction. Construct the synthetic run-record input each writer takes; keep assertions identical in shape to the deleted spec's `requiredRel`/`allowedRootEntry` regexes.
4. The two kept spawned runs stay green; each is shown red once on a deliberate break (e.g. stub `claude` exits 0 → expected-failure assertion red; or stub `finishEvidenceRun` cleanup deleted → leak assertion red), reverted, recorded.
5. Mode file ≤ ~20 s; layouts file < 1 s.
6. Nothing under `fixtures/client-voice-spine/` except `scripts/*.ts` is touched; W3-U7 owns fixture deletions. `pitch-capture-cleanup.test.ts` and `client-voice-spine.test.ts` must still pass unchanged (they import the same scripts).

## 3. Read-first list

- `.claude/hooks/tests/capture-failure-mode.test.ts` (whole file)
- `.claude/hooks/tests/capture-failure-layouts.test.ts` (committed seed — extend, do not change its seed expectations)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` (:411 `finishEvidenceRun`, :297 `runSession`, `createReplayConsumer` in `satellite-replay-consumer.ts`)
- Each driver: `capture-{landing,local,research,website,review,stage-4-pitch,verify}.ts` — find the private `writeRecording`/reduce function each calls on the failure path.
- `.claude/hooks/tests/pitch-capture-cleanup.test.ts` — the existing precedent for in-process driver-function tests.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `.claude/hooks/tests/capture-failure-mode.test.ts`
- `.claude/hooks/tests/capture-failure-layouts.test.ts`
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-*.ts` — export lines only. If a driver's `main` runs unconditionally, add `if (import.meta.main)` around it ONLY where needed for import-safety (check each file: pitch already guards; do not add guards where import already works — importing an unguarded main() that calls exit() kills the test process, so a missing guard IS a needed change; keep the diff minimal).

Shared test resource: `.claude/hooks/tests/fixtures/client-voice-spine/` tree is shared with `client-voice-spine.test.ts` and `pitch-capture-cleanup.test.ts` — your changes are additive exports; their green must hold.

Must land first: nothing.

## 5. Do-not, reasons and exceptions

- Do not change driver behavior — exports and the `import.meta.main` guard only.
- Do not delete fixture files/dirs — W3-U7.
- Do not add cases to `capture-failure-mode.test.ts` — the file shrinks, it does not grow; new coverage lives in the layouts file.
- Do not run `akrogon verify`/`phase` or touch files outside the owned list.
- A driver whose writer can't be called in-process without restructuring (needs a live consumer, module-level capture of env) is a mismatch returned to A with evidence — do not refactor the driver to fit; export what exists, and if the layout truly needs the live consumer tree, the smallest honest fix is a static assertion on the driver's own constants/destination-naming function.
- Restated: scope/interface expansion is a mismatch returned to A with evidence.

## 6. Ordered steps

Advisory: ~9 files, under 50 turns.

1. Read the two kept cases and the five being deleted; copy the deleted layout assertions' expectations into the layouts file first (per driver), calling each driver's writer on a synthetic record in a tmpdir.
2. Add `export` to the needed functions per driver; add `import.meta.main` guards only where the import proves unsafe.
3. Delete the five non-verify spawned cases and their now-dead helpers/specs from the mode file; keep `prepareRun`, `tree`, `trustKeys`, `expectKeptFailure`, `expectNoNewEntries` (both kept variants use them).
4. Run the layouts file green; run the mode file green (two spawned runs, ~18 s).
5. Deliberate breaks per criterion 4; record.
6. Confirm `pitch-capture-cleanup.test.ts` and `client-voice-spine.test.ts` still pass unchanged.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` if node_modules absent.
- `bun test ./.claude/hooks/tests/capture-failure-layouts.test.ts`
- `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` (runs ~18 s)
- `bun test ./.claude/hooks/tests/pitch-capture-cleanup.test.ts`
- `tsc --noEmit -p tsconfig.hooks.json` (drivers are covered by tsconfig.hooks-tests-fixtures.json — run `tsc --noEmit -p tsconfig.hooks-tests-fixtures.json` too)

## 8. Done-when, evidence and report

Mode file at two green spawned runs; layouts file green covering all six drivers; deliberate-break evidence; timings pasted. Commits touching existing `tests/` and `fixtures/` files carry `Test-Change: <path> hook-replays plan W1-U3` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
