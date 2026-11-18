# Implementation report: schema-route-identity

Serial-solo run (plan.md D10: one unit). All work landed on branch `schema-route-identity`; no workers, sub-briefs or worker worktrees. Worktree: `/home/ivan/.akrogon/worktrees/framework/schema-route-identity`.

## Base and head

- Base: `origin/main` at `def6a2465a` (merge-base confirmed; refresh was a no-op, branch already on current main).
- Committed head: `204a40182b` — three commits:
  1. `011e41ce16` test: fixtures + case rows + skipped channel (red against pre-rewrite verifier, `Test-Change` trailer).
  2. `b058d29bd7` fix: verifier rewrite + gate description + post-build-gate doc.
  3. `204a40182b` test-change: full `Test-Change:` citation block for every changed fixture file (phase guard requirement).
- Refresh: `git fetch origin` + `git rebase origin/main` → "Current branch is up to date", no branch move.

## Changed files and reasons

- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` — route identity via `readUrlPolicy`/`fileUrl` canonical pathnames (D1, D2); `routeTokensFor` merges defaults `site-url`/`home-url` = `new URL('/', site).href` under canonicalized `binding.tokens` (D3); `unresolvedTokens` + `skips` Map → `SCHEMA_UNPROVEN_SKIP:<name>:<routes>` lines and `unproven skips` summary (D4, D6); `idMatcher` literal branch compares `new URL().href` when both parse (D5); `skipped` channel added to result objects and `expectFinding` scan.
- `fixtures/schema-conformance/**` — 7 nested dists flattened to `x.html` under `file/never` records; all record `site` values set to emitted origins; `national` drops `site-url` bindings and emits no-slash `#organization` on platform; 6 new fixtures: `site-url-override`, `site-url-override-record`, `unbound-token`, `wildcard-id`, `site-no-slash`, `origin-missing`.
- `.claude/skills/dev-build-astro/verification-gates.json` — schema-conformance description names policy keying, token defaults and the unproven-skip behavior.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — two contract lines updated for unproven skips.

## Commands run and kept output

| Command | Result | Log |
|---|---|---|
| `node verify-schema-conformance.js --self-test` (baseline, pre-change) | exit 0 | `check-baseline-selftest2-1794988397538-836964.log` |
| `--self-test` on test commit vs pre-rewrite code | exit 1 red (planned) | `check-red-planned-fixtures-*.log`, `check-red-planned-2-*.log` |
| `probe-wrong-default`: site-url resolved to bogus origin ignoring bindings | exit 1: every bound fixture red — merge-priority condition proven | `check-probe-wrong-default-*.log` |
| `probe-c6-fragment`: fragment-only literal compare | exit 1: `site-no-slash` + `site-url-override-record` wrongly exit 0 — C6 break proven | `check-probe-c6-fragment-*.log` |
| `--self-test` after rewrite | exit 0 | `check-green-selftest-*.log`, `check-green-selftest-final-*.log` |
| `--self-test` on committed head (criterion proof) | exit 0 | `check-criterion-selftest-1794988959372-1152920.log` |
| `akrogon verify` (checks: cheap lane = install + own-modules + `framework:verify:cheap`) | `verify leaf 204a40182b…: green` | verify receipt |

## Done-criteria proof

All proofs are the leaf's own self-test per plan.md table; command `node .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js --self-test` on head `204a40182b` (log above):

- C1: `local`, `national`, `ecommerce` pass on flat `x.html` + `/x/` plan keys — exit 0, planned content checked (nested fail fixtures still bind).
- C2: `national` binds no `site-url`; default resolves `https://national.example/#organization`; platform emits no-slash form, index slash form — pass.
- C3: `site-url-override` exit 0; `site-url-override-record` fails `SCHEMA_MISSING_ID:/:https://override.example/#organization`.
- C4: `unbound-token` exit 0 with `SCHEMA_UNPROVEN_SKIP:current-url:1` printed and `unproven skips` counted in summary.
- C5: `missing-entity`, `planned-content-missing`, `missing-id`, `wrong-scope`, `dangling-id` keep named findings; `wildcard-id` passes.
- C6: `site-no-slash` fails `SCHEMA_MISSING_ID:/:https://shop.example/locations/austin/#location`.
- C7: all fixtures' record `site`/`format`/`trailing_slash` match their dist shape; named verdicts preserved; `origin-missing` emits `SITEMAP_ORIGIN_MISSING:`.

## Known limitations / unverified

- Plan keys with literal file extensions (`/x.html`) match literally under `trailing_slash:'ignore'`; `fileUrl` does not strip extensions (recorded in plan.md D9).
- `schema-spine.test.ts` and `deferred-gates-enable.test.ts` were rerun in check.repair B after correcting the fixture build-record writer: 49 pass, 0 fail. The earlier base-only readiness evidence did not establish their compatibility with the changed verifier. See current repair evidence below. The other readiness tests were not rerun in this repair.
- No grants, env vars, paid or live operations; `env_names: []`, no `Missing:` lines.

## Wall time

`akrogon verify`: minutes (~5–8 min wall). All other commands: seconds.

## Grants

No `grants[]` used; no paid or live launches this pass.

## check.repair B, 2026-11-18

F1 repaired in `aa3f822732b23bce49c2cdbc2954b1ca5d306631`, based on reviewed head `204a40182b36caa51566768326e55a94400a9e6b`. The non-recorded fixture-site build-origin integration now copies `format` and `trailing_slash` from the resolved Astro configuration into both build records. Six added lines, no assertion or recorded-model artifact changes.

- Consumer reproduction before repair: `check review-b-consumers: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/schema-route-identity/schema-route-identity/implementation/check-review-b-consumers-1794989102121-1211667.log` (41 pass, 8 fail, missing record format).
- Same consumer command after repair: `check repair-b-consumers: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/schema-route-identity/schema-route-identity/implementation/check-repair-b-consumers-1794989246318-1251810.log` (49 pass, 0 fail). Existing committed integration tests provide fail-before/pass-after coverage.
- Planned criterion proof on committed repair head: `check repair-b-criterion-selftest: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/schema-route-identity/schema-route-identity/implementation/check-repair-b-criterion-selftest-1794989260222-1257095.log` (all 23 fixture cases pass). Each proof ran after the configured locked setup, and all cited logs were read back with `akrogon log`.

No Fix handed to A, no operator actions, paid calls or live mutations. The merge phase move requires a green receipt for the committed repair head. The initial move refused without that receipt, so check.repair B runs `akrogon verify` before retrying the move.

Required checks: `akrogon verify` completed with `verify leaf aa3f822732b23bce49c2cdbc2954b1ca5d306631: green`. Receipt `3199fa31-e8db-4f7b-86ca-1e4a32e269cd` records the matching committed SHA/tree, leaf scope, configured cheap command, completed status 0 and `pending: false`. Kept cheap output: `implementation/check-cheap-1794989328197-1260420.log`, read back with `akrogon log`. No merge_checks run in this pass.
