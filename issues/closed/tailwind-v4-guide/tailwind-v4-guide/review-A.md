# Review A: tailwind-v4-guide

- Base: `7277b65be1ffdb5cb8b733a1c30cdd056581e400`
- Reviewed head: `48bf91ea16dfbec05003ed25434d6621f5219825`
- Initial review, blind (no peer contact, no peer review read).
- Verdict: **nits**

## Verification evidence

- Independent re-run of the criterion proof on the reviewed head: `akrogon run-check --name review-recheck -- bun test --isolate ./.claude/hooks/tests/tailwind-integration-guide.test.ts` → 9 pass / 0 fail, `check review-recheck: 0` (`implementation/check-review-recheck-1796332801005-3668841.log`).
- `akrogon verify` receipt recorded in `implementation/report.md`: `verify leaf 48bf91ea16dfbec05003ed25434d6621f5219825: green` with setup (frozen lockfile install of the new dependency set) and cheap both exit 0. `checks` = `cheap` only; no `advisory` configured. Receipt present, no red anywhere, no known-red judgment needed.
- Red-first evidence inspected in `implementation/check-criterion-tests-red-1796331119922-3384396.log`: on the unfixed tree, extraction count 0, compile positive red, pin count 0, ten reference definitions listed, no `not-prose`, faulty directive line present. The deliberate-break requirement is met by construction: the negative control compiles the incumbent `@layer utilities` shape and asserts plain-only, and its guard (`names.length > 0`) makes it non-vacuous — shown in the violation run (`check-criterion-compile-red`) where the control goes red on its own guard.
- Planned test ran through the exact command plan.md names, after the final doc commit, on the final head. No proof-command correction was needed or claimed.

## Judgment against plan, brief, design

- D1–D12 all implemented as written. Extraction by content, no hand-copied list anywhere: candidates derive from the parsed `@utility` names of the extracted fence, and the counterfactual is mechanically rewritten from the same fence. The design's `Open for the plan` question is answered in D1 and matches the implementation.
- Criterion 1: compile positive asserts plain + hover per extracted name plus `prose-headings:text-role-heading` on real `@tailwindcss/node` 4.3.3 output; control asserts plain-only in the layered form. I verified the output shape independently at planning review time against the compile probe (`.hover\:bg-surface-base:hover` inside `@media (hover: hover)`, `.prose-headings\:text-role-heading :is(:where(...):not(:where([class~="not-prose"]...)))` — substring assertions cannot false-positive because `.hover\:` interrupts plain-name matching).
- Criterion 2: one pinned line `npm install @tailwindcss/typography@0.5.20` in the guide; installed `node_modules/@tailwindcss/typography/package.json` is 0.5.20; the reference's install line points to the guide. Meets the brief and T4.
- Criterion 3: the reference's `@layer utilities` role/surface block is deleted, section points to the guide; the stricter design reading (no definitions of either shape) is implemented in the test and holds. The kept `:root`/dark-media fences define custom properties, not classes — correct per plan D9.
- Criterion 4: the contract bullet now names `@utility` with the v4 reason; the prose section states `not-prose` for a carried heading with the correct mechanism (verified in the compiled plugin selectors). The negated `Do not copy them into @layer utilities` line in the reference is exempt by design (it directs away).
- Design exclusions respected: `kit/pattern-package.json` and `kit/astro-baseline.mjs` untouched (confirmed in diff); no collision check, no `variant.css` change; dependencies exactly the three pinned versions, exact pins in package.json.
- Test discipline: new test file committed (`c1b7b15769`) before product code (`bf71a4b364` deps, `48bf91ea16` docs); no existing test file touched, so no `Test-Change:` trailers due (trailer rule covers existing-file changes); nothing skipped, filtered or disabled since planning. No AREA.md in the diff, no lessons lines touched.
- Doc pages describing the changed behavior are the two edited libraries themselves; their claims were verified line by line against compiled output. Consumer files (`tailwind-setup.md`, `font-setup.md`, `post-build-gate.md`, `quickref.md`, `tailwind-rule.md`) reference the guide by path or defer to it; none restates the changed `@utility`/`not-prose`/pin rules, so the leaf diff makes none of them stale. No human docs affected.
- No model output, no paid call, no grant, no credentials anywhere in this leaf: the model-choice line and paid-budget review do not apply.

## Nits

- N1. The test cannot see a hypothetical second copy of the role/surface rules reintroduced into the guide in `@layer utilities` form alongside the `@utility` fence: extraction keys on `@utility` fences only, so a duplicate layered block would not fail any case, while the brief's What says the definitions live "in one place in the guide". Deferred: no realistic source shows such duplication arising (the observed regression paths are rewrites of the same fence, which the extraction count, the compile red and the criterion-4 directive scan all catch), and no numbered done-criterion is violated by a duplicate since the compile outcome still holds. Evidence that would promote it: a real edit or generated output showing role/surface definitions present in both forms in the guide.
- N2. `phases/tailwind-setup.md` (lines 55, 60), `phases/font-setup.md` (line 163), `kit/quickref.md` (line 43) and `design-create-components/libraries/tailwind-rule.md` (line 23) point at guide sections by names that do not exist in the guide (`CSS Cascade Layer Discipline`, `External Font Stylesheet Prohibition (CRITICAL)`); the file-level references resolve, the section-level ones are stale. Deferred: pre-existing on main before this leaf (verified in the base tree), the leaf does not touch those files or the section names, no done-criterion covers them, and the reader still lands in the right file. Evidence that would promote it: a report of an agent failing to find the rule because of the stale section name. Related observation, same deferral: `tailwind-rule.md`'s `@layer base/components/utilities` category line does not mention `@utility`, but it defines no role/surface classes, remains true as written, and semantic-utility generation is not that skill's surface.

No Fixes. No operator actions. No unresolved questions affecting the verdict.

## Footer evidence notes

- No commits made during this review (both seats review the same head blind).
- No covered operation launched; `check.review` launches none.
