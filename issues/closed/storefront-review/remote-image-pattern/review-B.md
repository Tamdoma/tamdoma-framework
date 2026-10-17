# Review B: remote-image-pattern

Date: 2026-10-16. Initial blind review, slot B.
Base: `38985e4ad26ea9d38d1ce58960d946a208e66f69`.
Reviewed head: `3597d40f4498fdbc4aae594b2653340a08be2de1`.
Verdict: **fix**.

## Fixes

### F1: The request recorder cannot prove criterion 5

Location: `.claude/skills/dev-build-astro/test/remote-image/run.js:48-92`.

The recording HTTP server runs on the same Node event loop that `spawnSync('bunx', ['astro', 'build'])` blocks. Its request and CONNECT callbacks cannot execute during the build. Immediately after the child finishes, the runner closes the server before checking its log. A queued connection can therefore disappear without entering `proxyLog`.

Criterion 5 explicitly requires instrumentation proving no image-host request was attempted. The current green assertion does not establish that outcome. This also leaves a future build-time download regression without a reliable test. This is a criterion-based finding, not a claim that the current literal `<img>` branch downloads images.

Control evidence uses the runner's actual server / synchronous-child / server-close ordering. A child connects to the listening proxy, sends a CONNECT request for `cdn.shopify.com:443`, and exits successfully. The unchanged zero-entry assertion passes:

```text
{"childExit":0,"requestSent":"CONNECT cdn.shopify.com:443","recordedBeforeClose":[]}
existing assertion result: true
{"recorded":[],"reachedAssertion":true}
```

`check review-b-proxy-control-executed: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/storefront-review/remote-image-pattern/implementation/check-review-b-proxy-control-executed-1792167923925-3504211.log`

Repair the recorder so it serves requests while the build is running. Demonstrate a deliberate image-host request through the actual build runtime makes this proof fail, then rerun the ordinary build proof green. Verify that the actual Astro runtime routes its requests through the recorder, rather than relying only on Bun fetch's proxy behavior. The existing runner and fixture are present, so this is repairable proof machinery rather than absent machinery.

## Verification and scope

- Read the brief, locked design, plan, implementation report, reference index, skill area entry point, affected component documentation, performance checklist, fixture-install implementation and image-coverage contracts. Debate is off, so no positions-B or rebuttal-B artifacts exist. No peer review was read.
- The diff implements the planned host/path recognition, query replacement, explicit remote dimensions, placement props, local width candidates, checklist example and package registration. EmDash, domain authorization and image-coverage scope are untouched. No AREA.md or lesson files changed.
- Read back the recorded red build, current full build, live request and cheap-check logs with `akrogon log`. The red build demonstrates absent Shopify/local candidates before implementation. Current built-HTML assertions pass for criteria 1, 2, 4 and 6. The live request records HTTP 200, image/jpeg, 400x400 for the emitted 400w candidate. Criterion 5 remains unproven for F1.
- Existing evidence is current to the reviewed head. The implementation's `node .../run.js` and `env REMOTE_IMAGE_LIVE=1 node .../run.js` commands are the exact bodies of the package scripts named by the plan. No planned test or runner was removed, filtered or disabled. Required cheap checks passed through `akrogon verify`; merge checks remain with merge. No full-check rerun was needed for this read-only review.
- Documentation describes the new behavior in the component, kit README and performance checklist. The unchanged image-coverage contract reads literal img src, which both branches still emit.

Kept evidence, read back through `akrogon log`:

```text
check remote-image-red: 1 implementation/check-remote-image-red-1792167701135-3484350.log
check remote-image-full: 0 implementation/check-remote-image-full-1792167794113-3490254.log
check remote-image-live: 0 implementation/check-remote-image-live-1792167798319-3490570.log
check cheap: 0 implementation/check-cheap-1792167832840-3491363.log
```

Review inspection traces: `check-review-b-inspect-1792167870567-3500951.log`, `check-review-b-diff-1792167875803-3501561.log`, `check-review-b-contracts-1792167891521-3502355.log`, and `check-review-b-readers-1792167938475-3504927.log`, all under `implementation/`, each exit 0. The first two proxy-control logs contain no executed probe output because run-check did not forward stdin; they are not evidence. The executed control cited in F1 passes its script directly as an argument.

Shopify documentation checked: https://shopify.dev/docs/storefronts/themes/best-practices/performance/platform and https://shopify.dev/docs/storefronts/themes/best-practices/performance/use-responsive-images. These support the documented store-domain CDN form and responsive-image context; F1 depends on the local executed control.

## Test-Change trailers

None in `38985e4ad26ea9d38d1ce58960d946a208e66f69..3597d40f4498fdbc4aae594b2653340a08be2de1`. All changed paths matched by akrogon's `src/test-files.ts` are newly added test/fixture files, so no existing test expectation requires a source trailer. The package edit only adds commands and registration.

## Nits and operator actions

None. No code edits or commits during review.

## 2026-10-16 check.repair

Repaired F1. Repair starts at `3597d40f4498fdbc4aae594b2653340a08be2de1` and ends at `3ed8a6cf9a10f3474491c81ecf6d930d7a009f78`, with base unchanged at `38985e4ad26ea9d38d1ce58960d946a208e66f69`.

- Reproduction commit `e1726c2bc17afbf4a4aa0b98ae7ce0ac6e189a89` adds one regression test and registers it before the existing ordinary proof. Through the existing fixture-install override, it injects an awaited Shopify image fetch into the real Astro page build. The fixture catches only expected fetch/timeout errors so the build can finish, and writes a completion marker. The test requires the no-request proof to exit 1. Before repair the marker exists but the runner incorrectly exits 0, so the regression test fails with `0 !== 1`.
- Fix commit `3ed8a6cf9a10f3474491c81ecf6d930d7a009f78` replaces the blocking build launch with an awaited asynchronous child. The recorder now runs throughout the build. `NODE_USE_ENV_PROXY=1` explicitly enables proxy routing for Astro's Node runtime. The same regression now passes: the ordinary runner reports `CONNECT cdn.shopify.com:443` and exits 1 for the deliberate fetch. No existing expected output or assertion was changed.
- The planned proof authored by A, `run.js`, passes on the repaired head for the ordinary fixture and the live rendition request. The registered ordinary command also runs the new regression. All six done-criteria were rerun because the runner changed. The live proof again records HTTP 200, image/jpeg, 400x400 for the same emitted 400w candidate. `akrogon verify` on the committed head reports cheap 0 and leaf green. No merge checks were run.

Evidence, read back with `akrogon log`:

```text
check repair-b-proxy-red-current: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/storefront-review/remote-image-pattern/implementation/check-repair-b-proxy-red-current-1792168069617-3515274.log
check repair-b-proxy-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/storefront-review/remote-image-pattern/implementation/check-repair-b-proxy-green-1792168082619-3516952.log
check repair-b-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/storefront-review/remote-image-pattern/implementation/check-repair-b-full-1792168107502-3524508.log
check repair-b-live: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/storefront-review/remote-image-pattern/implementation/check-repair-b-live-1792168106704-3524507.log
verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/storefront-review/remote-image-pattern/implementation/check-cheap-1792168138119-3526791.log
```

Commands: `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js` for red/green, `bun run test:remote-image`, `bun run test:remote-image:live`, then `akrogon verify`. An earlier red attempt was a syntax error in the temporary generated helper and is not reproduction evidence. The corrected reproduction above was run before applying the runner fix.

Authorization and cleanup: the live proof repeats plan D9 and readiness.yaml's anonymous public Shopify rendition read, with the same emitted URL and no credential or live mutation. `grants[]` is empty and no new live action was introduced. Response bytes stay in memory. The negative control's fetch is intercepted locally, as the CONNECT log confirms. Temporary helper and marker files are removed in `finally`; fixture roots use the existing helper's exit disposal. No remote resources or IDs were created.

Both repair commits have a `Test-Change` trailer citing F1 and criterion 5. `git diff --check` passes and the worktree is clean. Review A has no Fixes. No open operator action, handoff, or reusable Nit is held by B. F1 is resolved and the repair is ready for merge.

The first merge transition required an additional `Test-Change: package.json` citation for runner registration. Added it by amending the fix commit from `968b4410e` to `3ed8a6cf9`, with no code or tree change. A second `akrogon verify` on the final head reused green receipt `27d6bb3c-1e9e-427a-92d9-760c060ca50b` for unchanged tree `351229b460eebfe0d69758579f09e390e16e0d31`. The proof logs above remain current to that exact tree.

## 2026-10-16 merge

Attempt `13357303-19ad-4a80-8836-f3ee00e76c41`, memberless applied top `3ed8a6cf9a10f3474491c81ecf6d930d7a009f78`, built on `38985e4ad26ea9d38d1ce58960d946a208e66f69`. Worktree clean and HEAD matches the handed-off top. No fetch, rebase, code edits, or additional commits were needed.

`akrogon verify --attempt 13357303-19ad-4a80-8836-f3ee00e76c41` completed green on that top. The configured full merge command ran, including the registered remote-image regression and ordinary fixture; cheap is covered by that command. No advisory checks or failures.

```text
verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/storefront-review/remote-image-pattern/implementation/check-verify-1792168526359-3565442.log
verify merge 3ed8a6cf9a10f3474491c81ecf6d930d7a009f78: green
```

Read the kept log back using `akrogon log`. Gathered the storefront-review owner summary and all three leaf briefs before finalization. Only this leaf belongs to the applied attempt; the sibling capture and judgments work remains separate. No new live action, resource, credential, or cleanup obligation was introduced.
