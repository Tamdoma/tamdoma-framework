# Review A: declared-pair-parse

Base `9586d0127b55be1265cdbf773f6be505c2474ed0`; reviewed head `ee00a9f5246f8ce9087777b596ca860d3f22dfa7` (3 commits: test pins, product fix, planned-test correction).

## Findings

None.

## Evidence

- Diff matches the locked design (Q1 verbatim): `validateSchemeContrast` keeps only the opaque-surface throw; the `textRoles` ratio loop is the entire deletion (7 lines). No call site changes; signature and name unchanged.
- Criterion 1: `token parse accepts a declared pair below 4.5` covers both schemes — model carries `#9a9a9a`/`#7a7a7a` unchanged (channel-exact) and `runPerSite` halts `CONTRAST_BELOW_AA` with the pair-table `measuredRatio` equal to the independently computed `contrastRatio`. Red-on-base evidence at plan time (`validateSchemeContrast:211` throw, `2.425 is below 4.5`).
- Criterion 2: `token parse keeps` proves translucent surface → `CONTRAST_BACKGROUND_UNRESOLVED` through `readContrastTokenModel` (real `runPerSite`), plus missing role key, unknown reference, unparsable colour at the parse boundary with exact message fragments. `malformed dark token structure` unchanged and green.
- Criterion 3: `desync` case asserts the `CONTRAST_BELOW_AA` finding names selector `p` with `measuredRatio < 4.5`; evaluator boundaries (3:1 large-text rule) and `link on dark section` unchanged.
- C2 still present (owned by `homepage-chain-recording`); re-pin of `unsampled page role rejects a 1:1 token pair` to `CONTRAST_BELOW_AA` is the exact-propagation contract and goes red on the other leaf's removal, as designed.
- Planned-test correction (`ee00a9f52`): `find` predicate fixed to the real finding shape (`selector`/`foreground`, no `background`), `Test-Change` trailer cites real halt output. Legitimate under the one-correction exception.
- `Test-Change` trailers on `e7ca72c2b` and `ee00a9f52` both name the changed test file and cite sources/reasons.
- Importers verified: `verify-token-contrast.ts` has its own shape/opacity `verifySchemePairs` (no ratio, no import of the changed function); `generate-satellite-tokens.ts` parses only generated valid output; frozen `render.js` bundles carry their own copies; no reliance on the ratio throw.
- Docs: `test-audit-satellite-network` SKILL.md/subroutine describe rendered-text AA (still true); `design-system-template.md:111` already states "no universal token-time contrast threshold" — the diff now matches that claim. No documented behavior changed; no AREA.md in diff.
- Proofs: all criterion commands green on the reviewed head (logs in `implementation/`); full `test:audit-satellite-network` green; `akrogon verify` green on `ee00a9f52`.

## Verdict

ready
