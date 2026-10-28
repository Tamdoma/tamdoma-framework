# Review B: prose-sentence-split

Date: 2026-10-28
Phase: check.review
Base: `713182777f99969486c04b98fb63b62845edf1c7`
Reviewed head: `9b9a7059c7ccc5a3aba503e63f7f92d8ab7cb91e`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions. Reviewed the complete two-file diff against the brief, design, plan and implementation report. No peer review was read. No code or test changes were made during this review.

The extractor follows plan D1-D5: paragraph inline tokens cover list items without markers, authored link labels survive, autolink targets and code drop, inline emphasis preserves prose, and sentence-splitter replaces punctuation splitting. Footer removal remains before parsing. `pageSentences`, normalization, exemption collection and repair limits are unchanged. Traced both affected-site and read-only-peer collection into `repeatFindings`.

## Verification

- E1. Read back `check verify-network-tests: 0 implementation/check-verify-network-tests-1793146628805-302472.log`: the exact planned `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` command passed 71 tests, including both new cross-site findings cases and the existing different-link-target case. The test commit precedes this run and no subsequent test/helper/fixture/config changes appear in the diff. Criterion 1 has whole-domain/list findings coverage and decimal extraction coverage. Criterion 2 retains the real short-sentence finding. Criterion 3 has emphasis, structural exclusion and link-label coverage.
- E2. Read back `check planned-tests-red: 1 implementation/check-planned-tests-red-1793146424620-253474.log` and `check c3-structural-break: 1 implementation/check-c3-structural-break-1793146509295-286069.log`. They show the old implementation emitting marker/domain fragments and raw emphasis, and the deliberate structural break emitting fence/footer text. The final implementation passes those cases. These are intentional red proofs, not outstanding failing checks.
- E3. Read back `check cheap: 0 implementation/check-cheap-1793146653661-304056.log`, produced by the implementation's `akrogon verify` on the reviewed head. Its logged base/head match this review. No planned test, runner or check configuration was skipped, filtered or disabled by this diff. No proof-command correction was made. Existing green evidence was reused rather than rerunning the full checks.
- E4. `check review-b-domain-probe: 0 implementation/check-review-b-domain-probe-1793146721723-316331.log`, read back through `akrogon log`, confirms the exported sentence helper keeps `www.example.com`, terminal `(www.example.com).`, the dated source line and `4.9` whole, and splits the required emphasis example into two sentences. Dependency setup first passed under the configured install lock.
- E5. `check review-b-final-scope: 0 implementation/check-review-b-final-scope-1793146741673-317529.log` confirms the clean worktree, clean diff whitespace and unchanged reviewed head. `check review-b-types: 0 implementation/check-review-b-types-1793146747198-317781.log` confirms the installed markdown-it type export and the configured green skills typecheck. Both logs were read back.

## Test-Change trailers

The path rule in akrogon's `src/test-files.ts` matches the changed existing test file. One trailer appears in `713182777f99969486c04b98fb63b62845edf1c7..HEAD`, on `f58395bc669b8da38208b61796d6da776e22dab0`:

> Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts — Q4 4a locked design updates two outdated expectations (bare URLs are prose kept whole; sentence-splitter keeps 'Third… last bit' as one) and adds cross-site floor cases for list markers, decimals, bare domains, emphasis, code fence and footer; no other existing expectation changed.

Accepted: criterion 1 requires bare domains to remain in whole sentences, and the locked design requires the installed sentence-splitter, whose ellipsis behavior supersedes the old regex expectation. The remaining existing regression assertions stay in place. New assertions validate extracted units and collected findings rather than arbitrary prose wording.

## Documentation

Opened the reference index, skills area entry, skill routes, `subroutines/shared/cross-site-copy-rule.md`, `kit/quickref.md`, `subroutines/targeted/repair-paragraphs.md` and `subroutines/phases/verify.md`. No documented behavior changed: those pages state repeat/exemption policy without prescribing segmentation. The changed source comment describes the new extraction rule. No `AREA.md` or lesson removal is in this diff. No reusable Nit remains to record.
