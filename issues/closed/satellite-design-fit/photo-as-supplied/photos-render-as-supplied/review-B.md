# Slot B review

Base `915c373d08a9b8490d25e9915a10d6540741c0bb`. Reviewed head `9fa7e9858b110ececa6cc1da486e10af66dbd719`. Verdict `fix`.

## Fixes

- **F1. Judge CSS identifiers after resolving escapes.** The documented design and repair save commands feed the package stylesheet to `validateSitePackage`. On a clean copy of the committed homepage-chain site-1 package, Chromium resolves `drop-shadow(v\61r(--s))` as a shadow with the supplied CSS variable. The validator accepts it, although it refuses the equivalent `drop-shadow(var(--s))`. It checks the raw function name at `site-design.ts:937`. The inverse happens in the allowlist at lines 943–947. Chromium accepts `drop-sha\64 ow(0 0 4px #000)`, `n\6f ne` and `n\6f rmal` as `drop-shadow()`, `none` and `normal`, respectively, and the validator refuses them. This breaks the named `var()` refusal and passing-value outcomes in brief criteria 2–3 and design Taken 2a. Keep one regression at the existing `validateSitePackage` test boundary for the escaped nested `var()` and the allowed identifiers.
- **F2. Ignore comments between allowed filter functions.** The same save path refuses `drop-shadow(0 0 4px #000)/* outline */drop-shadow(1px 0 0 #fff)`. Chromium computes the same pair of shadows with or without the comment. PostCSS retains this adjacent comment in `decl.value`, and the all-functions check at `site-design.ts:940–945` rejects the comment node. This blocks a valid list permitted by criterion 3 and design Taken 2a. Cover the comment-separated list in the existing passing-values test boundary.

The reproduction uses the real package validator on a temporary copy of `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1` and the contact profile and page kinds from the committed seed sitemap. The original package returns zero violations. The probe adds each declaration to `site.css` and compares it with the Chromium CSSOM. The #857 declaration and plain `var()` refuse, and the plain shadow list passes. The five mismatches above are recorded in `check slot-b-photo-css-boundary: 0`, [kept output](implementation/check-slot-b-photo-css-boundary-1795512951836-134962.log). This diagnostic reports its observations and mismatch count. The earlier partial-fixture probes had unrelated file or contact errors, so the clean-package run is the verdict evidence.

## Verification

- Criteria 1–3 and 6. The reported `bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts` ran after the reviewed head and passed all 42 tests. The planned cases catch the #857 declaration, source coverage, property normalization, plain/nested `var()`, allowed-value examples, parse-error ownership and the content-only network result. The failing-at-planning and deliberate-break logs confirm the new checks detect the recorded failures. [Green run](implementation/check-crit-123-tests-1795512686428-3879974.log), [planning red](implementation/check-photo-pixels-red-1795511989435-3789536.log).
- Criterion 4. The planned rules-context command passed all 7 tests. The stable rule marker prints once in the published rules and default context, and the existing repair-context case confirms that the shared rules print once there. [Green run](implementation/check-crit-4-rules-context-1795512685457-3879975.log).
- Criterion 5. The Step 3 `imagery` bullet asks for framing, placement and artwork. Step 4 still handles home photo subject. The planned chain-review command passed all 15 tests including parsing the three committed findings. The effect on a reviewing model remains unproven as the brief specifies. [Green run](implementation/check-crit-5-chain-review-1795512701161-3880818.log).
- Criteria 6–7 and exclusions. The network gate still calls only the content export, whose returned findings are filtered to the existing rule. The diff touches four paths and contains zero changes to that caller, the save CLI, design and repair subroutines, fixtures, recordings or frozen renderers.
- Checked the reference index, skills area, design and repair save docs, network phase and variety subroutine. Save docs direct both units to the live validator and the network phase describes its existing gate. The variety bullet is the documented behavior change. Zero changed `AREA.md` files.
- `akrogon verify` recorded `cheap` green on the reviewed head. All three reported proof commands match the plan's runner, arguments and test files, with different log labels. No planned test, fixture helper or runner config changed after these runs. The diff passes `git diff --check`. No paid launch was needed. [Cheap check](implementation/check-cheap-1795512726863-3881119.log).

## Test-Change trailers

Both trailers in `915c373d08..9fa7e9858b` are in `0fd585262c`. Both paths match the `src/test-files.ts` rule, and both hunks add cases while preserving existing assertions.

- `Test-Change: .claude/skills/_shared/libraries/site-design.test.ts adds the package photo-pixels rule describe with the planned criterion proofs, shown red before the rule exists`. This matches the brief and planning log. The new refusal cases went red before the implementation. The recorded deliberate breaks cover the passing and isolation conditions that were green before the change.
- `Test-Change: .claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts asserts SITE_PACKAGE_PHOTO_PIXELS prints once in the export and the built context, shown red before the line exists`. This matches criterion 4 and the planning log failure for the stable rule marker.

## 2026-11-24 check.repair

Both initial reviews cover `9fa7e9858b`. Slot A recorded zero findings. Slot B's F1 and F2 require changes to the CSS value classifier and new regression cases. The existing suite passes all 42 tests on the affected head. The Slot B Chromium probe demonstrates the defects and serves as diagnostic evidence. The existing Bun runner and `withPackage` helper support the regressions. [Original suite](implementation/check-crit-123-tests-1795512686428-3879974.log), [Chromium probe](implementation/check-slot-b-photo-css-boundary-1795512951836-134962.log).

### Handed to A

- **F1.** Repair escaped CSS identifier handling and add a regression at the save validator. The existing tests check unescaped function names and keywords and leave this defect uncovered. The regression should refuse the escaped nested variable and accept the documented allowed values with CSS escapes. Brief criteria 2–3 and design Taken 2a.
- **F2.** Repair classification of a valid shadow list with an intervening CSS comment and add a regression at the same boundary. The existing test uses a space between the functions and passes with the defect present. Brief criterion 3 and design Taken 2a.

For each fix, run the new case red on the reviewed head and green with the repair through the planned `site-design.test.ts` command. The handoff requires no code or test edits from B.

## 2026-11-24 check.review after repair round 1

Base `915c373d08a9b8490d25e9915a10d6540741c0bb`. Prior reviewed head `9fa7e9858b110ececa6cc1da486e10af66dbd719`. Reviewed repair head `15a79ea481eb70fc85d61c8a163f734e3435a043`. Verdict `fix`.

`git range-diff 915c373d08..9fa7e9858b 915c373d08..15a79ea481` shows two added commits, `b1e64cc74e` for regression cases and `15a79ea481` for the repair. The repair touches only `site-design.ts` and `site-design.test.ts`. The design and repair save steps still call the same validator.

- **F1 verified.** The original escaped nested `var()` now refuses, and the escaped allowed function and keywords pass.
- **F2 verified.** Chromium renders both shadows in the original comment-separated list and the save validator now accepts it.
- **F3 Fix. Preserve CSS token boundaries when resolving escapes.** At `site-design.ts:938`, the repair decodes the entire declaration before the value parser determines which characters are inside comments. The synthetic reproduction adds a shadow with a CSS comment to the same forbidden grayscale and contrast functions from #857. On a temporary copy of the clean homepage-chain site-1 package, the save validator accepts `figure img { filter: drop-shadow(0 0 #000/* \2a/ ( */) grayscale(1) contrast(1.08); }` without a violation. Chromium ignores the original comment and computes the shadow, grayscale and contrast as three functions. The prior classifier refused the same PostCSS value. The repair decodes `\2a/` inside the comment as `*/`, exposing a parenthesis so the parser treats the following functions as part of a single `drop-shadow()`. This newly allows the photo changes the validator must refuse under brief criteria 1–2 and design Taken 2a. Keep F1 and F2 green and cover this forbidden filter list at the existing save-validator test boundary. [Before and after classifier results and Chromium output](implementation/check-slot-b-recheck-css-1795513349905-461893.log).

The two new planned-runner cases fail with the prior product code and pass on the repaired head. The site-design suite passed 44 cases, rules-context passed 7 and `akrogon verify` recorded a green `cheap` receipt on the repaired head. The rules and variety instructions are unchanged. The latest Chromium comparison independently verifies the original findings and shows F3. No paid checks ran. [Red cases](implementation/check-fix-cases-red-1795513148384-366335.log), [green site-design suite](implementation/check-crit-123-rerun-1795513197878-375188.log), [green rules-context suite](implementation/check-crit-4-rerun-1795513196854-375190.log), [cheap check](implementation/check-cheap-1795513223663-375935.log).

`b1e64cc74e` carries the repair's only `Test-Change:` trailer. It names `.claude/skills/_shared/libraries/site-design.test.ts` and cites F1/F2. The diff adds exactly the two cited cases and preserves the earlier assertions and runner settings.

## 2026-11-24 check.repair after round 1

`15a79ea481` is the reviewed head. F1 and F2 are verified. F3 is the new failure introduced by the repair's whole-value unescape. The recorded 44-test suite passes on that head even though the Chromium probe shows the save validator accepting the grayscale and contrast declaration. The existing `withPackage` helper and Bun runner can cover this case. [Site-design suite](implementation/check-crit-123-rerun-1795513197878-375188.log), [F3 reproduction](implementation/check-slot-b-recheck-css-1795513349905-461893.log).

### Handed to A

- **F3.** Repair the classifier so escapes resolve without changing comment and function boundaries, and add a save-validator regression for the recorded declaration. The existing suite exercises the plain #857 example, escaped identifiers and a comment between permitted functions. The new case needs to fail on `15a79ea481` and pass with the product repair on the planned `site-design.test.ts` command. Keep the F1 and F2 cases green. Brief criteria 1–2 and design Taken 2a.

## 2026-11-24 check.review after repair round 2

Base `915c373d08a9b8490d25e9915a10d6540741c0bb`. Prior reviewed head `15a79ea481eb70fc85d61c8a163f734e3435a043`. Reviewed repair head `c132a3e683918710a1fcf4c12eb9fed5bc1de9d6`. Verdict `fix`.

`git range-diff 915c373d08..15a79ea481 915c373d08..c132a3e683` shows two added commits, `29f39981f6` for the F3 regression and `c132a3e683` for the value scanner. The repair touches only the validator and its test. Both design and repair still enter the same validator at save.

- **F1–F3 verified on their original cases.** The escaped nested variable refuses and the allowed escaped names pass. The comment-separated shadow list passes. The new case proves that the comment with a CSS escape no longer hides grayscale and contrast.
- **F4 Fix. Preserve quoted strings when identifying CSS comments.** The new scanner treats `/*` inside a valid CSS string as the start of a comment at `site-design.ts:966` and copies everything after it without resolving escapes when there is no matching `*/`. At the documented save boundary, a filter on the homepage-chain fixture containing `drop-shadow(0 0 attr(data-tone type(<color>), "/*")) drop-shadow(1px 1px v\61r(--color))` passes. Chromium resolves the second shadow using `var(--color)`, which must be refused under brief criterion 2 and design Taken 2a. Replacing the second function with `drop-sha\64 ow(1px 1px #fff)` instead leads to a refusal of a valid shadow list, contrary to criterion 3. The previous classifier rejects the variable and accepts the allowed list. Both comparisons use PostCSS values from syntactically valid declarations in the probe, and the actual save validator reproduces the regression in each direction. Preserve CSS token boundaries through normalization and retain the F1–F3 cases. [Chromium, prior and current classifier, and save-validator results](implementation/check-slot-b-recheck2-css-1795513683990-584094.log).

The F3 case fails with the preceding product code and passes on the repaired head. The planned site-design suite passed 45 cases and rules-context passed 7. `akrogon verify` recorded a green `cheap` receipt on the repaired head. The rules and variety instructions are unchanged. [F3 red](implementation/check-fix3-case-red-1795513476472-495020.log), [site-design green](implementation/check-crit-123-rerun2-1795513542489-518986.log), [rules-context green](implementation/check-crit-4-rerun2-1795513540191-518988.log), [cheap check](implementation/check-cheap-1795513589872-521690.log).

`29f39981f6` carries the repair's only `Test-Change:` trailer. It names `.claude/skills/_shared/libraries/site-design.test.ts` and cites F3. The diff adds the documented case and preserves existing assertions and runner settings.

## 2026-11-24 check.repair after round 2

Reviewed head `c132a3e683`. The F1–F3 cases pass. F4 is a regression introduced by the new comment scanner. The preceding classifier handled the probe's quoted-string cases correctly. The existing 45-test suite passes with both F4 failures present. The current Bun command and `withPackage` helper support regression coverage at the save boundary. [Site-design suite](implementation/check-crit-123-rerun2-1795513542489-518986.log), [F4 probe](implementation/check-slot-b-recheck2-css-1795513683990-584094.log).

### Handed to A

- **F4.** Repair CSS value normalization and add save-validator coverage for both quoted-string cases. Resolve identifier escapes while preserving the boundaries of strings, comments and functions. Prove that the escaped variable refuses and the escaped shadow list passes. Run the new case red on `c132a3e683` and green after the fix with the planned `site-design.test.ts` command. Keep F1–F3 green. Brief criteria 2–3 and design Taken 2a.

## 2026-11-24 check.review after repair round 3

Base `915c373d08a9b8490d25e9915a10d6540741c0bb`. Prior reviewed head `c132a3e683918710a1fcf4c12eb9fed5bc1de9d6`. Reviewed repair head `cd025e5fa155ab821b1a926c67723fb7ff0ae3da`. Verdict `ready`.

`git range-diff 915c373d08..c132a3e683 915c373d08..cd025e5fa1` shows two added commits, `7dc29d53c8` for the F4 test and `cd025e5fa1` for the repair. The code recognizes a quoted string as a unit, including its escaped quotes, before looking for a comment delimiter. The unchanged save entry point exercises both F4 directions. A quoted `/*` followed by escaped `var()` now refuses, and the allowed escaped shadow list passes. F1–F3 also pass.

The preceding product code failed the new case at the missing variable refusal. The earlier Chromium probe demonstrated both failures. On the repaired head the planned site-design suite passed all 46 tests, the planned rules-context suite passed 7, and `akrogon verify` recorded a green `cheap` receipt. The diff passes `git diff --check`. [F4 red](implementation/check-fix4-case-red-1795513783893-672165.log), [prior Chromium evidence](implementation/check-slot-b-recheck2-css-1795513683990-584094.log), [green site-design suite](implementation/check-crit-123-rerun3-1795513815388-728449.log), [green rules-context suite](implementation/check-crit-4-rerun3-1795513814174-728452.log), [cheap check](implementation/check-cheap-1795513842942-730134.log).

The repair's only `Test-Change:` trailer is on `7dc29d53c8`. It names `.claude/skills/_shared/libraries/site-design.test.ts` and cites F4. The added case verifies both expected results and preserves earlier assertions. The diff introduces no blocking findings.
