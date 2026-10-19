# Review A — url-serving

Base `5319be6502399d03d1aa668cfd3b963a0cb1afb2`. Reviewed head `e999f4437` (3 commits: red-first tests `deff3f6b9`, product `12bb47e4c`, test-side `e999f4437`).

## Verification evidence

- Diff inspected fully: `git diff 5319be650...HEAD` (20 files, +830/-17).
- Planned tests re-spot-checked on the reviewed head after the schema file's rewrite (the final `akrogon verify` runs `framework:verify:cheap`, which does not include `test:cf-pages-deploy`; the last full-suite run predated the minimal-diff schema rewrite): `akrogon run-check --name review-deploy-files -- bun test shutdown-core.test.ts redeploy-reconcile.test.ts url-smoke.test.ts` → `check review-deploy-files: 0` (`implementation/check-review-deploy-files-1792311758495-2733232.log`), 32/32 pass. `deploy-core.test.ts` 52/52 on the same schema content (`check-schema-recheck-1792311434163-2471685.log`); `akrogon verify` green on `e999f4437` (`check-cheap-1792311603081-2562787.log`).
- Renderer attribute order verified against `render-page.ts:490-498`: `name="robots"`, `rel="canonical"`, `property="og:url"` all precede the content/href attribute, matching the smoke's regexes.
- Fixture coverage verified: `service-hours/thank-you` is emitted only via the form `action` (absent from `sitemap.xml`), so deleting form/anchor extraction turns the criterion-3 test red; `404.html` is `noindex` and its links exercise the non-indexable channel.
- `cloudflareTransport().fetch` delegates to `globalThis.fetch` — no auth headers leave the smoke host boundary.
- No AREA.md files touched. `skills:scan` reports the new `url-smoke.md` catalog entry compliant.

## Fixes

**F1 — `--skip-liveness-check` is defeated on its own use case: the smoke runs before the `LIVENESS_SKIPPED` halt.** In `runSingleSiteDeploy`'s non-network tail (`deploy-core.ts:568-575`) the order is now `checkLiveness` → `checkUrlSmoke` → `makeDeployLog` → `halt("LIVENESS_SKIPPED")`. `checkLiveness` honors the flag without touching the network; `checkUrlSmoke` does not (plan D5: "skipLiveness does not skip the smoke"). Realistic source: the documented operator flow — `kit/quickref.md` states `--skip-liveness-check` "halts with `LIVENESS_SKIPPED`, preserves `09-deploy/`, and leaves the site in `deploying` so the next non-skip invocation can finish" — invoked when the custom domain is not yet serving, which is the flag's raison d'être. Consequence today: every emitted-URL fetch fails (DNS/connection, up to `liveness_check_timeout_seconds` × set size), the run halts `URL_SMOKE_FAILED` instead of `LIVENESS_SKIPPED`, and on the per-site path `recordDeployFailure` resets `deploying → domain_ready` while `renameTerminalDeployDir` retires `09-deploy/` — the staged upload the flag exists to preserve is destroyed and the next run redeploys from scratch. (Network-mode runs keep `deploy_pending.json`, so the damage is per-site; the halt code still masks the operator's explicit request.) Criterion/gap hit: the flag's documented contract and brief criterion 5's liveness-then-smoke ordering; a skipped smoke produces `{skipped: true}`, which `recorded` correctly refuses to reuse, so honoring the flag does not weaken the gate. The repair is ordering, not deletion: halt `LIVENESS_SKIPPED` before running the smoke (or pass the flag through), keeping the `skipped: true` receipt so a later non-skip run still verifies serving truth.

## Nits

**N1 — `run-network.ts`'s `already_deployed` skip still never consults the deploy log or runs the smoke.** A site skips entirely on an `output_hash` match and reports `already_deployed` with no serving-truth verification. Pre-existing mechanism (unchanged by this diff) and criterion 5 speaks only of receipt reuse, so it does not block. Promotion evidence: a live incident where a site marked `already_deployed` serves broken URLs, or a criterion update making smoke a live-state property rather than a deploy-path gate. Plan already flagged it as a known limitation.

**N2 — `kit/quickref.md` lists `url_smoke_concurrency` under "Required config" though it is optional (default 8).** Cosmetic; the list already mixes optional knobs. Promotion evidence: an agent authoring configs treats the line literally and demands the key.

## Verdict

`fix` — one Fix (F1). F1 is a behavior regression this diff introduced on a documented operator path; the rest of the diff matches the plan's decisions and the brief's criteria, and every planned proof reruns green on the reviewed head.
