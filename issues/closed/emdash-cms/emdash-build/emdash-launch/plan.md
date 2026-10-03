# Plan: emdash-launch

Slug: `emdash-launch`. Phase: `plan.synthesis`, slot A. Debate: off (direct synthesis from brief + locked design + live surfaces).
All four blocked-by leaves are merged (`emdash-deploy-profile`, `emdash-access-gate`, `emdash-conversion`, `emdash-content-fixes`); their code below is read from this worktree. No dependency requires execution ordering.

## Read-first paths

- `docs/reference-index.md`
- `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/README.md`
- `learnings/LESSONS.md`
- `.claude/skills/dev-build-emdash/SKILL.md`, `subroutines/convert.md`, `subroutines/import.md`, `scripts/spine.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts`, `libraries/emdash-profile.ts`, `libraries/contracts.ts`, `libraries/repo-provision.ts`, `scripts/deploy-core.ts` (runPrep/runBringUp/verifyDeployedSitemap/probeReviewWidget)
- `.claude/skills/dev-build-emdash/scripts/import.ts`, `scripts/content-update.ts`, `scripts/verify-content-fix-receipt.ts`
- `.claude/skills/_shared/libraries/secret-env/index.ts`
- `.claude/schemas/extension.schema.yaml`, `.claude/extensions/redirect-continuity/extension.yaml`, `.claude/extensions/journey-strategy-buildout/extension.md`
- `.claude/hooks/tests/extension-verify-gates.test.ts`, `.claude/hooks/tests/extension-selection-flow.test.ts`
- The four blueprint files and `package.json` scripts.

## Needed interfaces (as found in the worktree)

- L4: `runPrep(handoffPath)` with a prep handoff carrying `inputs.runtime: "emdash"`, `emdash_placement: {mode: "smart"}`, `emdash_alert_inbox`; `runBringUp(handoffPath, {accessHeaders?})` with a bring_up handoff; `runEmdashPreflight(client, account, projectRoot)` unchanged; `resolveEmdashAccount(registry, config)`; `commitExactFiles({project_root, files, message})`; `verifyRemoteProductionCommit({project_root, production_branch, remote, expected_commit})`; `verifyDeployedSitemap(baseUrl, canonicalHost, phase)`; `probeReviewWidget(url, "absent")`; go-live switches `EMDASH_SITE_URL` and renders `workers_dev` from `workers_dev_post_go_live`.
- L5: `workerGatePlan(workerTag, adminEmail, baseUrl)` (three args; design prose omits baseUrl, the code requires it); `openGate(client, plan, recordPath)`; `proveGate(record, credentials, deps?)`; `closeGate(client, record, recordPath)`; `accessHeaders(credentials)`; `emdashHeadersValue(credentials)`.
- L7: `runSiteImport({projectRoot, siteUrl, packagePath, token, emdashHeaders?})`; conversion receipt `written_paths`; `src/emdash/entry-ids.json`; seed slug list; crawl-compare; local fixture; `scripts/spine.ts` scaffold.
- L9: `applyContentFix(item, siteUrl)`, `publishRevision(collection, id, rev, siteUrl)`, `proveServedPage(url, expect, timeoutMs)`, `writeMenuItem`, `writeSiteSetting`, `verify-content-fix-receipt.ts`.
- Shared: `readSecret` / `resolveSecret` / `registerSecret`; `startLocalEmDash({projectPath, port, localId})`.

## Decisions

- D1: `extension.yaml` holds exactly the six design phases in order (`emdash-launch-preflight`, `emdash-convert`, `emdash-launch`, `emdash-first-boot`, `emdash-acceptance`, `emdash-go-live-ready`), each `skill: dev-build-emdash` with its `route:`, checkpoint per design, `contributions: []`, no `inputs:` on any phase (so no `runtime` input exists), `emdash-go-live-ready` last. No L11/L12 phases are listed.
- D2: Attach after `site-client-review` in `local-business-website.md`, after `analytics-apply-execute` in the other three; `advertising-landing-page.md` gains its first `extension_points` block. Prose and Phase Index in each name the extension, `go-live-checks` right after `deployment-go-live`, and `client-acceptance` after the client gets access. Website blueprints add "before `seo-audit-offer`"; advertising omits it (no such phase, see N1). The advertising splice lands before `analytics-apply-verify`.
- D3: Eight new skill routes (`launch-preflight`, `launch`, `first-boot`, `acceptance`, `go-live-ready`, `gate-close-recovery`, `go-live-checks`, `client-acceptance`), each mapping to `launch/<id>`; eight new files under `subroutines/launch/`; SKILL.md Routes and Subroutines tables extended. `convert` is reused unchanged.
- D4: One `launch-core.ts` module exporting `runLaunchPreflight`, `runLaunch(projectRoot, deps: LaunchDeps)`, `recoverGateClose`, and the pin check. `LaunchDeps` injects L4/L5/L7 functions plus `claimSetup` so the spine replays L4/L5 from recordings. Every completed step is written to `launch.json` (IDs, statuses, digests; never credentials) before the next starts.
- D5: Live-call reconciliations: pass the workers.dev URL as `workerGatePlan` baseUrl; build a prep handoff (`runtime: emdash`, placement smart, alert inbox per D6b) and a bring_up handoff for `runBringUp` with `{accessHeaders}`; call `runEmdashPreflight` unchanged; fix L5's already-open halt message to name `gate-close-recovery` as an in-branch repair with a fail-first test in `access-gate.test.ts`.
- D6: Preflight: all three registry `emdash` keys (`email_sender_domain_env`, `admin_email_env`, `footer_label_env`) are required; a missing key halts naming the key, an empty value halts naming the env var; names only, never values. Brand-file check, verified-import guard pointing to L10 (a rerun passes once `worker.runtime: emdash` is written), no pin check, no Cloudflare calls, no `EMDASH_OAUTH_GITHUB_*` reads. Writes `worker.runtime: emdash` and `review.mode: off`; prints the workers.dev OAuth callback and the verified-email requirement.
- D6b: The emdash prep handoff's required `emdash_alert_inbox` is the resolved agency admin email value (no other source exists on a first launch; see N2). Recorded in `launch.json`.
- D7: Secrets only through `secret-env`; `registerSecret` for runtime tokens. `launch.json`, gate record, evidence, stdout and stderr never hold a credential. Client `.env` gains only `EMDASH_TOKEN` and `EMDASH_ADMIN_PASSKEY`. Access credentials stay in the `runLaunch` process memory. Setup-claim browser runs trace off with screenshots; the label check runs trace on and signs out at the end.
- D8: One rule owner per verifier: `verify-first-boot.ts`, `verify-go-live.ts`, `verify-client-acceptance.ts` own their rules; subroutines and `run-acceptance.ts` call them without restating. Reuse `probeReviewWidget`, `verifyDeployedSitemap`, and L9's write/apply/publish/prove functions.
- D9: `claimSetup` runs the exact 12-call order in headless Chromium (`extraHTTPHeaders` + CDP virtual authenticator) and writes token plus passkey to the client `.env`. `openAdminSession` restores with saved count plus 1000 and re-exports after every sign-in. First-boot signed-in fetch and the label check use it. No Editor is created on the deployed site.
- D10: Spine replaces stage 2 `local-import` with the gated launch (real `claimSetup`, guards, `runSiteImport` on a second local EmDash with a new local ID; L4/L5 calls replay criterion 8 recordings with date, deployed version, capture command), deletes the ungated import, and adds stage 4 (real checks 1, 4, 5 plus admin sign-in of check 6; recorded checks 2, 3). `spine-report.json` names each stage real or recorded with its source; non-zero exit on any failure.
- D11: Evidence under `.spec/workspaces/<workspace>/deliverables/development/emdash-launch/<project>/` (`preflight`, `launch`, `setup-claim`, `first-boot`, `acceptance`, `go-live-checks`, `client-acceptance` JSON); gate record at `<dirname(project-config)>/access-gate.json`; import receipt where L7 writes it. Recordings carry date, deployed versions, capture commands and are re-recorded when an outside call changes.
- D12: `.env.example` gains `TAMDOMA_EMDASH_ADMIN_EMAIL` and `TAMDOMA_EMDASH_FOOTER_LABEL` template entries with comments (operator n3/n8 binding; currently absent).

## Acceptance criteria (brief criteria 1-10, condensed)

- C1: Extension files, Phase Contracts + Coverage, per-phase `route:`, no `runtime` input, go-live-ready last, four blueprint attach points + prose, verify-gates test passes.
- C2: Selection-flow test gains per-blueprint splice cases (insert right after attach point, before `deployment-go-live`, each phase's route resolves) plus a not-selected unchanged case.
- C3: Preflight + pin + post-OAuth checks proven (empty env halts by name, brand files, import guard with rerun pass, static project passes, no Cloudflare/OAuth reads, deploy.yaml writes, callback print, pin exact-equal rule, `runEmdashPreflight` unchanged with recorded halts).
- C4: `runLaunch` order proven (`runEmdashPreflight`, pin, `openGate`, `proveGate`, `runPrep`, `commitExactFiles`, `runBringUp`, `claimSetup`, `runSiteImport`, `closeGate`); gated proofs before any push; claim/import/close guards; secret redaction; already-open names recovery; `recoverGateClose` safe/unsafe paths; claim skip on role 50.
- C5: First-boot checks 1-6 plus settings URL, Lens absent, image headers, signed-in fetch, warm-sitemap refresh (`SITEMAP_STALE`), fixtures, cron; complete recording passes.
- C6: Go-live verifier (DoH/resolve only, no early polling, workers.dev state, sitemap/robots host, `EMDASH_SITE_URL` evidence, media headers, `GITHUB_SECOND_USER`, github OAuth linkage).
- C7: Client acceptance on a real local EmDash (Editor invite, two passkeys, 403s, page equality, revision authorship, `CREDENTIALS_BELOW_TWO` before second passkey, disable → 403) plus `openAdminSession` two-session signCount proof.
- C8: Live launch on a throwaway two-page fixture from preflight through go-live and agent `go-live-checks`, with full evidence; stops before human GitHub sign-in and client acceptance; list-proven cleanup; in-branch L4/L5/L7/L9 fixes only without locked-change, each with a fail-first test in the owning tests; final proof is evidence at the final commit.
- C9: `bun run spine:emdash` with replaced stage 2 and new stage 4; non-zero exit on failure; report names real/recorded with source.
- C10: `skills:scan`, `contracts:verify`, `hooks:typecheck`, `framework:verify` pass; `test:emdash-launch` registered.

## Ordered file checklist

1. `.claude/extensions/emdash-cms/extension.yaml` (new, C1): D1 manifest; done when the production verify test reads it with zero findings.
2. `.claude/extensions/emdash-cms/extension.md` (new, C1): Phase Contracts + Coverage table over the six phases; done when phase-contracts checks pass.
3. Four blueprints (C1): D2 attach blocks, prose, Phase Index rows; done when attach-point checks pass and prose names extension + both on-demand routes in order.
4. `dev-build-emdash/SKILL.md` (C1/C2): D3 routes + tables; done when `skills:scan` passes and every phase `route:` resolves.
5. `dev-build-emdash/subroutines/launch/*.md` ×8 (C1-C8): one file per D3 route with inputs, script calls, evidence paths; done when route targets exist and each phase doc states its single verifier call.
6. `.env.example` (D12): two template entries with comments; done when names match the registry contract keys.
7. `dev-build-emdash/scripts/launch-core.ts` preflight + pin (C3): D4/D6; done when all C3 preflight/pin behaviors hold on fixtures.
8. `dev-build-emdash/test/launch-preflight.test.ts` (new, C3): one case per C3 bullet; done when green.
9. `dev-cf-workers-deploy/scripts/libraries/access-gate.ts` message fix + `test/access-gate.test.ts` fail-first case (C4 prerequisite): halt names `gate-close-recovery`; done when the new case fails before and passes after.
10. `launch-core.ts` `runLaunch` + `recoverGateClose` (C4): D4/D5/D7 step order, guards, launch.json writes; done when sequence assertions can run against injected deps.
11. `dev-build-emdash/scripts/setup-claim.playwright.ts` + `scripts/admin-session.ts` (new, C4/C7/C8): D9; done when `claimSetup` and `openAdminSession` run against local EmDash.
12. `dev-build-emdash/test/launch-sequence.test.ts` (new, C4): recorded-response order, guards, redaction, recovery; done when green.
13. `dev-build-emdash/scripts/verify-first-boot.ts` + `run-acceptance.ts` + `acceptance-labels.playwright.ts` (new, C5/C8): D8; done when each check fails with its named finding on broken fixtures.
14. `dev-build-emdash/test/first-boot.test.ts` (new, C5): recorded + local-server cases; done when green.
15. `dev-build-emdash/scripts/verify-go-live.ts` (new, C6/C8): D8; done when each C6 bullet has a failing case.
16. `dev-build-emdash/test/go-live-checks.test.ts` (new, C6): done when green.
17. `dev-build-emdash/scripts/verify-client-acceptance.ts` (new, C7): invite sender + verifier; done when C7 states verify.
18. `dev-build-emdash/test/client-acceptance.test.ts` (new, C7): real local EmDash, no mocked auth; done when green.
19. `.claude/hooks/tests/extension-selection-flow.test.ts` (C2): four splice cases + unchanged case; done when green.
20. Criterion 8 live run + evidence (C8): D11; done when evidence files exist at the final commit with date, versions, capture commands and list-proven cleanup.
21. `dev-build-emdash/scripts/spine.ts` + `test/spine.test.ts` (C9): D10 stage replacement, deletion, addition; test expects four stages; done when `bun run spine:emdash` passes and the report names real/recorded.
22. `package.json` `test:emdash-launch` (C10): runs the five new test files; done when the script passes from a clean checkout.
23. Full scans (C10): `skills:scan`, `contracts:verify`, `hooks:typecheck`, `framework:verify`; done when all pass.

## Docs affected

- Agent: `.claude/extensions/emdash-cms/extension.md` — new Phase Contracts + Coverage for the six launch phases.
- Agent: `.claude/skills/dev-build-emdash/SKILL.md` — eight new routes plus Subroutines table rows.
- Agent: `.claude/skills/dev-build-emdash/subroutines/launch/launch-preflight.md` — new preflight route doc.
- Agent: `.claude/skills/dev-build-emdash/subroutines/launch/launch.md` — new gated-launch route doc.
- Agent: `.claude/skills/dev-build-emdash/subroutines/launch/gate-close-recovery.md` — new recovery route doc.
- Agent: `.claude/skills/dev-build-emdash/subroutines/launch/first-boot.md` — new first-boot route doc.
- Agent: `.claude/skills/dev-build-emdash/subroutines/launch/acceptance.md` — new acceptance route doc.
- Agent: `.claude/skills/dev-build-emdash/subroutines/launch/go-live-ready.md` — new go-live-ready route doc.
- Agent: `.claude/skills/dev-build-emdash/subroutines/launch/go-live-checks.md` — new on-demand route doc.
- Agent: `.claude/skills/dev-build-emdash/subroutines/launch/client-acceptance.md` — new on-demand route doc.
- Human: `.claude/workspaces/website/blueprints/local-business-website.md` — attach block after `site-client-review`, prose, Phase Index.
- Human: `.claude/workspaces/website/blueprints/ecommerce-website.md` — attach block after `analytics-apply-execute`, prose, Phase Index.
- Human: `.claude/workspaces/website/blueprints/national-brand-website.md` — attach block after `analytics-apply-execute`, prose, Phase Index.
- Human: `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — first `extension_points` block, prose, Phase Index.
- Human: `.env.example` — two EmDash template entries with comments.

## Verification map

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| C1 | `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` | bad manifest, attach point, contract, or route | seconds | any extension, blueprint, or skill-route edit |
| C2 | `bun test ./.claude/hooks/tests/extension-selection-flow.test.ts` | wrong splice position or unresolvable route | seconds | same as C1 |
| C3 | `bun test ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` | preflight/pin/post-OAuth gap | minutes | launch-core, registry contract, or deploy.yaml-shape edits |
| C4 | `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` | launch order, guard, leak, or recovery gap | minutes | launch-core, gate, import, or claim edits |
| C5 | `bun test ./.claude/skills/dev-build-emdash/test/first-boot.test.ts` | first-boot rule gap | minutes | verifier or L9/L7 proof-path edits |
| C6 | `bun test ./.claude/skills/dev-build-emdash/test/go-live-checks.test.ts` | go-live verifier gap | minutes | verifier edits |
| C7 | `bun test ./.claude/skills/dev-build-emdash/test/client-acceptance.test.ts` | invite, RBAC, passkey, or session gap | minutes | verifier, session, or local-fixture edits |
| C8 | live run + evidence inspection at final commit | any gap only a real gate/setup/import/domain run shows | hours | any launch-path code change after evidence capture |
| C9 | `bun run spine:emdash` | spine stage or replay gap | minutes | spine, launch-core, or verifier edits |
| C10 | `bun run skills:scan --json`, `bun run contracts:verify`, `bun run hooks:typecheck`, `bun run framework:verify` | shape, contract, type, or suite drift | minutes | any skill, blueprint, contract, or type edit |

## Restart boundaries (criterion 8 live run)

- B1 preflight: rerunnable until the OAuth checkpoint passes; the operator then creates the per-site GitHub OAuth app.
- B2 post-OAuth + pin checks: rerunnable before the gate opens.
- B3 gate open: guarded by the open record; a crash resumes via `gate-close-recovery`; `LAUNCH_RECOVERY_UNSAFE` stops for an operator decision.
- B4 bring-up push: resumed by matching the remote commit to the pushed commit, never by timing.
- B5 setup claim: skipped when `launch.json` records a claim and `/auth/me` with `EMDASH_TOKEN` returns role 50.
- B6 import: guarded by the verified receipt; rerun only while unverified.
- B7 gate close: rerunnable until `SETUP_COMPLETE` plus the login redirect prove.
- B8 first-boot, acceptance, go-live checks: pure verifiers, rerunnable any time.
- B9 cleanup: each delete proven by list read-back; rerun until every list is empty (Worker, domain, D1, R2, KV, repo, Builds trigger).

## Open limitations

- L1: Criterion 8 proves one two-page fixture, not 100-page timing. A first production conversion over 10 minutes becomes a seed issue per the locked verification decision.
- L2: The domain GitHub sign-in and the client invite need real people, so C8 stops before them; C6/C7 verifiers are the only proof for those steps.
- L3: The pin check accepts any exact equal pair (L13 compat), so baseline drift is not caught here.

## Review notes

- N1: Brief C1 asks every blueprint to place `go-live-checks` "before `seo-audit-offer`", but `advertising-landing-page.md` ends at `deployment-go-live` (35 phases, no `seo-audit-offer`). D2 omits that phrase for advertising only.
- N2: Brief and design name no source for the emdash prep handoff's required `emdash_alert_inbox` on a first launch. D6b uses the resolved agency admin email value.

## Implementation notes (2026-10-01)

- D6 refinement: if deploy.yaml has no `review` block, preflight leaves it absent (nothing to turn off); the `review.mode: off` write applies when the block exists. Reason: `wrapper_path` is required by the contract, so a block cannot be synthesized.
- Execution order: spine (checklist 21) lands after the criterion 8 live run, because its L4/L5 replays and checks 2/3 recordings come from that run.

## Repair notes (check.fix round 1, 2026-10-01)

Findings map (A-F1..F7, B-F1..F10; Nits get no work):

- RB1: A-F1 + B-F3 (missing CLIs: launch-core 3 modes, verify-go-live, verify-client-acceptance; functional CLI coverage) + B-F8 docs part (`--client-env` into first-boot/acceptance/go-live-checks/client-acceptance docs).
- RB5: B-F7 (labels from actual converted schema/project, language-aware; pure expectation function + unit test).
- RB6: B-F10 (go-live-checks: crawl + cache + L9 purge proof on domain with pinned resolution; project input).
- RB234: B-F8 code part (first-boot CLI requires `--client-env`) + A-F2/B-F4 (check-4 revision handling + required revert + restored proof) + A-F3/B-F5 (check-5 real seeded round-trip) + A-F4 (check-3 cold-cache step) + A-F5/B-F6 (image probe on real media URL) + B-F9 (warm-sitemap membership tests + code).
- Live rerun (A, after code repairs): A-F6/B-F1 (fresh fixture, full flow, complete cleanup). Exactly one full attempt; new failures are recorded, not chased.
- U8 (existing `implementation/brief-8.md`, after live rerun): A-F7/B-F2 (spine). Recording paths confirmed from the live run before spawn.

No criterion weakened; no locked decision changed. L6 untouched (B-F6 explicitly in-leaf).

## Credentials (checked 2026-10-01, framework `.env`, names only)

Present: `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_EMAIL_SENDER_DOMAIN`, `TAMDOMA_EMDASH_ADMIN_EMAIL`, `TAMDOMA_EMDASH_FOOTER_LABEL`, `TAMDOMA_GITHUB_REPO_TOKEN`. No plan blocker.
Per-site `EMDASH_OAUTH_GITHUB_CLIENT_ID` / `EMDASH_OAUTH_GITHUB_CLIENT_SECRET` are created by the operator at the preflight checkpoint (GitHub has no API); `EMDASH_TOKEN` and `EMDASH_ADMIN_PASSKEY` are created by the run itself. Human-only prerequisites (Workers/ Images Paid, sender domain onboarded, Zero Trust opened once, fixture OAuth app + hostname) stay operator-owned and are recorded before implement runs C8.

## Implementation notes — 2026-10-02 direct repair

The operator instructed B to perform the recorded fixes directly instead of handing them back. This authorizes the necessary cache-owner middleware repair and canonical browser daemon repair alongside the leaf verifier changes. Public 200-page caching, the hidden-draft/publication contract, human GitHub sign-in boundary and full cleanup criteria remain unchanged. Three independent worker units own cache/verifier probes (brief-9), domain proof sequencing (brief-10), and daemon startup (brief-11). B owns final checks, a fresh image-bearing two-page live fixture, provider cleanup and final reporting. No lifecycle failed transition was submitted before this instruction.

### Direct repair follow-up — domain TLS pinning

The fresh domain verifier exposed L7 crawl rewriting HTTPS URLs to the pinned IP, causing `ERR_TLS_CERT_ALTNAME_INVALID` on the real Cloudflare domain. D8/D11 require verified TLS with the original hostname. B repairs this directly by reusing the existing curl-backed pinned fetch from the domain verifier, adds a CLI regression at the external curl boundary, and reruns the changed stages and consumers. No TLS verification or criterion is weakened. The deployed Worker code is unchanged. Partial cleanup stopped after Builds wiring/domain deletion, and the same Worker domain is restored for proof before final cleanup.
