# Review B: env-example-sources

Date: 2026-11-18
Phase: check.review, initial blind review
Base: `4f9efde11dbed9bbbf4b7817dc2b26ca5a1564dd`
Reviewed head: `177f9083f78795666c6df43a4043c01955a310c8`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions.

The eight-file diff implements P1/P2/P3 and plan D1–D7 without widening scope. The passkey writer, reader and refresher use the shared constant, whose value remains `EMDASH_ADMIN_PASSKEY`. The index consumes that same constant through `Object.values`. No runner, fixture, assertion or configuration changed after the recorded criterion proofs. No planned test was skipped, filtered or disabled, and no proof-command correction was needed.

## Verification evidence

Existing current-head evidence was sufficient, so this review launched no checks or covered operations. Logs below were read through `akrogon log`; paths are relative to this leaf.

- E1, criterion 1: `check c1-verifier-head: 0 implementation/check-c1-verifier-head-1795005819738-1489981.log` passes the real index verifier. `check c1-scratch-missing-row: 1 implementation/check-c1-scratch-missing-row-1795005823438-1491369.log` is the deliberate break and reports `missing from .env.example: EMDASH_ADMIN_PASSKEY`. This checks the new constant-to-index behavior at its existing CLI boundary.
- E2, criterion 2: `check c2-cf-workers-deploy: 0 implementation/check-c2-cf-workers-deploy-1795006572429-1711134.log` records 622 pass, 0 fail. Both affected missing-sender and empty-secret cases pass. Their code and `env_var` assertions remain in the diff.
- E3, criterion 3: `check c3-emdash-launch: 0 implementation/check-c3-emdash-launch-1795006011056-1497358.log` records 146 pass, 0 fail. In particular, `client-acceptance.test.ts` calls real `claimSetup`, reads the literal passkey key independently, then calls real `openAdminSession` twice and checks authentication and refreshed counters. `check c3-spine-2: 0 implementation/check-c3-spine-2-1795006326090-1562200.log` records 2 pass, 0 fail with real setup claim and admin sign-in stages. Thus the stubbed launch-sequence cases are not the sole evidence for the changed product functions. `check c3-literal-grep: 0 implementation/check-c3-literal-grep-1795006339823-1704692.log` agrees with the reviewed call sites.
- E4, criterion 4: `check c4-templateref-grep: 1 implementation/check-c4-templateref-grep-1795006332486-1693888.log` is empty, as required. `check c4-halt-print: 0 implementation/check-c4-halt-print-1795006332785-1694923.log` prints the sender halt with its code, env name and `(values documented in .env.example)`. The constant and both halt sites agree. Read the preserved example sections in `check c4-env-example-sections: 0 implementation/check-c4-env-example-sections-1795006335174-1696922.log`: the agency note names `*_env` fields, the passkey row is blank beside `EMDASH_TOKEN`, and both partner sections retain their issuing instructions without command lists.
- E5, configured checks: verify receipt `e853b650-3d9c-4de7-8c22-122b3db1ecbf` in `issues/verify-runs.jsonl` records the exact reviewed SHA/tree, setup exit 0 and cheap exit 0. Read `implementation/check-cheap-1795006602186-1836178.log`. No known-red disposition or blocked check is needed.

The report records the rebase from planning base `77f7d1c9b0c6591f6db916a5860e03c07ab436fc`; comparison of that base with the reviewed base confirms no changes to the leaf's owned paths. Final criterion proofs postdate both implementation commits. The three abandoned runs have separate nonblank cleared records and completed replacement proofs. Their incomplete output is not used as passing evidence. Grants are empty, and the logs/timings contain local proofs only, with no paid launch count to reconcile.

## Documentation and scope

Read `docs/reference-index.md`, its skills area pointer, `.claude/docs/secret-env-operator-setup.md`, the deploy skill's EmDash contract and the fleet skill's register instructions. The root example remains the documented credential-name index, and the halt now directs operators there. `EMDASH_FLEET_FILE` remains documented at its reader. No `AREA.md`, index pointer, lesson or other documentation file changed. No live template reference remains in the criterion's four-directory search.

## Test-Change trailers

`4f9efde11dbed9bbbf4b7817dc2b26ca5a1564dd..HEAD` contains these trailers in commit `177f9083f78795666c6df43a4043c01955a310c8`:

```text
Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts plan-issue env-example-sources D1: deleted the pin test for the deleted template file
Test-Change: .claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts plan-issue env-example-sources D3: deleted hint-sentence assertions, code and env_var assertions kept
```

Both changed old test files match `src/test-files.ts`. D1 traces to brief item 1 and design P1, which require deleting the obsolete template pin test. D3 traces to the same brief item and design P1, which require retaining the behavioral assertions and deleting the hint-sentence assertions. Both sources justify the exact removals. No other old test file changed.

## Merge attempt 999c3b4b-4bc0-4426-8de8-7c16672bb560 — 2026-11-18

Applied rebase target: `1e182f02d26193f653485106a29599e809a1c9fb`.
Prior reviewed head: `177f9083f78795666c6df43a4043c01955a310c8`.
Rebased/tested head: `7b8cfcd573547398fd4935d018cfd1f09be89752`.
Worktree is clean. `git range-diff 4f9efde11dbed9bbbf4b7817dc2b26ca5a1564dd..177f9083f78795666c6df43a4043c01955a310c8 1e182f02d26193f653485106a29599e809a1c9fb..7b8cfcd573547398fd4935d018cfd1f09be89752` shows both commits unchanged (`=`), now `470cad4dae` and `7b8cfcd573`.

The command-owned `akrogon verify --attempt 999c3b4b-4bc0-4426-8de8-7c16672bb560` produced red run `0ffd6531-14fb-4850-873c-cc4d6ebfa613`. Its receipt records setup 0 and command `bun run framework:verify` exit 1. Read `implementation/check-verify-1795018203015-2644112.log` through `akrogon log`.

Only failing title: `reject 0.4.0 branch (criteria 3-5) > a crafted intent plus first-site-discarded plus deleted-envelope state reruns without the evidence check and discards only the second site` in `.claude/skills/admin-satellite-discard/test/reject-branch.test.ts`. Output says `this test timed out after 5000ms` at 5171.35ms, followed by its child returning -1 against expected 0 at line 177. The runner completed with its own failing verdict. The leaf changes only the EmDash name/index/hint and example documentation; no discard implementation, test, helper or runner changed. There is no plausible causal path from this diff to that timeout. Disposition pending the required one retry on the unchanged head, using `akrogon verify --attempt 999c3b4b-4bc0-4426-8de8-7c16672bb560`.

Retry disposition: **inconsistent**. The exact retry command above completed green on unchanged head `7b8cfcd573547398fd4935d018cfd1f09be89752`, run `ab0178f3-1284-4f47-8de6-c2fb5cd9e23e`. Receipt: setup 0, `bun run framework:verify` exit 0, `verify verify: 0 implementation/check-verify-1795018953465-2985552.log`. Read that log through `akrogon log`; the formerly timed-out case passes in 380.03ms. Both original and retry logs are retained. No code change, known-red exemption or base-red filing was needed. Proceeding to `merged --check` under this attempt.

`akrogon phase env-example-sources merged --slot B --check --attempt 999c3b4b-4bc0-4426-8de8-7c16672bb560` returned `ok`. Read the standalone completion owner's `ISSUE.md` and sole leaf `brief.md` before the final merge call.
