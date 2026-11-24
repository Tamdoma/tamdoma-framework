# Slot B review

Base `8cb0f14ee1dcdb49cd5c51d030a6f61d51e91b2a` (`origin/main`). Reviewed head `5814ef03b7134e09d49726c380443f5cc6fdf61a`. Verdict `fix`.

## Fixes

- **F1. The prepass can erase every office on a normal handoff.** The handoff resolver puts the canonical value `/.spec/shared/business/` into `inputs.business_data_path` as written. See `.claude/workflow/skill-dependencies.yaml:47`, `.claude/hooks/infrastructure/handoff-resolver.ts:955` and the Buffalo `wireframes/buffalo/session/01-prep/handoff.json` recording in the IA spine. The prepass says to pass the value through, but `emit-site-chrome.ts:48` uses it as a filesystem path. The documented invocation from the real Buffalo checkout exited 0 with zero offices and removed the scalar phone and address. Passing the absolute path to that checkout's business folder produced all three offices. Resolve the bound handoff path through the framework's path convention and cover that invocation at the writer boundary. Hits DC1 and plan D1/D4. Kept output `check review-b-writer-path: 0 implementation/check-review-b-writer-path-1795496972031-3338586.log`.
- **F2. Check 31 can accept an old address after the writer selects a new one.** The standard `admin-add-business-records` writer accepts operator-supplied facts as an array and writes one bullet for each in order (`SKILL.md`, Step 2). If the source includes the prior and corrected `Address` bullets in the same Facts section, the shared map takes the last one (`business-records/index.ts:46`), while the copied gate parser returns the first (`footer-offices-check.js:65–68`). In a copy of Buffalo's record with the corrected bullet and its actual built homepage, the writer emitted the corrected address and the gate passed the old footer. The original Buffalo website passes as a control. Use the shared reader as specified by the brief and binding design 1a, and prove C3 against what that reader selects. In the same gate path, a resolved business folder without `locations/` returns a skip (`footer-offices-check.js:75,89`), although plan D5 requires a pass for zero recorded addresses. Kept output `check review-b-gate-parity: 0 implementation/check-review-b-gate-parity-1795497091180-3533326.log`, `check review-b-buffalo-footer: 0 implementation/check-review-b-buffalo-footer-1795496914465-3240491.log` and `check review-b-gate-reader: 0 implementation/check-review-b-gate-reader-1795497078830-3513464.log` (last line proves the zero-locations case).
- **F3. C1 does not prove the fields of all three offices.** The no-GBP case checks the count, absence of `office_type`, and the shape of each tel link. The GBP case checks name, address and display phone only for Buffalo. In an isolated copy of the reviewed head I dropped the recorded addresses for Niagara Falls and Sanborn, and all four writer tests still passed. Assert the recorded field values for each office in the required no-GBP case. Hits DC1. Kept output `check review-b-c1-coverage: 0 implementation/check-review-b-c1-coverage-1795497118788-3574261.log`.
- **F4. C3 does not prove the missing address blocks the build.** The committed fixture already fails the CLI on unrelated checks, including missing package and font evidence. In an isolated copy I removed Check 31's `failures++` at `verify-astro-architecture.js:1702`. All three tests still passed, including the missing-address exit-1 assertion. Use otherwise passing CLI evidence so the missing office alone changes the verdict. Hits DC3 and the blocking architecture gate contract. Kept output `check review-b-c3-coverage: 0 implementation/check-review-b-c3-coverage-1795497151711-3633525.log`.

## Nit

- **F5. Malformed GBP YAML gets an anonymous parse error.** A truncated fixture produced exit 1 and left the input chrome intact, but stderr lacked the `facts/gbp-profiles.yaml` path stated by plan D3. This run only proves the diagnostic gap on an intentionally malformed fixture. Evidence that a producer can leave this malformed file for the prepass would promote it to a Fix. Kept output `check review-b-gbp-diagnostic: 0 implementation/check-review-b-gbp-diagnostic-1795497127987-3589414.log`.

## Verification

- Read the configured leaf receipt `78afc74e-c943-4a43-85b5-283703fa9f4a` for the reviewed SHA. Setup and `cheap` exited 0. Read `implementation/check-cheap-1795496802401-2991904.log`. `git diff --check` passed.
- The report used the four commands in the plan. Read their kept logs from the reviewed head. No later commit changed the tests or their source and fixtures, and the additional runner alias runs both new files. The join-mode path correction is a product-doc correction and leaves those proof commands intact.
  - C1, writer, 4 pass in `implementation/check-emit-site-chrome-1795496603321-2559482.log`. Planning failure in `implementation/check-emit-site-chrome-1795496061984-583254.log`. F1 and F3 apply.
  - C2, audit readers, 8 pass in `implementation/check-audit-records-1795496606205-2566920.log`. Shared functions preserve the audit's parser and join behavior.
  - C3, footer gate, 3 pass in `implementation/check-footer-offices-check-1795496605320-2564307.log`. Planning failure in `implementation/check-footer-offices-check-1795496139285-939860.log`. F2 and F4 apply.
  - C4, EmDash adapter, seed and fixture structure, 42 pass in `implementation/check-emdash-chrome-tests-1795496630515-2574070.log`.
  - Typecheck green in `implementation/check-typecheck-1795496638765-2681030.log`. The isolated alias smoke passed 7 tests in `implementation/check-footer-offices-lane-1795496778930-2988804.log`.
- Reviewed `shared-data-prepass.md`, `content-extraction.md`, the architecture gate registry and `post-build-gate.md`. The offer path agrees with the flat offer data layout. F1 covers the changed prepass path contract. No changed AREA.md or stale reference-index pointer. No covered operation ran.

## Test-Change trailers

All five trailers in `origin/main..HEAD` are on `19cb6c4ecc53077982530b3eb20623bcf27db376` and name paths matched by Akrogon's rule.

- `.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts` — “brief DC4 siteEntryToChrome case updated to the new chrome shape”. DC4 removes `footer.contact` and the brief names `contact.offices`. The adapted test still asserts all four keys and the new contact shape. Accepted.
- `.claude/skills/dev-build-emdash/test/build-seed.test.ts` — “brief DC4 happy path asserts contact.offices reaches the site entry verbatim”. C4 expressly maps this assertion to the new shape. The existing seed assertions remain. Accepted.
- `.claude/skills/dev-build-emdash/test/fixture-root-routes/src/data/shared/site-chrome.json` — “brief fixture updated to the emitted shape”. DC4 calls for removing `footer.contact` and the brief places offices under `contact`. Accepted.
- `.claude/skills/dev-build-emdash/test/fixture-simple-banner/src/data/shared/site-chrome.json` — “brief fixture updated to the emitted shape”. Same DC4 source and shape change. Accepted.
- `.claude/skills/dev-build-emdash/test/fixture/src/data/shared/site-chrome.json` — “brief fixture updated to the emitted shape”. Same DC4 source and shape change. Accepted.

## 2026-11-24 check.repair

Reviewed both initial reviews for `5814ef03b7134e09d49726c380443f5cc6fdf61a`. Slot A reported no Fixes. B committed these two proof corrections on head `77cd86239e5be09ebd69cb399b45062965775838`.

- **F3 repaired** in `71bc1e58ad01a72f40a0bad5555c5e6f42520cdc`. The existing no-GBP case used to check only list length, absence of `office_type`, and tel-link syntax. It now compares the three full office entries against the Buffalo records, including name, address, display phone and exact tel link, as required by DC1. Same four cases, same Bun test command. The old test passed after the Niagara Falls and Sanborn addresses were removed (`check review-b-c1-coverage: 0 implementation/check-review-b-c1-coverage-1795497118788-3574261.log`). The identical deliberate break in an isolated copy made the strengthened case fail (`check repair-b-c1-mutation: 1 implementation/check-repair-b-c1-mutation-1795497307637-3891750.log`). The actual head passed 4/4 (`check repair-b-c1-final: 0 implementation/check-repair-b-c1-final-1795497368523-3990787.log`).
- **F4 repaired** in `77cd86239e5be09ebd69cb399b45062965775838`. The old C3 fixture exited 1 on independent architecture errors and checked the complete footer only in the output block. The corrected test uses the passing raster-gate project's source and config plus its canonical kit helpers, keeps the existing footer HTML and business records, and asserts the complete footer exits 0. The missing-address case still requires exit 1 and the office ID. Same three cases, same Bun test command and Node CLI. The old test passed with Check 31 removed from the failure tally (`check review-b-c3-coverage: 0 implementation/check-review-b-c3-coverage-1795497151711-3633525.log`). With that same break in an isolated copy, the corrected missing-address case detected exit 0 (`check repair-b-c3-mutation: 1 implementation/check-repair-b-c3-mutation-1795497353585-3966552.log`). The actual head passed 3/3 (`check repair-b-c3-final: 0 implementation/check-repair-b-c3-final-1795497368676-3990788.log`).

C2 and C4 retain the green evidence above because this pass changed only the C1 and C3 test files. No operator actions or covered operations. `git diff --check` passed and the worktree was clean at handoff.

### Handed to A

- **F1** needs a product change and a fail-first writer regression for the normal handoff's `/.spec/shared/business/` binding. The unchanged C1 cases pass explicit filesystem paths, so they cannot accept the repair.
- **F2** needs a product change and fail-first gate regression for shared-reader address selection, including the resolved lane with zero locations called out by D5. The unchanged C3 cases have one address bullet per location and cover a truly absent business lane, so they cannot accept the repair.

## 2026-11-24 check.review after check.fix

Base `8cb0f14ee1dcdb49cd5c51d030a6f61d51e91b2a`, unchanged. Prior reviewed head `5814ef03b7134e09d49726c380443f5cc6fdf61a`, B repair head `77cd86239e5be09ebd69cb399b45062965775838`, reviewed head `817b2e67efa1b8a122eff14b236cd3233f0f24b6`. No rebase. Verdict `fix`.

- **F1 closed.** The normal handoff binding now goes through `resolveRepoPathField`. I took the recorded Buffalo handoff's `business_data_path` through the repaired CLI in the real Buffalo checkout, with a temporary copy of its chrome. It produced all three office IDs and the expected scalar phone. The regression also failed on the prior code and passes on the repaired tree.
- **F2 remains open.** The ordered operator-fact case and the resolved lane with zero locations now behave correctly. The same Buffalo scenario that passed with stale HTML now fails and names `buffalo-ny`. The gate still does not consume the shared parser's output. `8434759c00` reimplemented the writer's entire Facts map in `footer-offices-check.js:57–76` while the writer still uses `business-records/index.ts:32–48,97`. The real source is the ordered `## Facts` emitted by `admin-add-business-records` for operator records, whose address selection drove the original stale-footer false pass. For that source the checker still sets its expectation independently of what the writer reads, and the new fixture proves only that the two copies happen to select the same bullet in that case. The brief and binding design 1a explicitly require the gate to use the shared parser's output. Finish F2 by having the shipped Node gate and the Bun writer use one Facts implementation. Keep the corrected-address and zero-locations outcomes and the real CLI boundary.
- **F3 and F4 remain closed.** Both strengthened proofs are present in the repair diff and all prior cases still run. The malformed-GBP diagnostic remains the previously noted nit.

### Recheck evidence

- A's pre-fix run `check fix-a-f1-f2-red: 1 implementation/check-fix-a-f1-f2-red-1795497534760-57214.log` shows all three regressions red, including the stale-address test's exit 1 and the resolved empty lane wrongly skipping.
- On the reviewed head, I ran the exact planned C1 and C3 commands from the repo root. C1 5/5 in `check recheck-b-c1: 0 implementation/check-recheck-b-c1-1795497906733-744580.log`. C3 5/5 in `check recheck-b-c3: 0 implementation/check-recheck-b-c3-1795497907050-744582.log`. The concrete Buffalo writer and gate checks are in `check recheck-b-buffalo: 0 implementation/check-recheck-b-buffalo-1795497922991-771109.log`.
- Read A's current-tree C2 8/8, C4 42/42 and clean typecheck logs from the report. No planned case was skipped, filtered or disabled. Leaf receipt `739eb5ac-0a5d-4660-9963-718219735fcd` has setup and `cheap` exit 0. It names `8434759c00`, whose tree `86316f99eddd9a0049f6a0f614b3e5ffc2ceebc3` is identical to the reviewed head. The top commit adds only trailers. `git diff --check` passed.
- Read the prepass Contact chrome contract and the post-build gate documentation. The repaired writer now honors the documented handoff path. No changed `AREA.md` or reference index pointer. No covered operation ran.

### Repair Test-Change trailers

- `71bc1e58ad` names `test/emit-site-chrome.test.ts` under dev-build-astro, with DC1 as the source for the three complete entries. `77cd86239` names `test/footer-offices-check.test.ts`, with DC3 as the source for a passing positive case and a genuinely blocking negative case. Both were verified in B's repair.
- `d400f33da` names `test/emit-site-chrome.test.ts` for F1 and cites the real handoff resolver binding. `dc0f49b76` names `test/footer-offices-check.test.ts` for F2 and cites the ordered operator facts and resolved lane. Both registrations match the worktree diff and the kept red output.
- All 16 trailers on `817b2e67e` name the two F2 reproduction fixture directories under `.claude/skills/dev-build-astro/test/fixtures/footer-offices/`. For `corrected-address/`, the named files are `business/locations/buffalo-ny/info.md` and `project/{.build-published.json,.render-coverage-report.json,dist/.build-origin.json,dist/index.html,src/layouts/BaseLayout.astro,src/styles/app.css,src/styles/motion.css}`. For `empty-lane/`, the named files are `business/README.md` and the same seven project files. The new fixture files provide the DC3 corrected-address case and the D5 zero-record case, with the expected supporting project artifacts. No prior fixture expectation was removed.

## 2026-11-24 check.repair after recheck

Only F2 remained open on `817b2e67efa1b8a122eff14b236cd3233f0f24b6`. The previous repair fixed which address it selected, but kept a separate parser. This pass moved the existing shared parser into `business-records/fact-bullets.cjs` and wired Check 31 to it in `37c7acee50e100a01891dc4e46bff2ec8d239ba5`. The writer and audit still use the same `factBullets` API. A repository search for `function factBullets`, `factBullets(` and `recordedAddress(` found one implementation and the three production consumers. The gate's lane resolution and post-read whitespace handling are untouched.

Before the change, the Node probe ran Check 31 on A's corrected-address fixture. The footer passed, but the probe failed because Check 31 did not load the shared parser (`check repair-b-f2-shared-reader: 1 implementation/check-repair-b-f2-shared-reader-1795498055097-994815.log`). The existing fail-first C3 cases from `dc0f49b76` remain unchanged as the acceptance proof.

After the change, the same probe passed both assertions (`check repair-b-f2-shared-reader: 0 implementation/check-repair-b-f2-shared-reader-1795498444633-1098625.log`). All unchanged planned criterion commands passed on the repair commit.

- C1 writer, 5/5. `check repair-b-f2-c1: 0 implementation/check-repair-b-f2-c1-1795498444818-1151206.log`.
- C2 audit evidence, 8/8. `check repair-b-f2-c2: 0 implementation/check-repair-b-f2-c2-1795498446221-1151199.log`.
- C3 gate, 5/5, including corrected address and empty lane. `check repair-b-f2-c3: 0 implementation/check-repair-b-f2-c3-1795498445500-1151203.log`.
- C4 EmDash, 42/42. `check repair-b-f2-c4: 0 implementation/check-repair-b-f2-c4-1795498465462-1151208.log`.
- Typecheck. `check repair-b-f2-types: 0 implementation/check-repair-b-f2-types-1795498456344-1151202.log`.

`akrogon verify` was green on `37c7acee50e100a01891dc4e46bff2ec8d239ba5`, receipt `d065d938-9a08-4509-a6c1-5145830fa9b1`, setup and cheap exit 0. `git diff --check` passed. F2 is closed. No handoffs, operator actions or covered operations.

## 2026-11-24 check.repair after red merge

Merge exit `red`, run `90dc8593-f5ea-4442-ba16-c8c8613f734c`, top `37c7acee50e100a01891dc4e46bff2ec8d239ba5`. The receipt records patch base `8cb0f14ee1dcdb49cd5c51d030a6f61d51e91b2a`. The exit supplied no refusal or base verdict.

The land run and its narrow rerun both exited 1 on `test:sb-arch-source-checks` (`implementation/check-verify-1795498925107-2065347.log`, `implementation/check-verify-1795498922146-2065347.log`). This failure is leaf-caused. The leaf added a counted Check 31 skip without `--dist-root` as required by plan D5. Two existing self-tests in `verify-astro-architecture.js` still expected three skips. Both CLI runs reported four and returned the correct product exit codes, 0 for the clean pre-page case and 1 for the source violation. The previous verification ran the criterion proofs and cheap check, while the two assertions live in the source self-test invoked at merge. Searching the architecture script and its consumers found only those two pre-page expectations fixed to three.

Commit `baf81350e52db936457cce8c28f96765ab565b71` updates the inline self-tests to expect four skips and requires Check 31's own skip marker. The source is D5's counted no-dist skip. All 27 cases and the command remain the same. The product CLI is unchanged. The inline self-test file falls outside Akrogon's test-path rule, so the expectation source is recorded here and in the commit body.

- On the rejected head, `bun run test:sb-arch-source-checks` reproduced both failures. `check merge-red-arch-source-before: 1 implementation/check-merge-red-arch-source-before-1795498979660-3136715.log`.
- In an isolated copy, the corrected suite passed, then both cases failed after removing Check 31's skip increment. It printed four skip markers and summarized only three. `check merge-red-arch-source-deliberate-break: 1 implementation/check-merge-red-arch-source-deliberate-break-1795499023056-3218511.log`.
- On the repair head, the same command passed all 27 cases. `check merge-red-arch-source-after: 0 implementation/check-merge-red-arch-source-after-1795499038420-3246637.log`.
- Re-ran C3 through `bun test ./.claude/skills/dev-build-astro/test/footer-offices-check.test.ts` against the repaired file, 5/5. `check merge-red-footer-c3: 0 implementation/check-merge-red-footer-c3-1795499034601-3246638.log`. C1, C2 and C4 retain their green evidence because their inputs are unchanged. No operator action, covered operation or handoff.

Leaf verification on `baf81350e52db936457cce8c28f96765ab565b71` was green. Receipt `f7d2b67a-8b43-4f81-8346-639292727b89` records setup and cheap exit 0. Kept log `implementation/check-cheap-1795499462058-3246995.log`. Worktree clean, with `git diff --check` passing.
