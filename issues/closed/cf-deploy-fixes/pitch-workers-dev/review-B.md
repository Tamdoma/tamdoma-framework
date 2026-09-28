# Review B: pitch-workers-dev

Base: `807730e90727a6c2323243255d8ee2e5d9ad4891`. Reviewed head: `87f1237fdf94d59063b0d3baa38c174dc0081b71` (3 commits, matches report head). Blind review; no peer review read. Debate off, so no positions/rebuttal artifacts expected.

## Verdict: ready

No Fixes. No Nits.

## Criterion check

1. Writer receives host class and branches: `isWorkersDevHost` one-liner plus `isWorkersDev` input on `writeWorkersWranglerConfig`, true forcing `workersDev: true` with `customDomains: []`. Matches D1. Proven by tests reading the written `wrangler.jsonc`.
2. Pitch passes classification, satellite forced `false` (both call sites verified, no other callers exist), mismatch halts `INVALID_HANDOFF` in `validation/pitch-preflight` inside `preparePitchRun` before artifact verify, config write, and any wrangler call. Named code per D4, no schema or halt-list churn. Test asserts rejection plus config file absent.
3. Three offline tests use the existing dns/fetch/`PATH`-shim harness, assert on the written config (no vanity), and cover match, custom-domain lock, and mismatch negative. No mocks of the unit under test; the only string assertion is the fixed `INVALID_HANDOFF` code.
4. Test file 45/45 green on my rerun (exit 0); `test:cf-pages-deploy` added verbatim with `./` prefix; typecheck fails exit 2 with 3 `shutdown-core.ts` errors that the report reproduces identically on a clean base worktree. Untouched file, zero new errors from this leaf, disclosed with evidence. Not a leaf defect.
5. `hooks:parity` (17/17), `contracts:verify` (`contracts: ok`), and `hooks:selftest` (1880/1880) green per report evidence at this same head; no code changed since, so no rerun.

## Diff and docs

- Six files changed, exactly the plan checklist: `deploy-core.ts`, its test, `package.json`, three subroutine docs. No `HALT_CODES`, schema, quickref, `SKILL.md`, or `AREA.md` changes, consistent with D4 and D7.
- Started from changed behavior and opened the describing pages: `cf-custom-domain.md`, `wrangler-deploy.md`, and `per-pitch.md` step 4 now qualify the workers.dev exception with surrounding lines intact. `SKILL.md`, `kit/quickref.md` (:27 routes-target_host paragraph), and `pitch-preflight.md` `target_host` wording remain true for both host classes and correctly untouched. Grep over the skill's `*.md` finds no remaining unqualified `workers_dev:false` or pitch custom-domain claim.
- Design exclusion honored: nothing touches the noindex surface. Ponytail: one-line helper, reused halt code, no new surface.

## Verification evidence (this seat)

- `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` → exit 0, 45 pass, 0 fail, 150 expects.
- `grep writeWorkersWranglerConfig` → 2 call sites, both pass `isWorkersDev`.
- Report's parity/contracts/selftest/typecheck-base evidence accepted at unchanged head.
