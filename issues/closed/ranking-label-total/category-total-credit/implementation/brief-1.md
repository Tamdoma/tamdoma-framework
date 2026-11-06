# Sub-brief 1 — category-total exemption in assertClaimBindings

## 1. Goal

Implement plan decisions D1–D4 in `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `assertClaimBindings` stops treating the ranking's category total as a provider figure when it is printed as the category total. You own exactly that one file.

## 2. Acceptance criteria

1. A printed figure whose value is a derived total demands no binding when it sits inside a verbatim occurrence of `parseRanking(geography.ranking).criterion` or `.label`, or is printed `of N`/`of the N` where no owner of N is named in its sentence or in any heading whose section contains it.
2. Every other occurrence keeps today's behavior: `CLAIM_BINDING_MISSING` / `CLAIM_BINDING_WRONG_PROVIDER` exactly as now, including provider-owned 15s printed without the `of`-form, and equal-valued figures whose sentence or enclosing heading names an owner.
3. All supplied bindings are still resolved through `resolveBinding` — `CLAIM_BINDING_UNKNOWN_FACT` still fires.
4. `assertFieldClaimCoverage` is unchanged — display fields keep demanding every printed dossier figure.
5. A ranking whose criterion/label contains no `of N` derives no totals and nothing is exempt.

The planned tests in `.claude/skills/write-satellite-content/test/category-total-credit.test.ts`, the `category-total-credit` describes in `assemble-page.test.ts` and `verify-network.test.ts` all pass; they are red now because the exemption is missing. You write and edit no test.

## 3. Read-first list

- `scripts/content-weaver-contract.ts` — `assertClaimBindings` (~line 896), the `reviewText` mask (~932), `claimSentences` (~1115), `printedNumbers` (~1073), `maskProviderNames` (~1090), `dossierNumberSet` (~1046), `resolveBinding` (~843), the heading-section block (~955–972), `assertFieldClaimCoverage` (~1007), `parseRanking` (~541), `escapeRegExp`.
- `test/fixtures/category-total-credit/README.md` and `expected.json` — what the recorded outcomes are.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

One region inside `assertClaimBindings`, after `resolveBinding` is mapped and before `claimSentences(reviewText)` is computed (current order already computes `resolved` before `sentences`; insert the mask between them, before `const sentences = claimSentences(reviewText)`):

- **Totals** (D1): from `parseRanking(geography.ranking)` take `criterion` and `label`; collect `Number(m[1])` for every `/of\s+(?:the\s+)?(\d+(?:\.\d+)?)/g` match in each. For the fixture geography this is `{15}`.
- **Owners** (D2): map `total → Set<provider.name>`; a provider owns N when its `google_rating.value`, `google_review_count.value`, any digit run in `fact.claim` (`/\d+(?:\.\d+)?/g`), or its `ranking.evidence` entry `value` (match on `entry.provider`) equals N. These are exactly the sources `dossierNumberSet` unions, partitioned by provider.
- **Exempt occurrences** (D3): scan `reviewText` for `/\d+(?:\.\d+)?/g`; for a match whose `Number` is a total, exempt when (i) the match's offset lies inside a verbatim occurrence of `criterion` or `label` in `prose` (find occurrences with a boundary regex on `prose` — names are not masked there, and `prose` shares offsets with `reviewText`), or (ii) the text immediately before the match in `reviewText` ends with `of ` / `of the ` AND no owner name appears (same boundary regex style as `maskProviderNames`: `(?<![A-Za-z0-9])name(?![A-Za-z0-9])`) in the containing sentence's span `prose.slice(sentence.start, sentence.end)` nor in `prose.slice(section.start, section.headingEnd)` for any section whose `[start,end)` contains the match.
- To get containing sentence and sections before masking: compute `sentences` and `sections` on the *unmasked* `reviewText`/`prose` first (the code already builds `sections` and `sentences` — hoist/keep them, apply the mask, then rebuild `printedBySentence` from the masked text). Keep offsets aligned: `sentences`/`sections` computed once on unmasked text stay valid because the mask is length-preserving.
- **Mask**: replace only the digit characters of each exempt occurrence with spaces in `reviewText` (length-preserving). Then `printedBySentence`, `assertNumberCoverage` and `covered` see the masked text. `resolveBinding` runs on all bindings as today.
- `assertFieldClaimCoverage` (D4): do not touch.

Chapter comment in repo style naming the rule and why (one short comment block, matching the existing `// Provider names print dossier figures legitimately…` style).

Chunks that must land first: none. Owned paths: `scripts/content-weaver-contract.ts` only. Shared resources: none.

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture, or `expected.json` — a red or wrong planned test is a mismatch returned to A, never a worker fix.
- Do not change `assertFieldClaimCoverage`, `runReviewPageChecks`, `assertNumberCoverage`, or any other function outside the mask insertion and its local computation — the plan owns D4/D5; deviations return as mismatch.
- Do not add refusal codes, dossier fields, or exports — none are needed.
- Do not gate on `pageKind` or caller — the rule lives inside `assertClaimBindings` for every caller (D6).
- Do not exempt occurrences outside the verbatim-criterion or the guarded `of`-form — the refusal battery fails exactly then.
- Reason: every exclusion above is a tested behavior; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the functions in §3 and the test file's describes to see the exact expected messages.
2. Implement totals/owners/exemption/mask in `assertClaimBindings`.
3. Install deps in this worktree (`bun install --frozen-lockfile --backend=copyfile`), run §7 commands, repair within scope until green.
4. Commit only `scripts/content-weaver-contract.ts` on a detached HEAD with a `fix(write-satellite-content):` subject and the commit id in your report.

Advisory size: 1 file, under 15 turns.

## 7. Commands

```
akrogon run-check --name u1-unit -- bun test --isolate ./.claude/skills/write-satellite-content/test/category-total-credit.test.ts
akrogon run-check --name u1-callers -- bun test --isolate -t "category-total-credit" ./.claude/skills/write-satellite-content/test/assemble-page.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts
```

A green run = 0 fail across both (the new file's tests all pass; the caller describes pass). Pre-existing tests elsewhere are not yours.

## 8. Done-when, evidence and report

All §2 criteria hold and both §7 commands exit 0. Report the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
