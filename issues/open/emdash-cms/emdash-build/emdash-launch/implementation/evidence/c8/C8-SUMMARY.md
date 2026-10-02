# Criterion 8 live-run summary (operator-stopped pass)

Fixture: `emdash-launch-c8` (throwaway two-page site from `fixture-simple-banner`: home + north-town).
Worker: `https://emdash-launch-c8.withered-silence-050f.workers.dev` (deleted at cleanup).
Account: Tamdoma (`TAMDOMA_*`), zone `tamdoma.ai`. Repo: `Tamdoma/emdash-launch-c8` (deleted).
Dates: 2026-10-01. Deployed: `emdash 1.0.1`, `@emdash-cms/cloudflare 1.0.1`, wrangler 4.143.1, astro 7.3.3.

## Passed live

- Static prep + bringup: first build success, liveness 200 (`workers-prep.json`, `workers-bring-up.json` static section, `2026-10-01-*.log`).
- Launch preflight: env/brand/import checks, `worker.runtime: emdash` write, callback print (`preflight.json`).
- Convert: write-profile, build-seed, fill-local, crawl-compare (3 routes, 0 issues), run-gates 16/16 (script-execution needed a private `BROWSER_CORE_RUNTIME_DIR`; shared profile was locked), export digest `sha256:2c0d…` (`conversion-receipt.json` under `emdash/emdash-launch-c8/`).
- Gated launch in ONE `runLaunch` process (run 7, `LAUNCH_OK`): preflight, pin, openGate, proveGate (Worker destination, both policies, three anonymous 302s), prep, commitExactFiles (32 paths), bringUp with access headers (build success, liveness on setup page), claimSetup (headless Chromium + virtual passkey, role 50, token scopes exactly `[admin]`), import guards + `runSiteImport` (verified receipt, digest valid), closeGate, post-close proofs (400 `SETUP_COMPLETE`, 302 login). Evidence: `launch.json` (all 8 steps), gate record, `setup-claim.json`, screenshots, `workers-bring-up.json` (emdash).
- Recovery: `recoverGateClose` closed a stranded gate live (safe path: no bringup); direct close used twice for unsafe states with immediate re-gate and step:start pristine proof.
- First-boot partials: Lens absent, no site URL value, admin sign-in, 2 cron events in tail.
- Cleanup: worker, D1, KV, production trigger, org repo deleted with list proofs; custom domain never attached (verified absent). R2 bucket stuck (API 409 not-empty with 0 objects; retried twice). Stray empty `ivanjuras/emdash-launch-c8` remains (no delete scope; operator follow-up).

## Did not pass / did not run

- First-boot `ok=false` (see `first-boot.json`): missing import receipt (fix committed after run 7), check-2 drift from check-4 leftover marker, cache MISS→HIT unobserved (UPDATING/UPDATING), brand SVG `max-age=0` (L6 middleware scope, out of repair scope), check-4 temp publish, unseeded field fixtures.
- Residue cleanup deleted the home entry by mistake (marker was edited into home, not a temp entry); restore attempts failed (import refuses non-empty target; recreate ignores id). Site served 500 on `/` at cleanup.
- Acceptance runner + label check: never ran live. Go-live + domain checks: never ran. Client-acceptance live: never ran (by design needs real people; suite test green).
- Spine C9: not implemented (recordings would encode the broken site; `brief-8.md` retained for a future pass).

## Last log lines (launch run 7)

`LAUNCH_OK .../emdash-launch/emdash-launch-c8/launch.json`
`keys=version,preflight,gate,prep,bringup,claim,import,gateClose`
`import={"verification":"verified","receiptDigestValid":true,...}`
`gate closed_at=2026-10-01T13:25:09.425Z`
`ungated / => 200`

## In-branch fixes made during C8 (each fail-first, committed on the lane)

1. `cf-rest.ts` paginate at 50 (`/subscriptions` live cap) + `emdash-profile.test.ts`.
2. `launch-core.ts` repo-relative L4 handoffs + token to client `.env` + tests.
3. `launch-core.ts` bringup-started marker (mid-bringup crash is recovery-unsafe) + test.
4. `setup-claim.playwright.ts` starts on `/setup` (empty-DB `/` breaks goto) + pin test.
5. `launch-core.ts` seed slugs from `seed/seed.json` (fill deletes `.emdash` copy) + test migration.
6. `launch-core.ts` post-close proof posts `setup/admin` (live 400 `SETUP_COMPLETE`) + test.
7. `launch-core.ts` retry cold setup status before claim + test.
8. `launch-core.ts` persist `import-receipt.json` + test.
9. Dynamic playwright imports per default-browser-policy precedent (3 files).
10. Uncommented `admin_email_env`/`footer_label_env` in `deploy-accounts.example.yaml` (secret-env index drift).
