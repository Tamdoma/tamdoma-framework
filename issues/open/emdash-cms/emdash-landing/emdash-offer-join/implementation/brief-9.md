# Brief 9: U7 real-hub rerun at the rebased head (criteria 10 and 12)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-offer-join-u7` (detached at `eac327d6d`, deps installed, `.env` symlinked to the framework env file).

## 1. Goal

Run the leaf's full U7 real-hub proof once, end to end, at `eac327d6d`, and keep the evidence. The two defects that stopped the earlier run are fixed upstream: `launch-core` now commits `removed_paths` (a25ea8fc3), and join bring-up accepts `join_stage: "draft"` expecting 404 on the joining offer's routes (8b5a4decc). This run proves the real parts of leaf done-criteria 10 (real add-offer with publish, preview compare, served checks) and 12 (end-offer `gone` with ended checks on the real hub).

## 2. Acceptance criteria

- AC1 The hub is provisioned and launched on the real Cloudflare account and hub hostname from the unmodified project fixture (`about.astro` kept). First boot passes; no `FIRST_BOOT_COLLECTION_DRIFT`.
- AC2 add-offer `check`, `schema`, `routes` pass against the live hub for `autumn-promo`, with `--deploy-evidence-dir` pointing at the join prep's log dir.
- AC3 The join bring-up handoff carries `join_stage: "draft"`. Bring-up passes; `workers-bring-up.json` records `join_stage` and shows `/autumn-promo`, `/autumn-promo/v/early`, `/autumn-promo/v/late` at 404 while `/spring-sale`, `/spring-sale/v/alt` and the setup route return 200.
- AC4 add-offer `publish` writes `preview-compare.json`, `publish.json`, `served-checks.json`; the served checks pass on the domain for the offer and every running offer including `/spring-sale/v/alt`. Record the route time-to-show after publish (design R3).
- AC5 `end-offer --target gone --confirm-ads-stopped` writes `end-offer-receipt.json` and `ended-checks.json`; all checks pass; `/spring-sale` and `/spring-sale/v/alt` match the baseline capture.
- AC6 Cleanup deletes every created resource; inventory listing plus per-resource read-backs prove it matches the pre-run baseline; no leftovers.
- AC7 All evidence sits under the leaf folder `implementation/hub-run/run3/` in the registered checkout; a secret scan of run3 finds 0 hits.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf report's "U7 live run (2026-10-02), stopped by D14" section: `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-landing/emdash-offer-join/implementation/report.md`
- Prior run scripts and logs (reusable, paths hardcoded to the old worktree): `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-landing/emdash-offer-join/implementation/hub-run/scripts/` and the `*.log` files beside it.
- `scratch-fixture.diff` in the same folder, only to confirm what NOT to do this run.
- `test/helpers/offer-hub.ts` for the project recipe (fixture + test/landing overlay + add-offer fixture overlay).

## 4. Change list

No production code changes. Allowed writes: scratch scripts, handoff JSONs, logs and JSON evidence under `implementation/hub-run/run3/` in the REGISTERED checkout (absolute path `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-landing/emdash-offer-join/implementation/hub-run/run3/`), plus the scratch project and `.temp/` dirs inside the worker worktree. The old scripts reference `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-offer-join-u7/` for imports and `/var/tmp/akrogon-1000/.../u7` for scratch; copy and adapt them into run3/scripts so imports resolve in this worktree.

## 5. Do-not, reasons and exceptions

- Never open, print, append or write `.env` or `.env.*`: it holds live credentials. Consume values only inside run processes via `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env <script>`; print names or redacted placeholders only.
- Do not apply `scratch-fixture.diff` or delete `about.astro`: its fix is on this head and AC1 must prove it.
- Do not modify any file under `issues/` inside the worktree, and do not commit: the worktree must stay clean. Evidence goes to the registered checkout path above.
- Do not patch leaf or deploy code if something fails: stop, keep logs, report the failure with its halt code and step. Exception: none.
- Do not widen cleanup: delete only resources this run created (prefix `emdash-offer-join-u7`). If leftover u7 resources exist at start, delete them first and record it.
- Do not reuse or force-push an existing GitHub repo that is not this run's: `Tamdoma/emdash-offer-join-u7` should not exist; if it does, delete it via API first and record it.

Reasons: credential safety is a hard boundary; the fixture workaround would invalidate AC1's launch-fix proof; branch cleanliness is required for phase handoff; scope creep on cleanup could hit unrelated resources. The only exception is pre-run deletion of leftover u7-named resources, which restores the baseline.

## 6. Ordered steps

Advisory size: one run, many steps; about 3-4 hours of wall time. Run inside the worker worktree. Use a step wrapper like the old `scripts/step.sh` so every log records command, start, exit code and wall seconds. Keep every raw log and JSON under run3/ (use subdirs mirroring the old layout where useful). Run long builds/polls against their real output; never invent results.

1. Inventory baseline: `inv.ts` style listing of Workers, domains, D1, KV, R2, DNS, Access apps, GitHub repos, build tokens -> `cleanup-baseline.json`. Delete any u7 leftovers first if present.
2. Build the project: copy `.claude/skills/dev-build-emdash/test/fixture` to `.temp/proj`, overlay `test/landing/src/offers` + `public/offers` + `composition-maps/custom/spring-sale.json` into `inputs/`, `bun install`, `git init` + commit, set `origin` to the new private repo (provision it via `provisionRepository` like `provision-repo.ts`), and write the project `deploy.yaml`/`analytics-config.yaml`/registry from `mkdeploy.ts`/`mkspec.ts` patterns (account `tamdoma-primary`, zone from `TAMDOMA_EMDASH_HUB_HOSTNAME`'s zone).
3. Static baseline: `run-prep.ts` + `run-bring-up.ts` static handoffs (workers.dev URL), `bun run build` with `SITE=<workers.dev>` if needed for sitemap, then fix any build env var like BUN_VERSION on the trigger if a build halts (prior run needed `BUN_VERSION=1.4.2`).
4. Convert first offer spring-sale: `write-profile.ts`, `build-seed.ts`, `fill-local.ts`, `crawl-compare.ts` (against a `SITE=<workers.dev>` static build), `run-gates.ts`, `export.ts` — the old `convert-*` logs have exact invocations.
5. `launch-core.ts --preflight` then `--launch` (with the setup-page liveness route tweak if the old log used one), then `verify-first-boot.ts`. Start the cron tail (`cron-tail.ts`) in background before first-boot and keep its log.
6. Baseline go-live on the domain via `run-go-live.ts` with `confirm_cutover`, then a hub `captureSite` baseline (`cap.ts`) covering `/`, `/spring-sale`, `/spring-sale/v/alt`, `/about`, `/disclaimer`, `/privacy`, setup page.
7. Second offer prep: overlay the add-offer fixture (`src`, `public`, `composition-maps/custom/autumn-promo.json`) into the project, build the `.spec` tree (workspace `emdash-offer-join-u7`, `offers.yaml` with spring-sale `/spring-sale`,`/spring-sale/v/alt` and autumn-promo `/autumn-promo`,`/autumn-promo/v/early`,`/autumn-promo/v/late` + `sitemap_urls`, deploy-accounts copy at `spec/shared/infrastructure/deploy-accounts.yaml`), commit and push.
8. add-offer `check` (`--deploy-evidence-dir` = the join prep's log dir), `schema` (with `--composition-maps`), `routes`, all with the project client env and `EMDASH_TOKEN` for the live site; keep `add-offer-check.json`, receipt, logs. Get the token the way `fill-local`/prior steps did (dev-bypass or env) without printing it.
9. Join prep handoff (offer_slug `autumn-promo`) -> `run-prep.ts`, production push (`push.ts`), then the join bring-up handoff WITH `inputs.join_stage: "draft"` -> `run-bring-up.ts`. Keep `hub-check.json`, `workers-prep.json`, `workers-bring-up.json`, and the handoff JSONs. AC3.
10. Approved static dist: rebuild the `mkapproved.sh` recipe (baseline commit + autumn-promo static pages) with `SITE=https://<hub hostname>` in run3 scratch.
11. add-offer `publish` with `--approved-dist`: keep `preview-compare.json`, `publish.json`, `served-checks.json`, the served captures, and note the minutes between publish and the first 200 on `/autumn-promo` (R3). AC4.
12. `end-offer` on `autumn-promo` with `--target gone --confirm-ads-stopped`: keep `end-offer-receipt.json`, `ended-checks.json`; verify `/autumn-promo` answers 410, `/spring-sale` + `/spring-sale/v/alt` match the step-6 baseline. AC5.
13. Cleanup like `cleanup.ts`/`verify-clean.ts`: delete Builds triggers, repo connection, custom domain, DNS rows, Worker, D1, KV, R2 objects then bucket, GitHub repo; inventory after; per-resource read-backs expect 404/missing. Keep `cleanup-deletes.log`, `cleanup-verify.log`, `inventory-after-cleanup.json`. AC6.
14. Secret scan of run3/ (grep for token-shaped values and the known env var values' prefixes) -> record 0 hits. Kill the cron tail; stop any local processes.
15. Write `run3/RUN3.md`: step table with exit codes and wall times, AC1-AC7 verdicts, observed anomalies, and the joined-vs-dry evidence paths.

## 7. Commands

No changed-test command applies: this unit produces live evidence and changes no code. If a step needs a build or test, use the exact commands the step names. `AKROGON_BASE` is `23fe386316be7f45e4d79e3eb171c936653a109c` (unused here).

## 8. Done-when, evidence and report

Done when AC1-AC7 are met with artifacts under `implementation/hub-run/run3/` in the registered checkout, the worktree is clean (untracked scratch under `.temp/` only), the account and org are back to baseline by listing, and every u7 resource is gone. Evidence per AC is the named file(s) plus the step logs.

Report back with:

Changed files and reasons: <evidence files created and why; note no code changed>
Tests run: <each step command, exit code, wall time>
Known limitations: <anomalies, skipped sub-steps, or none>
Unverified criteria: <any AC not proven and why, or none>
