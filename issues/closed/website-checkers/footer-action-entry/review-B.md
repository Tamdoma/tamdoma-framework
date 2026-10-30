# Review B: footer-action-entry

Date: 2026-10-29. Phase: check.review. Verdict: **fix**.

Base: `5b8293dcfce1304add263825c882a13fde57c61b`.
Reviewed head: `5b733b43646fe4eeb85569417352de4b4c1f2b2f`.

Reviewed the whole initial diff against brief C1–C4, the locked design, plan D1–D8, implementation report, navigation/rendering contracts and real consumers. No peer review was read or contacted. No code was changed or committed.

## Fixes

### F1: Reject action on dropdown and mega-menu header links

Location: `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js:108`, with the uncovered branches at lines 125–164.

The new action refusal lives in `invalidLink`, but `invalidNavigationItem` calls that function for top-level `link`/`cta` items and nested links only. A top-level `dropdown` or `mega-menu` carrying a string `href` and `action: "consent-open"` still loads and passes nav-closure.

Source and consequence: C2 explicitly requires header links carrying an action and a string href to be refused. These parent links are real header anchors: the Navigation Spec Schema example includes a clickable dropdown parent, and `kit/typed-header-template.astro:118` and `:158` render string-href dropdown/mega-menu parents as anchors. A composition spec with an action on such an entry passes the validator and closure gate, then renders a route anchor that ignores the action. This also contradicts the newly documented refusal of `action` on every `desktop.items[]` entry in `contracts.md:347` and composition-validator Gate 5.

Reproduction: wrote temporary `_navigation-spec.json` inputs for each of `link`, `cta`, `dropdown` and `mega-menu`, with `{label: "Cookie settings", href: "/", action: "consent-open"}` on `desktop.items[0]`. The dropdown contains one valid group and Home link, and the mega-menu contains one valid category and Home link. Used the existing `desktop-action/project` built fixture and the real CLI:

```text
node .claude/skills/dev-build-astro/scripts/verify-nav-closure.js <desktop-action/project> --composition-maps-path <temporary maps> --dist-root <desktop-action/project/dist> --navigation-closure-intent-path .navigation-closure-intent.json
```

Both `link` and `cta` were refused at `desktop.items[0].action`. Both `dropdown` and `mega-menu` returned `loadAccepted: true`, CLI exit 0 and `nav-closure: ok`. The probe asserted C2's refusal outcome and exited 1. Temporary inputs were removed in `finally`, with absence confirmed in the log.

Evidence, read back with `akrogon log`:

```text
check review-b-c2-desktop-refusal: 1 implementation/check-review-b-c2-desktop-refusal-1793271306229-2209607.log
```

This red is caused by the leaf's incomplete desktop action restriction, so no unrelated-red retry or known-red disposition applies. The permanent `desktop-action` fixture exercises only a nested dropdown link and does not catch this gap. Enforce the desktop-entry action restriction before the type branches and add the C2 regression at the existing validator/nav-closure boundary.

### F2: Remove prose wording requirements from the new contract test

Location: `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js:274–279`, within `footer-action-contract-docs`.

Source and consequence: the planned `canonical-fixtures` command now makes prose phrases such as `are carried unchanged` and `are skipped by the slice`, their Markdown formatting and table placement executable pass/fail requirements. The assertions judge the implementation author's exact prose instead of the C4 contract's meaning. This makes a meaning-preserving edit fail the required proof and violates the operator's Function over form rule and check.review's explicit rejection of prose/output wording tests. These phrases are not commands, numbers or fixed executable references.

Keep the contract documentation and inspect its meaning for C4. Remove the new prose-sensitive assertions rather than expanding their accepted vocabulary. Literal action identifiers, paths and HTML attributes may be checked where their exact spelling is the contract. Any resulting correction of a test expectation or the planned C4 proof belongs to A under the repair exceptions.

Evidence: the reviewed diff contains the new regex assertions, and the recorded canonical proof runs `footer-action-contract-docs` as a required record:

```text
check review-b-diff: 0 implementation/check-review-b-diff-1793271060061-2074643.log
check canonical-fixtures: 0 implementation/check-canonical-fixtures-1793270961860-1970417.log
```

Both logs were read back with `akrogon log`. Existing prose tests outside this leaf are outside this finding's scope.

## Verification and proof freshness

The report's tested head `0564cbb9ed5c55a3cefe0efd928b258f44b8321c` and reviewed head have the identical tree `e08594facb58a9a47b914633722b87a676369d87`. The final commit was amended to add its message/trailer, with no file change. The report's final proof runs are therefore current for every test, helper, fixture and runner input. No planned command was changed, skipped, disabled or filtered beyond the `-t 'happy path'` selection already specified in plan.md.

Read back the report's exact planned proof logs:

```text
check nav-closure-selftest: 0 implementation/check-nav-closure-selftest-1793270961015-1970345.log
check canonical-fixtures: 0 implementation/check-canonical-fixtures-1793270961860-1970417.log
check build-seed: 0 implementation/check-build-seed-1793270971658-1970730.log
check cheap: 0 implementation/check-cheap-1793270992205-1971575.log
```

Nav-closure ran all 16 cases, canonical fixtures ran all 19 records, and the exact planned seed command ran 1 test with 84 assertions. The report records `akrogon verify` green on the identical tree. No full-suite rerun was needed for unchanged inputs. The passing planned checks do not clear F1's independently demonstrated C2 failure.

Also read back the planning red logs: nav-closure `implementation/check-nav-closure-selftest-1793270231576-1433311.log` refuses the action spec on the old string-href rule and exposes acceptance of the mixed/footer and desktop-action cases; canonical `implementation/check-canonical-fixtures-1793270257484-1452873.log` throws on the null href; seed `implementation/check-build-seed-1793270273162-1457145.log` fails the Cookie settings absence assertion. These establish the C1 red-first failures. Final green logs are after the final content edits.

Before the dependency-using review probe, ran the configured setup under the install lock:

```text
check review-b-setup: 0 implementation/check-review-b-setup-1793271142146-2134773.log
```

Only the final complete CLI probe is used as F1 proof. Earlier exploratory invocations omitted required flags and are not acceptance evidence. No paid/live operations, credentials or fixture grants were needed.

## Test-Change trailers

Listed from `<target>..HEAD`, where target is the configured base. The installed `src/test-files.ts` path rule matches the existing `test/build-seed.test.ts`; the script paths below do not match that rule, so their extra trailers are voluntary. New fixture files require no existing-file trailer.

1. `9852cb0efb`:
   - `Test-Change: .claude/skills/dev-build-astro/scripts/verify-nav-closure.js adds six selfTest cases and an optional expectedFindingContains tuple element pinning the entry path; existing cases untouched.` Accepted: brief C1/C2 require action acceptance/refusal and the exact entry path. No old assertion was changed or removed.
   - `Test-Change: .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js adds the pass-related-page-routes-footer record; existing records untouched.` Accepted: brief C1 requires the projection to skip footer actions. The later D6 reference projection change filters action entries without changing an existing expected dataset.
2. `e27650d4bb`:
   - `Test-Change: .claude/skills/dev-build-emdash/test/build-seed.test.ts adds the footer action injection and absence assertion inside the existing happy-path test; no existing expectation changed.` Accepted: brief C1 and #484 describe the actual dead-`#` menu item. The seed CLI red-first log confirms the source and the new assertion. Existing route/menu assertions remain.
3. `5b733b4364`:
   - `Test-Change: .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js adds the footer-action-contract-docs record asserting the D8 doc text; no existing record or expectation changed.` Rejected in part under F2: D8/C4 authorize documentation content, not mechanical enforcement of its prose phrasing.

## Documentation and scope

Opened the Navigation Spec Schema, composition-validator Gate 5, typed navigation rendering, shared-data prepass, canonical-data sources and consent lifecycle contracts, plus the reference index and skills area. The footer union, action allowlist, projection exclusions, unchanged chrome transfer and consent reopen button are documented. F1 is the concrete mismatch between the desktop refusal claim and the live validator. The design excludes a browser reopen proof and leaves the consent verifier unchanged, so neither is required here.

No AREA.md or index file changed. No lesson line was changed or cited by the implementation. No additional reusable Nit is held.

## Operator actions

None.

## Verdict

**fix** for F1 and F2. Request `check.repair` for slot B. F1 is a product repair. F2 requires A's handling if its repair changes test expectations or the planned proof, as specified by the skill's repair split.

## check.repair — 2026-10-29

Starting head: `5b733b43646fe4eeb85569417352de4b4c1f2b2f`.
Repaired head: `a7971655eae5b776d94aafc1a2ed155e29f06b18`.

Read both initial reviews. A has no Fixes. B's F1 is repaired and F2 is handed to A below. No operator action is open.

### F1 repaired

- Test commit `5d725fc7d31708ad4137547ce09dd4c1dd0359c4` adds one parameterized reproduction to the existing nav-closure self-test for clickable dropdown and mega-menu parents. It uses the existing built fixture and temporary spec inputs, cleaned in `finally`. The commit's `Test-Change` trailer cites F1, brief C2 and the real header anchors in `typed-header-template.astro`. No existing expectation changed.
- Fix commit `a7971655eae5b776d94aafc1a2ed155e29f06b18` rejects `action` in `invalidNavigationItem` before type dispatch. All desktop parent types now share that refusal. The existing `invalidLink` refusal continues to cover nested group/category links and route entries falling through the footer validator.
- Appended one dated implementation note to plan.md for the parent branches omitted by D2, citing brief C2. No other plan text or design decision changed.

The reproduction ran before the product fix and failed for both affected types with `expected exit 1, got 0`. After the fix, the same planned command passes and both entries report `NAV_CLOSURE_SPEC_INVALID` at `desktop.items[0].action`:

```text
check nav-closure-selftest: 1 implementation/check-nav-closure-selftest-1793271507202-2356221.log
check nav-closure-selftest: 0 implementation/check-nav-closure-selftest-1793271532578-2364334.log
```

### Verification

Reran the original planned commands on the committed repair head. The nav-closure self-test now covers 18 cases, canonical fixtures cover 19 records, and the seed happy-path test passes 84 assertions:

```text
check canonical-fixtures: 0 implementation/check-canonical-fixtures-1793271533347-2364335.log
check build-seed: 0 implementation/check-build-seed-1793271538960-2364333.log
check cheap: 0 implementation/check-cheap-1793271570837-2372064.log
```

All cited red/green proof logs and the cheap check log were read back with `akrogon log`. The planned proofs remain A's existing commands and harnesses; B added only F1's reproduction. `akrogon verify` completed green on the committed head, receipt `6740bc11-3dea-46d1-97eb-1db6e022a819`, tree `3c64a5817017cac092f4584a5dc094b3e6f87b5a`. A second invocation reused that receipt with exit 0 and ran no checks again. No merge checks were run. The working tree is clean.

### Handed to A

- F2: Remove the new prose-sensitive assertions in `footer-action-contract-docs` and record C4's documentation-content evidence. This corrects existing test expectations and may correct the planned C4 proof, both explicit exceptions to B's repair scope. Keep the documentation and executable identifiers. The existing canonical fixture runner is sufficient; no machinery or live action is missing.

### Repair disposition

F1 is complete. F2 remains open. Request `check.fix` for A under the skill's test-expectation/proof-command exception.

## check.review re-check — 2026-10-29

Verdict: **ready**. F1 and F2 are resolved. No new Fix, Nit or operator action is held.

Prior reviewed base/head: `5b8293dcfce1304add263825c882a13fde57c61b` / `5b733b43646fe4eeb85569417352de4b4c1f2b2f`.
Handed-off refreshed base/head: `0d3236aebd5dafbff4207fab69ed8dc8fc863b91` / `c9374857f52d4c6f380cf0b61016b165ddcd7d6b`.
Current reviewed head: `738153601543687552c5f5c4bc6b9532c11d66d8`.

### Repair scope and findings

Computed the report-required `git range-diff 5b8293dcfc..5b733b4364 0d3236aebd..c9374857f5`. All five original commits map unchanged; the only additions are B's F1 reproduction and fix. Also compared `5b8293dcfc..a7971655ea` with `0d3236aebd..7381536015`: all seven earlier commits map unchanged, with only A's F2 correction added. Reviewed those repairs and `c9374857f5..7381536015`, without reviewing main's commits as repair.

```text
check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1793271787567-2642380.log
check recheck-b-reference: 0 implementation/check-recheck-b-reference-1793271835803-2662713.log
```

- F1: The parent action refusal and its parameterized reproduction survived the refresh unchanged. The current self-test refuses both dropdown and mega-menu header parents at `desktop.items[0].action`. The prior red-first evidence remains applicable.
- F2: `7381536015` removes the prose phrases and footer-word co-occurrence requirements. Remaining checks concern literal identifiers, the action-entry shape and the named projection rows. The existing runner and all 19 records still run. This is the requested test-expectation correction, with unchanged proof commands, so no proof-command replacement or new red reproduction is required. No product-regression expectation was removed.

Directly checked C4's meaning in the six contract documents: the footer link/action union, closed action list, unchanged chrome transfer, projection skips and consent reopen button/wiring remain stated. No documented behavior changed in A's correction. No AREA.md, index, runner configuration, lesson or fixture file changed in that correction.

### Current verification

Read back the report's current planned proof logs and required check log:

```text
check nav-closure-selftest: 0 implementation/check-nav-closure-selftest-1793271697605-2583234.log
check canonical-fixtures: 0 implementation/check-canonical-fixtures-1793271691582-2577163.log
check build-seed: 0 implementation/check-build-seed-1793271711208-2586381.log
check cheap: 0 implementation/check-cheap-1793271744340-2601877.log
```

These prove 18 navigation cases, 19 canonical records including the corrected contract record, and the original seed happy-path test with 84 assertions. No planned test or runner was skipped or disabled, and the seed filter is unchanged from the plan. The report records the corrected expectations and refreshed commits; the current proof inputs have no later changes.

`akrogon verify` returned exit 0 by reusing current green receipt `c8a45bc7-fd4b-49e9-bac2-d1da38e1128a`, tree `6ded7b154361205a292b9ad00e563c18261208a8`. No checks were rerun. The working tree is clean.

### Repair Test-Change trailers

- `01ffff3d86`: `Test-Change: .claude/skills/dev-build-astro/scripts/verify-nav-closure.js adds the F1 reproduction for header parents that render as anchors in typed-header-template.astro; brief C2 requires refusal of action with a string href.` Accepted against F1/C2 and the previously recorded red-first proof.
- `7381536015`: `Test-Change: .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js corrects footer-action-contract-docs expectations per review-B F2; prose-sensitive regexes replaced by literal-identifier checks, the documented contract unchanged.` Accepted against F2 and the operator's Function over form rule. These script paths do not require trailers under `src/test-files.ts`, but both carry the cited source voluntarily. The rebased original trailers retain their initial dispositions, with F2 now resolved.

All cited logs were read through `akrogon log`. No reusable Nit remains to record. Request `merge` for slot B with verdict `ready`.
