# Review B: flatten-variant-optional

2026-12-02, slot B, initial check.review. Verdict: **ready**. No Fixes, Nits or operator actions.

## Reviewed scope

- Base: `e757c9db5dbe6e5aac562433537029f949d71e31`.
- Head: `ad1cfa63833730282940eec7ca0a193807eab26d`.
- Reviewed all 20 changed files against brief criteria 1–5, design exclusions, plan decisions D1–D9 and the implementation report. Worktree clean. No peer review read or peer contacted.
- Production changes stay within the two existing variant walks and the 15 manifests. Both walks reject every own key except `when` and `required`. Existing entry checks remain in place. `ManifestVariant` and resolver code stay unchanged.
- Inspected all manifest diffs: eight nonduplicate entries move unchanged, duplicate scope descriptions merge into top-level descriptions, and only variants without required entries disappear. Surviving requirements remain unchanged. The top-level `business_schema_type` wording already covers the removed conditional description.
- Traced route-less drafting through `resolveReceivingManifest`, `allManifestEntries`, `checkOverlayEntryPath` and `applyRemainingOverlayInputs`. The two moved path entries now reach the existing security check, and refused values are not copied.
- Opened `docs/reference-index.md`, the hooks/skills/workflow area entries, `input-manifest.md`, `input-resolution.md` and the skill shape contract. No documented declaration syntax changed: the manifest guide already specifies top-level optional inputs and variants with `when`/`required`. No AREA.md or index changes in this diff. No lesson changes to assess.

## Verification evidence

Existing kept evidence was read through `akrogon log`; no tests rerun because the head and exercised inputs are unchanged and no missing proof or concrete concern required a new run. No live or paid launches, grants, fixtures or cleanup obligations in this review.

| Criterion | Evidence and judgment |
|---|---|
| 1 | [Red validator proof](implementation/check-c1-variant-key-refusal-red-1796223837377-2772238.log): both cases fail because the old validator returns no errors. [Final schema file](implementation/check-final-handoff-schema-1796226091537-3315638.log): 322 pass, 0 fail, including both refusal cases. Cases check skill, offending index and key. |
| 2 | [Red scan proof](implementation/check-c2-scan-variant-opt-red-1796223842433-2772693.log): T50 fails on old exit 0. [Final scan file](implementation/check-final-scan-tests-1796226090530-3315641.log): 46 pass, 0 fail. T50 verifies blocking exit, offending file/key/index and one finding with a clean adjacent variant. The same key loop handles arbitrary forbidden keys. |
| 3 | [Final skills scan](implementation/check-final-skills-scan-1796226090117-3315644.log): 100 compliant, zero failures/regressions. [Three-SKILL.md grep](implementation/check-c3-skillmd-grep-1796226013616-3314063.log): grep exit 1, no matches. [YAML comparison](implementation/check-c3-yaml-compare-1796226056828-3314688.log): eight verbatim moved entries and clean comparison. Checked the description merges directly in the diff. The final schema suite also validates live skill manifests. |
| 4 | [Red route-less proof](implementation/check-c4-routeless-overlay-red-1796223845757-2773008.log): both cases fail with MISSING rather than AMBIGUOUS. [Final resolver file](implementation/check-final-resolver-1796226092491-3315643.log): 150 pass, 0 fail, including both route-less traversal cases. The tests use the real skill manifest without a manifest override or route and assert `invalid_overlay_path_security` and absence of the rejected value. |
| 5 | The three final whole-file commands above match the planned `bun test --isolate ./<path>` commands. Together: 518 pass, 0 fail. [Final typecheck](implementation/check-final-typecheck-1796226099112-3315645.log) also succeeds. The removed JSON cast and optional-variant collection/conflict/build-env branches are gone. |

The final tests ran after the last test change and closing rebase. No planned test or runner was skipped, filtered away or disabled. Filtered red proofs are complemented by the final whole-file green runs. No proof-command correction was needed.

Confirmed leaf verify receipt `0a01222e-2d66-4e76-afef-0f6577496410` in the registered checkout's `issues/verify-runs.jsonl`: exact reviewed head/base, setup 0, cheap 0, completed 2026-12-02T15:42:09.120Z. [Kept cheap output](implementation/check-cheap-1796226129115-3317157.log) supports the receipt. No known-red allowance or blocked command. `git diff --check` is clean.

## Test-Change trailers

Listed from `e757c9db5dbe6e5aac562433537029f949d71e31..HEAD`, using `src/test-files.ts` to identify changed test paths.

1. `eb9386d215`:

   `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts brief done-criterion 1: new red tests for validator refusal of variant keys other than when and required`

   Accepted. Both additions directly prove criterion 1 and have the recorded pre-fix failures.

2. `eb9386d215`:

   `Test-Change: .claude/hooks/tests/scan-skill-shape.test.ts brief done-criterion 2: flipped T50 fixture to the refused variant optional case`

   Accepted. Brief item 4 and criterion 2 explicitly require this expectation change. Clean required-variant coverage remains beside the rejected variant.

3. `eb9386d215`:

   `Test-Change: .claude/hooks/tests/handoff-resolver.test.ts brief done-criterion 4: new red tests for route-less overlay traversal refusal on url_lists_root and approved_redirect_map_path`

   Accepted. Both additions directly prove criterion 4 with the real receiving manifest.

4. `003839da0a`:

   `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts brief item 4 and plan D4: removed the JSON cast and variants.optional branches; no existing expectation changed`

   Accepted. The helper edits remove the declaration surface the brief deletes. Required and top-level optional entry coverage remains.

5. `ad1cfa6383`:

   `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts brief item 1 flatten contradicts the expectation: zone_id moved to top-level inputs.optional, so the variant-optional assertions read the top-level sections; the variants[].optional object-input fixture case is unreachable because the flattened surface no longer exists`

   Accepted as a batch. The old zone_id lookup and object-input fixture contradict the removed variant-optional surface, as the worker's [two-failure run](implementation/check-u2-whole-file-1796225658162-3302952.log) confirms. The corrected test checks the four actual top-level destinations. The surviving `Cloudflare prep admits zone_id null or placeholder forms with empty custom_domains` test exercises real prep admission and catches reintroduction of a required string zone_id, while `live subroutine manifests carry no unlisted required-vs-optional conflicts` retains cross-manifest coverage. Object rejection remains covered for required, optional and variant-required entries, and forbidden variant optional declarations now have their own refusal proofs.

## Disposition

Ready for merge aggregation. No code or test edits made during review.

## 2026-12-02 check.repair: red merge exit

Incoming state: `merge-exit=red`, `run=3d1455f6-8434-4d94-9680-294061897627`, `top=ad1cfa63833730282940eec7ca0a193807eab26d`. No `refusal`, `base` or `base_verdict` field was recorded in the prompt or `state.merge_exit`. The merge receipt identifies patch base `e757c9db5dbe6e5aac562433537029f949d71e31`. Both initial reviews have no Fixes. A's N1 remains deferred and gets no repair.

### F1: outdated setup-variant expectation, repaired by B

Real source: the land run's `bun run framework:verify` executes `integrations/tests/seo-spider-subroutines.test.ts`. Its `technical SEO skill defines the setup and crawl scopes used by the seo blueprint` test required literal `scope: setup` in SKILL.md. Brief item 1 and design D3 require removing precisely that optional-only setup variant. The actual setup route and blueprint phase remain valid, but the old textual assertion blocks the merge. This is leaf-caused, not a main red or an inconsistent run.

Read both saved merge logs through `akrogon log`: [full verify](implementation/check-verify-1796227654684-3361651.log) and [automatic narrow retry](implementation/check-verify-1796227655159-3361651.log). Both report the same named test failing at the old setup assertion. The explicit narrow reproduction below confirms the cause on the rejected head.

Routing decision before editing: a test-expectation correction, with product code unchanged, belongs to B under check.repair. No product repair or new proof machinery is needed. Opened the manifest guide and the actual SEO blueprint, whose preflight/crawl phases declare `route: setup` and `route: crawl`. Replaced the two literal manifest-text checks with parsed registry route checks: `setup` must resolve to `phases/whole-skill-setup` and `crawl` to `phases/whole-skill-crawl`. All command checks and all 26 existing cases remain, without filters or widened expectations.

Commit: `f9ecb3e6ba38990ae8cc820eca295789b5089093`, changing only `integrations/tests/seo-spider-subroutines.test.ts`. Its final `Test-Change:` trailer cites brief item 1, the removed optional-only setup variant, the blueprint route contract, and the red/green correction evidence. Accepted against those sources.

Every correction run used the same whole-file command:

`bun test --isolate ./integrations/tests/seo-spider-subroutines.test.ts`

- E1. Old test on rejected head: `check repair-b-seo-before: 1` — 25 pass, 1 fail, missing `scope: setup`. [Log](implementation/check-repair-b-seo-before-1796227711112-3855352.log).
- E2. Corrected test: `check repair-b-seo-after: 0` — 26 pass. [Log](implementation/check-repair-b-seo-after-1796227740280-3856081.log).
- E3. Deliberate product break: temporarily changed SKILL.md's setup route to `phases/whole-skill-crawl`. `check repair-b-seo-break: 1` — the corrected test fails with the wrong setup target, 25 pass and 1 fail. [Log](implementation/check-repair-b-seo-break-1796227758352-3856542.log).
- E4. Restored the exact product content: `check repair-b-seo-restored: 0` — 26 pass. [Log](implementation/check-repair-b-seo-restored-1796227758552-3856626.log). The temporary product edit is absent from the committed diff.

All cited correction logs were read back with `akrogon log`. Dependencies were checked first through `check repair-b-setup: 0`. Search of integration/hook tests for setup/redirect-inventory literal containment expectations and optional-variant assumptions found no other stale containment assertion. The earlier review missed this integration test because the planned whole-file proofs and cheap checks do not run it. The correction removes its dependence on a redundant conditional input declaration.

### Final verification and disposition

`akrogon verify` passed on repaired head `f9ecb3e6ba38990ae8cc820eca295789b5089093`, base unchanged: receipt `62b08546-d16a-43a5-bd72-9bb4106914e9`, setup 0 and cheap 0, completed 2026-12-02T16:10:01.073Z. [Cheap log](implementation/check-cheap-1796227801068-3857220.log), read through `akrogon log`, includes skills scan clean and zero failing tests.

Earlier criterion 1–5 proofs remain valid: the only persistent change is this integration test, which none of those proofs consumes. Product files, their helpers, fixtures, config and lockfiles are unchanged. No paid/live operations, operator actions, handed-to-A items or reusable Nits held by B. Worktree clean and `git diff --check` clean. Returning to merge with F1 repaired. The command's land run owns the full merge-suite rerun.
