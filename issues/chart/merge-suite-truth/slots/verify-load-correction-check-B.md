# Correction check: merge-suite-truth / verify-load, slot B

Checked 2026-11-23 on HEAD `cd021adb3d`, bun 1.4.5. One defect.

## D1. The done-criterion names a command that stays red after the change

The correction says "Done-criterion proof: the P-851 command passes." It does not. The P-851 command sets `PATH=/usr/bin:/bin` and starts the copied bun by absolute path, so the caller's `PATH` holds no bun. With `env: { ...process.env }` the child gets that same `PATH`, and the `"bun"` spawn at `capture-audit.ts:196` still fails.

Proof (free, local, no repo edit): a scratch copy of `backlink-capture-seeds.test.ts` with absolute imports and line 24 changed to `env: { ...process.env } as Record<string, string>`, bun copied only to `<scratch>/bin`, system bun hidden by `bwrap --dev-bind / / --ro-bind /dev/null /usr/bin/bun`.

- `env PATH=/usr/bin:/bin <scratch>/bin/bun test ./probe.test.ts` (the P-851 shape): 0 pass, 1 fail, `TypeError: undefined is not an object (evaluating 'build.stderr.trim')` at `capture-audit.ts:205`.
- `env PATH=<scratch>/bin:/usr/bin:/bin <scratch>/bin/bun test ./probe.test.ts` (the P-851-fix shape): 1 pass, 0 fail.

Scratch removed.

Change needed: the done-criterion proof is the P-851-fix command, bun in a folder outside the default search path and that folder on `PATH`. That matches the #851 reproduction (bun under the home folder, on `PATH`, none in `/usr/bin`). The P-851 entry's last sentence, "This command is the shape of the leaf's done-criterion proof", needs the same change.

## Checked, no defect

- The fix covers the reported case. #851 fails with bun on `PATH`, and the P-851-fix shape passes.
- No other test spawns under a hand-built `PATH`-less consumer. The other `as ReplayConsumer` casts (`run-satellite-update-replay.test.ts:293`, `record-homepage-chain.test.ts`) feed pure functions.
- The seed chain reads no env key (`build-slice-technical-pack.ts`, `build-page-inventory.ts`), so passing the unstripped caller env changes nothing else.
- `verify-history-free.test.ts:131-150` is the marker test.
- The objection is mine as cited (`verify-load-B.md`, O4). I accept the answer.
