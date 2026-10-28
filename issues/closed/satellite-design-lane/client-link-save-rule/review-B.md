# Review B: client-link-save-rule

Date: 2026-10-27
Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`
Reviewed head: `400c3ab493d13a499fb88cfcb710ba4eb972496d`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions. Reviewed the whole initial diff independently, without reading the peer's review. No code changes or commits made.

## Behavior and contracts

- **C1:** The save check feeds every rendered sitemap page to the extracted rule. Missing footer links and links outside the footer fail with `SITE_PACKAGE_CLIENT_LINK`; the footer binding passes. The new negative cases were red before implementation and pass now.
- **C2:** Committed home and rank packages still pass without a chrome client link. Removing the home body link fails, confirming home placement runs the rule rather than bypassing it.
- **C3:** Compared the extracted decision with the original `checkLinkPayload`: route selection, planned-page validation, client-host matching, anchor counts, placement, text, URL normalization, violation order, and audit halt/result construction are preserved. All 26 existing client-link fixture cases pass. The recorded count-threshold break fails four cases. The plan's count of 25 is a harmless inventory error.
- **C4:** `design-prep.ts` reads placement per site and emits `client_link_placement`; the site-design unit explains that field and the footer requirement. The declared-spec-key gate accepts it. The spec-field case was red before implementation and passes now.

Traced `collectSources` from sitemap entries through the shared build page emitter to `htmlByRoute`. The audit adapter reads dist into the same rule. The rule scopes evaluation to sitemap routes, so the emitted 404 does not alter link counts. Missing link plans retain the optional-plan behavior specified by D3.

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the renderer and audit skill pages, `validation/check-link-payload.md`, the save-check CLI, and the site-design unit. The new documented save behavior matches the implementation; the audit's documented behavior is unchanged. The repair instructions carry the same rule. No `AREA.md`, index, lesson, runner configuration, or required-check definition changed.

## Verification

Logs below are under this leaf's `implementation/` and were read back with `akrogon log` using absolute paths.

| Evidence | Kept check line | Result |
|---|---|---|
| Current-head C1/C2 proof | `check review-b-client-link-save: 0 implementation/check-review-b-client-link-save-1793131861351-907789.log` | 10 pass, 0 fail |
| Current-head instruction/spec gate | `check review-b-design-instructions: 0 implementation/check-review-b-design-instructions-1793131860918-907790.log` | 8 pass, 0 fail |
| C3 audit boundary | `check criterion3-client-link-parity: 0 implementation/check-criterion3-client-link-parity-1793131442673-858095.log` | 26 client-link cases pass |
| C4 prep boundary | `check criterion4-design-prep-spec: 0 implementation/check-criterion4-design-prep-spec-1793131442751-858097.log` | 13 pass, 0 fail |
| Configured check from implementation's `akrogon verify` | `check cheap: 0 implementation/check-cheap-1793131469037-860932.log` | Green; logged schema baseline names the reviewed head |
| Setup before reviewer proofs | `check review-b-setup: 0 implementation/check-review-b-setup-1793131857763-906488.log` | Locked configured install, no dependency changes |
| Final head, clean tree, whitespace | `check review-b-final-state: 0 implementation/check-review-b-final-state-1793131867278-909545.log` | Reviewed head unchanged, clean worktree, `git diff --check` passes |

The report uses the planned executable commands, arguments, files, and fixture scope. Different run-check labels do not change the proofs. No tests were skipped, filtered, disabled, or edited after their recorded green evidence. C3 and C4 prep logs follow the final commit. The original C1/C2 and instruction runs precede that commit by seconds, so B reran those exact planned test commands on the reviewed head. No full-suite rerun was needed with the existing green configured check and unchanged code.

Red evidence read back: `check criterion1-2-client-link-save-red: 1 implementation/check-criterion1-2-client-link-save-red-1793130985633-643324.log` (three intended negative cases fail), `check criterion4-design-spec-red: 1 implementation/check-criterion4-design-spec-red-1793130987123-643326.log` (placement/spec-key/instruction cases fail), and `check criterion3-fidelity-edit-red: 1 implementation/check-criterion3-fidelity-edit-red-1793131004234-644637.log` (four intended count regressions fail). These deliberate planning reds are not unresolved check failures.

## Test-Change trailers

Listed every trailer in `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c..HEAD`, applying `src/test-files.ts` from the installed akrogon source. All three occur in `c01b60461f0406d9458abd159bbac74b9528792d`:

1. **T1:** `Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts added 4 cases (footer no-link fail, footer pass, link-outside-footer fail, home body-link-absent fail); no existing expectation changed` — additions implement brief C1/C2 and plan C1's placement condition. Existing assertions remain intact.
2. **T2:** `Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts added clientLinkPlacement fixture option and spec-field case; no existing expectation changed` — brief C4 requires the emitted placement fact. Fixture extension and new assertion serve that outcome.
3. **T3:** `Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts added client_link_placement to VALID_SPEC and an instructions-text case; no existing expectation changed` — brief C4 and plan D4/D5 justify the new spec fixture field and fixed field-reference assertion. No prior expectation is weakened or removed.

No reusable Nit remains to record as a lesson. Readiness declares no grants or retained fixtures; the reviewed proofs are local CLI invocations and clean up their temporary fixture roots.
