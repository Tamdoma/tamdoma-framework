# Review B: schema-route-identity

Date: 2026-11-18. Initial check.review, blind review. Verdict: **fix**.

Base: `def6a2465a33cdb69451fb8209fbc2a269073b07`.
Reviewed head: `204a40182b36caa51566768326e55a94400a9e6b`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/schema-route-identity`. Clean before and after review. No code edits or commits.

## Fixes

### F1: Refresh the schema-spine build-record writer for the newly required URL policy

Location: `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js:415` and `.claude/hooks/tests/fixtures/schema-spine/fixture-site/build-origin.cjs:34-59`.

Realistic source: the existing `schema-spine.test.ts` integration copies `fixture-site`, overlays the recorded worker pages, runs a real `bunx astro build`, and invokes the configured schema-conformance gate against that build. Its build-origin integration records `site` and `base`, but never records `format` or `trailing_slash`. The new unconditional policy read for bound plans rejects that real build before inspecting any schema.

Consequence today: eight existing schema-spine tests fail with `SITEMAP_ORIGIN_MALFORMED: missing format`, including the correct-build pass, actual gate-to-repair dispatch, declared-token rejection, missing-route detection, broken-relationship detection, planned noindex checking, and packaging review behavior. The leaf therefore breaks the design's named schema-spine consumer and prevents that integration from reaching the schema checks it exists to exercise. This is caused by the leaf's new policy requirement, so the unrelated-red retry/known-red procedure does not apply.

Evidence: `check review-b-consumers: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/schema-route-identity/schema-route-identity/implementation/check-review-b-consumers-1794989102121-1211667.log` (read back with `akrogon log`). Result: **41 pass, 8 fail** across schema-spine and deferred-gates-enable. The deferred-gates tests pass. Representative failure:

```text
error: gate stderr: SITEMAP_ORIGIN_MALFORMED: missing format -- see kit/README.md "Existing-site canonical repair"
Expected: 0
Received: 1
```

Repair: update the non-recorded fixture-site build-origin integration to produce the current record contract, then rerun the existing schema-spine and deferred-gates tests and the planned criterion self-test. Keep the recorded model inputs and outputs unchanged. Existing assertions already catch this defect. The report's statement that the old readiness run remains valid must be replaced by current evidence after repairing this mismatch.

## Verification and criterion audit

- Read brief, design, full plan including implementation notes, report, readiness, skill references, injector merge, schema-plan derivation, shared file-route implementation, changed fixtures and docs. Traced canonical route binding, default/explicit token order, unresolved id and relationship skips, literal URL comparison, wildcard-first matching, and exact same-page id collection. No further blocking defect identified.
- Read the committed-head criterion log through `akrogon log`: `implementation/check-criterion-selftest-1794988959372-1152920.log`. All 23 fixture cases pass. C1-C7 have the planned script-boundary observations, including the one-token skip and summary, file/never route binding, default URL forms, explicit-origin override, preserved negative findings, wildcard and no-slash-site rejection. This run follows the latest code, helper and fixture changes at the reviewed head.
- Read the red-before log `implementation/check-red-planned-2-1794988768894-1075304.log`, showing flattened routes, absent defaults and unresolved ids fail before the rewrite. Read the wrong-default and fragment-only comparison probe logs; they show the claimed override and invalid-id conditions turning cases red. These are implementation evidence, not extra required checks.
- Confirmed verify receipt `e743e104-d532-49a9-b287-d2da2152049c`: reviewed SHA matches, `pending: false`, status 0, configured `cheap` command `bun run framework:verify:cheap` after locked setup/own-modules validation. Read its kept cheap log through `akrogon log`. No planned test or runner was skipped, filtered or disabled in the diff. No proof-command correction was recorded or needed. This green cheap lane does not cover the schema-spine regression F1.
- Additional review command, after the configured locked dependency setup: `akrogon run-check --name review-b-consumers -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test ./.claude/hooks/tests/schema-spine.test.ts ./.claude/hooks/tests/deferred-gates-enable.test.ts'`. This targeted run was justified by the changed verifier dependency and the report relying on the old consumer baseline. It completed with the kept check line cited under F1.
- Reviewed the gate registry and post-build-gate contract page. The changed skip/default/policy descriptions match the implementation. No AREA.md changed or was deleted, and no changed index pointer exists. No lesson line was changed. No grants, paid activity, covered live operation, abandoned capture, retained resource or operator action exists in this review. No reusable Nit retained.

## Test-Change audit

The trailers below are from `def6a2465a33cdb69451fb8209fbc2a269073b07..HEAD`. Fixture record origins and flat-file renames are justified by brief C7/design F2 C and actual file/never output shape. National's removed binding and changed fragment form are justified by C2/#660. The changed canonical finding keys are justified by C1's policy route identity. Existing failure expectations are preserved. The six new fixture cases need no old-expectation citation. The initial short verifier path is expanded by the final citation block. Its wrapped continuation says the skipped channel/canonical keys change in the test commit and the product rewrite follows. The verifier itself is not matched by `src/test-files.ts`, but fixtures are. Final full-path trailers cover the changed old fixtures. No unsupported expectation deletion found.

### 011e41ce16db9a5fd13adbda8a8155e492e3c9b0

```text
Test-Change: verify-schema-conformance.js self-test gains six case rows, a
```

### 204a40182b36caa51566768326e55a94400a9e6b

```text
Test-Change: .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js self-test rows and skipped channel added for #655/#660; product rewrite landed in b058d29bd
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/dangling-id/.build-published.json record site set to emitted origin (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/dangling-id/dist/.build-origin.json record site set to emitted origin (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/double-jsonld/.build-published.json record site set to emitted origin (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/double-jsonld/dist/.build-origin.json record site set to emitted origin (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/ecommerce/.build-published.json record site/format set to emitted origin and file/never (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/ecommerce/dist/.build-origin.json record site/format set to emitted origin and file/never (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/ecommerce/dist/cart/index.html flattened to cart.html, the file file/never emits (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/ecommerce/dist/category/widgets/index.html flattened to widgets.html (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/ecommerce/dist/products/widget/index.html flattened to widget.html (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/local/.build-published.json record site/format set to emitted origin and file/never (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/local/dist/.build-origin.json record site/format set to emitted origin and file/never (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/local/dist/locations/austin/index.html flattened to austin.html (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/local/dist/services/index.html flattened to services.html (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/missing-entity/.build-published.json record site/format set to emitted origin and file/never (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/missing-entity/dist/.build-origin.json record site/format set to emitted origin and file/never (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/missing-entity/dist/products/widget/index.html flattened to widget.html (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/missing-id/.build-published.json record site set to emitted origin (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/missing-id/dist/.build-origin.json record site set to emitted origin (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/national/.build-published.json record site/format set to emitted origin and file/never (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/national/dist/.build-origin.json record site/format set to emitted origin and file/never (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/national/dist/solutions/platform/index.html flattened to platform.html with no-slash #organization emit (C rebuild + #660 form)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/national/schema-recommendations.md site-url bindings dropped to exercise the record-site default (#660)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/no-marker/.build-published.json format/trailing_slash fields added (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/no-marker/dist/.build-origin.json format/trailing_slash fields added (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/noindex-planned/.build-published.json record site/format set to emitted origin and file/never (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/noindex-planned/dist/.build-origin.json record site/format set to emitted origin and file/never (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/noindex-planned/dist/cart/index.html flattened to cart.html (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/planned-content-missing/.build-published.json record site/format set to emitted origin and file/never (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/planned-content-missing/dist/.build-origin.json record site/format set to emitted origin and file/never (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/planned-content-missing/dist/products/widget/index.html flattened to widget.html (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/planned-route-missing/.build-published.json record site/format set to emitted origin and file/never (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/planned-route-missing/dist/.build-origin.json record site/format set to emitted origin and file/never (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/planned-route-missing/dist/locations/austin/index.html flattened to austin.html (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/planned-route-missing/dist/services/index.html flattened to services.html (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/residual-token/.build-published.json record site set to emitted origin (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/residual-token/dist/.build-origin.json record site set to emitted origin (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/unreadable-binding/.build-published.json record site set to emitted origin (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/unreadable-binding/dist/.build-origin.json record site set to emitted origin (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/wrong-scope/.build-published.json record site set to emitted origin (C rebuild)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/wrong-scope/dist/.build-origin.json record site set to emitted origin (C rebuild)
```

## check.repair B, 2026-11-18

Reviewed both initial reviews for head `204a40182b36caa51566768326e55a94400a9e6b`. A has no Fix. B F1 is repaired by `aa3f822732b23bce49c2cdbc2954b1ca5d306631`: the fixture-site build-origin integration reads the resolved Astro `build.format` and `trailingSlash` and writes them as `format` and `trailing_slash` in both build records. The six added lines mirror the current kit writer's policy handling without bringing unrelated CSP behavior into this fixture. Recorded producer/worker inputs and outputs remain byte-identical.

The design already names schema-spine as a consumer that must keep passing. Added the missing fixture-writer refresh and consumer rerun step as one dated implementation note in plan.md. No brief/design decision or proof command was changed. The existing committed schema-spine integration tests reproduce this defect, so no duplicate test or changed expectation was added, following the operator's instruction to rely on an existing check that catches the same failure. The repair commit has a full-path Test-Change trailer citing F1 and the real Astro build.

Before: `check review-b-consumers: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/schema-route-identity/schema-route-identity/implementation/check-review-b-consumers-1794989102121-1211667.log` (41 pass, 8 fail).

After: `check repair-b-consumers: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/schema-route-identity/schema-route-identity/implementation/check-repair-b-consumers-1794989246318-1251810.log` (49 pass, 0 fail), using the same consumer command and arguments as the red run after the configured locked setup. The green run exercised the exact six-line repair tree that was committed, with no later fixture/test edits.

Planned C1-C7 proof on committed repair head: `check repair-b-criterion-selftest: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/schema-route-identity/schema-route-identity/implementation/check-repair-b-criterion-selftest-1794989260222-1257095.log` (all 23 cases pass), after locked setup. These are A's existing planned proof and existing integration tests, not tests written by B. Both red and green evidence and the criterion log were read back with `akrogon log`. Corrected the stale consumer-baseline statement in implementation/report.md.

F1 resolved. No remaining Fix, Handed to A item, operator action or reusable Nit. A's N1/N2 are descriptions of intended behavior, with no reusable defect mechanism to record. Worktree clean, diff whitespace check clean, temporary test scratch removed by existing harness cleanup. The initial merge move refused because the repair head has no green leaf verify receipt yet. Running `akrogon verify` on that committed head, then retrying the move.

Required checks: `akrogon verify` completed with `verify leaf aa3f822732b23bce49c2cdbc2954b1ca5d306631: green`. Receipt `3199fa31-e8db-4f7b-86ca-1e4a32e269cd` records the matching committed SHA/tree, leaf scope, configured cheap command, completed status 0 and `pending: false`. Kept cheap output: `implementation/check-cheap-1794989328197-1260420.log`, read back with `akrogon log`. No merge_checks run in this pass.
