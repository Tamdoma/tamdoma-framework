# Review B: run-binding

Date: 2026-10-18
Base: `5319be6502399d03d1aa668cfd3b963a0cb1afb2`
Reviewed head: `8b162d54e9613200eb9725d1f32733fef7844412`
Verdict: **fix**

Initial blind review. Debate is off, so positions/rebuttal artifacts are absent as expected. No peer review read. No code changed or committed.

## Fixes

### F1 — C1 bypasses the inventory's real pull consumer

Location: `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts:749-755`.

Criterion 1 explicitly requires real output routing, serialization **and inventory parsing**, with only the external process stubbed. The test runs a pull child separately, parses stdout inside the test, then injects `runCrawl` returning an already parsed object. Consequently it never runs the successful `runSeoSpiderCrawl` parser or its command construction. Removing `--config` from that command, or breaking successful JSON decoding there, is not caught by this C1 proof. The malformed-output cases exercise rejection only. The report's claim of the required integrated proof is therefore unsupported. This blocks on criterion 1 and the review rule against mocking the unit under test, without requiring a production incident.

Use the existing PATH shims and runner to exercise `createRedirectInventory` with its real default crawl runner and parser, preserving the decoy latest pointer and recorded binding values. Record current green proof and the design's deliberate latest-pointer/digest breaks turning the relevant tests red. The report contains initial missing-feature reds but does not record those deliberate breaks on the completed implementation. No new proof machinery is needed.

Trace: `check review-boundaries: 0 implementation/check-review-boundaries-1792310131109-933565.log` and `check review-test-history: 0 implementation/check-review-test-history-1792310166101-973987.log`.

### F2 — JSON null loses the required stdout/stderr diagnostics

Location: `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts:347-354`.

Criterion 5 covers result JSON lacking `crawl.runId` or `crawl.path`. A successful external process emitting JSON `null` and stderr `diagnostic-progress` instead throws `null is not an object (evaluating 'result.crawl')`, with neither captured stream attached. JSON parsing succeeds but the asserted object shape was never validated. This is a named criterion-5 failure, rather than a claim that the current pull serializer normally emits null.

Validate the result shape at the external-output boundary and use the existing contextual failure for this missing-binding result. Preserve both streams and cover the failing case.

Reproduced using the real exported `runSeoSpiderCrawl` with only its external bun executable stubbed. The probe printed `keeps stdout and stderr: false`.

Evidence: `check review-parser-repro: 0 implementation/check-review-parser-repro-1792310157485-960936.log` (exit 0 means the diagnostic probe completed, not that the contract passed). Read back with `akrogon log`.

### F3 — Inherited object names pass the approved-profile gate

Location: `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts:411-416`.

Source: a user passes `--profile toString`, which the CLI passes directly to `createRedirectInventory`. `getSeoSpiderSettings` creates the approved map as `{}`, and `approvedProfiles[profile] !== undefined` accepts inherited Object properties. The crawl runner is invoked although this name is absent from `settings.approved_profiles`. The probe observed `runner calls: 1` and `crawl runner invoked`. The normal integration may subsequently reject the profile file, but that does not satisfy the brief's refusal before the crawl runner is called.

Require membership in the configured map's own entries before invoking the runner. Cover an inherited name as an unapproved profile. This hits the brief's approved-name contract and criterion 2's before-runner outcome.

Evidence: same `review-parser-repro` log, plus `check review-settings: 0 implementation/check-review-settings-1792310157725-961202.log` for the real map construction and CLI-to-runner flow.

## Verification and scope

Read back existing current-head evidence rather than rerunning green checks without a new reason:

- `check redirect-continuity: 0 implementation/check-redirect-continuity-1792309904424-755342.log`: tsc and 40 fixtures pass after the latest fixture/helper changes. The package alias runs the planned fixture script. C2's ordinary unapproved case, C3's real recorded-run CLI replay and C4's recorded-manifest mutations are green. C1 has F1's boundary gap and C5 misses F2.
- `check seo-spider-suite: 0 implementation/check-seo-spider-suite-1792309906854-756668.log`: 71 tests pass, including retained stream buffers and stderr routing.
- `check cheap: 0 implementation/check-cheap-1792309950865-762127.log`: required `akrogon verify` check is green on the reviewed head. No runner/package configuration changed, skipped, filtered or disabled planned tests.
- Read the initial `redirect-continuity-fixtures` red log: 24 passed, 16 failed on absent binding behavior and incorrect stream routing. Those are implementation-stage expected reds followed by the current green run, not unresolved required-check failures.
- Review reproduction first ran the configured setup under the installation lock. No live crawl or network proof was performed. Temporary probe files were removed in `finally`. The worktree stayed clean.

Opened the changed prep subroutine and unchanged SEO Spider README and traced the pull result contract through `commands/pull.ts` and shared settings/artifact-root helpers. The prep text now documents approved profiles, returned-run binding and local run reuse. No AREA.md or lesson files changed, so no AREA path listing or lesson-retirement review applies. No operator actions or deferred Nits.

## Test-Change trailers

Read `<base>..HEAD` trailers and the live path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`.

1. `4838e61b8`: `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` cites #267's run binding and run-id contract. Accepted: existing projection expectations remain, while obsolete latest-pointer setup/assertions migrate to bound-run manifest checks as the brief requires.
2. `c4f581e6b`: `integrations/tests/seo-spider.test.ts` cites brief B F1's stream routing/buffer contract. Accepted: new stream test only, no prior expectation changed. This is the explicit citation commit for the preceding added case.
3. `8b162d54e`: fixture script trailer cites actual shell syntax and TS2322 failures. Accepted: diff corrects case-arm terminators and captures narrowed run references, without changing expectations. The later green run covers these edits.

New recorded fixture files need no old-expectation citation. F1 concerns proof completeness, not an unjustified expectation change.


## 2026-10-18 check.repair B

Entry and handed-off head: `c8b42bb6349ecbdc3be1de797c9235df5870c265`.
Initial reviewed head: `8b162d54e9613200eb9725d1f32733fef7844412`.
Base remains `5319be6502399d03d1aa668cfd3b963a0cb1afb2`. No branch refresh.

A had already committed repairs while completing its review. B inspected those existing commits rather than duplicating or reverting them. No new permanent code/test changes or commits in this pass.

### Findings confirmed resolved

- F2: `db385a9cf` checks result and crawl object shapes before field reads. The `null-result` reproduction case added by A in `c8b42bb63` now preserves stdout and stderr. Accepted by the planned fixture proof, which B did not write.
- F3: `db385a9cf` uses `Object.hasOwn` on the approved map. The inherited-name runner-spy case added by A in `c8b42bb63` proves refusal before runner invocation. Accepted by the planned fixture proof, which B did not write.
- A's review lists its own findings as already repaired: updated stream-buffer expectation and typed outcome (`2713442e0`, `425e2faa3`), crawl-root/run-id refusal and removal of the unused resolver branch (`2713442e0`), invalid manifest-site diagnostic (`dbe642f34`). The repair diff confirms those changes. No open A Fix or operator action remains.

### F1 remains partially unresolved

`c8b42bb63` now uses the real default pull runner and parser, resolving the mocked-consumer part of F1. However it writes the decoy latest pointer **before** invoking the inventory's new pull. `executeCrawlAndFetch` writes latest.json again before returning its result (`integrations/seo-spider/shared.ts:1025-1029`). By the time inventory reads artifacts, latest points at its own run. The named concurrent-pointer scenario has disappeared from the proof.

Concrete deliberate-break probe: temporarily replaced the fresh-path `const runDir = resolve(ref.runId, ref.crawlPath);` with a read of `resolveCrawlSiteRoot(options.targetUrl)/latest.json` and resolution of that pointer. Kept the bound id validation. The C1 case still printed PASS. The suite returned 1 only because two smaller injected-run cases have no latest pointer and failed ENOENT. Those failures do not prove the criterion-1 outcome where another run owns latest. The product file was restored byte-for-byte in `finally`.

Trace: `check repair-deliberate-latest: 1 implementation/check-repair-deliberate-latest-1792310963100-2020642.log`, read back with `akrogon log`. Its relevant excerpt is `PASS pull result binds the inventory to its own run while remote progress stays off stdout` under the deliberately broken latest-pointer reader. This is an intentional diagnostic mutation, not an unexplained red on the committed head. An earlier empty `repair-deliberate-latest` log (`1792310953287-2013122`) executed no probe because run-check does not forward script stdin, and provides no evidence.

A's `check-deliberate-break-1792310849254-1873796.log` (read back) proves missing --config becomes red. It does not prove the design's distinct latest-pointer/digest breaks. A's assertion that the decoy will fail run_id validation overlooks the second pull overwriting the pointer.

### Verification

- `check repair-redirect-continuity: 0 implementation/check-repair-redirect-continuity-1792310970895-2026457.log`: configured setup under installation lock, then `bun run test:redirect-continuity`, after restoring product code. Typecheck and all 40 fixtures pass, including F2/F3. Read back with `akrogon log`.
- `akrogon verify`: exit 0, reused receipt `a5c789d8-a8ec-4b21-968c-9c64cca8452f`, tree `f25292f9a5734f7967631228af7f06097e61e291`. No new tree change invalidated the existing checks receipt. No merge checks run.
- `check repair-final-state: 0 implementation/check-repair-final-state-1792310979390-2045666.log`: head unchanged, worktree clean, full diff empty, real pull's latest-pointer write confirmed.

No tests or helpers changed in this pass. SSH implementation is unchanged since A's passing internal/integration checks. No live action, environment value, permission, operator action or new Nit.

### Handed to A

- F1 / criterion 1: correction of the existing criterion proof using `verify-redirect-continuity-fixtures.ts`, its PATH ssh/scp shims and real pull/inventory runner. Missing case: ensure latest.json points at a different run after the pull writes its pointer and before inventory reads artifacts, while retaining real output serialization/parsing and the brief's recorded binding inputs. Assert that timing in the proof. Record the design's latest-pointer and digest deliberate-break results and current restored green proof. This is existing proof machinery missing a case/capture, so the skill routes it to A rather than allowing B to rewrite the acceptance proof.

Disposition: move to `check.fix` for the remaining F1 proof correction. F2/F3 are resolved, with no additional product repair needed.


## 2026-10-18 check.review B after check.fix

Verdict: **ready**.
Prior reviewed base: `5319be6502399d03d1aa668cfd3b963a0cb1afb2`.
Repair starts at B's check.repair handed-off head: `c8b42bb6349ecbdc3be1de797c9235df5870c265`.
Reviewed head: `37bcbf451d5e1b90f6b1371fefd96a2eb65af891`.
No branch refresh recorded or observed, so no range-diff required. This re-check covers only `c8b42bb63..37bcbf451`, one fixture-script repair commit. The report's historical initial reviewed head remains `8b162d54e`; B's intervening check.repair already inspected the commits up to `c8b42bb63`.

F1 is resolved. The wrapper awaits the actual `runSeoSpiderCrawl(targetUrl, profile, pullEnv)`, retaining the real command, SSH routing, result serialization and inventory parser. It then writes the decoy pointer before returning the actual parsed reference. Thus inventory's artifact read happens after the decoy write, and the new assertion confirms the pointer still names the decoy. The wrapper instruments concurrency timing rather than substituting a fabricated result. F2/F3 remain resolved because their product code and reproduction cases did not change.

Read back all current proof logs with `akrogon log`:

- `check deliberate-latest: 0 implementation/check-deliberate-latest-1792311087433-2110802.log`: the diagnostic wrapper observed the intended C1 red under the temporary latest-reader regression. The actual failure names the decoy run_id mismatch, matching the previously missing scenario. Wrapper exit 0 means the deliberate break was detected, not a green test suite under the mutation.
- `check deliberate-digest: 0 implementation/check-deliberate-digest-1792311091405-2112904.log`: removing the digest check makes the C4 mutation case fail as required.
- `check redirect-continuity: 0 implementation/check-redirect-continuity-1792311094729-2114105.log`: after restoration, typecheck and all 40 fixtures pass on the repaired test bytes. This run follows the latest case/helper edits and deliberate breaks.
- `check cheap: 0 implementation/check-cheap-1792311128003-2116103.log`: required `akrogon verify` check is green on the repaired head. No planned runner, test scope or configuration was disabled or filtered.

`check recheck-diff: 0 implementation/check-recheck-diff-1792311160843-2151967.log` records the exact repair diff and opened prep subroutine. No documented product behavior changed in this test-only repair. No AREA.md or lesson file changed. `check recheck-proof-provenance: 0 implementation/check-recheck-proof-provenance-1792311168895-2156958.log` confirms the reviewed commit, report evidence and clean worktree.

Test-Change trailer: `37bcbf451` names `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` and cites F1's hand-off and criterion 1. Accepted: it corrects the decoy timing to exercise the required concurrent-pointer outcome and adds an assertion. No existing behavior expectation is weakened or removed.

No new Fixes, Nits, operator actions or outstanding hand-offs. No code changed or committed by B. Existing current evidence is sufficient, so checks were not unnecessarily rerun.

## 2026-10-18 merge B: stacked attempt red

Attempt: `ed08c3f0-ab4a-4449-9b0c-89ea18b8e85a`.
Rebase target / tracked main: `3b36f3f04bd359b09adc3c771ef599ce94af12ac`.
Tested stack top: `aca4b897c1800badf1cf0c4781ab8375b5156c3a`.
Members: url-serving, dilutor-liveness, image-delivery, registered-rule-loading, project-status-pages, purchase-facts, formspark-settings-update, shown-prop-coverage.

The worktree was clean and HEAD matched the applied top. Read the leaf brief, design, plan, implementation report and both reviews, the standing design, reference index and completion-owner briefs. No code, tests or commits changed in this pass. No live action or environment value accessed.

`akrogon verify --attempt ed08c3f0-ab4a-4449-9b0c-89ea18b8e85a` exited 1. Setup passed (`check-setup-1792326124885-2947085.log`). The failing configured command, exactly as invoked, was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Evidence: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-inventory/run-binding/run-binding/implementation/check-verify-1792326199352-2947085.log`, read back with `akrogon log`. The completed hooks runner reported 4337 pass and 4 fail. Its failures trace to stacked changes:

- F4, formspark-settings-update: scratch-root inventory rejects checkout writes in `integrations/tests/formspark-update.test.ts:123-131`. The new fixture root is `path.join(REAL_INTEGRATIONS, '..', '.temp')`. Output names four `checkout-write` findings for mkdir, mkdtemp and fixture writes.
- F5, url-serving: `prereq-fails.test.ts:142` rejects `smoke` anywhere in the Pages test command. This stack appends the local `url-smoke.test.ts` to that command, producing `Expected to not contain: "smoke"`. The check's existing broad expectation needs owning-seat judgment, not a merge-seat expectation correction.
- F6, url-serving: `validate-handoff-schema.test.ts:1937` rejects the changed workspace-root binding inventory. Received adds the new url-smoke manifest's optional network_root and variant pitch_root/site_root bindings to the prior expected sweep.
- F7, purchase-facts: `validate-handoff-schema.test.ts:2047` reports `New runner input reads undeclared by the owning skill manifest: .claude/skills/write-content/scripts/check-purchase-facts.ts:purchase_facts`. The new script reads `spec.inputs.purchase_facts`.

Causal inspection: `check merge-red-diff: 0 implementation/check-merge-red-diff-1792326208170-2996219.log`, `check merge-failing-contracts: 0 implementation/check-merge-failing-contracts-1792326215042-2996621.log`, and `check merge-red-cause: 0 implementation/check-merge-red-cause-1792326223034-2997226.log`. The four unchanged gate definitions are exercised against new stack inputs. These are attributable failures, so the unrelated-red rerun/known-red path does not apply. Advisory Nits: none.

Disposition: route this recorded-member attempt through `check.fix`; no repair is allowed on the stacked top. The command restores the holder's pre-stack head and restarts its merge turn alone. No push or completion broadcast occurred.

## 2026-10-18 merge B: memberless attempt green

Attempt: `298f9d21-283e-48a8-a5e4-143b614dc2de`.
Tracked main / applied base: `3b36f3f04bd359b09adc3c771ef599ce94af12ac`.
Applied and tested HEAD: `975f25d9c747f3dc9dacfeaf6d582ffc51879960`.
No recorded members. Worktree clean, no rebase or code/test repair by B.

Re-read the merge skill, brief, design, plan, implementation report, both reviews, reference index and standing design. Gathered both redirect-inventory leaf briefs and the epic context for completion. This attempt contains only run-binding's nine changed files; the preceding stack's F4–F7 changes are absent.

`akrogon verify --attempt 298f9d21-283e-48a8-a5e4-143b614dc2de` exited 0 on a fresh checkout. Setup exited 0 (`implementation/check-setup-1792326277209-3004522.log`). Full configured merge check: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-inventory/run-binding/run-binding/implementation/check-verify-1792327040378-3004522.log`. Read back with `akrogon log`; the full runner completed green, including core/browser checks. Final output: `verify merge 975f25d9c747f3dc9dacfeaf6d582ffc51879960: green`. No advisory checks configured and no new Nits.

`akrogon phase run-binding merged --slot B --check --attempt 298f9d21-283e-48a8-a5e4-143b614dc2de` exited 0 with `ok`, accepting the merge receipt and test-change trailers. No live crawl, external proof mutation, environment value access or outstanding cleanup in this pass. Proceeding to the command-owned push and completion.
