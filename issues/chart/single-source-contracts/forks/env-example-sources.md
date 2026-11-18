# Env example sources (#636 #637 #638 #639)

## Question

1. How do the EmDash env names and the root `.env.example` stop disagreeing with code?
   - 1a (recommended) Delete `emdash-env.template` and its pin test, repoint the hint at `.env.example`, fix the `<LABEL>_` note to the `*_env` fields, delete the Lens and Portal "Used by" lists, declare `EMDASH_ADMIN_PASSKEY` in `FRAMEWORK_DEFAULT_SECRET_NAMES` with an empty row and use that constant in its writer and reader.
   - 1b Rewrite the template in place and keep it. Cost: two copies of one list stay.
   - 1c Narrow `.env.example` to operator-filled names and leave machine-written values out (B). Cost: `EMDASH_TOKEN`, written in the same call, is forced in by its `resolveSecret` readers.
   - 1d Widen the index collector to every env read. Cost: 109-177 names, needs an allowlist copy.

### Carries

Signposts 2a, 3a, 4a, 6a, 7a (forks/signposts.md). Session message 4 (system check). Head d96cde15e4.

## Findings

Full notes: slots/map-{A..E}.md, slots/map-merged.md, slots/map-rebuttal-{B..E}.md, slots/final-shape.md, slots/final-shape-check-{B..E}.md.

- better-than-training · `dev-cf-workers-deploy/data/emdash-env.template` tells readers to append to `.env.example` and fill values; only readers are `emdash-profile.ts` `EMDASH_ENV_DOC_HINT` and the pin "emdash env template carries all eight env names" in `deploy-core.test.ts` (A,B,C,D,E) · deletable copy.
- better-than-training · `.env.example` EmDash note claims `<LABEL>_` names; code reads only explicit `*_env` fields (`env-resolver.ts`, `emdash-profile.ts`) (A,B,C,D,E) · #639.
- better-than-training · `EMDASH_ADMIN_PASSKEY` is written beside `EMDASH_TOKEN` in one `upsertEnvValues` call (`setup-claim.playwright.ts`), read by private `readEnvValue` (`admin-session.ts`); `validators:verify-secret-env-index` exits 0 without it (B,C,D) · #637.
- better-than-training · Lens "Used by" line lists fewer than the 9 `exchangeLensPartnerSession` callers (B,C,D); Portal list misses `doctor.ts` (C rebuttal) · #638 and its sibling.
- better-than-training · `EMDASH_FLEET_FILE` is a file path documented at `admin-emdash-fleet/SKILL.md` (A,B,C,D,E) · stays out.

## Taken

A's pick under full autopilot, not operator words: 1a. Decided by 2a (delete the copy, the index verifier and the registry still catch) and by the twin rule in rebuttals C and D (one call writes both values, one rule lists both).

Binding decisions: as final-shape P1, P2, P3. Rejected 1b, 1c (B dissent stands), 1d. Recorded only: `registerSecret` for the passkey value (C dissent), admin-session default-path comment, ledger and pool-token names.

Final-shape check corrections adopted: see slots/final-shape.md `## Final-shape check corrections` K1-K9 (B,C,D,E).

Leaf review corrections adopted: see slots/final-shape.md `## Leaf review corrections` (B,C,D,E).

## Charting observations
- secret-env index verifier passes at head and reads the shared constant and the shipped example registry (leaf env-example-sources): command `bun run validators:verify-secret-env-index` and `grep -n "FRAMEWORK_DEFAULT_SECRET_NAMES\|deploy-accounts" .claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`; identity door A local shell (t1xr); target framework main checkout; version 7923277b28; date 2026-11-18; result exit 0 "self-test ok", "ok"; imports `FRAMEWORK_DEFAULT_SECRET_NAMES` from `../index`; reads `deploy-accounts.example.yaml` (`readDeployAccounts`); cleanup none, read only; limits does not run against a missing row; slot D read `Object.values` over the constant.
- emdash profile tests run in an existing suite (leaf env-example-sources): command `grep -o "emdash-profile.test.ts" package.json`; identity door A local shell (t1xr); target framework main checkout; version 7923277b28; date 2026-11-18; result listed in `test:cf-workers-deploy`; cleanup none, read only; limits presence only.
- existing suites the criteria name pass at head (leaf env-example-sources): command `bun run test:emdash-launch`, `bun test --isolate ./.claude/skills/dev-build-emdash/test/spine.test.ts`, `bun run test:cf-workers-deploy`; identity door A local shell (t1xr); target framework main checkout; version 7923277b28; date 2026-11-18; result 146, 2 and 623 pass, 0 fail, all exit 0; cleanup none; limits head only; the verifier takes its repo root from cwd, so the broken-row run needs a scratch tree.
