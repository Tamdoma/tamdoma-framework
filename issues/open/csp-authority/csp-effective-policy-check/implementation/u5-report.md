# U5 report: live Worker proof + stage-8 recapture (plan D12; criteria 6-8)

Executed inline by A in the retained `csp-effective-policy-check-u5` worktree
(`b2fa63c1d`, cherry-picked to lane as `4ecc7e34b`): two delegated spawns
failed with zero tools before acting (transcripts
`2026-10-08T06-42-04-814Z_01a11a3f…`, `2026-10-08T06-42-44-365Z_01a11a40…`),
and the prior U5 worker had left `live-worker-proof.ts` written but unrun.
A verified, fixed, ran, and landed the remainder.

## Changed files and reasons

- `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts` (new,
  472 lines) — builds the fixture site via `write-policy.ts`, emits deploy
  config via real `runPrep` (dry_run), assembles a scratch package (emitted
  `wrangler.jsonc` shape + proof `main` setting CSP from `csp-policy.json` +
  `run_worker_first: ["/dyn"]`), deploys one throwaway Worker, GETs `/`,
  `/index.html`, `/dyn`, asserts each served CSP byte-equals the compiled
  policy with no review origin, deletes the Worker, reads back absence three
  ways. A fixed three bugs in the retained draft: import depth (4→5 levels),
  `FIXTURES`/`WRITE_POLICY` missing `.claude/`, absolute handoff path
  rejected by `runPrep` (repo-relative `.temp` + `chdir(ROOT)`).
- `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-8/capture.json`
  (replaced) — live capture 2026-10-08 from `tamdoma-csp-proof-20261008-497b`
  (provenance: worker name + URL, date, command, revision_hint, wrangler).
- `.claude/hooks/tests/fixtures/csp-spine/stages.json` — stage 8 provenance
  names the live run date + worker name.
- `.claude/hooks/tests/fixtures/csp-spine/recordings/README.md` — stage-8
  entry rewritten as live evidence with recapture command.

## Live run (grant G2, 2026-10-08 ~06:51 UTC)

Worker `tamdoma-csp-proof-20261008-497b`, 5 assets, URL
`https://tamdoma-csp-proof-20261008-497b.withered-silence-050f.workers.dev`.
Observed: `/` HTTP/2 200 CSP byte-equal to compiled policy;
`/index.html` 307 CSP byte-equal; `/dyn` 200 CSP byte-equal to the compiled
policy (proof `main` sets it from `csp-policy.json`) + `x-proof-marker`
present; none of the three policies contains `lens.tamdoma.ai` or
`workers.dev`. Delete returned "Successfully deleted" in the same run.
Absence: (a) `deployments list --name` → 10007 not on account; (b) re-delete
→ 10090 not on account (substitution, see below); (c) public URL → HTTP/2
404 immediately. Evidence: `implementation/live-worker-proof/` (run.log,
deploy/delete logs, three raw route captures with status lines, three
absence logs, capture.json, deployed wrangler.jsonc + worker.mjs).

## Deviation: absence read (b)

Criterion 8b's literal form (account Worker list via
`GET /accounts/{id}/workers/scripts` with the OAuth token) returns 403 code
10000 from direct fetch/curl/Node/undici clients, while the same token and
URL through wrangler itself authenticate (10007 on a missing worker).
Probed extensively (headers, UA, TLS stacks, token refresh/rotation,
endpoint variants); mechanism undetermined. Wrangler ships no account-wide
worker-list command. Substituted a second wrangler-native account-scoped
signal: re-`delete` must fail not-found (it hits the distinct `/services/`
endpoint → 10090). Recorded in the script NOTE comment. Review judges
whether this satisfies 8b's intent.

## Incidental finding (fixed in script)

An explicit `account_id` in the package `wrangler.jsonc` — byte-identical to
the authenticated account — makes workers API calls fail with 10000 plus a
bogus "does not match any of your authenticated accounts" warning; without
the field the same calls authenticate. The package omits `account_id`
(single account auto-resolves). Noted in a code comment.

## Tests run

- `bun .../live-worker-proof.ts` (offline) — exit 0, built + emitted +
  packaged.
- `bun .../live-worker-proof.ts --deploy` — exit 0, full proof + delete +
  three absence reads (first attempt failed preflight on the `account_id`
  bug above; no Worker was deployed by that attempt).
- `bun test ./.claude/hooks/tests/csp-spine.test.ts` — 18 pass, 0 fail
  (stage 8 replay + red case green on the live capture).
- `AKROGON_BASE=0b9806… bun run hooks:parity` — 23 pass; `contracts:verify`
  — ok (pre-existing backlink-portfolio warnings only).
- Fixture `site/` clean after runs (no generated files in git status).

## Known limitations

- Absence read (b) is re-delete not-found, not an account-list enumeration
  (see Deviation).
- `csp-spine.test.ts` stage-8 test name still says "hand-written capture";
  renaming it was out of scope (brief: "update nothing else"). Cosmetic only.
- Spine expect count was 144 in the U5 worktree vs 143 on the lane with
  identical 18/18 pass sets; benign conditional-assert variance, stable on
  rerun.

## Unverified criteria

None — AC1-7 green except the documented 8b substitution, which review
decides.
