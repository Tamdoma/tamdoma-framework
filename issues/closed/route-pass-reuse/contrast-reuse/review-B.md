# Slot B review of contrast-reuse

Base `a1021dd60b30e7fd8bf1be271f12c2cf7d85eed4`. Reviewed head `3fddf6c08c312dec6e8ca72237a23c136be2214c`.

Verdict: fix

## Fixes

### F1 A failed route can reuse another route's pass

The kit's Astro template uses `build.format: 'file'` and `trailingSlash: 'never'` (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs:96–109`). A real Astro build using those settings and the kit's `pattern-build-origin.cjs` emitted both `404` and `404.html` as route names for `src/pages/404.astro` and `src/pages/404.html.astro`. The loopback server serves `dist/404.html` for both URLs. The page in the probe had an unresolved decorative span and an inline script that set the body to `color:#888;background:#fff` at `location.pathname === '/404'`.

In `measure-text-contrast.ts:431–435,497–507`, cache lookup and save use only the served file. The cold run exited 1 with failures on `/404` at both viewports. The unchanged warm run exited 0 with `ran_routes: 0` and `reused_routes: 4`. It dropped the failures and reported the unresolved findings twice under `/404.html`. The passing alias had populated the file's store entry, which the failed alias then read as its own pass.

Criterion 4 requires the failed URL to be measured again. Criterion 1 requires each route's own findings to survive reuse. Keep the served file as the byte input and retain verdict data per requested route. A CLI regression can extend the existing two-alias case with route-dependent contrast and check both the second exit code and each route's findings.

Evidence read back from `check review-b-astro-file-routes: 0 implementation/check-review-b-astro-file-routes-1795227646836-162324.log`. The probe logs both product exit codes and the report data.

### F2 The tests miss two criterion 3 cache inputs

The planned source assertion searches the whole checker for names (`text-contrast-reuse.test.ts:249–265`). The actual import of `contrast-core` satisfies it even if the helper is missing from `dependsOn`. The browser test changes the route-verdict store helper and the MIME map, which leaves that gap. It also changes shared CSS, which invalidates the cache by itself and does not test whether the effective scheme setting participates in the key. `emittedSchemes()` scans HTML as well as CSS, so an HTML-only addition of a dark media rule can change the schemes without changing the shared-output hash.

The same five planned CLI tests passed in an isolated copy after removing both the `contrast-core` dependency entry and the `schemes` setting. Criterion 3 requires each of those changes to rerun all routes. Exercise a change to the actual contrast helper in the existing mirror and a scheme change introduced inside one page's HTML.

Evidence read back from `check review-b-criterion-3-mutation: 0 implementation/check-review-b-criterion-3-mutation-1795227712397-181486.log`.

## Verification

- The planned contrast CLI command reported 5 passing cases after the latest test edit. The earlier mirror error is explained by the missing transitive import. `implementation/check-contrast-reuse-tests-1795227446004-72967.log`.
- `bun run test:route-verdicts` reported 12 passing cases. The planned contrast `--self-test` passed and `bun run test:e2e:declared-surfaces` reported 5 passing cases. `implementation/check-route-verdicts-helper-1795227448509-81375.log`, `implementation/check-contrast-self-test-1795227449488-81377.log`, `implementation/check-e2e-declared-surfaces-1795227454878-83427.log`.
- `akrogon verify` returned green on the reviewed head (receipt `f96775b3-a059-4c3c-af8a-979be4fbbe53`, `implementation/check-cheap-1795227490397-89427.log`). The diff leaves the runner and configured commands in place. No proof-command correction was recorded.
- The first diagnostic attempted Astro's directory format and stopped at a file/directory collision during fixture creation. The file-format diagnostic uses the kit's actual setting. `implementation/check-review-b-astro-routes-1795227617021-155670.log`.
- The contrast subroutine's existing report and exit contract applies to warm runs as well as cold runs. F1 violates that contract. The excluded subroutine is untouched. No `AREA.md` changed.
- All runs were local. No grants or paid launches.

## Test-Change trailers

`3fddf6c08c` records one trailer for `.claude/skills/test-verify/test/text-contrast-reuse.test.ts`, adding `semantic-carrier-contract.ts` to the mirror and the dependency assertion. The import in `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` substantiates the fixture change. Existing assertions were retained. `efb81613ba` adds a new test file and needs no trailer.

## 2026-11-21 check.repair

F1 repaired in `7976b027d` after reproduction commit `455ecadc0`. The cache still hashes the served file before browser measurement. It now retains separate element counts and findings for each passing URL under that file, and saves only results from the current route census. The checker source participates in the key, so entries with the previous payload miss the new key.

- `check contrast-alias-red: 1 implementation/check-contrast-alias-red-1795227902566-215721.log` ran the planned CLI command with the new test on the pre-fix product. The warm exit was 0 where the test expected 1. The five existing cases passed.
- `check contrast-alias-green: 0 implementation/check-contrast-alias-green-1795227962565-231841.log` ran the same command on `7976b027d`. All six cases passed. The regression checks that the warm run remeasures the failed alias, reuses the other three routes, and preserves counts and findings for both aliases.
- `check contrast-repair-self-test: 0 implementation/check-contrast-repair-self-test-1795227957085-231840.log` and `check contrast-repair-census: 0 implementation/check-contrast-repair-census-1795227959280-231842.log` reran both criterion 5 proofs on the repaired head. The helper suite's inputs are unchanged and its prior green result still applies.

## Handed to A

- F2, criterion 3 proof gap. The existing `bun test --isolate ./.claude/skills/test-verify/test/text-contrast-reuse.test.ts` command, checker mirror and dist fixture can exercise the missing cases. Edit the mirrored `contrast-core.ts` alone and add a dark media rule to a single HTML page without changing any shared file. Show each case independently fails when its key input is removed and passes on the complete checker.

## 2026-11-21 check.review after repair

Base `a1021dd60b30e7fd8bf1be271f12c2cf7d85eed4`. Reviewed head `51b5cf3128b5ca4eb153cd99be2ddf55dcd37e1c`.

Verdict: ready

- Ran the range-diff against the initial reviewed range. Both initial commits match. The three additions are the alias regression, the per-URL pass fix, and the criterion 3 tests. A's refresh kept the same base.
- F1 remains fixed. The latest suite includes the alias regression and preserves its failure, rerun-count and route-specific findings assertions. The checker and inputs for the self-test and browser census are identical to the head that passed both during repair.
- F2 is closed. The isolated HTML edit changes the reported schemes and requires all four routes to rerun. With only the scheme key input removed, just the edited route reruns. The contrast-helper edit requires all four routes to rerun. With only that dependency removed, all four routes are reused. Both behavioral assertions failed independently under the planned CLI command, and all six tests passed with both key inputs restored. Logs read back: `implementation/check-contrast-break-schemes-1795228036323-252899.log`, `implementation/check-contrast-break-core-1795228056873-266867.log`, and `implementation/check-contrast-reuse-tests-1795228075486-294710.log`.
- `akrogon verify` is green on the reviewed head. Receipt `f0eabd8f-b1bd-4839-b162-dcf17552284b` and `implementation/check-cheap-1795228127124-325256.log`. No runner or proof command changed. The repair restores the documented warm-run report and exit behavior. No paid or live launches.
- `Test-Change:` on `455ecadc0a` names the existing test file and the Astro file-format reproduction from F1. `Test-Change:` on `51b5cf3128` names the same file and F2. The two mutations substantiate the stronger assertions and the search now checks the actual key blocks. The trailer on `3fddf6c08c` is unchanged and was judged in the initial review.

No new Fixes.
