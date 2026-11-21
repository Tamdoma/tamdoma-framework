# Slot B review

- Base `008cc396383522df9389de72bd87e676183e1326`
- Reviewed head `33b6f662845080d7921ca862ff451d3ac54b1a9c`
- Verdict `fix`

## Findings

1. **F1 — Fix. Check 16 follows a commented-out layout.** Commenting out an Astro component tag while keeping the import is a normal page edit. The shipping `dev-build-astro/kit/pattern-page-template.astro:85-89` uses that syntax to leave components disabled. On the #758 member page, wrapping `<MemberLayout {...data} />` in an HTML comment leaves both composition sections absent. `composition-checks.js:212-220,240-242` scans the raw template body and still treats the layout as rendered. Check 16 passes the page, which violates criterion 1's unrendered-layout case. The existing negative fixture deletes the tag entirely, so it misses this path. The real CLI printed `[PASS] Composition map parity verified` in [the commented-layout run](implementation/check-review-b-commented-layout-1795247175831-1579988.log).
2. **F2 — Fix. Check 16 accepts reversed section order across a page and its layout.** The supported mixed assembly in criterion 1 can put a direct hero beside a layout-owned FAQ. Moving the layout call before the hero renders the FAQ first even though the composition orders it second. `composition-checks.js:143-181` compares only the sections within each scope, so two single-section scopes both pass. This drops the page-wide order guarantee in `subroutines/phases/post-build-gate.md:145-153` and `subroutines/phases/page-assembly.md:193-200`. Plan D3's per-scope comparisons leave this gap. Swapping the two tags in the existing mixed-page fixture made the real CLI print `[PASS] Composition map parity verified`. Preserve the valid mixed case and make the reversed case fail. [Mixed render order run](implementation/check-review-b-mixed-render-order-1795247195801-1582552.log)
3. **F3 — Fix. Criterion 1's proof can pass with the layout-owned section file read disabled.** The brief and D5 require Check 17 to read the section file imported by the layout. The test at `test/composition-page-map.test.ts:691-742` puts the positive case's readmore attributes in the layout body. A temporary deliberate break disabled the component-file read only for layout-owned sections at `composition-checks.js:384`. All 19 tests passed. This leaves the section-file contract unproven for a build implementing the documented readmore markup inside its section component (`libraries/content-separation-patterns.md:478-529`). The existing CLI runner can prove it with required markup present only in `SectionProse.astro`, then removed. [Overflow component-read probe](implementation/check-review-b-overflow-component-read-1795247178288-1579989.log)

**N1 — Nit.** D1–D3 say multiple layout scopes are visited in body render order. `renderScopes` adds them in frontmatter import order at `composition-checks.js:239-258`. The recorded shape and required cases use one section-owning layout. Evidence of a supported route with competing layout scopes whose import and render orders differ would promote this to a Fix.

## Verification

- `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` ran as planned after both commits, with 19 passing cases on the reviewed head. No runner, helper or fixture changed after that run. The final planned red run (tests committed, before implementation) has 7 expected failures and 12 passes, including the family-route control. The base control run has 11 passes. [Head](implementation/check-criterion1-layout-scope-1795246988027-1515945.log) · [Red](implementation/check-criterion1-layout-scope-1795246884273-1489685.log) · [Base control](implementation/check-baseline-composition-page-map-1795246738929-1447626.log)
- The configured `cheap` check exited 0 in verify receipt `7378a936-0d4b-493c-ac6d-e30d5284fca8` for the reviewed head. Build routes and reader consistency had 10 and 9 passes. `git diff --check` was clean. The extra CLI probes used disposable copies of the planned fixtures and left the worktree clean. [Cheap](implementation/check-cheap-1795247024706-1518786.log) · [Build routes](implementation/check-build-routes-1795246990345-1516670.log) · [Reader consistency](implementation/check-reader-consistency-1795246992948-1517055.log)
- Read the fidelity gate, post-build gate, page assembly and overflow guidance. The documented Check 16 order mismatch is F2. The diff changes no `AREA.md` or index paths.
- The leaf declares zero grants. Check logs and timing entries reflect local tests and configured verification. Zero covered or paid launches.

## Test-Change trailers

`dd007ea9d3940dc4608377942d3a059e30801238`

> Test-Change: .claude/skills/dev-build-astro/test/composition-page-map.test.ts #758 — a member page rendering one local .astro layout counts the layout's imports and render order as the scope of the sections it renders; layout-owned overflow reads check 17 in the same scope; unrendered, missing-import, out-of-order, extra-import and broken-page-import layout cases keep their findings.

The named path matches the existing-test rule in `src/test-files.ts`. The tests add cases under #758, including K3 and LR6, and preserve every prior assertion and fixture. F3 records the scope limit in the LR6 proof. `33b6f662845080d7921ca862ff451d3ac54b1a9c` has no trailer and changes no test file.

## 2026-11-21 check.repair

- Starting head `33b6f662845080d7921ca862ff451d3ac54b1a9c`. Repaired head `80f9c898e868f157c4d5f65eafcf8e5f898e8712`. Slot A's initial review had no Fixes.
- **F1 repaired.** Reproduction `9ad0f96a36`, fix `1bca878ba8`. The render scanner masks HTML comments before recognizing component tags, so a commented-out member layout leaves the hero and FAQ imports missing. `repair-f1-red` exited 1 with just the new case red. `repair-f1-green` exited 0 with all 20 cases green. [Red](implementation/check-repair-f1-red-1795247383707-1751265.log) · [Green](implementation/check-repair-f1-green-1795247419986-1896357.log)
- **F2 repaired.** Reproduction `0bcb038b0e`, fix `80f9c898e8`. Check 16 compares one route-wide sequence while keeping each section's scope. Layout sections use the layout call's source position and the default slot determines where its page children appear among them. The reproduction checks swapped sibling tags and an FAQ before the default slot. `repair-f2-red` exited 1 with just the new case red. `repair-f2-green` exited 0 with all 21 cases green on the repaired head, including the planned cases. A disposable CLI probe also verified a direct component guarded by an Astro less-than comparison. [Red](implementation/check-repair-f2-red-1795247484912-1937793.log) · [Green](implementation/check-repair-f2-green-1795247680745-1997403.log) · [Comparison probe before](implementation/check-repair-order-comparison-probe-1795247639397-1990062.log) · [Comparison probe after](implementation/check-repair-order-comparison-probe-1795247677643-1997454.log)
- `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` was run for both before/after pairs. On the repaired head, build routes passed 10/10, reader consistency passed 9/9, and `git diff --check` was clean. Zero covered launches. [Build routes](implementation/check-repair-build-routes-1795247678118-1997404.log) · [Reader consistency](implementation/check-repair-reader-consistency-1795247678489-1997405.log)

### Handed to A

- **F3.** Criterion 1 needs a proof case only. With the existing `composition-page-map.test.ts` runner and helpers, exercise readmore markup located exclusively in `SectionProse.astro`, imported from the rendered layout. Check 17 should pass with that markup and report the strategy violation when it is removed. Show the new case failing with the layout-owned component-file read disabled, then rerun the full planned command on the final head. [Review probe](implementation/check-review-b-overflow-component-read-1795247178288-1579989.log)

## 2026-11-21 check.review after check.fix

- Base `008cc396383522df9389de72bd87e676183e1326`. Prior reviewed head `33b6f662845080d7921ca862ff451d3ac54b1a9c`. Reviewed head `89879e1d12d983e255310a2b0ca90434a68cbf53`.
- The range diff from the prior review shows the four recorded F1/F2 repair commits and A's F3 test commit. The range diff from B's repaired head `80f9c898e8` shows only `89879e1d12` added. The base and earlier commits match.
- **F1 and F2 confirmed.** The commented-layout and reversed mixed-order CLI regressions both pass on the reviewed head.
- **F3 confirmed.** The new CLI case places the readmore attributes only in the layout-imported `SectionProse.astro`. Check 17 passes with the attributes present and reports `comp-prose` when they are removed, while Check 16 still passes. The earlier layout-body case keeps its original inputs and expectations through the shared fixture. The repair changes one test file and no documented behavior.
- A's reported green criterion run ended before the commit timestamp. B reran the exact planned `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` on the clean committed head. All 22 tests passed. B also ran the full suite with a temporary Node loader disabling only the layout-owned component-file read. The new F3 case alone failed on the missing readmore attributes, and the other 21 passed. [Committed-head green](implementation/check-recheck-b-criterion1-layout-scope-1795247885798-2057975.log) · [Deliberate break](implementation/check-recheck-b-f3-break-1795247900015-2065223.log)
- Configured `cheap` passed on the reviewed head in receipt `e50e0851-eb4f-4b23-9e24-9aec47026d1e`. `git diff --check` passed. All 29 leaf check logs match completed timing entries. Zero covered launches. [Cheap](implementation/check-cheap-1795247795210-2028541.log)
- N1 remains a leaf-specific edge case. Competing layout imports would need to be established on a supported route to show which import should own the section. No new findings.

### Repair Test-Change trailers

`9ad0f96a36`

> Test-Change: .claude/skills/dev-build-astro/test/composition-page-map.test.ts #758 criterion 1 and review-B F1 require ignoring unrendered layouts, including the HTML comment syntax in kit/pattern-page-template.astro.

`0bcb038b0e`

> Test-Change: .claude/skills/dev-build-astro/test/composition-page-map.test.ts #758 mixed-page criterion and post-build-gate.md section order contract require detecting an FAQ rendered before the direct hero, including through a default slot (review-B F2).

`89879e1d12`

> Test-Change: .claude/skills/dev-build-astro/test/composition-page-map.test.ts criterion 1 (check 17 reads the section file from the same scope, B LR6) — adds a case with readmore markup only in the layout-imported SectionProse.astro, passing check 17 and failing when the markup is removed; shown red against a product break disabling the layout-scope component-file read. Extracts the overflow fixture into famOverflowProject; no existing expectation changed.

All three identify the changed test file and the applicable brief outcome or documented contract. The tests exercise the cited cases through the architecture CLI, supported by the kept red and green results.

Verdict `nits`. F1–F3 are closed and N1 remains nonblocking.

## 2026-11-21 solo merge

- Attempt `af63aad4-cadd-4cee-91e2-1e42e62cf9a1`. Prior reviewed base `008cc396383522df9389de72bd87e676183e1326`, prior reviewed head `89879e1d12d983e255310a2b0ca90434a68cbf53`, rebase target `0ad50a0d057b61d2c7ca1663b407873dfd9bf058`, resolved head `c4f6bf7a4d31e78d8066216f172e7c0377104856`.
- Resolved the conflict in `composition-checks.js` by applying main's used-import matching across each page/layout scope. Preserved declared wrapper accounting, matching on any map entry for a shared variant file, and scope-qualified diagnostics. Test expectations stayed intact. The retired-lesson check returned `none`.
- `git range-diff 008cc396383522df9389de72bd87e676183e1326..89879e1d12d983e255310a2b0ca90434a68cbf53 0ad50a0d057b61d2c7ca1663b407873dfd9bf058..c4f6bf7a4d31e78d8066216f172e7c0377104856` paired all seven commits. The differences are the merged import rules and the surrounding wrapper context in the later order repair. `git diff --check` passed. [Range diff](implementation/check-merge-rebase-range-final-1795263886295-3760459.log)
- Re-ran the planned `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` on the resolved head. All 24 cases passed, including the leaf's layout cases and both upstream used-import cases. [Criterion 1](implementation/check-merge-criterion1-layout-scope-1795263910291-3761055.log)
- First `akrogon verify --attempt af63aad4-cadd-4cee-91e2-1e42e62cf9a1` run `c45619ae-61e2-425a-9ade-fa95177e996c` was red. Its configured `bun run framework:verify` exited 1 after two `chain-capture-private-browser.test.ts` cases reported a missing private DevTools port and loopback navigation refusal. The leaf changes only composition parity and its fixture, while the failing cases launch an isolated browser and serve static test content. No causal path from the leaf diff was found. The completed base merge verify had exit 0 (run `fb95836d-c83b-4eb7-a07c-62ae37f7d89d`). Retrying the same attempt on the unchanged head. [First merge verify](implementation/check-verify-1795264703380-3761171.log)
- Retry run `02716b91-fe71-4fd8-82dc-f4994dd7d0c4` on the same head, attempt, and configured `bun run framework:verify` exited 0. Both previously red browser tests passed. Marked the first run inconsistent under the lifecycle rule. No advisory checks are configured and no covered operation ran. [Green merge verify](implementation/check-verify-1795265534325-276081.log)
- `akrogon phase check16-layout-follow merged --slot B --check --attempt af63aad4-cadd-4cee-91e2-1e42e62cf9a1` returned `ok`. The first gate invocation could not initialize because the session's temporary directory had expired. Recreating that directory let the gate validate the existing green receipt.
