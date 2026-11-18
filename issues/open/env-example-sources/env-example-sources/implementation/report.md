# Implementation report: env-example-sources

Base: `4f9efde11dbed9bbbf4b7817dc2b26ca5a1564dd` (rebased; planning base was `77f7d1c9b0c6591f6db916a5860e03c07ab436fc`; main moved while workers ran — refresh recorded below). Head: `177f9083f78795666c6df43a4043c01955a310c8`.

Run mode: delegated, one wave of two workers (plan wave 1 = U1 ∥ U2, disjoint owned paths, no shared test resource). No `Implementation notes` were needed: plan.md covered every constraint and nothing was refined.

## Refresh record

- Refresh 1 (pre-wave): fetched origin; already on `origin/main` tip, `AKROGON_BASE` 77f7d1c9b0 unchanged.
- Refresh 2 (post-wave): `3f475ec931..318c6ae910` on `origin/release` only fetched; rebased leaf onto `origin/main` `4f9efde11d`. Prior base `77f7d1c9b0`, prior head `8130ff0757`; new base `4f9efde11d`, new head `177f9083f7`. No conflicts; `git diff 77f7d1c9b0..4f9efde11d` touched none of the leaf's owned files. All criterion proofs below ran on `177f9083f7`.

## Units and commits

- U1 (worker Aragorn, brief-1.md): commit `875b122c05` — `.env.example` (`*_env` note, `EMDASH_ADMIN_PASSKEY=` row with "written by the launch setup claim" comment, both `Used by` lines dropped), `secret-env/index.ts` (`emdashAdminPasskey`), `setup-claim.playwright.ts` + `admin-session.ts` (constant import, computed keys, interpolated message). Worker checks: verifier 0, greps 0, skills:typecheck 0, launch/route-cli/first-boot 94 pass (`check emdash-launch-tests: 0 ...check-emdash-launch-tests-1795004498014-768968.log`).
- U2 (worker Gandalf, brief-2.md): commit `177f9083f7` — template `git rm`, `EMDASH_ENV_DOC_HINT` → ` (values documented in .env.example)`, pin test deleted, two hint `toContain` lines deleted; `Test-Change:` trailers present for both test files. Worker checks: deploy-core+emdash-profile 514 pass (`check unit2-tests: 0 ...check-unit2-tests-1795004710293-806006.log`), skill grep empty, typecheck 0.
- Lane: `bun install --frozen-lockfile --backend=copyfile` under `akrogon-install.lock` (deps missing after fresh worktree; +844 packages). Both worker worktrees removed.

## Done-criterion proofs (all on head 177f9083f7)

1. Index lists `EMDASH_ADMIN_PASSKEY`: `bun run validators:verify-secret-env-index` → exit 0 (`check c1-verifier-head: 0 ...check-c1-verifier-head-1795005819738-1489981.log`). Scratch broken run (symlinked `.claude`/`integrations`, `.env.example` minus the row, verifier by absolute path) → exit 1, `FAIL env-example-drift ... missing from .env.example: EMDASH_ADMIN_PASSKEY` (`check c1-scratch-missing-row: 1 ...check-c1-scratch-missing-row-1795005823438-1491369.log`). Row placement: `grep -n -B1 "^EMDASH_ADMIN_PASSKEY=" .env.example` → `55-# Site admin passkey: written by the launch setup claim.` / `56:EMDASH_ADMIN_PASSKEY=`, beside `EMDASH_TOKEN=` (`check c1-row-placement: 0 ...check-c1-row-placement-1795005825707-1494582.log`).
2. Halts keep code + env var: `bun run test:cf-workers-deploy` → 622 pass, 0 fail, 225.63s (`check c2-cf-workers-deploy: 0 ...check-c2-cf-workers-deploy-1795006572429-1711134.log`).
3. Same name write/read: `bun run test:emdash-launch` → 146 pass, 0 fail, 181.62s (`check c3-emdash-launch: 0 ...check-c3-emdash-launch-1795006011056-1497358.log`); `bun test --isolate ./.claude/skills/dev-build-emdash/test/spine.test.ts` → 2 pass, 157.79s (`check c3-spine-2: 0 ...check-c3-spine-2-1795006326090-1562200.log`). Same-source check: the only `EMDASH_ADMIN_PASSKEY` literals in the two scripts are doc comments (lines 11, 4); the constant is used at setup-claim:289, admin-session:346/348/410 (`check c3-literal-grep: 0 ...check-c3-literal-grep-1795006339823-1704692.log`).
4. No live ref to the template; new hint wording: `grep -rn "emdash-env.template" .claude integrations shared docs` → no output, exit 1 (`check c4-templateref-grep: 1 ...check-c4-templateref-grep-1795006332486-1693888.log`). Printed halt (direct `bun -e` invocation of `resolveEmdashAccount`): `EMDASH_SENDER_DOMAIN_INVALID {"env_var":"PLAN_MISSING_SENDER"} EMDASH_SENDER_DOMAIN_INVALID: PLAN_MISSING_SENDER must hold the agency sender domain (values documented in .env.example)` (`check c4-halt-print: 0 ...check-c4-halt-print-1795006332785-1694923.log`). `.env.example` sections shown in `check c4-env-example-sections: 0 ...check-c4-env-example-sections-1795006335174-1696922.log` — `*_env` note, passkey row, Lens/Portal partner keys keep "issued via/by" lines, no `Used by` in either section (the only remaining capital-`Used by` is PageSpeed line 112, out of scope).

## Configured checks

`akrogon verify` on `177f9083f7` → `verify leaf 177f9083f78795666c6df43a4043c01955a310c8: green` (cheap = install + guard own-modules + framework:verify:cheap).

## Abandoned runs and cleanups

- `u1-lane-target-2` (run `53ed7735`): harness shell timed out at 120s mid-suite; `cleared-53ed7735-....md` written; rerun `u1-lane-target-3` → 94 pass, 130.94s, exit 0.
- `c3-spine` (run `95c5f9f1`): same 120s harness kill mid-second-test; `cleared-95c5f9f1-....md` written; rerun `c3-spine-2` → 2 pass, exit 0.
- `u1-lane-target` (first attempt): red before `node_modules` existed (`Cannot find package 'js-yaml'`); fixed by the setup install above, rerun green. Recorded here; not a leaf-diff failure.
- `unit2-tests` (run `e0e4c621`, worker-side first attempt): killed mid-suite by the worker's own shell timeout; `cleared-e0e4c621-....md` written; worker's rerun `check unit2-tests: 0` green (514 pass).

## Wall-time notes (commands sized minutes+)

- `u1-lane-target-3` 130.94s; `u2-lane-target` 178.09s; `c3-emdash-launch` 181.62s; `c3-spine-2` 157.79s; `c2-cf-workers-deploy` 225.63s; `akrogon verify` ~11 min wall (parallel cheap suite).

## Changed files and reasons

- `.env.example` — `*_env` note (brief 2), `EMDASH_ADMIN_PASSKEY=` empty row + comment (brief 4), Lens/Portal `Used by` lines removed (brief 3).
- `.claude/skills/_shared/libraries/secret-env/index.ts` — `emdashAdminPasskey` added so writer/reader/index share one name (brief 4).
- `.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts`, `admin-session.ts` — passkey name through the constant (brief 4).
- `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template` — deleted (brief 1).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` — hint repointed at root `.env.example` (brief 1).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — pin test for the deleted file removed (brief 1).
- `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` — two hint-sentence assertions removed; code/env_var assertions kept (brief 1).

## Docs

`.env.example` comments updated as the plan's doc checklist names. No agent doc needed an edit (`secret-env-operator-setup.md`, `admin-emdash-fleet/SKILL.md`, deploy SKILL.md checked in plan).

## Env, grants, credentials

`env_names: []`; no `Missing:` lines; no grants needed — all commands local and free. No count lines required (no paid launches).

## Known limitations / unverified criteria

- The scratch broken run proves the verifier names `EMDASH_ADMIN_PASSKEY` when the row is absent; it does not exercise a *populated* `.env` value path (the verifier only ever parses `.env.example`, which must stay empty-valued by design).
- The hint-sentence wording is read by the reviewer from the printed halt (criterion 4), not asserted by a test — per design "tests assert behaviour, not a sentence".
- No unverified criteria.

## Phase result

`akrogon phase env-example-sources check.review --slot A` → moved check.review (first attempt refused over the abandoned `unit2-tests` capture pair; cleared file written, second attempt moved).
