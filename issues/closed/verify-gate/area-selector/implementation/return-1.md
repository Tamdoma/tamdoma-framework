# return-1: test:changed area selector

Commit: 63bbddb399322a7d6e65855595354f0ff13e959f (worktree HEAD, detached at bbef1c5ad base)

## Changed files and reasons

- `.claude/workflow/scripts/run-test-changed.ts` — selector. Computes changed paths (`git diff --name-only $AKROGON_BASE` + untracked), derives the leaf set via `reachableScriptNames` minus `framework:verify:fast` minus `framework:verify` minus composition aliases, resolves owners (auto skill-folder scan + `test-changed-ownership.json`), selects per D6, refuses unowned leaves, runs `bun run --sequential --no-exit-on-error` propagating status. CLI: `--repo`, `--ownership`; `AKROGON_BASE` missing/empty exits 1 naming it.
- `.claude/workflow/scripts/test-changed-ownership.json` — covers all 23 non-auto leaves on the real manifest: 12 `always` (hooks tests, _shared validators, all-skills scanners, `test:font-inputs`), `integrations/` (2 scripts), `.claude/workspaces/seo/satellite-network/` (5 scripts), multi-folder entries for `test:satellite-network-blueprint`, `test:satellite-network-paths`, `test:motion-coverage`, `test:redirect-continuity`.
- `.claude/workflow/scripts/run-test-changed.test.ts` — temp git repos + fixture manifests, real git/bun calls, covers AC1–AC5.
- `package.json` — added `"test:changed": "bun .claude/workflow/scripts/run-test-changed.ts"`.

Audit on the live manifest: 70 leaves, 47 auto-owned, 21 zero-segment + 2 multi-segment all covered; the selector ran `70 of 70 leaf scripts` with no unowned refusal.

## Tests run

`bun test ./.claude/workflow/scripts/run-test-changed.test.ts`:

```
(pass) run-test-changed > base env missing or empty exits non-zero naming AKROGON_BASE [36.33ms]
(pass) run-test-changed > dev-cf-workers-deploy change selects only that folder plus always scripts [41.26ms]
(pass) run-test-changed > uncommitted and untracked changes are selected [90.31ms]
(pass) run-test-changed > _shared, package.json, or bun.lock change selects every leaf script [143.08ms]
(pass) run-test-changed > unowned leaf script exits non-zero naming it before running [24.05ms]
(pass) run-test-changed > failing selected scripts are both named and exit is non-zero [36.16ms]
(pass) run-test-changed > leaf set and folder-entry ownership resolve on pure inputs [0.96ms]

 7 pass
 0 fail
 41 expect() calls
Ran 7 tests across 1 file. [384.00ms]
```

`AKROGON_BASE=bbef1c5ad6216aeb2e409558f25f4ae2ce6e7e06 bun run hooks:parity`: 17 pass, 0 fail, exit 0.
`AKROGON_BASE=bbef1c5ad6216aeb2e409558f25f4ae2ce6e7e06 bun run contracts:verify`: `contracts: ok` (warnings only, pre-existing).

Smoke: `AKROGON_BASE=bbef1c5ad bun run test:changed` with a touched file under `.claude/skills/dev-cf-workers-deploy/` selected 16 scripts (12 always + workers-owned), all green, exit 0. A full-leaf run (uncommitted `package.json` selects all 70) was also started and ran `70 of 70 leaf scripts` with no owner refusal; it was terminated at the 600s shell cap while still running suites — run-length, not a failure.

## Known limitations

- With any uncommitted `package.json`/`bun.lock`/root or non-owned-folder change, selection is the full 70-leaf set, which takes >10 minutes on this tree (by design per D6).
- The ownership map is point-in-time; new leaf scripts land on the AC3 refusal path until the map is updated.

## Unverified criteria

None — AC1–AC5 proven by the test file above; AC6 commands green; real-manifest audit verified by the smoke run.
