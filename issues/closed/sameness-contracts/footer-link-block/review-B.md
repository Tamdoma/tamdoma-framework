# Review B: footer-link-block

Date: 2026-11-03. Phase: check.review, initial blind review.

Base: `09e80803763418b4852c06ad7fbd353df3fb4a66`
Reviewed head: `2696ba3fe5db127a8b173867603660201efe0e62`
Verdict: **ready**. No Fixes, Nits, unresolved questions or operator actions.

## Contract review

- **C1**: The save-check CLI rejects designer text beside the slot, including an inline-wrapped label and a spaced binding. The home-placement case proves rejection when the slot renders empty. The scan visits each text host, climbs the declared inline wrappers, and tests the owning block's descendant text.
- **C2**: A loose slot beside a text block or an empty `<hr>` fails. The empty sibling case independently exercises the non-inline child check. Checked-block deduplication preserves a violation for every offending block.
- **C3**: Bare, span-wrapped and newline-formatted slots pass in their own blocks. Sibling footer text stays outside the inspected block. The inline set matches the locked design. The parser root terminates the ancestor walk.
- **C4**: Read both changed design subroutines and their instruction checker. Both publish the validator's updated rule verbatim, with the inline list generated from the same fact used by validation. No AREA.md changed. Followed docs/reference-index.md to .claude/skills/AREA.md and traced the save-check and renderer callers. No caller/signature, rendered-link audit, frozen-package migration or excluded surface changed.

## Verification evidence

Read these kept logs using `akrogon log`; paths below are relative to this leaf.

- `check client-link-tests-red: 1 implementation/check-client-link-tests-red-1793663244119-59799.log`: six refusal cases fail before implementation because the CLI returns 0. This log contains the final split cases, matching the committed tests.
- `check instructions-tests-red: 1 implementation/check-instructions-tests-red-1793663246788-60446.log`: the published rule lacks the own-block clause before implementation.
- `check client-link-block: 0 implementation/check-client-link-block-1793663347887-65155.log`: all 22 tests pass through the real save-check CLI, including all seven added cases.
- `check client-link-instructions: 0 implementation/check-client-link-instructions-1793663350128-66281.log`: all nine tests pass, including both-doc agreement and the updated synthetic chrome.
- Both green commands match plan.md exactly. Their runs follow the final test commit `afe4ca9f09b1cf9c45b4c7131478e802141ac75b` and implementation commit. No later test/helper/fixture edits, proof-command corrections, skipped tests or runner configuration changes exist in this diff.
- `akrogon verify` exited 0 during review and reused green receipt `59a4791e-e6fa-4546-8160-bd493c7fa6e9` for current tree `a291453b25db1a0ac35da7eaa0b6c8985413c7d5`. Read back `implementation/check-cheap-1793663376596-67274.log`, which identifies the reviewed base/head and completes the configured cheap checks.
- `check review-b-metadata: 0 implementation/check-review-b-metadata-1793663459834-99987.log` includes a clean `git diff --check`. Worktree remained clean. Existing current-head proof was reused without rerunning suites.

## Test-Change trailers

Reviewed `09e80803763418b4852c06ad7fbd353df3fb4a66..HEAD` and the installed akrogon `src/test-files.ts` path rule. Both existing changed test files match that rule. Commit `afe4ca9f09b1cf9c45b4c7131478e802141ac75b` carries:

```text
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts adds the 'client-link own-block rule' describe staging footer/home placements per plan criteria 1-3; no existing expectations changed
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts adds 'the published client-link rule states the own-block contract' for criterion 4 and moves the published-bindings synthetic chrome's {{{client_link}}} into its own <p> under <footer> so the chrome stays valid once the own-block rule lands; old code still passes it
```

Both sources agree with the brief and design. No existing assertion was removed or weakened. The existing published-binding test retains its binding coverage and real CLI invocation while its chrome now meets the required own-block contract. The implementation commit changes no test files.
