# review-A: env-example-sources

Base: `4f9efde11dbed9bbbf4b7817dc2b26ca5a1564dd`. Reviewed head: `177f9083f78795666c6df43a4043c01955a310c8` (two commits: `4b4e3a4ab0` + `177f9083f7`).

## Diff-vs-plan walk

- P1/D1: `emdash-env.template` deleted (37 lines); pin test removed from `deploy-core.test.ts`; both `toContain` hint assertions removed from `emdash-profile.test.ts`, code and `env_var` assertions kept; `EMDASH_ENV_DOC_HINT` → ` (values documented in .env.example)`. Matches exactly.
- P1 note/D4: `.env.example` note now `Names come from each account's *_env fields in deploy-accounts.yaml.` — one sentence, names the `*_env` fields. Matches.
- P2/D5/D6: `emdashAdminPasskey` in `FRAMEWORK_DEFAULT_SECRET_NAMES`; empty `EMDASH_ADMIN_PASSKEY=` row beside `EMDASH_TOKEN=` with "written by the launch setup claim" comment; `setup-claim.playwright.ts` upsert and `admin-session.ts` read/message/refresh all use the computed key; `EMDASH_TOKEN` stays literal as locked. Matches.
- P3/D7: both `Used by` lines removed; `issued via ... README` and `issued by` lines kept; three unrelated `Used by` comments untouched. Matches.
- `EMDASH_FLEET_FILE` correctly gains no row (design B); `admin-emdash-fleet/SKILL.md` untouched.
- Test deletions carry `Test-Change:` trailers citing D1/D3 — required and present on `177f9083f7`.
- No `Implementation notes` needed; none written. No model-choice criteria. No grants used; no covered operations; no count-line issues.
- Doc claims: only `.env.example` comments changed, matching the plan checklist; `secret-env-operator-setup.md` references `.env.example` generically and stays accurate — no documented behavior changed elsewhere. No AREA.md touched.

## Evidence audited

- C1: verifier green `check c1-verifier-head: 0`; scratch run red naming `EMDASH_ADMIN_PASSKEY` `check c1-scratch-missing-row: 1` (expected-red, criterion's broken case); row placement `check c1-row-placement: 0`.
- C2: `test:cf-workers-deploy` 622/0 `check c2-cf-workers-deploy: 0` (225s).
- C3: `test:emdash-launch` 146/0, `spine.test.ts` 2/0, literal-vs-constant greps `check c3-literal-grep: 0` — literals only in doc comments; constant at write/read/refresh sites.
- C4: `grep -rn "emdash-env.template" .claude integrations shared docs` empty (exit 1); printed halt shows ` (values documented in .env.example)` `check c4-halt-print: 0`; `.env.example` sections shown `check c4-env-example-sections: 0`.
- `akrogon verify` receipt: `verify leaf 177f9083f7...: green`.
- Remaining `git grep "emdash-env.template"` hits are under `issues/chart/` — historical intake/design records, outside criterion 4's stated grep scope (`.claude integrations shared docs`); not a live instruction surface.
- Remaining `"EMDASH_ADMIN_PASSKEY"` literals live in `client-acceptance.test.ts`, `first-boot.test.ts`, `launch-sequence.test.ts`, `route-cli.test.ts` — test fixtures asserting the on-disk name, which is what pins writer/reader drift. No defect.
- Abandoned-run hygiene: three cleared files present for the three killed runs (`53ed7735`, `95c5f9f1`, `e0e4c621`).

## Findings

None blocking. One observation (not a finding): the halt message now says "values documented in .env.example" without a path disambiguator; root `.env.example` is the only `.env.example` in the repo, so it is unambiguous today — stated for the record, no action.

## Verdict

ready
