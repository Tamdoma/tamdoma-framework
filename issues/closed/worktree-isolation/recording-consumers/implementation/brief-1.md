# Brief 1 — U1: consumer builder (archive exclude, disposer, crash sweep)

## 1. Goal

Upgrade `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — the single proof-34b consumer builder — to: exclude `issues/` from the archive, return a `dispose()` that empties the lane and releases its flock, clean up a partial build and release the lock on failure, and export `sweepAbandonedLanes(parentDir)` called at builder start. Plan decisions D1–D4, D10 builder tests. Downstream workers in later waves depend on this exact interface.

## 2. Numbered acceptance criteria

1. A consumer built by `createAcceptanceConsumer` contains no `issues/` tree even when the source repo has committed `issues/` content.
2. `consumer.dispose()` leaves the consumer directory present and empty, and releases the lane flock (a second builder proceeds without blocking). `dispose()` is safe to call twice.
3. `checkConsumerTrust` against the same scratch `claudeJsonPath` passes before build and after `dispose()` — the path and trust entry are unchanged.
4. When `bun install` (spawned `bun` in the consumer) exits non-zero, `createAcceptanceConsumer` rethrows, the consumer dir is empty, and the lane lock is free for a successor build.
5. `sweepAbandonedLanes(parent)` empties a lane dir whose `.flock` is free, leaves alone a lane whose `.flock` is held by another live process, skips `<name>.flock` files whose `<name>` dir is absent, and returns `[]` for a missing parent dir. It never touches a sibling directory that has no `.flock` file.
6. `createAcceptanceConsumer` calls the sweep over `path.dirname(consumerRoot)` before the dirty-tree check, so a stale sibling lane is emptied on every build.
7. Existing lock tests in `context-acceptance-consumer-lock.test.ts` still pass (serialization, kill-releases-lock).

## 3. Read-first list

- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — the module (whole file; `acquireConsumerMutex` :52-70, archive :187-197, install :207-219).
- `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` — the test file you extend; it already builds scratch git repos, PATH-shims `bun`, and spawns runner children.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — working rules.
- Plan context: `sweepAbandonedLanes` must be safe when the parent contains non-lane dirs — this is why it iterates `*.flock` files (every builder-produced lane has a `.flock` created before first build), never bare directories.

## 4. Change list and needed interfaces

Files you own (edit only these):
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts`
- `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts`

Interfaces to produce:

```ts
export interface AcceptanceConsumer {
  root: string;
  revision: string;
  env: Record<string, string>;
  dispose(): void;              // empties root contents, releases lane lock, idempotent
}
export function sweepAbandonedLanes(parentDir: string): string[]; // emptied lane names
interface LaneLock { release(): void }   // module-internal (not exported type is fine)
```

Implementation:

- Replace `acquireConsumerMutex` with `acquireLaneLock(lockPath)` (blocking, flag 2) and `tryLaneLock(lockPath)` (non-blocking, flag `2|4`), both returning `{ release(): void }`. Keep the `bun:ffi` `dlopen('libc.so.6')` shape, the `'a'` mode open, `mkdirSync` of the lock's dirname, and the `process.once('exit')` close as a crash backstop — with a `released` flag so `release()` then exit does not double-close. `tryLaneLock` closes the fd and returns `null` on `EWOULDBLOCK`/`EAGAIN`, rethrows other errors via the existing `getSystemErrorName` message.
- Helper `emptyDirContents(dir)`: `readdirSync` + `rmSync` each entry, `{recursive: true, force: true}`; no-op when dir absent.
- Build order inside `createAcceptanceConsumer`: `sweepAbandonedLanes(path.dirname(consumerRoot))` → dirty check → revision → `checkConsumerTrust` → `acquireLaneLock(consumerRoot + '.flock')` → rm+mkdir → `git archive -o <tar> HEAD ':!issues'` (single source, `issues/` excluded via the exclude pathspec) → extract → materializeScratchAssets → rewriteInjectors → `git init` → `bun install`. Everything after the lock in `try { } catch { emptyDirContents(consumerRoot); lock.release(); throw; }`. On success return `{ root, revision, env, dispose }` where `dispose` does `if (disposed) return; emptyDirContents(root); lock.release(); disposed = true` (idempotent).
- The tar filename keeps the current `os.tmpdir()` pattern; the `':!issues'` arg goes inside the same `runGit`/`execFileSync` archive call (`git archive -o <tar> HEAD ':!issues'`).

Tests to add in `context-acceptance-consumer-lock.test.ts` (extend the file; keep the two existing tests untouched):

- `issues/` exclusion: add committed `issues/note.txt` to `fixture`'s `source` repo before commit (change the existing fixture setup — this changes an existing fixture's seed, reason: criterion 2 needs an `issues/` dir present in the archive source); after build, assert `fs.existsSync(path.join(consumer,'issues'))` is false.
- Disposer: call `await createAcceptanceConsumer({ root: source, consumerRoot, claudeJsonPath })` **in the test process** with the env shim for `bun` install (pass `env` through `options.env` merged over `process.env` so PATH resolves); `dispose()`; assert dir exists and `readdirSync` is empty; then a second `createAcceptanceConsumer` call completes without blocking (it serializes on the released lock). Note the lock is held by the test process for its duration — fine.
- Trust: `checkConsumerTrust(consumerRoot, trustPath)` before build and after `dispose()` — no throw (criterion 5).
- Install failure: shim `bin/bun` as `#!/bin/sh\nexit 1`; expect `createAcceptanceConsumer` to reject; assert consumer dir empty; then flip a second consumer build's shim (or re-point PATH to the good shim) and assert it builds — proving the lock was released.
- Sweep: in scratch parent dir create `laneA/` with a file, spawn a `bun` child that `flock`s `laneB.flock` and sleeps (tiny spawned helper script or `flock -n laneB.flock sleep 30` via `/usr/bin/flock` if present — prefer the FFI-free `flock` util binary, falling back to a spawned runner using `acquireLaneLock` through the module), plant `laneB/left.txt`; call `sweepAbandonedLanes(parent)` directly (import it); assert returns `['laneA']`, `laneA` empty, `laneB` untouched; kill holder; second call returns `['laneB']`, `laneB` empty. Also assert `sweepAbandonedLanes(missing)` returns `[]` and a `.flock` without dir is skipped.
- Builder-start sweep is exercised implicitly by the disposer test's parent; no extra case needed if a dedicated assertion is awkward — add one anyway: plant `stale.flock`+`stale/` with a file beside a consumer root, run `createAcceptanceConsumer`, assert `stale/` emptied.

## 5. Do-not, reasons and exceptions

- Do NOT modify any driver file (`run-*.ts`, `record-*.ts`, `check-*.ts`) or `run-with-root-state-guard.ts` — later units own those; your only contract is the exported interface above.
- Do NOT remove `materializeScratchAssets`/`rewriteInjectors`/`checkConsumerTrust` or change trust to write-mode — locked design decisions.
- Do NOT delete the consumer directory itself on dispose/sweep — the criterion is "folder holds no files" and the sibling `.flock` must survive.
- Do NOT widen the sweep to directories without `.flock` — non-lane siblings must be safe.
- Do NOT keep `acquireConsumerMutex` under its old name if drivers/test refer to it — check for importers first (should be none outside this module) and refactor cleanly.
- Do NOT add retries, logging frameworks, or abstractions beyond the listed helpers.
- If a requirement here conflicts with what the live code actually does, return a mismatch with evidence instead of changing scope.

Reasons restated: cross-unit ownership keeps later workers' files untouched; the trust path is a locked decision; empty-not-delete preserves lock identity and path trust; `.flock`-gated sweeping is the safety boundary for shared parent dirs.

## 6. Ordered steps

Advisory size: ~2 files, under 30 turns.

1. Read the module and the test file fully. Trace `acquireConsumerMutex` call sites (only `createAcceptanceConsumer`).
2. Write the new tests first where practical (they define the interface). Run `bun test ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` — expect the new cases red.
3. Implement the builder changes (lock helpers, sweep, dispose, try/catch cleanup, `':!issues'` archive).
4. Re-run the test file until green.
5. Run the commands in section 7.
6. Commit with a message like `feat(consumer-builder): archive excludes issues/, disposer + crash sweep under lane flock` and the `Test-Change:` trailer (see section 8).

## 7. Commands

Setup then changed tests, in this order (export `AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf`):

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Plus the targeted suite:

```
bun test ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts
```

## 8. Done-when, evidence and report

Done when: all 7 acceptance criteria hold, the full lock test file passes, the section-7 commands pass. A commit that changes `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` (existing test file) ends its message with a `Test-Change:` trailer in the final trailer block:

```
Test-Change: .claude/hooks/tests/context-acceptance-consumer-lock.test.ts added disposer/sweep/issues-exclusion cases and committed an issues/ dir in the fixture source; existing expectations unchanged (plan D10 tests).
```

Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
