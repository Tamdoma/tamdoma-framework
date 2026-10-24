# check.fix report: home-display-copy

Date: 2026-10-23
Attempt: `59def39d-efd3-400a-98bb-07a72e9c3075` (merge command rerun green)
Rejected verify run: `29db89eb-1140-4324-a178-ce7b38743f7a`
Base: `73976c0bcc2e8532b9aa377b924f86679a3671e5` (unchanged; `git rebase origin/main` reported up to date)
Prior head: `8d7cbf4c92c76ecdc9b8d8e2d231f762af42b59d`
Current head: `dc0390e26` (pending push/landing)

## Items handled

### F2 — chrome-gate test assumed one gate

Cause in reviewed diff: `verification-gates.json` gained `home-display-complete` under plan D7, so `chrome-gate.test.ts`'s `expect(doc.gates.length).toBe(1)` and `gates[0]` lookup were stale (failure at `test/chrome-gate.test.ts:227`, `Expected: 1, Received: 2`).

Correction (`075f1d489`): `gates.length` expects 2 and the prep gate is located by `entry.script === 'scripts/check-chrome-set.ts'`. All prep-route assertions (routes, blocking, phases, script, args, description) are retained unchanged.

Proof: `check fix-chrome-gate: 0 implementation/check-fix-chrome-gate-1792753900202-4078241.log` — 7/7 pass including the rebound binding test.

### F3 — handoff-schema expected binding set omitted display-copy

Cause in reviewed diff: `subroutines/targeted/display-copy.md` declares `network_root` with `path_class: workspace-artifact-root` per plan D7's receiving manifest; the test's `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` did not include it (assertion at `hooks/tests/validate-handoff-schema.test.ts:1948`).

Correction (`dc0390e26`): added `'write-satellite-content/targeted/display-copy.inputs.required.network_root'` to the expected list. Source citation: `subroutines/targeted/display-copy.md` frontmatter (`network_root`, `path_class: workspace-artifact-root`). The vocabulary scan itself reported zero errors.

Proof: `check fix-bindings: 0 implementation/check-fix-bindings-1792753903669-4078522.log` — 289/289 pass.

### Unrelated red: `runParity` browser subprocess (status 11)

Disposition under the unrelated-red rule: rerun green. `runParity is importable, injects one browser, and never launches its own` passed in the merge-verify rerun (7.2s). The prior status-11 failure was a browser-launch flake; no expectation was changed and no leaf cause was found.

## Merge command rerun

Exact rejected command rerun through the required verification path:

```sh
akrogon run-check --name 'merge-verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && akrogon guard own-modules && sh -c "bun run framework:verify"'
```

Result: `check merge-verify: 0 implementation/check-merge-verify-1792754295970-4079537.log` — `framework:verify:core` exited 0 (343s), all stages pass, `runParity` included. Run on committed head `dc0390e26`.

## Note for B re-check

Both handed items were test-expectation corrections against stale assumptions exposed by the reviewed diff, each carrying a `Test-Change` trailer citing the exact assertion, observed output and source. No product code changed in this pass; the display checker and writer docs are untouched. `runParity` was not adjusted — it passed on the rerun.
