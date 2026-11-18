# Brief: env-example-sources

## What

1. `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template` is deleted with the deploy-core test "emdash env template carries all eight env names". `EMDASH_ENV_DOC_HINT` in `emdash-profile.ts` points at the root `.env.example`. The two halt tests in `emdash-profile.test.ts` keep asserting the halt code and env var and stop asserting the hint sentence. (A,B,C,D,E)
2. The `.env.example` EmDash note "Names follow the accounts registry: <LABEL>_ matches the account's label." becomes one sentence saying each account names its env vars in its `*_env` fields in `deploy-accounts.yaml`. (A,B,C,D,E)
3. `.env.example` drops the "Used by ..." line under the Lens partner key and the one under the Portal partner key, keeping each "issued via ..." or "issued by ..." line. (A,B,C,D,E)
4. `FRAMEWORK_DEFAULT_SECRET_NAMES` gains `emdashAdminPasskey: "EMDASH_ADMIN_PASSKEY"`, and `.env.example` gains an empty `EMDASH_ADMIN_PASSKEY=` row beside `EMDASH_TOKEN=`, worded "written by the launch setup claim". The writer (`setup-claim.playwright.ts`) and the reader and refresher (`admin-session.ts`) take the name from that constant instead of the string literal. (A,B,C,D,E)

## Why

#636: the template tells operators to append placeholder values to `.env.example`, a second copy of `.env.example`'s EmDash rows; its only readers are the hint and a pin test. #639: no code derives names from a label; names come only from explicit `*_env` fields. #638: the Lens list names 3 of 9 commands that use the key, and the Portal list misses `doctor.ts`; the README pointer already says how to get each key. #637: the passkey is written in the same call as `EMDASH_TOKEN` but is missing from `.env.example`, and `validators:verify-secret-env-index` cannot see it because it is read through a private helper.

## Done-criteria

1. The secret-env index lists `EMDASH_ADMIN_PASSKEY`: `validators:verify-secret-env-index` passes with the new row, and with the row removed from a scratch copy of `.env.example` it fails naming `EMDASH_ADMIN_PASSKEY`. Proof: `bun run validators:verify-secret-env-index` on the leaf's head, and the same verifier run against the scratch copy, both shown in the leaf report. (A,B,C,D,E)
2. A missing EmDash secret or sender domain still halts preflight with its code and env var. Proof: `bun run test:cf-workers-deploy` passes on the leaf's head. (A,B,D,E)
3. Launch setup and admin-session restore still write and read the passkey under the same name. Proof: `bun run test:emdash-launch` and `bun test --isolate ./.claude/skills/dev-build-emdash/test/spine.test.ts` pass on the leaf's head. (B)
4. No live setup instruction, preflight hint or test points to the retired template, and a preflight halt points the operator to the root `.env.example`; the `.env.example` EmDash note names the `*_env` fields; neither partner key section carries a command list. Proof: `grep -rn "emdash-env.template" .claude integrations shared docs` returns nothing in the leaf report; the report shows one printed halt message carrying the new hint; the reviewing seat reads it, the hint constant and the changed `.env.example` sections. (A,B,C,D,E)
