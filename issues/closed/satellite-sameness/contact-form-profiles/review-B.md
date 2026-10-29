# Review B: contact-form-profiles

- Phase: initial check.review, slot B, 2026-10-29.
- Base: `23b07e52c4b941c41d7d2b60daaef98ebdbf305d`.
- Reviewed head: `9458a39176bf942b2c7db64d462f05ce2f04d244`.
- Verdict: **fix**.
- Reviewed independently, without reading the peer review or contacting the peer. No code or test changes, commits, external calls or paid actions.

## F1: Missing or unknown profile passes the save gate but fails the shipped renderer

**Fix.** `.claude/skills/_shared/libraries/site-design.ts:483-487` returns without a violation when `profile === undefined`. That return was added after 1.13.0 was frozen. Its frozen validator at `renderers/1.13.0/render.js:15927-15929` still correctly reports “contact page declares no resolvable contact field profile”.

**Real source and trace.** The designer saves a package and runs the documented `check-site-design.ts <site_root>` command. That CLI reads the contact page at lines 54-58, mapping an absent pair or unknown profile ID to undefined. The existing sitemap schema (`arch-differentiate-satellite-anatomy/data/sitemap.schema.json:171-186`) permits an absent contact_pair and does not enumerate profile IDs, so an upstream validator does not exclude these states. Both paths reach the new silent return. The production bundle independently resolves the same sitemap through `site-package-render.ts:514-516` and rejects it.

**Consequence today.** The required save gate certifies a package that a new site's actual renderer refuses with `SITE_PACKAGE_INVALID`. The shared source renderer also skips the profile contract for that package. This breaks plan D1's explicit unresolved-profile violation, D2's agreement between the two gates, and the shared-checker contract in brief criterion 7.

**Live proof.** Copied the committed homepage-chain site-2 seed and package into an automatically cleaned temporary directory. With the same split-name form, invoked the real save CLI and actual frozen 1.13.0 bundle, without changing either implementation:

| Sitemap profile | Save CLI exit | Frozen build exit |
| --- | --- | --- |
| split_basic | 0 | 0, renderer_version 1.13.0 |
| absent contact_pair | 0 | 1, SITE_PACKAGE_INVALID with SITE_PACKAGE_CONTACT_FORM and missing-profile detail |
| unknown profile ID | 0 | 1, same detail |

Evidence, read back with `akrogon log`:
`check review-b-profile-gate-live: 0 implementation/check-review-b-profile-gate-live-1793232031119-714480.log`.
The proof wrapper completed successfully and records each gate's own exit separately.

**Repair.** Restore the planned missing-profile violation in the shared validator. Keep the already-correct frozen behavior and old bundles intact. Correct the assertion introduced by `ccde9eb19f` in `site-design.test.ts` that now expects an arbitrary-field package with undefined profile to pass. Its “over-specified” trailer cites no brief outcome or real source contradicting the original planned rejection. Under check.repair's split, the existing-expectation correction belongs to A.

## Verification and criteria

All log paths below are relative to this leaf. Cited logs were read through `akrogon log`.

1. **C1:** Reviewed red-on-base evidence in `check-c1-split-profile-1793226924261-1053517.log`: the matching split form fails the original save gate. Current `check-proof-c1-c2-validator-1793231606574-402972.log` has 30 passing tests. The live proof above additionally builds split_basic with the actual frozen 1.13.0 bundle.
2. **C2/C3:** The validator tests cover missing, extra, duplicate and required-state differences plus one-form/no-action rules. Current renderer suite includes the build refusal with SITE_PACKAGE_INVALID and required-state output assertions.
3. **C4/C5:** Re-ran the planned draw test file on the reviewed head because the profile replay/reservation behavior needed direct inspection. `check review-b-current-draw-path: 0 implementation/check-review-b-current-draw-path-1793232055227-725131.log`: 11 pass, including catalog-derived uniqueness, 16 profiles, catalog-plus-one exhaustion, peer reservations and recorded-pair replay. Planner consumes this same preview calculation, so there is no second live contact draw implementation to diverge. The reported network-plan replay/full-suite evidence is current for its test and helpers.
4. **C6:** Reviewed spec production, SITE_KEYS and both instruction copies. `check-u2-design-prep-1793227211159-1240647.log` has 26 passing tests, including resolved contact_profile and upgrade intent. The instruction test change retains drift detection using externalAttributes after contactFields was removed. The rendered contract rule is shared. No later change touches those test dependencies beyond the clean base refresh.
5. **C7:** Only the new 1.13.0 renderer directory is added. The older frozen bundles are untouched. `check-renderer-expectations-2-1793230031152-3389575.log` explicitly reproduces 1.12.1 and 1.13.0 and the old-pin scenario. The package seed used by those package-version checks does not call the subsequently changed buildFixtureSites helper. The report's renderer-pair-release/render-pinned-runtime attribution alone would not establish a 1.12.1 pin, so the actual expectations proof supplies that leg. Design-prep covers designed 1.12.1 upgrade selection and unadmitted packaged sites keeping their pins.
6. **C8:** All three committed contact templates match the profiles recorded in their chain seed sitemaps. The required fixture-network command is part of framework:verify:cheap and completed in the kept cheap log after the fixture/evidence changes.
7. **Current renderer suite:** Re-ran `bun run test:render-satellite` after the fixture helper change, closing the earlier suite's dependency-timing gap. `check review-b-render-suite: 0 implementation/check-review-b-render-suite-1793232188576-795362.log`: **196 pass, 0 fail**, including package/frozen/pinned paths and older-renderer byte identity.
8. **Configured checks:** `akrogon verify` exited 0 and reused receipt `28be8742-9e7b-4892-8479-6a294abd269c` for tree `2c39962eb0a58f4ff459ba2357159c28e94b41c9`. The reviewed head's final commit contains trailers only and shares the verified tree with report head 6e4489c4c5. Read back `implementation/check-cheap-1793231783798-503913.log`, including fixture-network completion. No required check was replaced by an ad-hoc proof.
9. **Command correction during review:** My initial draw invocation omitted the leading `./` and Bun treated the hidden path as an unmatched filter (exit 1, zero tests). Corrected immediately to the explicit path above, which ran all 11 tests. This was reviewer command syntax, not a product failure or known-red claim. An initial stdin-based Python invocation ran zero proof cases because run-check does not forward that input. Only the subsequent explicit `python3 -c` live proof is used as evidence.
10. **Known red:** The implementation report's grouped-order failure is recorded as #494. It is not substituted for a required green check. The current configured renderer-suite invocation passed, so this review introduces no red/base-red disposition.
11. **Hygiene:** `git diff --check` passes and the worktree is clean. No AREA.md is changed or deleted. Opened the reference index, skills AREA, renderer/design skill pages, changed instruction pages and fixture README. The documented save-gate/build agreement is affected by F1. No other documentation defect with a concrete current consequence was found.

## Test-Change judgments

The complete trailers from base..HEAD follow below. Judgments against their sources:

- `b7c0ab394f`: The eight original test-file adaptations cite criteria 1-7 or signature adaptation. These match the new profile-aware contract, catalog/draw behavior, spec/upgrade behavior and the removed contactFields fact. Existing form safety, binding and past-regression assertions remain.
- `ccde9eb19f`: Rejected for the undefined-profile expectation described in F1. The “self-correction” reason conflicts with plan D1 and the shipped frozen contract.
- `9458a39176`: Baseline regeneration follows the real planner's profile-keyed draws. The fixture helper preserves seed pair/package coupling, and current renderer-suite plus configured fixture-network checks run after that change. Existing 1.12.0/1.12.1 expectations change because criterion 8 changes both packages' form bytes, not their bundles. New 1.13.0 expectations are new release data. Manifest/contrast recordings follow the renderer-version and package-input hashes after the required fixture changes. The three template changes cite criterion 8 directly. These sources justify the other changed fixtures. The path rule in the installed akrogon `src/test-files.ts` includes test directories, so the helper, JSON and HTML fixtures are included in this judgment.

## Nits and operator actions

None. F1 is a verified contract defect, not uncertainty. No grants are needed for the local read/check operations.

## Test-Change trailer inventory


```text
b7c0ab394f test(contact-form-profiles): red coverage for drawn contact field profiles
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts criteria 1-4: profile-arg calls, required attrs, missing/unexpected/duplicate/required-state and split-profile cases
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts criteria 1-2: split_basic pass leg (red) and missing-field detail leg (red)
Test-Change: .claude/skills/dev-render-satellite/test/site-package-render.test.ts criteria 1-3: rendered required-state assertions and split/mismatch build legs
Test-Change: .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts criteria 4-5: catalog size/uniqueness, 16-site distinctness, exhaustion halt, peer reservation and pair replay
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts criterion 5: update run replays the recorded contact_pair (drift leg)
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts criterion 6: drift override moved off contactFields to externalAttributes
Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts criteria 6-7: sitemap contact_pair, contact_profile spec assertion, RENDERER_VERSION upgrade selection
Test-Change: .claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts signature adaptation: validator gains the sitemap-drawn profile argument

4270349ba4 feat(contact-form-profiles): 16-profile catalog and profile-keyed contact draw

566c84343f feat(contact-form-profiles): emit contact_profile in design spec, select upgrades below RENDERER_VERSION, bump to 1.13.0

2d9294c326 feat(contact-form-profiles): check contact forms against the drawn field profile and pass it through both gates

64489267ec feat(contact-form-profiles): freeze renderer 1.13.0

ccde9eb19f fix(contact-form-profiles): skip profile field checks when no profile is drawn; keep seed contact pair beside staged packages
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts self-correction: the pair-less profile expectation was over-specified; absent profile still enforces structural form rules and skips field checks.

6e4489c4c5 chore(contact-form-profiles): re-capture chain audit evidence at renderer 1.13.0

9458a39176 chore(contact-form-profiles): cite test-fixture changes for the phase record
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json re-recorded by the planner-run script after profile-keyed draws legitimately moved three sitemap pairs.
Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.ts new reconcile step keeps the seed contact pair for sites with staged packages; driven by the drawn-pair/product coupling this leaf introduced.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.12.0.json re-recorded by record-expectations --record after the committed site-1 package changed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.12.1.json re-recorded by record-expectations --record after the committed site-1 package changed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.13.0.json recorded by freeze-renderer.ts --record for the new frozen renderer version.
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json re-captured by bun run chain-evidence:capture; the manifest binds versions.renderer_version to 1.13.0.
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1/site-1/contrast.json re-captured; contact form fields changed under the new profiles.
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1/site-2/contrast.json re-captured; contact form fields changed under the new profiles.
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v2/site-1/contrast.json re-captured; contact form fields changed under the new profiles.
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v2/site-2/contrast.json re-captured; contact form fields changed under the new profiles.
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/contact.html rewritten to the drawn standard profile per criterion 8 fixture conformance.
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/contact.html rewritten to the drawn detailed profile per criterion 8 fixture conformance.
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/contact.html rewritten to the drawn detailed profile per criterion 8 fixture conformance.

```

## check.repair — B — 2026-10-29

### Scope and commits

Started at reviewed head `9458a39176bf942b2c7db64d462f05ce2f04d244`; repaired head `e82cfc8c10fd0579b31c3695ad51c7c868076386`. No branch refresh.

- **F1 product repair:** `436f71cb2535274740b9e3f6433111dacae779ac` adds one CLI reproduction test covering missing and unknown profile IDs. Its Test-Change trailer cites F1's real save-CLI input path. The test was committed separately after it failed on the unrepaired head.
- **F1 product repair:** `e82cfc8c10fd0579b31c3695ad51c7c868076386` restores the missing-profile SITE_PACKAGE_CONTACT_FORM violation in the shared validator and removes the inaccurate bypass comment. The frozen 1.13.0 validator already has this behavior, so no bundle regeneration or edits to older releases are needed.
- Checked every validateSitePackage caller. Both live product callers resolve the sitemap profile before calling this shared function. The earlier implementation bypass was a workaround for pair-less synthetic tests; the repair fixes the shared contract rather than retaining that workaround. A's N1/N2 concerns are also resolved by the restored error. No additional product Fix or operator action is open.

### Verification

All following check lines name logs under this leaf's implementation/ directory, and all cited logs were read back with akrogon log.

| Evidence | Result and kept log |
| --- | --- |
| Reproduction before fix | `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1793232392457-941972.log`. Save CLI returned 0 where rejection was expected. |
| Same reproduction after fix | `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1793232400924-942469.log`. Both absent and unknown IDs rejected, 6 assertions. |
| Planned save-gate proof | `check repair-b-c1-c2-save: 0 implementation/check-repair-b-c1-c2-save-1793232435680-969344.log`. All 13 cases pass, including the pre-existing planned split-name and mismatch cases B did not write. |
| Planned validator/save proof | `check repair-b-c1-c3-validator: 1 implementation/check-repair-b-c1-c3-validator-1793232418826-943471.log`. 30 pass, 1 fail. Only the old undefined-profile approval assertion fails, at site-design.test.ts:308, now receiving the planned violation. Handed to A below. |
| Designer/spec/upgrade proofs | `check repair-b-c6-c7-design: 0 implementation/check-repair-b-c6-c7-design-1793232425787-943470.log`. 34 pass. |
| Frozen expectations and source agreement | `check repair-b-c7-expectations: 0 implementation/check-repair-b-c7-expectations-1793232447266-943472.log`. Includes 1.12.1, 1.13.0, current-source/frozen agreement, old-pin and removed-module cases. |
| Planned renderer suite | `check repair-b-c2-c7-render: 1 implementation/check-repair-b-c2-c7-render-1793232444660-943473.log`. 178 pass, 18 fail. All 18 failures come from pair-less synthetic sitemaps in the two files handed to A. Package build mismatch/split cases pass. The failing fixtures copy the standard-profile site-1 package but omit contact_pair, so rejection occurs before their existing front-matter/client-link assertions. |
| Font/browser proof | Initial `check repair-b-c8-fontgate: 1 implementation/check-repair-b-c8-fontgate-1793232461229-951489.log`: 8 pass, fallback-font case loses its browser target. Exact retry `check repair-b-c8-fontgate-retry: 1 implementation/check-repair-b-c8-fontgate-retry-1793232552045-1024019.log`: 6 pass, target loss/CDP Target.getTargets timeouts. |
| Font/browser base comparison | `check repair-b-c8-fontgate-base: 0 implementation/check-repair-b-c8-fontgate-base-1793232638695-1114375.log`: same command on base 23b07e52c4, 9 pass. Temporary detached worktree removed by EXIT trap; subsequent git worktree list confirms absence. |
| Font/browser head comparison after base | `check repair-b-c8-fontgate-after-base: 0 implementation/check-repair-b-c8-fontgate-after-base-1793232717865-1146205.log`: exact same command on unchanged repaired head, 9 pass. Recorded as **inconsistent**, not a base red. This additional head run followed the green base comparison to distinguish a persistent head failure from browser availability; no test was filtered and no source changed. |
| Configured checks | `akrogon verify`: green at e82cfc8c10fd0579b31c3695ad51c7c868076386. Final post-proof invocation reused receipt `717d6241-afd9-4305-aecc-1f96bc39e3b6`, tree `4eaa002e9afc7a8881b6f65c032540c3b36f74f8`. Cheap log `implementation/check-cheap-1793232494325-1026580.log` includes fixture-network completion. `akrogon verify --known-red` also reused this green receipt; it does not classify the separate browser proof as base-red. |

C4/C5 draw/catalog proof inputs did not change and retain the prior green evidence. All changed validator/spec/render/fixture proof dependencies were rerun. No merge_checks ran. The wrong-assertion/fixture failures are caused by this leaf's restored contract and are not submitted as base failures.

The browser implementation is unchanged in this leaf; inspected capture-chain-evidence.ts and the failing test's caller. A persistent base defect was not established, so no seed issue was created. The preparatory GitHub author/keyword searches each returned HTTP 401 Unauthorized on their first call and required retry:
`gh issue list -R Tamdoma/tamdoma-framework --state all --author @me --search 'created:>=2026-10-27' --limit 10 --json number,title,state,body` and the same list command with `--search 'font gate' --limit 8`. This is a recorded lookup error, not an open filing action, because the completed base comparison passed.

### Handed to A

- **F1:** Correct the existing undefined-profile success expectation and its bypass explanation in `.claude/skills/_shared/libraries/site-design.test.ts:304-308` to the planned rejection. Exception: check.repair reserves any existing test-expectation correction for A. Preserve the other profile-difference cases.
- **F1 fixture follow-through:** Supply the drawn standard profile for the existing synthetic contact sitemaps in `.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts` makeSite and `.claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts` makeSiteRoot, matching the committed site-1 package they copy. Preserve all existing front-matter and client-link assertions. Exception: these are existing test/fixture corrections beyond B's one permitted reproduction test. Rerun the unfiltered validator/save command and `bun run test:render-satellite`, then akrogon verify. Current red evidence is the two kept suite logs above.

No locked brief/design decision changed, no new live action is needed, and no proof machinery is missing. No reusable Nit held by B needs a lesson entry for this check.fix handoff.

Last operation: F1 product repair committed and verified; existing test corrections remain for A. Requesting check.fix.

## check.review re-check — B — 2026-10-29

**Verdict: ready. F1 and both Handed to A items are resolved. No new Fix, Nit or operator action.**

### Reviewed scope and rebase

- Prior reviewed base/head: `23b07e52c4b941c41d7d2b60daaef98ebdbf305d` / `9458a39176bf942b2c7db64d462f05ce2f04d244`.
- B repair handoff before refresh: `e82cfc8c10fd0579b31c3695ad51c7c868076386`.
- Refreshed base: `e20032c89cd560fa385b9705522d9bb982375619`, recorded by akrogon config and confirmed by git merge-base. The implementation report calls this the new main tip.
- Refreshed B handoff: `8319201798543138f8c623bec6a01039e5877f66`.
- Reviewed final head: `f7c41c82006461b7965dac7a23d5ce4a68db1d55`.

Computed the required range-diff independently:
`git range-diff 23b07e52c4..9458a39176 e20032c89c..8319201798`.
All eight previously reviewed commits are unchanged; the only additions are the two B repair commits. A second range-diff from `23b07e52c4..e82cfc8c10` to `e20032c89c..8319201798` confirms that all ten commits, including B's repair, rebased unchanged. Reviewed A's three-file `8319201798..f7c41c8200` diff separately. No default-branch commits were reviewed as repair.

Evidence:
`check recheck-b-rebase-scope: 0 implementation/check-recheck-b-rebase-scope-1793232915609-1204167.log`;
`check recheck-b-final-state: 0 implementation/check-recheck-b-final-state-1793232935669-1208407.log`.

### Findings and test-change judgments

- **F1 closed:** the shared validator now emits SITE_PACKAGE_CONTACT_FORM for an unresolved profile, matching frozen 1.13.0. The existing missing-profile assertion now requires that violation. B's CLI regression still tests both absent and unknown IDs, with the earlier fail-before/pass-after evidence retained above.
- **F1 fixture follow-through closed:** both synthetic sitemap helpers now provide the standard pair matching the committed site-1 package they copy. All existing front-matter and client-link assertions remain intact.
- Re-opened the renderer's Site Design Package documentation and the designer's shared rule text. The repair restores the documented contract. No additional documented behavior changed and no AREA.md changed.

Repair Test-Change inventory and judgment:

```text
18110142cd
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts review-B F1: the documented save CLI resolves missing or unknown sitemap profile IDs to undefined and approves packages the frozen renderer rejects.

f7c41c8200
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts review-B F1: the undefined-profile expectation returns to the planned violation per the frozen 1.13.0 contract.
Test-Change: .claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts review-B F1: synthetic contact page gains the standard pair matching the committed site-1 package it copies.
Test-Change: .claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts review-B F1: synthetic contact page gains the standard pair matching the committed site-1 package it copies.
```

All four cite the concrete F1 contract and are accepted. A changes the erroneous approval assertion to plan D1's required rejection and supplies missing fixture input, without deleting or filtering prior regression assertions. The unrelated extra field in the old missing-profile sample is removed; extra named fields remain covered by the separate profile-difference case. Original implementation trailers and judgments carry forward through the unchanged range-diff.

### Verification

Read current kept logs with akrogon log:

- `check fix-validator: 0 implementation/check-fix-validator-1793232838404-1150213.log`: **31 pass, 0 fail**, including the corrected missing-profile expectation, missing/unknown CLI regression, split-profile acceptance and field-mismatch rejection.
- `check fix-render-suite: 0 implementation/check-fix-render-suite-1793232858432-1150650.log`: **196 pass, 0 fail**, including both corrected fixture files, frozen packages, split-profile builds and SITE_PACKAGE_INVALID mismatch refusal. These unfiltered planned commands run the repaired test/fixture content. No later test, helper or fixture edit is present.
- `akrogon verify` on the reviewed final head: exit 0, reused receipt `5d71013c-4a73-41ca-a9ec-b2776b6dd7d1`, tree `e5df3d8316d7436841e272c12aa7dfd2bf43812f`.
- `git diff --check` passes. Worktree clean. No review commits or code edits.

Current proof logs close both prior red suites, so no redundant test run was needed. Other unaffected proofs carry forward. The earlier font/browser run remains recorded as inconsistent with a later green head run, not a base-red claim; this three-file test repair does not alter its source, test, helpers or inputs. No merge_checks ran, no lesson entries are required because B holds no reusable Nit, and no operator action remains.

Last operation: repair re-check ready; requesting merge.

## merge — B — 2026-10-29 — rejected merge attempt

**Result: merge remains blocked by two leaf-related test failures. Sending F2/F3 to A through check.fix. Nothing pushed.**

- Attempt: `65ad29ba-24dd-41e8-9b77-fa9bc9a516f6`.
- Automatic land verification run: `f4a46731-6845-4256-84d4-9bd30fbe5ef2`.
- Prior reviewed base/head: `e20032c89cd560fa385b9705522d9bb982375619` / `f7c41c82006461b7965dac7a23d5ce4a68db1d55`.
- Rebase target: `1b33953b6c43d71a01834760fe318a9506d3d5ff`.
- Rejected/tested top: `4feba60345ed2f496b633f5b61a297aab087ffaf`.
- Exact failed merge command: `akrogon verify --attempt 65ad29ba-24dd-41e8-9b77-fa9bc9a516f6`, exit 1.
- Required command receipt/log: `check verify: 1 implementation/check-verify-1793234087711-1768631.log`. Read with akrogon log before judging the red. This is the command's existing land-run evidence, not a new B-run test.
- Independent range-diff `git range-diff e20032c89c..f7c41c8200 1b33953b6c..4feba60345` shows all eleven commits unchanged. No conflict resolution or new code is introduced by this applied rebase. Evidence: `check merge-b-red-locate: 0 implementation/check-merge-b-red-locate-1793234114721-1951983.log`.

### F2 — Config hash refusal now happens after provider loading

The configured `test:satellite-network` command (`bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`) ends with 184 pass / 1 fail:

```text
(fail) a drip_cadence edit makes network-plan refuse the ledger bound hash
HALT: PLAN_PROVIDERS_INVALID: .../00-network/providers.json: ENOENT ...
Expected output to include CONFIG_HASH_MISMATCH
```

Location: `.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts:102-127`; product cause in `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`.

This leaf moved the config-hash guard from immediately after ledger loading to below provider/citation loading and the capacity checks. The existing config-edit invocation consequently fails on an unrelated provider prerequisite before reaching the established config-drift refusal. The inspected diff directly explains this red, so it is not treated as an unrelated/base failure.

A must restore the established CONFIG_HASH_MISMATCH behavior while preserving this leaf's catalog-exhaustion outcome. Do not weaken the existing assertion without a cited real source that contradicts it. Reproduce on the rejected top with the narrow command:
`bun test --isolate ./.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts`.

### F3 — Content-writer integration fixture still lacks a contact profile

The configured `test:satellite-content` command (`bun test --isolate ./.claude/skills/write-satellite-content/test/`) ends with 469 pass / 1 fail:

```text
SiteRenderHalt: site site-1 package: SITE_PACKAGE_CONTACT_FORM:
templates/contact.html: contact page declares no resolvable contact field profile
code: SITE_PACKAGE_INVALID
(fail) readable-outbound-links e2e > AC5.1/AC5.3 pools, providers, briefs, assembly, verify, and render run green
```

Location: `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts:354-378, 504`.

The integration test's stageDesignPackage copies the committed site-1 standard-profile package. Its synthetic contact sitemap page has no contact_pair. The direct renderAssembled -> renderSitePackage path now correctly rejects it under the shared profile contract. Earlier F1 fixture follow-through covered the two renderer test helpers, but missed this content-writer helper's direct renderer integration.

A must supply the matching standard profile in this synthetic sitemap and preserve the outbound-link/render assertions, with the Test-Change trailer citing this failure and the copied package. No product fallback or version branching is needed. Reproduce on the rejected top with:
`bun test --isolate ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`.

### Cause judgment and handoff

Both failures are explained by this leaf's diff and the existing test inputs. No unchanged-head retry or known-red run is justified for these deterministic causes, and neither failure is filed as a base red. B made no mechanical repair, test-expectation correction, fetch, rebase, commit, push or live mutation. Other suites' deliberate negative-fixture [FAIL] output is not mistaken for failing command status; test:remote-image, for example, ends successfully despite a negative-case diagnostic.

The whole merge suite is not an A reproduction command. A must retain the rejected run/base/head and each narrow command's red output in implementation/report.md, then record the repaired head/base and green reruns under the merge-red check.fix rules. Existing grants add no live or paid action.

Evidence inspected through kept reads:
`check merge-b-failure-detail: 0 implementation/check-merge-b-failure-detail-1793234137695-1958058.log`;
`check merge-b-cause: 0 implementation/check-merge-b-cause-1793234137864-1958317.log`;
`check merge-b-ending-check: 0 implementation/check-merge-b-ending-check-1793234175583-2000785.log`.
HEAD remains the rejected top and the worktree is clean.

Last operation: inspected the red land run and identified F2/F3; requesting check.fix for this attempt.

## check.review re-check after red merge — B — 2026-10-29

**Verdict: fix. F2 and F3 are resolved. F4 blocks approval of criterion 5's current proof.**

### Scope

- Rejected merge base/top: `1b33953b6c43d71a01834760fe318a9506d3d5ff` / `4feba60345ed2f496b633f5b61a297aab087ffaf`.
- Reviewed head: `3c2048343d0f9f30638f55685737d746468d06b4`.
- Reviewed only `4feba60345..3c2048343`: product repair `e622ff50ee` and fixture repair `3c2048343d`. No new branch refresh occurred; the rejected top is their ancestor, so no additional range-diff is required.
- The implementation report carries the rejected attempt/run/base/head, failure output, narrow reproduction commands and green reruns. Read both red/green pairs through akrogon log. The existing full attempted merge command remains recorded exactly in the preceding B merge entry.
- No review code edits or commits. Worktree clean and diff check passes. No AREA.md changed. Opened the planner's documented CLI/ledger contract.

### Closed findings

**F2 closed:** the ledger/config-hash guard again runs before providers or citations are read. The existing legacy-config assertion is unchanged. Kept reproduction evidence:
`check fix-f2-red: 1 implementation/check-fix-f2-red-1793234250842-2004412.log`;
`check fix-f2-green: 0 implementation/check-fix-f2-green-1793234279858-2004985.log` (10 pass).

**F3 closed:** the outbound-links integration's synthetic contact page now supplies the standard pair matching the copied site-1 package. All original outbound-link/render assertions remain. Evidence:
`check fix-f3-red: 1 implementation/check-fix-f3-red-1793234252985-2004521.log`;
`check fix-f3-green: 0 implementation/check-fix-f3-green-1793234290968-2014180.log` (10 pass).

The sole repair Test-Change trailer is accepted against its F3 source:

```text
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts review-B F3: stageDesignPackage copies the committed standard-profile site-1 package; the synthetic contact page gains its drawn pair, no assertion changed.
```

F1 stays resolved. No other product defect introduced by these two commits was found.

### F4 — Planned catalog-exhaustion proof is red after the guard repair

**Fix: material criterion-5 verification gap exposed by e622ff50ee.** The existing `site-draws-preview.test.ts` case at lines 303-318 calls cloneSites to create catalog-size-plus-one sites, but cloneSites at lines 279-292 changes only the config file. The staged ledger still binds the old four-site config hash. With F2 correctly restored, runPlan refuses that mismatched fixture before the case reaches contact-profile exhaustion.

This is a failure in the leaf's own planned done-criterion proof, not evidence that the product must allow config drift. The named outcome is criterion 5's catalog-plus-one network refusal with CONTACT_PAIRS_EXHAUSTED. That outcome currently has no passing runPlan proof on this repair head.

Re-ran the planned, unfiltered command because its exercised network-plan dependency changed after the last green draw proof:

`bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts`

`check recheck2-b-c5-draw: 1 implementation/check-recheck2-b-c5-draw-1793234361591-2109924.log`:
**10 pass, 1 fail**, read back with akrogon log.

```text
(fail) contact-form-profiles criterion 5: a network one site over the catalog refuses the draw and halts the plan
Expected to contain: CONTACT_PAIRS_EXHAUSTED
Received: HALT: CONFIG_HASH_MISMATCH ... recorded ... != config ...
```

The preview-only exhaustion assertion passes, as do the 16-profile uniqueness, peer-reservation and replay cases. The runPlan leg does not pass. Earlier green proof predates the changed guard dependency and cannot establish this case now. No unrelated/base-red retry is appropriate because the repair directly explains the failure.

**Required follow-through:** A must stage a valid oversized network whose ledger binds its actual config, preserve the CONTACT_PAIRS_EXHAUSTED and profile-count assertions, and rerun the entire file green. Keep the restored config-hash guard and its legacy-config regression intact. This is an existing proof fixture/input correction under the check.repair exceptions, not missing proof machinery and not a new live action. Add its source/reason to the Test-Change trailer and record the updated criterion-5 result in implementation/report.md. Do not change the expectation to CONFIG_HASH_MISMATCH or restore the old product bypass merely to turn this test green.

### Other verification

`akrogon verify` exits 0 and reuses receipt `df17be9f-4c81-4364-bfb0-fe4d887af771`, tree `8c900845e333a51ea9be3ff782166024975193bd`. This configured cheap receipt does not replace the red planned criterion-5 proof. No merge_checks ran. Existing report proof was reused for unchanged F2/F3 cases rather than redundantly rerunning them.

Evidence:
`check recheck2-b-diff: 0 implementation/check-recheck2-b-diff-1793234347925-2098048.log`;
`check recheck2-b-proof-input: 0 implementation/check-recheck2-b-proof-input-1793234370217-2124989.log`;
`check recheck2-b-final: 0 implementation/check-recheck2-b-final-1793234398699-2146265.log`.

No operator actions or additional Nits. Requesting check.repair for F4, with the proof-fixture correction belonging to A.

## check.repair — B — F4 handoff — 2026-10-29

Head remains `3c2048343d0f9f30638f55685737d746468d06b4`. Read the latest review, plan, report and current fixture helper. F4 is the only open Fix; F1/F2/F3 remain resolved. No product repair is needed for the mismatched test setup, and B made no code changes or commits.

### Handed to A

- **F4, criterion 5:** Correct the existing catalog-plus-one runPlan proof in `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts`. The existing Bun runner, cloneSites helper, configHash helper and updateNetworkLedger fixture facility can stage this case. Missing case: an oversized network whose staged ledger binds the actual oversized config. Exception: the skill routes a criterion proof missing a case that existing tools can run to A; this is correction of an existing proof fixture, beyond B's permitted reproduction test. Preserve the current CONFIG_HASH_MISMATCH guard and legacy-config regression, plus both CONTACT_PAIRS_EXHAUSTED/profile-count assertions. Rerun `bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` without filters and record the current result in implementation/report.md, with a Test-Change trailer citing F4 and the valid-network criterion.

Read back the existing red evidence, not rerun on an unchanged head:
`check recheck2-b-c5-draw: 1 implementation/check-recheck2-b-c5-draw-1793234361591-2109924.log` (10 pass, 1 fail, CONFIG_HASH_MISMATCH before exhaustion). No proof machinery, unmerged dependency or operator permission is missing.

`akrogon verify` reused green receipt `df17be9f-4c81-4364-bfb0-fe4d887af771`, tree `8c900845e333a51ea9be3ff782166024975193bd`. This does not clear F4's separate red proof. No live, paid or merge-check operation ran.

No other actionable Fix remains with B. Requesting check.fix with F4 handed to A.

## check.review re-check — F4 — B — 2026-10-29

**Verdict: ready. F4 is resolved. F1/F2/F3 remain resolved. No new findings or operator actions.**

- Base: `1b33953b6c43d71a01834760fe318a9506d3d5ff`.
- Prior reviewed head: `3c2048343d0f9f30638f55685737d746468d06b4`.
- Reviewed head: `cd3650e53e57e7c3ee0d21eebdf205b593456f4e`.
- Scope: the single fixture-only commit `cd3650e53e`. The prior reviewed head is its ancestor and no refresh is recorded, so no range-diff is needed. No product code, assertion, test filter or runner configuration changed.

The oversized-network case now uses the existing updateNetworkLedger helper after cloneSites to bind config_hash to the actual staged config. This satisfies the restored hash precondition and permits the runPlan leg to exercise the intended catalog-exhaustion outcome. Both CONTACT_PAIRS_EXHAUSTED and “contact field profiles” assertions are intact. The CONFIG_HASH_MISMATCH guard and its separate legacy-config regression are unchanged. The fixture correction follows the planner's documented ledger mutation contract; no documented product behavior changed and no AREA.md changed.

Accepted repair trailer, whose source is F4 and criterion 5's valid oversized network:

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts review-B F4: cloneSites mutates the config, so the criterion-5 runPlan leg restamps the ledger's config_hash; exhaustion assertions unchanged.
```

Verification:

- Read back `check fix-f4-draw: 0 implementation/check-fix-f4-draw-1793234495508-2183280.log` with akrogon log: **11 pass, 0 fail**, including the runPlan exhaustion leg, 16-site uniqueness, peer exclusion and replay. This is the full unfiltered planned file after the fixture edit, replacing the recorded 10-pass/1-fail result on 3c2048343. No subsequent edit changes its inputs. The implementation report records the cause, repair and green proof.
- `akrogon verify` exited 0 and reused receipt `077a4231-2184-456a-b5c4-492ac8118f64`, tree `0d6a3db40dbff18e4b5aa26fc249026cff842994`.
- Diff check passes and worktree is clean. Other unchanged proofs carry forward. No redundant test runs, review commits or merge_checks.

Evidence: `check recheck3-b-context: 0 implementation/check-recheck3-b-context-1793234531486-2206988.log`; `check recheck3-b-contract: 0 implementation/check-recheck3-b-contract-1793234536489-2214359.log`.

No reusable Nit is held, so no lesson entry is required. Last operation: F4 re-check ready; requesting merge.

## merge — B — attempt 865abbba — 2026-10-29

**Result: merge blocked by F5, a repeated capture-test failure not cleared by the known-red comparison. Nothing pushed. No code changed.**

- Attempt: `865abbba-0115-40fb-b12f-caaee35b31f1`.
- Rebase target/base: `1b33953b6c43d71a01834760fe318a9506d3d5ff`.
- Applied top/tested head throughout: `cd3650e53e57e7c3ee0d21eebdf205b593456f4e` (same as reviewed head, no new rebase changes).
- Automatic red run: `0ae22fc2-cd7b-4546-886c-74b963e616bc`.
- Exact merge command: `akrogon verify --attempt 865abbba-0115-40fb-b12f-caaee35b31f1`.
- First command result: exit 1, `check verify: 1 implementation/check-verify-1793234874751-2242405.log`.
- Unchanged-head retry: run `1192047d-3a26-4a79-8213-87f1e74cafab`, same exact merge command, exit 1, `verify verify: 1 implementation/check-verify-1793235178644-2585796.log`.
- Known-red command: `akrogon verify --attempt 865abbba-0115-40fb-b12f-caaee35b31f1 --known-red`, run `2ada4fd9-2c81-467d-b3e0-edfe0b82643c`, exit 1: `verify known-red cd3650e53e57e7c3ee0d21eebdf205b593456f4e: fail`.

### F5 — Required merge check repeatedly misses the current-document loaded response

Both completed head runs fail the same named test:

```text
capture waits for the current document load after a previous document loads during goto
.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10259
Expected: 2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53
Received: undefined
```

The test injects a previous navigation inside page.goto, serves a current document whose load handler fetches /loaded.txt?w=<width>, captures at 390/1440, and expects the loaded response hash. Both runs report 574 pass / 1 fail for test:cf-workers-deploy. The configured command is `bun run test:cf-workers-deploy`; its runner is `bun test --isolate --timeout=30000` over the configured test-file list. The outer failed required command is the exact merge verify command above.

Read the test and its captureSite implementation one hop away in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`, especially load/framenavigated/pending-request settlement and navigation interruption handling. Neither this source nor its test, browser infrastructure, or runner configuration is changed in the leaf diff. **No cause in the leaf was established.** The failure is therefore routed as unresolved verification, not claimed as a contact-profile product defect.

The known-red command reused completed base evidence:
`/home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-verify-1793233228329-1209914.log`,
receipt `236f12f1-8700-4867-8aa7-d67c5b619e0e`, compared base `1b33953b6c43d71a01834760fe318a9506d3d5ff`.
Read this log through akrogon log and checked runner completeness: it names the same capture test as **pass** and test:cf-workers-deploy reports **575 pass**. It is a real completed run, not a skipped or absent test. Thus the repeated head failure is **not cleared as base red**, and no seed issue is filed as a base defect. The known-red exit and causal judgment agree that merge must remain blocked.

A reproduction should use the narrowest failing unit, retaining the configured isolate/timeout semantics:

```bash
bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'capture waits for the current document load after a previous document loads during goto'
```

This narrow command is supplied for A's investigation, not represented as already run or guaranteed to reproduce outside the complete suite's context. Preserve the capture expectation unless real evidence contradicts it. Record the rejected base/head/run, narrow-command output, any justified repair or proof-command correction, and the repaired base/head/green result in implementation/report.md. A must not use the whole merge suite as the initial reproduction command.

### Inconsistent animation-parity check

The first run also fails `bun run test:variant-parity` (`bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`):
`fixture plain-css: expected pass, failures: forced-fallback:scenario:cards/card-reveal` (opacity end expected 1, got 0).
The unchanged retry passes that fixture and command; the completed base log passes it too. Recorded as **inconsistent**, not filed as base red and not an open product finding. Other intentional negative fixtures' [FAIL] lines are not failing suite results.

The retry passes all 196 renderer tests and the satellite-network/content suites, including earlier F1–F4 repairs. Those findings remain closed. No additional leaf defect was found.

### Evidence and ending

All listed head/base logs were read using akrogon log. Kept inspection traces:
- `check merge2-b-red-log: 0 implementation/check-merge2-b-red-log-1793234895965-2585342.log`.
- `check merge2-b-retry-red-log: 0 implementation/check-merge2-b-retry-red-log-1793235214200-2903210.log`.
- `check merge2-b-base-judgment: 0 implementation/check-merge2-b-base-judgment-1793235245306-2914272.log`.
- `check merge2-b-final-head: 0 implementation/check-merge2-b-final-head-1793235245510-2914453.log`.

The completion owner's ISSUE.md and all six leaf briefs were gathered in case landing became possible. No merged gate or push was attempted because the required merge verification remains red. No tests were weakened, source edited, commits made, fetch/rebase run, external messages sent, or live/paid action taken. Worktree clean; HEAD unchanged. Per merge-issue Shared endings, requesting check.fix with this attempt.

## check.review re-check — F5 evidence — B — 2026-10-29

**Verdict: ready for a fresh merge attempt. No product repair is claimed. F5 is recorded as inconsistent verification evidence; the required full merge gate must still pass.**

- Base remains `1b33953b6c43d71a01834760fe318a9506d3d5ff`.
- Rejected, handed-off and reviewed head are all `cd3650e53e57e7c3ee0d21eebdf205b593456f4e`.
- The repair diff is empty. No refreshed branch, conflict resolution, test edit, runner edit or new Test-Change trailer exists to review.

The implementation report retains the rejected attempt/run/base/head, failing loaded-response assertion, initial/retry/known-red disposition, and the subsequent reproduction results on the same head. A ran the prescribed narrow unit first, then the configured component suite, without altering the code or expected capture data:

1. `check f5-narrow: 0 implementation/check-f5-narrow-1793235312080-2938317.log`: the named capture case passes, 2 assertions. The diagnostic invocation uses `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'capture waits for the current document load after a previous document loads during goto'`.
2. `check f5-suite: 0 implementation/check-f5-suite-1793235420519-2940704.log`: `bun run test:cf-workers-deploy`, **575 pass, 0 fail**, all eleven configured files, no case filtering. The kept log explicitly names the formerly failing test as pass. This suite uses the same pinned Bun 1.4.3 runner as the rejected merge component; the narrow diagnostic used host Bun 1.4.4.
3. `akrogon verify`: exit 0, reused receipt `077a4231-2184-456a-b5c4-492ac8118f64`, tree `0d6a3db40dbff18e4b5aa26fc249026cff842994`.

Read both new logs with akrogon log. Scope and current proof checks are kept in:
`check recheck4-b-evidence-paths: 0 implementation/check-recheck4-b-evidence-paths-1793235454066-3076961.log`;
`check recheck4-b-suite-read: 0 implementation/check-recheck4-b-suite-read-1793235459875-3079019.log`.

Judgment: two failed full-merge executions and subsequent green unmodified component executions establish inconsistent execution evidence. They do not establish a leaf code defect, a root cause in merge isolation, or a repaired capture bug. No product fix or proof-command correction was made, so neither fail-before/pass-after for changed code nor a command-replacement equivalence claim applies. The green component suite does **not** replace or invalidate the failed merge receipt. A new merge attempt must execute the full configured gate and obtain its own acceptable receipt before landing; no failed check is waived here.

F1–F4 remain resolved, with their prior proofs unchanged. No new defect can be attributed to an empty repair diff. No new documented behavior, AREA.md changes, review commits or worktree edits. Worktree clean. No operator actions. B holds no additional reusable Nit requiring a lesson entry; the existing merge receipt gate already enforces the needed boundary.

Last operation: reviewed unchanged-head green reproduction evidence; requesting merge for fresh full verification.

## merge attempt a9393063-9597-4e77-b193-4b33b9f79b5d — B — 2026-10-29

Applied top and tested HEAD: `cd3650e53e57e7c3ee0d21eebdf205b593456f4e`. Base: `1b33953b6c43d71a01834760fe318a9506d3d5ff`. No fetch, rebase, source edit or commit.

Initial `akrogon verify --attempt a9393063-9597-4e77-b193-4b33b9f79b5d` run `caf490a4-a410-4d49-ba55-1214a4f4c157` failed the same capture test in `bun run test:cf-workers-deploy`: expected loaded-response hash `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`, received undefined. Log: `implementation/check-verify-1793235749566-3094117.log`. No plausible cause appears in this leaf's diff.

Required unchanged-head full retry `akrogon verify --attempt a9393063-9597-4e77-b193-4b33b9f79b5d`, run `fe31db38-fcb7-411d-9b7e-99586e9e225c`, exited 0 and printed `verify merge cd3650e53e57e7c3ee0d21eebdf205b593456f4e: green`. Log: `implementation/check-verify-1793236036669-3334024.log`. The formerly failing capture test passes (698.56 ms), with 575 component tests passing and 0 failing. The full configured merge suite completed successfully.

Judgment: F5 is **inconsistent** on the unchanged head. No capture repair or root cause is claimed. Both completed logs were read through `akrogon log`. No known-red waiver or base-red filing applies to this green retry. Evidence reads: `check merge3-b-red-log: 0 implementation/check-merge3-b-red-log-1793235772164-3333307.log` and `check merge3-b-green-evidence: 0 implementation/check-merge3-b-green-evidence-1793236042218-3506719.log`.

Gathered satellite-sameness ISSUE.md and all six leaf briefs, including this leaf's brief read at entry. Kept sibling brief gathering: `check merge3-b-completion-briefs: 0 implementation/check-merge3-b-completion-briefs-1793235914152-3462641.log`. Worktree remains clean. Proceeding to merged gates and command-owned push.
