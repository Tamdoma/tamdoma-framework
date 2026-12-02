# 2026-09-30: loader keywords are not resource-reference positions

## Case

`offer-join-deploy` repair review B at `1fb1934dcaf66965ebd19604f860b5851fa20bd9`. A normalization repair replaced whole script-body substitutions with regex-selected string spans near loader and module keywords.

## Evidence

- With `export const title="Alice"; ... textContent=title; fetch("Alice")`, changing the content and identical-byte resource to `Bob` still passed the real capture/gate comparison. The module matcher selected the exported content initializer as well as the fetch URL. Browser heading reads confirmed `Alice` changed to `Bob`.
- `xhr.open("GET", "/old.json")` with identical bytes renamed to `/new.json` failed real capture/gate comparison because the first-argument matcher selected `GET`, not the URL. Chromium loaded the JSON response.
- The exact XHR input passed through the actual prior-head library, confirming the narrower matcher introduced the false failure.
- The reported 22 fixtures and the new plain-assignment content fixture passed, but did not cover these valid syntax/API roles.

## Learning

Resource-reference spans depend on syntax and argument roles. An `export` keyword can precede a content initializer, and an `open` call can place its URL after the method. Test both directions of the contract through the real browser reader: preserve unrelated content values and accept identical-byte resource renames. A vocabulary match plus the next quoted string does not establish that string's role.

## Operator repair evidence

Re-check at `ec7d2a3f4b88d90ddd06c96e1f14dcdb551721d1` narrowed module matching and added a standard-method list for XHR. Fixtures 23/24 correctly handle the preceding exported-value and GET examples, and the full deployment suite passes 218 tests.

- `textContent='import "Alice"';fetch("Alice")` still passes comparison after changing both values to `Bob` with identical resource bytes. The matcher starts inside the content string. Actual Chromium heading reads show `import "Alice"` and `import "Bob"`, confirming a concealed visible change.
- `xhr.open("PROPFIND","/old.json")` still fails comparison after renaming the identical-byte resource to `/new.json`. Chromium records the loaded old URL. The helper chooses the second argument only for methods in its list, so this valid extension method leaves the real URL unchanged.

These are incomplete repairs of the same reference-role defects. Lexical context must establish whether a keyword is executable syntax, and argument position must establish a loader's URL. Adding recognized words cannot establish either property.

## Repair round 4 evidence

Re-check at `346c919335ac6e59d3848d909c3eb324ff756e22` confirms the method-list defect is resolved under the operator's all-literal loader rule, and fixture 25 rejects the preceding single-quoted content change. Both new real-reader fixture tests pass.

The new mask stops at the next matching backtick, so an inner template in an outer `${...}` interpolation exposes its literal text to the module matcher. With ``textContent=`Hello ${`import "Alice"`}`;fetch("Alice")``, changing both values to `Bob` with identical resource bytes still passes the actual browser/gate comparison. Normalized HTML is identical, while separate Chromium heading reads return `Hello import "Alice"` and `Hello import "Bob"`.

A lexical mask's boundary state must survive nested interpolation syntax. Treating the next same quote as the enclosing close does not keep the full template masked, and can cause false acceptance rather than the claimed safe false rejection. Verify content preservation with nested literals through the same browser reader that applies normalization.

## Repair round 5 evidence

Re-check at `741503e845db9e021e441994adf31cb0d5fb1f31` confirms fixture 27 fixes the nested-string case. A genuine fetch inside an interpolation also passes its identical-byte rename through actual capture/comparison.

Scanning holes as code introduces a new false acceptance because the scanner does not distinguish regex literal bodies. The following live script, changed from `Alice` to `Bob` with identical fetched resource bytes, passes at the repair head but fails with a normalized-markup diff through the actual prior-head library (`346c919335ac6e59d3848d909c3eb324ff756e22`):

```js
document.querySelector("h1").textContent=`Hello ${/import "Alice"/.source}`;fetch("Alice")
```

The new module matcher rewrites the regex's content as well as the genuine fetch reference. Separate Chromium heading reads show `Hello import "Alice"` and `Hello import "Bob"`. No comment opener occurs in this regex, so the documented over-masking limit is not exercised.

A partial lexical mask must preserve literal contexts whenever it exposes another region as code. Adding template-hole traversal without handling regex data creates a new false acceptance. Verify a repair against the prior reader, with both unchanged resource renames and changed displayed content, to identify the regression's exact introduction.

## Repair round 6 evidence and realism rule

The operator subsequently instructed B to classify crafted syntax/content cases without plausible real build/user/integration input as nonblocking Nits, recorded under `Deferred follow-ups`. F17 is now classified that way and is also resolved by the Babel AST rewrite at `e4a452b75b9ba980069002df03b0b0372fef4834` and fixture 28.

The rewrite introduces a separate realistic false rejection. Two isolated Astro 7.3.3 projects build this responsive integration with the real builder:

```js
fetch(window.matchMedia("(min-width: 768px)").matches ? "/wide.json" : "/narrow.json")
```

Renaming the genuine fetched JSON resources to `/desktop.json` and `/mobile.json` retains each payload's bytes and updates only the corresponding URL literals. Browser captures load both at 390px and 1440px. Separate DOM reads show identical `Offer details` text and mobile/desktop layout values on both versions. The new reader rejects the built output with a normalized-markup diff; the unmodified parent reader passes the same directories.

The AST visitor only passes each complete argument to a direct-string helper, so conditional arguments lose their static URL leaves. Its `.src` branch already uses a subtree collector and preserves analogous expression coverage. Correct parsing does not by itself preserve a caller's working reference coverage. Verify parser replacements with real emitted builds and genuine resource selection, and reserve crafted content-mimic cases for nonblocking follow-ups under the operator's rule.

## Operator-assisted F18 closure

Re-check at `9075ee8dfec1f11120dbfcbd036533382fd0d7b7` confirms F18 is resolved by reusing `collectStrings(node.arguments)` for loader calls and constructors. Fixture 29 passes through the real join reader. The same two actual Astro 7.3.3 builds now pass current-head capture/comparison and fail with the previous library, while independent browser reads retain the expected content and layout at 390px and 1440px. This closes the realistic parser-coverage regression without reopening crafted content cases.

Applied 2026-12-01 by .claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:486,491: loader arguments are walked whole by collectStrings; fixture 29 (real responsive build) runs through deploy-core.test.ts:10172 in framework:core-lane-a
