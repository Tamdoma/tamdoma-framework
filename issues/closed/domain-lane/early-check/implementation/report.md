# Implementation report: early-check

Base: `917c881171` at implement (`origin/main`, unchanged at pass start;
the check.fix refresh moved the branch onto `0345a2e6e9` — prior base
`917c881171`, prior head `652c2a2ce9`; handed-off base `0345a2e6e9`,
handed-off head `b7c5932bfd`; the review pass recorded reviewed head
`652c2a2ce9`). Committed head: `b7c5932bfd` on `early-check`.
Verify passes: `b4f49530-c5b9-413d-93d7-b52749f1561a` (`cheap` green on
`652c2a2ce9`) and the check.fix pass's `akrogon verify` green on
`b7c5932bfd` (printed `verify leaf b7c5932bfd: green`).

## Waves and count lines

Delegated run (`implement: subagents`), three units across two waves — the
plan's one-wave group regrouped with reason recorded: U2 needs U1's module
(`init.ts` imports `early-check.ts`), so wave 1 held U1+U3 (disjoint paths,
no dependency), wave 2 held U2 alone. A owned every `test/` file edit in the
lane (workers write and edit no tests).

| Grant | Bound | Count | Unit | Outcome |
|-------|-------|-------|------|---------|
| no paid grants on this leaf (prior count lines: none found) | — | — | U1 worker sa-1 (model devin/swe-2-max) | commit 808405dc5 → cherry-picked as 734925cc26 |
| — | — | — | U3 worker sa-2 | commit e323406b3 → cherry-picked as a31db52a8f |
| — | — | — | U2 worker sa-3 | commit 134a991f6f → cherry-picked as 7b5301ca04 |

Sub-briefs: `implementation/brief-1.md` (U1), `brief-2.md` (U3),
`brief-3.md` (U2). Returns: `return-u1.md`, `return-u3.md`, `return-u2.md`.

## Changed files and reasons

Product (worker commits):
- `dev-cf-domain-purchase/libraries/early-check.ts` (new): `checkEarlyDomains`
  + `earlyCheckProblemLines`; work set = `sitesNeedingPurchase` minus ready
  minus live-log sites; missing-token list before any call; per-account
  domain-check batches ≤20, new-mode names only; registrable rejections
  carry halt code + reason; failures/absent names are `could_not_verify`.
- `dev-cf-domain-purchase/scripts/check-domains.ts` (new): handoff-v1 CLI,
  live-log set from `<network_root>/<site>/08-domain/purchase_log.json`
  existence, exit 0/1, optional `outputs.log_path`, writes nothing else.
- `dev-cf-domain-purchase/libraries/domain-purchase-core.ts`: deleted the
  readiness report + types, `buildSmokeTestGate`,
  `buildBrowserCoreAutomationPlan`, `aggregatePreflight`,
  `AccountSemaphore`, `deriveIdempotencyKey` (and `AccountPreflightResult`);
  `HALT_CODES` gains `EARLY_CHECK_FAILED`; `persistIdempotencyKey` and
  `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` kept per plan notes.
- Deleted `data/operator-readiness.schema.json`,
  `subroutines/prep/check-availability.md`.
- `arch-plan-satellite-network/scripts/init.ts`: `InitDeps.earlyCheck`;
  the `SiteLedger[]` view moved before the first write; the check runs on
  `labeledConfig` post-validation, `!ok` → `HALT: EARLY_CHECK_FAILED` with
  every problem line (`init` context).
- Launch lines: `arch-plan-satellite-network/SKILL.md`,
  `dev-cf-pages-deploy/SKILL.md` + its three route texts,
  `dev-cf-domain-purchase` `per-network.md`/`per-site.md`/
  `dry-run-availability.md` — all six scripts carry
  `--env-file=<framework>/.env --env-file=.env --env-file=.env.local`;
  `shutdown.md` untouched (design's exclusion).
- Doc deletions/updates: purchase `SKILL.md`, `kit/quickref.md`,
  `preflight.md` (manual confirmations kept), `dry-run-availability.md`
  (runs `check-domains.ts`, drops the dry-run purchase log),
  `_shared/subroutines/validation/form-integration.md` (file pointer gone,
  posture sentence kept), `docs/secret-env-operator-setup.md` (Registrar
  token section: `CF_<acct8>_API_TOKEN`, three-file load order, the
  Registrar read).

A-owned commits (test/harness):
- `ccc698d2dd`: run-fixtures drops cases for the deleted symbols;
  meta test's corruption anchor 1 → the atomic-index case.
- `90c264e595`: `INIT_CHECK_FIXTURE` seam in `init-preload.ts` (`ok` mocks
  the check module; `replies:<file>` mocks cf-transport so the real check
  runs); `init.test.ts` `depsFor` stub + spawn env; replay consumer's
  `offlineLedgerInitSpawn` env; `run-fixture-network.ts` `execNetworkInit`
  stub; preload recursion fix (hoisted `realTransport.cloudflareTransport`
  — the mock replaces the module namespace, so a factory-time lookup
  resolves to itself; U1's returned mismatch, A's fix).
- `652c2a2ce9`: two harness defects U2 reported — the other-cwd spawn in
  `init.test.ts` bypassed `spawnInitCli` (added `INIT_CHECK_FIXTURE` to its
  inline env), and the criterion test passed `deps2.deps` for `deps2`.

## Commands run and results

All kept through `akrogon run-check`; logs in `implementation/check-*.log`.

| Command | Head | Result | Log |
|---------|------|--------|-----|
| `bun test ./.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts` | wave-1 picks | 13 pass / 0 fail | `check-wave1-check-domains-…3427922.log` |
| `bun test ./.claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts` | `7b5301ca04` + fixes | 6 / 0 | `check-wave2-init-early-…3584806.log` |
| `bun test ./.claude/skills/arch-plan-satellite-network/test/init.test.ts` | same | 45 / 0 | `check-wave2-init-…3585121.log` |
| `bun test ./.claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts` (final, committed head) | `652c2a2ce9` | 6 / 0 | `check-c12-init-early-final-…3588502.log` |
| `bun test ./.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts` (final) | `652c2a2ce9` | 13 / 0 | `check-c345-check-domains-final-…3588879.log` |
| `bun run test:cf-domain-purchase` (fixtures + unit) | `652c2a2ce9` | all pass | `check-c3-ledger-surface-…3590508.log` |
| `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` + `run-fixtures-meta.test.mjs` | `ccc698d2dd` | green | `check-a-run-fixtures-predelete-…`, `check-a-meta-predelete-…` |
| `akrogon verify` | `652c2a2ce9` | green (cheap) | pass `b4f49530-…` |

Wall time: every command sized seconds; `akrogon verify` ~9 min.

## Done-criteria proof

- C1 (init stops: missing token / taken name / rename completes on same
  accounts): `init-early-check.test.ts` 6 pass, committed head, logs above.
- C2 (hand-written negatives + could-not-verify): same file (variants +
  could-not-verify cases) plus `check-domains.test.ts` library cases.
- C3 (`check-domains.ts` manual check): `check-domains.test.ts` script cases
  (taken → exit 1 with reason + no-rename text + owned-name hint; live-log
  skip; missing token; could-not-verify; site_id scope; no writes).
- C4 (launch line + env loading): `.env.local` found / absent-missing /
  later-file-wins spawns + the all-`.claude` launch-line scan, 13/13.
- C5 (deleted surface): the banned-literal scan, dry-run route doc,
  quickref, form-integration, secret-env doc — all green.

## Known limitations / unverified criteria

- No live Registrar call ran (design correction B F5 / D L8): all proofs use
  recorded replies and hand-written negatives.
- `test:sb-cf-domain-meta` covers the meta test inside `framework:verify` —
  run here directly, green.
- U3 noted `shutdown.md:23`'s bare `bun run-per-site.ts` line as looking
  like it wants the flags; left alone per the design's recorded out-of-scope
  (its real start is the teardown's spawn). Recorded for review.
- `secret-env-operator-setup.md` had no purchase-lane wording to copy; the
  new section reuses the token contract wording from
  `dev-cf-domain-purchase/kit/quickref.md`. Recorded for review.

## Worker returns folded in

- U1 (`return-u1.md`): mismatch on `check-preload.ts` recursion — confirmed
  and fixed by A in `90c264e595` (same fix applied to `init-preload.ts`).
- U2 (`return-u2.md`): two test-side defects — fixed by A in `652c2a2ce9`.
- U3 (`return-u3.md`): the two notes above.

## check.fix pass (A)

B's `check.repair` landed `5304521670` (zero-call reproduction), `829c56de23`
(halt all Registrar checks when a token is missing), `7885a81bd5` (Route
init documents `EARLY_CHECK_FAILED`), and handed A two test-side items,
repaired in commit `fc9129020e` (replayed `b7c5932bfd` after the refresh):

- `check-domains.test.ts`: the mixed-token case now requires zero total
  requests and zero verified names (brief C1, design Taken Q2).
- `init-early-check.test.ts`: new case proves the documented recovery —
  `preferred_name` edited after the taken halt, rerun completes on the
  same held `assignmentsFor` rows, the published ledger carries the edited
  name. Shown red on a deliberate break
  (`check a-fix-rename-break: 1`, new case fails on the forced halt) and
  green after the revert.

Check.fix commands (all run-check kept):
- `bun test ./.claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts` — 8 pass / 0 fail on `fc9129020e` (`check a-fix-init-early: 0`), rerun green on `b7c5932bfd` (`check a-fix-init-early-rebased: 0`).
- `bun test ./.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts` — 13 pass / 0 fail on `fc9129020e` (`check a-fix-check-domains: 0`), rerun green on `b7c5932bfd` (`check a-fix-check-domains-rebased: 0`).
- `akrogon verify` — green on `b7c5932bfd`.

No operator actions open; no worker delegation needed for the handed-off
test repairs.
