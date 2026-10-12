# Plan: recording-consumers

Synthesis, slot A, `debate: no` — derived from brief.md and design.md, verified against the live worktree surfaces below.

## Decisions

- D1 `createAcceptanceConsumer` returns `{ root, revision, env, dispose }`. The blocking lane flock today is process-lifetime; it becomes a handle `{ release() }` kept alive for the whole run (kernel releases on crash). `dispose()` empties the consumer directory contents and releases the lock; it is idempotent. Drivers call `dispose()` in `finally` after evidence has been copied out to the driver's reported path. The `process.once('exit')` fd backstop stays for crash cleanup.
- D2 Archive step becomes `git archive -o <tar> HEAD ':!issues'` so no built consumer contains `issues/` (readiness proof: 15759 entries, 0 under issues/).
- D3 Build failure path: any throw after the lane lock is held (tar extraction, scratch materialization, `git init`, `bun install`) empties the partly built consumer, releases the lock, then rethrows. This is criterion 6.
- D4 New export `sweepAbandonedLanes(parentDir: string): string[]`: for each `<name>.flock` file in `parentDir`, `flock LOCK_EX|LOCK_NB` through the existing `bun:ffi` libc wrapper (flags: 2|4; EWOULDBLOCK = EAGAIN). Acquired → empty the sibling `<name>` directory's contents, release, record the lane name. Not acquired → skip. Missing parent → returns []. Iterates `.flock` files, not directory entries: a lock file is created before the builder first touches a lane, so every builder-produced consumer has one, and only they qualify as sweepable lanes — this is what keeps non-lane siblings (e.g. a scratch `source/` beside a test consumer) safe.
- D5 `.claude/hooks/scripts/run-with-root-state-guard.ts` calls `sweepAbandonedLanes(path.dirname(CONSUMER_ROOT))` after arg parsing, before `spawnSync`. `CONSUMER_ROOT` is the hardcoded main-checkout lane path, so every guarded run sweeps the real `.temp/proof-34b` regardless of which checkout it runs from. Sweep errors propagate (no catch).
- D6 Every driver disposes in `finally`. Flags that keep a consumer alive are deleted because they are now meaningless: `--no-rebuild` in `record-composition-spine.ts`, `record-mockup-bundle.ts`, `record-mockup-video.ts`; `--keep-consumer` in `run-variant-count-proofs.ts`. `record-composition-spine.ts --resume` stays: it re-seeds a fresh consumer from a previous run dir (`restoreStage0ToConsumer`/`restoreStage1ToConsumer`), which still works because rebuild+seed precede the stages. `run-variant-count-proofs.ts` `pgrep` busy-wait (lines ~387-400) is deleted; per-lane flock makes sibling-lane rebuilds impossible mid-run, and two drivers on one lane serialize on the lock.
- D7 composition-spine `capture.ts`: `syncConsumer()` is replaced by `await createAcceptanceConsumer({ consumerRoot: CONSUMER })` per stage, with `dispose()` in `finally` around the session work. Inputs the driver writes under its recordings dir must exist inside the consumer (the rsync previously carried them): after the build, stage 10 copies `recordings/stage-10/inputs/` into `CONSUMER + '/' + REC_REL + '/stage-10/inputs'` so consumer-relative handoff paths (`REC_REL/stage-10/inputs/...`) resolve. The handoff paths stay recordings-relative (criterion 3); later-stage gating continues to read `ROOT + '/' + REC_REL` on the worktree, never the consumer path. `acceptConsumerTrust` is no longer called (builder checks read-only; see note).
- D8 The other eight fixture drivers follow the same conversion as D7: keep their lane path constant, replace their `syncConsumer`/`buildConsumer` (rsync or `cp -a` + manifests + `bun install`) with `createAcceptanceConsumer({ root: ROOT, consumerRoot: CONSUMER })`, drop `acceptConsumerTrust`, keep their lane-scratch wipes (`.spec`, `.temp/*`) as post-build steps, and `dispose()` in `finally`. `schema-spine` keeps lane `proof-34b/consumer`; its `checkConsumerTrust`/`rewriteInjectors` copies are deleted (the builder owns both).
- D9 `run-excluded-worker-proof.ts` `buildConsumer()` (line ~106, `cp -a` into `.temp/proof-34b/excluded-worker-stop`) is replaced by `createAcceptanceConsumer({ root: ROOT, consumerRoot: CONSUMER })` + `dispose()` in `finally`. The non-`consumer*` lane name stays (criterion 5); `sweepAbandonedLanes` treats every directory under the parent as a lane, so it is covered. The `pgrep -f` liveness check is kept (it detects a still-running session, orthogonal to lock ownership).
- D10 Tests, all in `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` plus one new driver test:
  - Builder: fixture `source` gains a committed `issues/note.txt`; assert the built consumer holds no `issues/` (criterion 2).
  - Disposer: after `dispose()`, consumer dir exists empty and the lock is released (a second builder enters without waiting) (criteria 1, 4).
  - Trust: `checkConsumerTrust` passes against the same scratch `claudeJsonPath` before build and after `dispose()` — path unchanged (criterion 5).
  - Failure: `bin/bun` shim exits 1 → consumer dir empty afterward and the lock free for a successor build (criterion 6).
  - Sweep: plant a leftover file in a sibling lane dir with a free `.flock`, run the builder → sibling emptied before build (criterion 7 free case); plant a leftover behind a lock held by a spawned child → sweep leaves it; kill child → next sweep empties it (criteria 4, 7).
  - New `.claude/hooks/tests/recording-driver-inputs.test.ts` (criterion 3): factor composition-spine stage-10's input staging into an exported helper (guard the `process.argv` dispatch with `import.meta.main`); with hand-written `recordings/stage-6/output/page-data/services/{plumbing,drain-cleaning}.json` + `stage-2/output/templates/service.json` under a scratch recordings root, assert every resolved input path lands under the recordings dir (not under a consumer path) and the post-build seed copy targets `consumer/.../recordings/stage-10/inputs`. No session is launched.

## Read-first

- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — the one builder; `CONSUMER_ROOT`, `acquireConsumerMutex` (bun:ffi flock), `checkConsumerTrust`, `materializeScratchAssets`, `rewriteInjectors`.
- `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` — existing lock tests and the fixture/runner/PATH-shim pattern all new builder tests reuse.
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` — rsync `syncConsumer` (:67-92), stage chaining through `REC_REL` (:208-229), `STRIPPED_ENV`, `runSession`.
- `.claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts` — second rsync shape; lane under `ROOT/.temp` (relative, unlike composition-spine's absolute path).
- `.claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts` — `cp -a` `buildConsumer` (:110-124) with inline `checkConsumerTrust`/`rewriteInjectors`.
- `.claude/workflow/scripts/run-excluded-worker-proof.ts` — manual `buildConsumer` (:106), lane `proof-34b/excluded-worker-stop`, `pgrep` liveness (:360).
- `.claude/workflow/scripts/record-composition-spine.ts` — `--no-rebuild` (:840), `--resume` + `ensureConsumer` + `restoreStage*` (:469,:595,:841-890).
- `.claude/workflow/scripts/run-variant-count-proofs.ts` (:34,:61,:387-400,:862) and `check-variant-count-proofs.ts` (:407-425, `CLAWBACK_DIR` :47).
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `acceptConsumerTrust` (:98) now removed from proof-34b drivers (kept by replay lanes, out of scope).
- `.claude/hooks/scripts/run-with-root-state-guard.ts` — the guard wrapper the sweep plugs into.
- `learnings/LESSONS.md` — relevant: `bun test` needs `./` prefix; worktree needs `bun install` before tests; recorded-consumer seed contract.

## Interfaces (new/changed)

- `createAcceptanceConsumer(options): Promise<AcceptanceConsumer>` where `AcceptanceConsumer` gains `dispose(): void`.
- `sweepAbandonedLanes(parentDir: string): string[]` — exported from `context-acceptance-consumer.ts`.
- Module-internal lock: blocking `acquireLaneLock(lockPath)` and non-blocking `tryLaneLock(lockPath)` returning `{ release(): void }`/`null`; replaces the process-lifetime `acquireConsumerMutex` for the lane lock.
- Removed CLI flags: `--no-rebuild` (3 drivers), `--keep-consumer` (1 driver).
- Removed imports from proof-34b drivers: `acceptConsumerTrust`.

## Checklist by wave

Docs: no agent or human doc describes the old rsync/keep-consumer behavior (grep over `docs/`, `.claude/docs/`, `.claude/guides/`, `.claude/skills/` finds only `operator-dispositions.test.ts` matching the path as text, unchanged). Driver header comments and USAGE strings that describe rebuild/keep semantics are updated inside each unit's owned files — no separate doc file is affected.

### Wave 1

- **U1** Builder. Owns `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` and `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts`. Implements D1-D4, D10 builder tests (issues/ exclusion, disposer, trust-on-path, forced-install failure, free/held sweep). Shared test resource: none (scratch dirs under `os.tmpdir()`).

### Wave 2 (all need U1's `dispose`/`sweepAbandonedLanes`)

- **U2** Guard wrapper. Owns `.claude/hooks/scripts/run-with-root-state-guard.ts`. Implements D5.
- **U3** Core record/run drivers. Owns `run-context-acceptance.ts`, `record-composition-spine.ts`, `record-mockup-bundle.ts`, `record-mockup-video.ts`. Implements D6: `dispose()` in `finally` after evidence copy, `--no-rebuild` removal, USAGE updates.
- **U4** Variant/shape/excluded drivers. Owns `run-variant-count-proofs.ts`, `check-variant-count-proofs.ts`, `run-shape-inline-trace.ts`, `run-excluded-worker-proof.ts`. Implements D6 (drop `--keep-consumer`, drop pgrep busy-wait, dispose in `finally`; `CLAWBACK_DIR` copy stays conditional and becomes a no-op) and D9.

### Wave 3

- **U5** Remaining builder-based `run-*-proof.ts` drivers (10): `run-analytics-docs-proof.ts`, `run-apply-change-proof.ts`, `run-docs-identity-proof.ts`, `run-extract-worker-reads-proof.ts`, `run-internal-gate-function-proof.ts`, `run-log-facts-proof.ts`, `run-lookup-tools-proof.ts`, `run-offer-reservation-proof.ts`, `run-residue-triage-proof.ts`, `run-unit-outcome-proof.ts`. Mechanical: `dispose()` in `finally` after each driver's evidence copy, USAGE text where it says "rebuilt at run time".
- **U6a** composition-spine driver + criterion-3 test. Owns `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` and new `.claude/hooks/tests/recording-driver-inputs.test.ts`. Implements D7, D10 driver test.
- **U6b** Other fixture drivers (9): `csp-spine/scripts/capture.ts`, `declared-surfaces/scripts/capture.ts`, `finished-site-review/scripts/capture.ts`, `gate-route-binding/scripts/record-build-verify.ts`, `image-slot-assignment/scripts/capture.ts`, `motion-probe-judgment/scripts/record.ts`, `schema-spine/scripts/capture.ts`, `video-intake/scripts/record.ts`, `writer-proof/scripts/capture-writer-proof.ts`. Implements D8.

Units in each wave own disjoint paths, share no test resource, and depend only on earlier waves.

## Verification (done-criterion → proof)

`bun install --frozen-lockfile` in the worktree first (lesson: missing node_modules poisons tsc/test runs). `bun test` paths need the `./` prefix.

| # | Criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Consumer empty after run, evidence at reported path | `bun test ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` (disposer case) + review that every driver `dispose()`s in `finally` after evidence copy | dispose skipped or before evidence | minutes | driver/builder edit |
| 2 | Built consumer has no `issues/` | issues/-exclusion case in the same file; `git archive HEAD ':!issues' \| tar -t \| grep -c '^issues/'` → 0 | pathspec dropped | seconds-minutes | builder edit |
| 3 | Stage inputs resolve under recordings dir | `bun test ./.claude/hooks/tests/recording-driver-inputs.test.ts` | consumer-path input read | minutes | capture.ts edit |
| 4 | Removal only under held lane flock | same lock test file: serialization tests + held-lock sweep case | lock gap before delete | minutes | builder edit |
| 5 | Trust holds on same lane path | trust case in lock test file (scratch `claudeJsonPath`, same path before/after dispose) | consumer path moved | seconds | lane path edit |
| 6 | Failed build leaves empty dir + released lock | bun-shim-fail case in lock test file | partial consumer, wedged lane | minutes | builder edit |
| 7 | Crash leftover emptied by next build or guard run | sweep cases in lock test file + guard invokes `sweepAbandonedLanes(dirname(CONSUMER_ROOT))` (verified by code check; a spawned guard run sweeps a planted lane) | missing sweep call | minutes | guard/builder edit |
| 8 | Leaf checks green | `bun run hooks:parity && bun run contracts:verify` (the repo's `test` check) | contract/parity drift | minutes | every change |

No `merge_checks` or whole-suite requirement is added beyond the repo's `checks`; no live `claude -p` proof run is required by this plan (each criterion is proven by the builder/driver tests above; drivers' next manual invocations exercise the flow). Slow-run boundary: none — all tests are minutes-class; if a worker's environment lacks `claude`/trust, no unit needs it.

Restart boundaries: waves are sequential; each unit's edits are confined to its owned files, so a failed unit restarts by reverting those files.

## Implementation notes (2026-10-10)

- The lane lock becomes a releasable handle `{ release(): void }` (blocking `acquireLaneLock`, non-blocking `tryLaneLock` returning the handle or null). The process-lifetime `acquireConsumerMutex` is replaced; the `process.once('exit')` fd close stays as crash backstop, guarded so `release()` then exit does not double-close.
- `dispose()` and the sweep empty a lane's *contents* and keep the directory ("the lane's consumer folder holds no files"); `*.flock` files are siblings and untouched.
- `createAcceptanceConsumer` signature is unchanged apart from the returned `dispose` field; the sweep call goes first in the function (before dirty-tree check).
- composition-spine `capture.ts` wraps its `process.argv` dispatch in `import.meta.main` so the driver test can import its exported input-staging helper without launching a session (D10).
- Workers receive the `test_changed` command; worker worktrees start detached at the leaf's committed HEAD.
- `run-internal-gate-function-proof.ts` `consumerStageValid` (~:614) caches/reuses a consumer across runs, contradicting dispose-always; it is deleted and the driver always builds, keeping `runStageValid` stage-output caching intact.

## Risks

- R1 First run per lane now requires pre-existing path trust (builder is read-only; the old drivers auto-approved via `acceptConsumerTrust`). New lanes (e.g., `consumer-csp-spine` under a worktree, `excluded-worker-stop`) fail closed with the operator action in `ConsumerTrustError`. This is the design's intent (builder never writes `~/.claude.json`); flagged so review doesn't read it as a regression.
- R2 All former-rsync drivers now capture committed HEAD only: recording against uncommitted worktree edits stops at `DirtyWorktreeError` and needs a commit first (brief item C). Deliberate; worth one line in the implementation report.
- R3 A recorded session that read `issues/` inside its consumer would produce different output post-change; standing design then requires one re-record naming the property proved. No current recording reads consumer `issues/` (they consume `.claude`, `.spec`, `.temp` surfaces); check-review should grep the affected recordings if disputed.
- R4 `check-variant-count-proofs.ts` `CLAWBACK_DIR` clawback copy becomes a permanent no-op once the runner disposes; the `fs.existsSync` guard keeps it harmless — leave the conditional, do not delete the path constant check-review may depend on.

## Scope notes for review

- Brief "every script that records or runs a live proof inside a consumer under `.temp/proof-34b/<lane>`" == design's owned list. Out of scope (not under `proof-34b`): `run-batch-lane-trace.ts`/`schema-spine`'s runDir consumers under `.temp/batch-lane-*`, all `createReplayConsumer` satellite lanes (`run-satellite-*`, `record-satellite-write-stage`, `run-gate-receipts-live`, `client-voice-spine`), and `proof-34b-a-consumer` (operator step 3a).
- `consumer-spine` and `consumer-batch` lane dirs in `.temp/proof-34b` have no current driver; the sweep reclaims them regardless.
- `run-variant-count-proofs.ts` USAGE documents `--keep-consumer` — flag removed per D6; usage updated.
