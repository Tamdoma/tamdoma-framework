# Fix A — site-design-producer (check.fix)

Repaired head: `2b0267848` (rebased onto `92702840e` during B's merge attempt; the 13 leaf patches are range-diff identical). Verify: `akrogon verify --known-red` green on the committed head (`verify cheap: 0 implementation/check-cheap-1793047855571-962084.log`).

## check.fix round 2 — merge wake=red recovery (M3, M4)

B's merge pass repaired M1 (removed the redundant optional `network_root` SKILL declaration, `6ab49f82f`) and closed F1/F2/F3. Two merge failures were left for this pass.

**M3, generated coverage drift — repaired.** `scan-context-loading.ts --check` failed because the vendored `frontend-design` skill row was missing from the generated artifact. Red reproduction `check merge-coverage-red: 1 implementation/check-merge-coverage-red-1793047721738-915350.log`; regenerated with `bun .claude/hooks/tests/scan-context-loading.ts` (commit `2b0267848`, Test-Change trailer); green `check merge-coverage-green: 0 implementation/check-merge-coverage-green-1793047835274-961081.log`.

**M4, remote-image CONNECT — classified, no repair.** `bun run test:remote-image` on the rejected head exits 0 (`check merge-remote-image: 0 implementation/check-merge-remote-image-1793047730244-919890.log`): the inner controlled run's `[FAIL] no network attempts ... CONNECT cdn.shopify.com:443` is proxy-control's expected teeth proof (it asserts the no-network check fails on an attempted fetch, status 1), and the outer run passed all assertions including `no network attempts during build`. The merge-run CONNECT was an environmental flake; no remote-image fixture, runner or build input is in this leaf's diff. The zero-network expectation is unchanged.

## check.fix round 1 — review-B F2

## F2: The agreement check misses validator changes under existing rule IDs

**Finding (review-B F2):** `SITE_PACKAGE_RULES` is a second manually maintained description. The checker compares it to copies in the instruction files; the test asserts rule-ID literals occur in it. Neither connects an existing rule's executable conditions to its description: changing `['name','email','message']` to add `phone` left every check green, and literals inside the statement itself satisfy the sweep.

**Repair:** The rule statement is no longer a separate description. `sitePackageRules()` renders `SITE_PACKAGE_RULES` from the same constants the validator enforces: `MANIFEST_VERSION`, `THEME_MODES`, `PALETTE_KEY_SETS` group names, `EXTERNAL_ATTRIBUTES`, `SRCSET_ATTRIBUTES`, `CONTACT_FIELDS`, and per-kind `PAGE_KIND_BINDINGS` (the BINDING line now states each kind's set). The validator code checks those constants (`SITE_PACKAGE_MANIFEST`, `SITE_PACKAGE_EXTERNAL`, `SITE_PACKAGE_CONTACT_FORM`), so an enumerable-condition change under an existing rule id changes the published text and the unchanged instruction blocks fail agreement. `fetch-font.ts` imports the shared `FONT_FACE_NAME` instead of keeping a duplicate decode. `checkSubroutines(dir)` is exported and the CLI sits behind `import.meta.main`, so the agreement scan can run against staged copies.

**Test commit:** `e0ed42fae` — `design-instructions.test.ts` gains the missing validator-side case: `sitePackageRules({ contactFields: [...CONTACT_FIELDS, 'phone'] })` must fail `checkSubroutines` against verbatim staged subroutines, shown red at `check fix2-test-red: 1 implementation/check-fix2-test-red-1793045030054-3814205.log`. An instruction-side drift case (staged block carrying a rule the validator never published must fail) is preserved in the same test. The literal sweep now strips the marked `// --- site-package-rules begin/end ---` region, so literals living only inside the statement no longer count as evidence the code names them.

**Fix commit:** `02f5edfee`.

**Evidence:** `check fix2-lane: 1` (76 pass, only the known base-red photo-gate runtime pin), `check fix2-validator: 0` (33 tests: site-design, site-design-chain, satellite-tokens-modes, shared-promotion), `check fix2-spine: 0`, `bun run hooks:typecheck` clean.

## F1: The instructed directory output crashes outcome recording

Repaired by B in check.repair (`7b7d4a3d8` test, `0f670f347` fix); re-checked and accepted.

## Next

`akrogon phase site-design-producer check.review --slot A` — B re-checks head `2b0267848` against the merge-recorded baseline base `92702840e`.
