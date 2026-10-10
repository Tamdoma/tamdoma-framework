# Brief 6 — U6a: composition-spine capture driver + stage-input test

## 1. Goal

`.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` switches its `syncConsumer()` rsync to `createAcceptanceConsumer`, keeps stage chaining through the worktree recordings dir, seeds stage-10 inputs into the built consumer (they were previously carried by rsync), and disposes in `finally`. A new test proves stage inputs resolve under the recordings dir. Plan decisions D7, D10.

## 2. Numbered acceptance criteria

1. `syncConsumer()` calls `await createAcceptanceConsumer({ root: ROOT, consumerRoot: CONSUMER })` and returns the `AcceptanceConsumer`; `acceptConsumerTrust` import/call and the rsync loop are deleted.
2. Each `stageN()` calls `const consumer = await syncConsumer()` (or inlines `createAcceptanceConsumer`) and wraps its session work in `try { ... } finally { consumer.dispose(); }`; evidence writes to `recDir` stay in the `try`.
3. Stage-10's `syncConsumer` additionally copies `ROOT + '/' + REC_REL + '/stage-10/inputs'` into `CONSUMER + '/' + REC_REL + '/stage-10/inputs'` after the build (the handoff names `REC_REL/stage-10/inputs/...` paths relative to the consumer). Other stages need no seed copy (their inputs are committed recordings already inside the archive).
4. The `process.argv` dispatch at file bottom is wrapped in `if (import.meta.main)` so the test can import helpers without launching sessions; stage-10's input-staging (writing inputs into `recDir`) is factored into an exported function the test calls.
5. New `.claude/hooks/tests/recording-driver-inputs.test.ts`: with a scratch `recordings/` tree (hand-written `stage-2/output/templates/service.json` + `stage-6/output/page-data/services/{plumbing,drain-cleaning}.json`), asserts the stage-10 staging helper resolves every input path under the recordings dir — not under a consumer path — and that the seed-copy targets `.../recordings/stage-10/inputs`. No `claude` session is launched.
6. Header comment updated: consumer is built from committed HEAD per run and deleted at run end; note the committed-tree requirement.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` — whole file (`syncConsumer` :67-92, `stage2` :186+, `stage6` :230+, `stage10` :290+, dispatch at bottom).
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `createAcceptanceConsumer({ root, consumerRoot })`, `AcceptanceConsumer.dispose()`.
- `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` — bun:test style to copy.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files you own:
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts`
- `.claude/hooks/tests/recording-driver-inputs.test.ts` (new)

Interface (landed on lane HEAD):

```ts
import { createAcceptanceConsumer } from '../../../../../workflow/scripts/lib/context-acceptance-consumer';
const consumer = await createAcceptanceConsumer({ root: ROOT, consumerRoot: CONSUMER });
// consumer.root, consumer.env, consumer.dispose(): void
```

Changes:

- `syncConsumer` → `async function buildConsumer(): Promise<AcceptanceConsumer>` doing `return createAcceptanceConsumer({ root: ROOT, consumerRoot: CONSUMER })`. Delete `acceptConsumerTrust`, the rsync block, the manifest copies, the `bun install` block (all covered by the builder). KEEP the lane-scratch wipes that follow the install (`.spec`, `SPINE_TMP`, `.temp/hook-capture`, `.temp/gate-route-binding` removals) — they reset consumer state between stages and are still needed post-build.
- `stage10`'s staging block (the part writing `recDir/inputs/*` and the consumer seed copy) extracted to `export function stage10Inputs(root: string): void` or similar — takes the worktree root, performs the recDir writes, returns nothing/void; the stage calls it then `buildConsumer()` then the consumer-side `cpSync` of `REC_REL/stage-10/inputs`.
- Bottom dispatch: `if (import.meta.main) { const stage = ...; }` — keep the same fail-on-bad-stage behavior.
- `STRIPPED_ENV`/`LAUNCH`/`runSession` unchanged.

Test file: `bun:test`; uses `fs.mkdtempSync` scratch for a fake `recordings/` tree. Import the staging helper (or a small exported resolver if simpler) and assert: every path the helper uses to read stage-10 inputs is under `<root>/.claude/hooks/tests/fixtures/composition-spine/recordings/` — i.e., call it with a fake root and check `existsSync`/`readFileSync` hits only under the fake recordings tree; and the consumer-seed target equals `consumer + '/' + REC_REL + '/stage-10/inputs'`. If a pure path-resolution assertion is cleaner than running the helper, factor the smallest pure function (`stage10InputPaths(root)`) and assert on its return.

## 5. Do-not, reasons and exceptions

- Do NOT touch other fixture scripts or workflow drivers — sibling units own them.
- Do NOT delete stage gating (`stage-2 output missing; run --stage 2 first`) — the check is the chaining proof.
- Do NOT move the recordings dir or rename `REC_REL`/`SPINE_TMP`/`CONSUMER` constants — lane path is trust-keyed.
- Do NOT have the driver copy `issues/` or `.spec` into the consumer — builder excludes the former and owns the latter.
- Do NOT add a `--no-rebuild`/`--keep-consumer` flag.
- Return a mismatch with evidence instead of widening scope if `stage10` cannot be refactored as described.

Reasons restated: ownership disjointness; stage gating is criterion-3's chain; path constants are trust-locked; the builder owns archive content; no keep-alive flags remain post-design.

## 6. Ordered steps

Advisory size: 2 files, under 30 turns.

1. Read `capture.ts` fully; map `syncConsumer` call sites and stage-10's input writes.
2. Write the new test file first (defines the exported helper shape). Run `bun test ./.claude/hooks/tests/recording-driver-inputs.test.ts` — expect red.
3. Refactor `capture.ts`: builder-based `buildConsumer`, `try/finally dispose` per stage, stage-10 consumer seed copy, `import.meta.main` guard, exported staging helper.
4. Re-run the new test until green; `bunx tsc -p tsconfig.hooks.json --noEmit` if the file is covered, else rely on section 7.
5. Run section-7 command.
6. Commit `feat(composition-spine): build consumer via createAcceptanceConsumer, dispose, committed-HEAD` with the `Test-Change:` trailer (capture.ts lives under `tests/fixtures/`, so it matches the test-file rule).

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

with `AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf`, plus:

```
bun test ./.claude/hooks/tests/recording-driver-inputs.test.ts
```

Do NOT run `capture.ts` itself — it launches live `claude -p` sessions.

## 8. Done-when, evidence and report

Done when: criteria 1–6 hold, the new test passes, and the section-7 command passes. Commit trailer (existing-file-change rule — `capture.ts` is under `tests/fixtures/`):

```
Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts switched syncConsumer to createAcceptanceConsumer and added stage-10 consumer seed copy; existing stage flow unchanged (plan D7).
```

Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
