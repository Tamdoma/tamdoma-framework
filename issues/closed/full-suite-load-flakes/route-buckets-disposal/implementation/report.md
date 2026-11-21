# Implementation report: route-buckets-disposal

Slot A, phase implement, 2026-11-19. Serial-solo (one unit). Base `f491e9678f308cae631c51e3f430026684ea8f06`. Head `88daca154d899bf1b935c07bb040cdcf24f3d918`. The refresh found the branch already on `origin/main`, so no rebase was needed.

## Changed files

- `.claude/skills/dev-build-emdash/test/route-buckets.test.ts` (`88daca15`): `afterEach`, `trackScratch` and `scratchParents` are removed. A file-local `removeFixtureCopy(projectDir)` removes `path.dirname(projectDir)`. Each of the five cases wraps its unchanged body in `try { … } finally { await removeFixtureCopy(projectDir); }` inside its existing deadline (plan D1, D2). No expectation or deadline changed. The commit carries a `Test-Change:` trailer.

## Proof results

All runs went through `akrogon run-check`. Logs are under `implementation/`.

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1, base | `systemd-run --user --scope -p CPUQuota=15% bun test --isolate --reporter=junit --reporter-outfile=$J ./.claude/skills/dev-build-emdash/test/route-buckets.test.ts` | `f491e967` (planning) | exit 1. Case 2 has `a beforeEach/afterEach hook timed out`, junit `TimeoutError` at 31.1 s against a 300 s deadline, which is a hook timeout under plan D4. `check-c1-base-throttled-15-1795117633508-3284256.log` |
| 1, head | same | `88daca15` | exit 0, 5 pass, 53.97 s. Junit `failures="0"`, so no hook failure in any case. `check-c1-head-throttled-15-1795117968858-3405689.log`, junit `check-c1-head-junit-1795117969027-3425724.log` |
| 1, head unthrottled | `bun run test:emdash-routes` | `88daca15` | exit 0, 15 pass across 3 files, 85.44 s (wall 86 s). `check-c1-head-unthrottled-script-1795118058180-3426559.log` |
| 2, head | `env TMPDIR=$R BUN_INSTALL_CACHE_DIR=$C BUN_CONFIG_REGISTRY=http://127.0.0.1:9/ bun test --isolate ./.claude/skills/dev-build-emdash/test/route-buckets.test.ts`, then `sh -c 'L=$(find "$1" -mindepth 1 -maxdepth 1); printf "%s\n" "$L"; test -z "$L"' _ $R` | `88daca15` | The case run exits 1 by design: cases 1 and 4 pass, and cases 2, 3 and 5 fail by `expect`. The listing check exits 0 with `$R` empty, so no fixture copy is left. `check-c2-head-assert-fail-1795117914090-3402567.log`, `check-c2-head-empty-check-1795117914586-3405251.log` |

Planning-era red evidence is in `plan.md` § Planning red record. The violation edit with removal in the body leaked exactly the 3 assertion-failing copies.

`akrogon verify` on `88daca15`: `verify leaf 88daca154d899bf1b935c07bb040cdcf24f3d918: green` (wall 24 s).

Wall times: throttled head run 54 s, unthrottled script 86 s, criterion-2 run about 8 s.

## Notes

- No case exceeded its own deadline at 15% CPU, so the plan's open limitation did not occur.
- Not claimed (brief): a case killed by its own timeout, and `copyFixture` throwing after `mkdtemp`.
- No docs affected, no env requirements, no grants, paid calls or live actions. No known-red judgment was needed.
