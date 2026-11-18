# Design: env-example-sources

## Binding decisions, verbatim

From issues/chart/single-source-contracts/forks/env-example-sources.md, `## Taken` (A's pick under full autopilot), final-shape P1, P2, P3 with check corrections K1, K2:

P1. Delete `dev-cf-workers-deploy/data/emdash-env.template` and the pin test "emdash env template carries all eight env names" in `deploy-core.test.ts`. Repoint `EMDASH_ENV_DOC_HINT` (`emdash-profile.ts`) at the root `.env.example`. The two halt tests in `emdash-profile.test.ts` keep asserting the halt code and env var and stop asserting the hint sentence (B). Replace the `.env.example` EmDash note "Names follow the accounts registry: <LABEL>_ matches the account's label." with one sentence saying each account names its env vars in its `*_env` fields in `deploy-accounts.yaml`. `EMDASH_FLEET_FILE` is a file path, not a secret; it stays documented at its reader (`admin-emdash-fleet/SKILL.md` `register`) and gets no `.env.example` row (B). Two catchers, stated apart (K1): the index verifier reads the shipped `deploy-accounts.example.yaml` and catches a released example name missing from `.env.example`; for a client's own accounts, `emdash-profile.ts` preflight catches a missing configured name or value.

P2. Add `emdashAdminPasskey: "EMDASH_ADMIN_PASSKEY"` to `FRAMEWORK_DEFAULT_SECRET_NAMES` and an empty `.env.example` row under "Per client site", worded like the `EMDASH_TOKEN` row ("written by the launch setup claim"). The writer (`setup-claim.playwright.ts`) and the reader and refresher (`admin-session.ts`) use that constant instead of the string literal, so writer, reader and index share one name (B). Rejected: narrowing `.env.example` to operator-filled names (B), because `EMDASH_TOKEN`, written in the same call, is forced into the index by its `resolveSecret` readers (C,D); widening the collector to all env reads (109-177 names, needs an allowlist copy).

P3. Delete the "Used by ..." line under the Lens partner key and the "Used by ..." line under the Portal partner key (C: Portal list also misses `doctor.ts`); keep each section's "issued via ... README" or "issued by" how-to line.

Reason: signpost 2a (delete the copy; the index verifier and preflight still catch a missing name). Foreclosed: rewriting the template in place; narrowing `.env.example`; widening the collector. Standing dissent: B on narrowing.

Exclusions, recorded only: `registerSecret` for the passkey value (C; no seed reports a sink); the `admin-session.ts` default-path comment (B: the caller passes the client `.env`); ledger and pool-token names (C); a third per-command key table in `dev-lens-connector/subroutines/connectors/provision.md` is a per-step precondition table and stays (C).

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: no new check; the existing verifier gets the name through the shared constant (`verify-secret-env-index.ts` imports `FRAMEWORK_DEFAULT_SECRET_NAMES` and takes its values, D). Halt tests assert behaviour (code, env var), not a sentence.

## Leaf architecture

- Owned: `.env.example`; `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template` (deleted); `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (`EMDASH_ENV_DOC_HINT`); `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (one test removed); `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` (two hint assertions); `.claude/skills/_shared/libraries/secret-env/index.ts` (`FRAMEWORK_DEFAULT_SECRET_NAMES`); `.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts` and `admin-session.ts` (name literal to constant).
- Consumers of the constant: `verify-secret-env-index.ts` (index); every importer of `FRAMEWORK_DEFAULT_SECRET_NAMES`. Open for the plan: list importers at base and confirm a third key changes no other behaviour.
- `.env.example` is release-owned; edits reach clients through framework release.
- Done-criterion 1's broken case runs the verifier against a scratch copy; the verifier reads only `--self-test` from argv and takes its root from cwd, so the run uses cwd in a scratch tree that links `.claude` and `integrations` from the leaf head (with the changed constant) and omits the row from its `.env.example` (C), or a row removed in the leaf worktree and restored before commit (B,E); no committed fixture.
