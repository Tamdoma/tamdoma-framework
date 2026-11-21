# Slot B initial review, 2026-11-21

Base: `0ad50a0d057b61d2c7ca1663b407873dfd9bf058`
Reviewed head: `fd32b1571d5e845a710e39bd8b4a4daa790a93f0`
Verdict: `fix`

## Fixes

- **F1 — The criterion 3 `pre` case accepts a finding from the excluded sample.** The brief requires exactly one `italic-leak`, from `*real*`, for `<pre><!-- </pre> -->*sample*</pre><p>*real*</p>`. In `.claude/skills/_shared/libraries/markdown-leak-walker/raw-comments.test.js:55`, `uniqueReasons` removes multiplicity and sample identity before comparing. Passing the exact brief input to `scanHtml` gives one finding on this head. Turning off only `pre` exclusion via its existing predicate option adds an `italic-leak` for `*sample*` while producing the same value the test asserts. This lets the planned proof pass when the named outcome fails and the blocking gate would report the sample as a leak. Keep the case and assert the single finding's rule and sample identity, then rerun `bun run test:markdown-leak-walker` on the updated test. Evidence: `check review-b-pre-proof: 0 implementation/check-review-b-pre-proof-1795264507671-239022.log`.

## Review evidence

- `bun run test:markdown-leak-walker` passed all six tests on the implementation tree. I read `implementation/check-raw-comments-green-1795264296269-4132371.log`, the pre-fix `check-raw-comments-red-main2-1795264183875-4034141.log` and the T1a/T1b/T2 deliberate-break logs. The planned test files, fixtures, script and runner wiring match what those runs exercised. The logs establish the comment, escaping and line-number results, with the criterion 3 proof gap above.
- Both planned wrapper commands passed. After/baseline logs were byte-identical for the respective wrappers: Astro 19 findings and pitch 11 on the fail fixtures. The self-tests exercise pass, fail, missing and empty dist. The recorded MPA build passed its markdown-leak gate.
- The committed head has a passing `cheap` receipt, verify pass `0944209b-9051-4a06-bdc6-3723725787b4`, status 0. `git diff --check` passed.
- My comparison of 1,054 tracked dist HTML files found two files with fewer findings and zero with additional findings, comparing rule and snippet. Evidence: `check review-b-dist-comparison: 0 implementation/check-review-b-dist-comparison-1795264487563-237604.log`.
- The walker Contract now describes whole-span skipping, retained line breaks and escaped-comment detection. No AREA files or index pointers changed. Astro and pitch both pass the exported default predicate, which ignores its second argument. The EmDash gate uses the Astro CLI.
- `Test-Change:` trailers in `0ad50a0d05..fd32b1571d`: none. `6d573fbe4a` adds a new walker test and package-script wiring. `fd32b1571d` changes only the walker and its Contract. No existing test matched by `src/test-files.ts` changed.
- No grants or paid/live launches were recorded. The leaf's check logs and timings match local verification activity. No proof-command correction was recorded.

## 2026-11-21 check.repair

Base: `0ad50a0d057b61d2c7ca1663b407873dfd9bf058`. Repaired head: `e748cea3712dfff051a847bcdd58a7ad072b7454`.

- **Slot A Fix 1 repaired.** An Astro static build reproduced the ends-at-EOF input through the kit's JSON-LD `set:html` pattern and a raw style partial. The JSON-LD contained an HTML example that put the tokenizer into its double-escaped script state, so the emitted closing tag did not close the element. A missing closing tag in the raw style partial likewise reached EOF. The old head reported two false findings in JSON-LD and one in CSS. The same build emitted identical HTML after the fix, with zero findings in both pages. Source evidence: `check repair-b-astro-eof: 0 implementation/check-repair-b-astro-eof-1795264665278-264545.log` and `check repair-b-astro-eof-after: 0 implementation/check-repair-b-astro-eof-after-1795264722316-276117.log`. Both temporary build roots were removed.
- `7cf7de1af9a5787cf7c26534ccc51470277b8003` adds one regression test using the two emitted pages. It failed on the scanner at `fd32b1571`, flagging both inputs. `e748cea3712dfff051a847bcdd58a7ad072b7454` treats an excluded element span that ends before its opening tag ends as extending to EOF. The walker suite passed all seven tests on the repaired head. Evidence: `check repair-b-raw-text-red: 1 implementation/check-repair-b-raw-text-red-1795264694571-272977.log` and `check repair-b-raw-text-green: 0 implementation/check-repair-b-raw-text-green-1795264721827-276113.log`.
- The independently planned Astro and pitch wrapper proofs passed, with logs identical to their respective baselines and 19 and 11 fail-fixture findings. Evidence: `check repair-b-astro-wrapper: 0 implementation/check-repair-b-astro-wrapper-1795264721847-276115.log` and `check repair-b-pitch-wrapper: 0 implementation/check-repair-b-pitch-wrapper-1795264721847-276114.log`. The criterion 6 documentation proof still applies and `git diff --check` passed.

### Handed to A

- **F1 — Criterion 3 test expectation.** In the existing Bun walker suite, the `<pre><!-- </pre> -->*sample*</pre><p>*real*</p>` case must assert exactly one `italic-leak` for `*real*`. Correct the deduplicating assertion, show it fails when `*sample*` is reported, and rerun `bun run test:markdown-leak-walker`.

## 2026-11-21 check.review after check.fix

Base: `0ad50a0d057b61d2c7ca1663b407873dfd9bf058`. Prior repair head: `e748cea3712dfff051a847bcdd58a7ad072b7454`. Reviewed head: `a234837ea0264cbe5ab909179a130c221ade4238`.

- **F1 resolved.** The criterion 3 `<pre>` case now checks the raw findings for exactly one `italic-leak` at the visible `*real*` position, with a matching snippet. I read back `implementation/check-f1-pre-case-red-1795264793941-357901.log` (exit 1, two findings against the required one after disabling `pre` exclusion) and `implementation/check-f1-pre-case-green-1795264797913-361822.log` (exit 0, seven tests passed on the reviewed head).
- The range-diff from the prior repair shows one added test-only commit. Its `Test-Change:` trailer names `.claude/skills/_shared/libraries/markdown-leak-walker/raw-comments.test.js`, cites criterion 3 and explains the assertion change. No other planned assertion, runner or fixture changed. The EOF regression test passed in the same run. The prior Astro and pitch wrapper proofs still apply. No documented behavior changed.
- The reviewed commit and tree match the completed `cheap` verify receipt `c076a673-6a47-46f6-b067-c59f95008c56` (status 0, `implementation/check-cheap-1795264852602-366927.log`). The repair diff passes `git diff --check`. No live or paid activity was recorded.

Verdict: `ready`.

## 2026-11-21 merge, solo attempt 66a1b041-fabb-4c91-93d4-a9d47201829e

Rebase target: `0f6a52c0ab13f610609597bfa6c0997164978aff`. Prior reviewed head: `a234837ea0264cbe5ab909179a130c221ade4238`. Resolved head: `3d8aa6bf453a1394df84df236c76cde59f6e0ba1`.

Resolved the walker Contract conflict by keeping the upstream bracket-marker rule and this leaf's HTML-skip rule. The package script and verify-stage entry already exist on the target. Retired-lesson helper reported `none`. `git diff --check` passed.

`git range-diff 0ad50a0d05..a234837ea 0f6a52c0ab..3d8aa6bf45` summary:

```text
1:  6d573fbe4a ! 1:  9258ed4534 test(markdown-leak-walker): raw comment and excluded-element skip cases
2:  fd32b1571d ! 2:  5381299201 fix(markdown-leak-walker): skip raw comments and excluded elements by parse5 tokenization
3:  7cf7de1af9 = 3:  db465ae555 test(markdown-leak-walker): reproduce raw-text skips at EOF
4:  e748cea371 = 4:  f150fe55f0 fix(markdown-leak-walker): skip raw-text elements through EOF
5:  a234837ea0 = 5:  3d8aa6bf45 test(markdown-leak-walker): assert the single italic-leak is *real* in the pre case
```

Merge verify receipt `e94e28e6-8760-4ffb-89de-2e05c598629c` is green on `3d8aa6bf45`. `verify verify: 0 implementation/check-verify-1795276822890-3923166.log` records the full suite, including 22 passing walker tests, both leak-gate fixture suites and the passing Astro build gate. No advisory commands are configured.

The merge gate requested a citation for frozen `package.json`. The rebased file is identical to the upstream file, and upstream already contains both required entries. The trailer-only commit `53807cd9a0` cites the design and upstream source. Its tree is identical to the verified tree.
