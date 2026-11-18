# Review B: redirect-rebuild-route

Date: 2026-11-18. Phase: check.review, initial blind review.

Base: `5dd899868d339802c8699d38607e74ff25155d41`.
Reviewed head: `1468504ca802f58edfcebadc76479908b72b604e`.
Reviewed tree: `7aa36e6c80bd5debda18e2d88169198f787b7f2c`.

Verdict: **ready**. No Fixes, Nits, or operator actions.

## Contract review

- F1: C1/C3 hold at the live registry and producer-consumer boundary. The extension selects `rebuild` with only `project_path: website`; its four attaching blueprints resolve the same receiving manifest. `resolveReceivingManifest` takes the first route entry's inputs, so the new subroutine requires only `project_path`. The three redirect-rebuild exclusion rows are deleted. Existing `development-build-verify` routes and `build-verify.md` required inputs are unchanged.
- F2: C2's route has exactly `phases/rebuild`, whose instructions check `scripts.build`, run `cd <project_path> && npm run build`, record command/exit status/dist root, and refuse successful completion on build failure. Its frontmatter declares `build_report` and `dist_root`. Every current verification gate remains bound to other routes, and the executor/completion proof runs no gate for `rebuild`. No published-build record is required by the downstream continuity phase, which reads `website/dist` directly.
- F3: C4's route declaration, subroutine catalog, typed input, and context-loading target agree. SKILL.md has 499 lines. The empty-library YAML compaction preserves its values. The regenerated coverage table adds the new target without changing existing targets.

Read the reference index, affected area entry points, skill-shape route contract, redirect-continuity extension document, emit-map procedure, ownership record, and validation documentation. The documented route behavior is represented by the updated SKILL.md catalog and new subroutine; the unchanged extension and emission documents still correctly assign rebuilding to dev-build-astro and continuity checks to test-verify. No AREA.md is changed, and no lesson is removed.

## Verification evidence

Read the kept logs through `akrogon log` and cross-checked results against `issues/timings.jsonl`.

- E1: `check criterion-1: 0 implementation/check-criterion-1-1794993985213-3710079.log` — 47 pass, 0 fail. Covers C1/C3, manifest shape, four blueprint bindings, and unchanged build-verify routing.
- E2: `check criterion-2: 0 implementation/check-criterion-2-1794993989154-3711315.log` — 16 pass, 0 fail. Covers production gate bindings and executor/completion behavior for rebuild.
- E3: `check criterion-4: 0 implementation/check-criterion-4-1794993992373-3712073.log` — skills scanner, contract verifier, and context-loading drift check pass. Scanner reports dev-build-astro COMPLIANT and zero shape findings.
- E4: `check cheap: 0 implementation/check-cheap-1794994020923-3712841.log` — configured checks completed green through akrogon verify. Receipt `8e2f6b10-456b-4398-9a56-e7edfa4d4ade` records successful setup and cheap check on snapshot `260f6328ac28a196d81f2462e63e24d317aef5b0`, whose tree equals the reviewed tree. The report calls these runs committed-head proofs, but they actually ran on the identical precommit snapshot. This does not invalidate their coverage.
- E5: Read the synthesis red logs: `c1-walk-red` reports the actual technical-seo-fix missing producers; `c1-ext-red` observes build-verify instead of rebuild; `c2-gates-break2` fails when default-404 is temporarily bound to rebuild; `break-contracts-verify` and `break-extension-verify` refuse the undeclared route. These establish fail-before/pass-after and deliberate-break evidence for the mechanical changes.

The report uses the commands planned for C1/C3, C2, and C4 without correction. No changed runner, helper, fixture, lockfile, filtering, or skipped test invalidates those runs. The implementation proofs follow the final test commit, and the verify snapshot matches all current tracked inputs. Existing evidence is sufficient, so this review repeated no checks and launched no covered operation. Grants are empty, with no paid or live activity requiring count lines or cleanup.

Limitation: the build and result-recording instructions are model-executed text reviewed directly under the plan's C2 reading. No live Astro build or model execution is claimed.

## Test-Change trailers

All trailers in `5dd899868d339802c8699d38607e74ff25155d41..HEAD`, checked against the installed `src/test-files.ts` path rule:

- T1: `bf3a975e02`, `.claude/hooks/tests/producer-consumer-bindings.test.ts`: cites #676 for removing the two old redirect-rebuild operatorFindings expectations and updating their comment. Accepted: C1 explicitly removes that gap; the added live manifest/census case still catches its recurrence.
- T2: `bf3a975e02`, `.claude/hooks/tests/gate-route-binding-live-list.test.ts`: adds the no-gates rebuild case and changes no existing expectation. Accepted against C2 and its recorded deliberate break.
- T3: `bf3a975e02`, `.claude/hooks/tests/extension-verify-gates.test.ts`: adds the production extension route/input case and changes no existing expectation. Accepted against C1/C3.
- T4: `1468504ca`, `.claude/hooks/tests/context-loading-coverage.md`: cites regeneration by `bun .claude/hooks/tests/scan-context-loading.ts`, adding phases/rebuild and changing target count 45 to 46. Accepted against plan D7 and the passing coverage drift check.

No missing trailer or unsupported expectation change was found. No reusable Nit remains to record as a lesson.

## Merge attempt 70d6c311-c193-489f-ac22-2246ae821af6

The command applied the rebase onto `9797fd04e6237032acaa96e59994cd2f74b3a430`; tested top is `35456f79a5c7041873f12370771a4e7d79734ca3`. Working tree is clean. `git range-diff 5dd899868d339802c8699d38607e74ff25155d41..1468504ca802f58edfcebadc76479908b72b604e 9797fd04e6237032acaa96e59994cd2f74b3a430..35456f79a5c7041873f12370771a4e7d79734ca3` shows both leaf commits unchanged (`=`), now `29a0574b40` and `35456f79a5`.

Initial merge verification `797a45da-27fb-4b2e-8bdd-306b53c9e01f` ran `bun run framework:verify` on that top and exited 1. Read through `akrogon log`: `implementation/check-verify-1795000922754-2642850.log`. Its only reported failed test is `c2: a Botpoison form whose SDK script is blocked posts without _botpoison and is a distinct finding`, at `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts:207`: expected `missing_botpoison_field`, received `no_post`.

The failing suite's configured invocation is `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/` (`test:form-delivery`). Neither this directory nor package.json is changed by the leaf; the new route and extension contract do not participate in this fixture's form-delivery CLI. No plausible causal link exists in the leaf diff. Required retry launched on unchanged HEAD with `akrogon verify --attempt 70d6c311-c193-489f-ac22-2246ae821af6`, verify run `a1985c67-36a7-4eab-a5de-e0cd0915e5ea`. Outcome pending.

Retry outcome: **green**, exit 0 on unchanged `35456f79a5c7041873f12370771a4e7d79734ca3`. `verify verify: 0 implementation/check-verify-1795001659667-3004010.log`; read back with `akrogon log`. The formerly red Botpoison case passed, and the full `bun run framework:verify` completed successfully. Disposition of initial run: **inconsistent**. No code repair, known-red cover, or base-red filing is needed. No advisory failure is reported. The completed verify capture pair was replaced by the kept check log, as expected; a subsequent read of those obsolete capture names returned `nomatch`, without affecting the successful run or its receipt.
