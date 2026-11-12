# review-A — project-wrangler

Base reviewed: `1ade05db39` (rebased). Head reviewed: `e45cdd832`.

## Verification evidence

- `bun run test:cf-pages-deploy` → 182 pass / 0 fail (implementation/check-c4-pages-full-1794486930615-1282343.log)
- `bun run test:cf-workers-deploy` → 580 pass / 0 fail (implementation/check-c5-workers-full-1794486992018-1282346.log)
- `bun test .claude/workflow/scripts/run-satellite-update-replay.test.ts` → 30/30
- `bun .claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` → `project-wrangler-ok version=4.54.0`
- `akrogon verify` on `1fe3ea2f71` → green; `e45cdd832` is a trailer-only commit on top.

## Judged

- All six done-criteria have executed proofs (see implementation/report.md table).
- `WRANGLER_NOT_INSTALLED` registered in halt-codes.ts, quickref.md, deploy-error.schema.json; workers messages byte-identical (byte asserts in emdash-profile.test.ts exercise them).
- AREA.md line added; `ls .claude/skills/_shared/libraries/wrangler-bin.ts` exists.
- `Test-Change` trailers cover every touched test path plus package.json/bun.lock (requireFrozenCitations forced the second trailer commit).
- Docs claim audit: `satellite-replay-consumer.ts` header unchanged and still true (install runs, trap preload unchanged); `satellite-live-wrangler.ts` header stays accurate (runner resolves `.bin` via `wranglerRoot()` → `CLAUDE_PROJECT_DIR`=consumer).

## Findings

### Fix 1 — `prepareLiveWrangler` crashes on a non-skip live run because `liveDir` does not exist yet

Realistic source: an operator runs `run-satellite-update-replay.ts` with `--hosting-config/--hosting-label/--hostname` (the documented live invocation) on a fresh evidence dir. Trace: `stageLive` calls `prepareLiveWrangler(ctx.consumer.root, liveDir)` before any `writeJson`/`writeText` creates `liveDir` (only `writeJson` does `mkdirSync(dirname, recursive)`). `fs.renameSync(bin, liveDir + '/wrangler.seam-stub')` throws ENOENT: the real binary stays hidden at `wrangler.seam-hidden` and the live stage never reaches `assertLiveWrangler`.

Consequence today: every non-skipped live run aborts in `prepareLiveWrangler` with a bare ENOENT instead of deploying.

Hits: criterion 4/AC9 live deploy path; the unit tests create the evidence dir via `mkdtempSync`, which hid this.

### Fix 2 — `prepareLiveWrangler` is not resume-idempotent, and a mid-killed-session crash leaves a dead shim as `.bin/wrangler`

Realistic source: the run's own documented resume path — `--from-stage live` after a failed live attempt (runFile status `failed`, or no runFile because the crash preceded `writeJson(runFile, ...)`).

- Resume after `prepare` succeeded once: `.bin/wrangler` is already the real pinned binary and `wrangler.seam-hidden` is gone. `prepare` renames the REAL binary to `liveDir/wrangler.seam-stub` (destroying the forensic stub record and emptying `.bin`), so `assertLiveWrangler` fails `missing`.
- Resume after a crash inside the killed session (the designed-for forced-kill path): `.bin/wrangler` is the kill shim and `.bin/wrangler.real` holds the real binary. `prepare` parks the SHIM as `wrangler.seam-stub`, never restores `wrangler.real`, so `assertLiveWrangler` fails `mismatch`, and even if patched past, the kill shim would be treated as the real binary for the rerun's own killed session.

Consequence today: after any interruption inside the live stage, the documented resume cannot pass AC9 and silently discards the parked real binary.

Hits: criterion 4 / AC9 resume semantics. Suggested shape: seam stub install writes a marker (e.g. `.bin/wrangler.seam-stub-marker`); `prepareLiveWrangler` removes the stub only when the marker is present, restores `wrangler.real` when a crashed swap left it, and is a no-op once the real binary is in place. `installOfflineCloudflare`'s `existsSync(state_path)` guard already prevents reinstall on resume.

## Nits

- N1: `TAMDOMA_WRANGLER_ROOT` is a test seam that any environment could set; a leaked value silently redirects the binary that handles deploy credentials. Same exposure class as existing `TAMDOMA_TEST_SPEC_ROOT`; deferred because an env-writing attacker already owns the shell. Evidence to promote: a production-path setter other than test code.
- N2: `pathWithFirst` remains exported and unit-tested though its only production caller was removed by the kill-shim swap; dead surface, no wrong behavior today.
- N3: `fakeConsumer` keeps an unused `stubOnly` option in the test file.

## Verdict

`fix` — Fix 1 and Fix 2 are concrete, reachable defects on the criterion-4 live surface.
