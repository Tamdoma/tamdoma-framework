# Brief 10 (U7): real hub run, cleanup, final proof

## 1. Goal
Plan U7, done-criteria 10 and 12 (real parts), review-A F2 and review-B F1. Provision a real EmDash agency hub on the Tamdoma Cloudflare account and GitHub org, add a second offer with `emdash-add-offer` phases 1 to 6, end it with `end-offer` target `gone`, keep the evidence, delete every resource and prove the deletes by listing. Unit U7, no other unit runs at the same time. The operator authorized this one live run.

## 2. Numbered acceptance criteria
1. Hub provisioned from a two-offer-capable landing fixture (the first offer `spring-sale` with its `/spring-sale/v/alt` variant, from `.claude/skills/dev-build-emdash/test/landing`). Hostname: the value of env var `TAMDOMA_EMDASH_HUB_HOSTNAME` (use it as the production domain, read it in a script run with `bun --env-file=...`). Steps: static baseline bring-up, `launch-preflight`, convert, `launch`, `first-boot`, baseline go-live to the domain. Take `captureSite` of the hub. Follow the proven recipe in `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-launch/implementation/evidence/r16-live/` (`command-results.json`, `fixture.json`, `launch-command4.log`, `static-baseline-bringup5.log`, `workers-go-live.json`) and its report section "Repair round 4 (live C8)".
2. Second offer `autumn-promo` joined through the real extension flow: join prep (`deployment-prep` join mode, writes `hub-check.json` and `workers-prep.json` to its log dir), `add-offer.ts check` with `--deploy-evidence-dir` set to that dir, `schema`, `routes`, the real join deploy (`dev-cf-workers-deploy` join mode with the real production push and Builds gate), then `publish`. Keep `add-offer-check.json`, `add-offer-receipt.json`, the manifest read, `preview-compare.json`, `publish.json`, `served-checks.json` and the served captures. Measure and record how long the new collection's route took to show after publish (plan R3).
3. `end-offer.ts` on `autumn-promo` with target `gone` and `--confirm-ads-stopped`. Keep `end-offer-receipt.json`, `end-offer-captures-before.json` and `ended-checks.json`. Prove the first offer and the hub's other routes (including `/spring-sale/v/alt`) are unchanged.
4. Cleanup: delete the Worker, custom domain and its DNS record, D1, every R2 bucket (delete objects first, a bucket with objects returns 409), KV namespace, Builds trigger and repo connection, and the GitHub repo in the Tamdoma org. Prove each delete by listing. Keep the listings. Run the cleanup even when an earlier step fails.
5. A defect found by the run in an `emdash-offer-join`-owned path (`dev-build-emdash/scripts/add-offer.ts`, `end-offer.ts`, `scripts/lib/*offer*`, `emdash-api.ts`, the add-offer and end-offer docs, their tests and helpers) is repaired in your worktree with a fail-first test, committed, and the whole flow rerun at the final commit. A defect outside those paths (`dev-cf-workers-deploy`, `emdash-launch` code) is not repaired: stop, clean up, and return it as a mismatch with the failing output.
6. Evidence goes in `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-landing/emdash-offer-join/implementation/hub-run/` (registered checkout, never the worktree and never a file under `issues/` on the branch). Each log carries the command (env names only), exit code and wall seconds.

## 3. Read-first list
- `plan.md` (U7, R2, R3, D14, I8, I11) in the leaf folder `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-landing/emdash-offer-join/` and `implementation/report.md`.
- The r16-live evidence and report named in criterion 1. `.claude/skills/dev-build-emdash/subroutines/{launch,add-offer,end-offer}/*.md`, `SKILL.md`, `scripts/launch-core.ts`, `scripts/add-offer.ts`, `scripts/end-offer.ts`.
- `.claude/skills/dev-cf-workers-deploy/` (`SKILL.md`, `scripts/deploy-core.ts` join mode and `pushProductionBranch`, `data/deploy-accounts.example.yaml`), registry `/home/ivan/Work/infra/tamdoma/framework/.spec/shared/infrastructure/deploy-accounts.yaml` (account `tamdoma-primary`, readable, holds env var names only).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces
- Scratch projects, handoffs and ad hoc driver scripts live under `$TMPDIR` and are deleted when done. Anything needed later is copied into `hub-run/`.
- Code changes only under criterion 5's paths, in your worktree.
- Owned shared resource: the Tamdoma Cloudflare account, GitHub org and the hub hostname. Name every created resource with the prefix `emdash-offer-join-u7` so a listing finds it.

## 5. Do-not, reasons and exceptions
- Never open, print, append to or write `.env` or `.env.*` with any tool, not even to test for it. Run every script that needs values as `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env <script>`. Check presence by name only. Never print a token or secret value into any log or evidence. The hub hostname is public and may appear in evidence. Exception: none.
- Do not add fallbacks, retries around real failures, or success-shaped error handling.
- Do not change a locked decision. Do not edit `dev-cf-workers-deploy` or `emdash-launch` code. Return a mismatch instead.
- A step that needs a human (GitHub OAuth sign-in on the domain, client invite) is not performed. Record it as unverified and continue with what does not need it.
- A required value that is absent and unobtainable: stop, clean up, return it as a human-only blocker with the exact `add <VAR> to .env` action.
- Do not add a co-author or attribution line to commit messages.
- Do not leave resources behind. If you cannot delete one, list it with the exact operator action.

## 6. Ordered steps
1. Presence check by name of `TAMDOMA_EMDASH_HUB_HOSTNAME`, `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_GITHUB_REPO_TOKEN`, `EMDASH_OAUTH_GITHUB_CLIENT_ID`, `EMDASH_OAUTH_GITHUB_CLIENT_SECRET` with `bun --env-file=... -e`.
2. `bun install --frozen-lockfile` in your worktree. Record the resource listing before you start (cleanup baseline).
3. Criterion 1, then 2, then 3, writing evidence as you go.
4. Cleanup (criterion 4), with listing proof.
5. Repairs and the final rerun if criterion 5 applies.
6. Run the commands below.

## 7. Commands
After any code repair: `bun test ./.claude/skills/dev-build-emdash/test/add-offer.test.ts ./.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts ./.claude/skills/dev-build-emdash/test/end-offer.test.ts`, `bun run hooks:typecheck`, `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bun run hooks:parity && bun run contracts:verify`. Use `$TMPDIR` for logs. Live steps take minutes to hours: wait on exit status, never sleep a fixed interval and read the log.

## 8. Done-when, evidence and report
Criteria 1 to 4 proven by the files in `hub-run/` (receipts, captures, listings), plus criterion 5 if a repair landed. Commit only code repairs and return the commit ID (or "no code changes").
Changed files and reasons: <paths and why>
Tests run: <commands, results and wall times, including every live step>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Resources left behind: <list with operator action, or none>
