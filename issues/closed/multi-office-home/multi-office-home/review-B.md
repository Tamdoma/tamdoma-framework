---
slug: multi-office-home
phase: check.review
slot: B
date: 2026-11-19
base: a8cf0aa879f53ae39a8791b62cfa6dd5e9843953
head: fc2a096cde726c5ceca733175c2392df9169f47d
verdict: fix
---

# Slot B review

## Fix

**F1. Make the default IA instructions honor and cite the operator’s landing decision.** `.claude/skills/arch-create-ia/SKILL.md:271` runs the route’s subroutines. The required `subroutines/mapping/local-pages.md:15–18,24–30` supplies the office info and tells the writer to keep the listed live URL or use `/locations/<city-slug>`. It omits the operator-record branch in `kit/contracts.md:87`. D5 treats that fallback as still true, but it follows the explicit “Offices in different towns” branch and applies when the operator record is the only source for the homepage landing. The concrete source is Buffalo’s default IA run from #704. Its office info names the old `/locations/buffalo-ny/` page, and the operator’s separate `goals/homepage-buffalo-landing.md:5–8` records `/`, says there is no separate location page, and records the redirect. Following the mapping fallback on that input assigns the city a separate route and can put the redirected URL back into the tree and location navigation. The structural CLI can accept that plan, so the writer guidance is where the decision must take effect. Refer the mapping’s landing route rule to the Local rule in the contract so the writer uses the operator record.

The same contract line models the Decisions citation for this real Buffalo case with `goals/homepage-buffalo.md`. A file-existence check in the Buffalo project’s `.spec/shared/business` returned `missing goals/homepage-buffalo.md` and `present goals/homepage-buffalo-landing.md`. The example gives the IA writer a source the checkpoint reviewer cannot open. Use the actual record in the example. Both gaps concern criterion 3 and D4’s office-and-source requirement. Criterion 3’s keyword rule is present in `kit/contracts.md:231`.

## Verification

- Criterion 1 passed at the real `check-page-plan.ts` CLI with the planned `[mo-c1]` command. Read `implementation/check-mo-c1-1795056082401-3628115.log` (1 pass), `implementation/check-plan-red-mo-c1-1795055814316-3564503.log` (base refuses the three-office root), and `implementation/check-break-route-real-1795056107275-3637121.log` (removing the route guard makes the off-root `MERGE_REFUSED` assertion fail). The test checks the refusal code for the target route even when another problem also sets exit 1.
- Criterion 2 used the planned full test-file command. Read `implementation/check-ia-spine-1795056100683-3628399.log` (132 pass, including all three recorded CLI plans and the existing single-city root case). The report’s recording comparison adds an echo gated by the same `git diff` and exit code. B also ran the original command as planned. `check review-b-ia-recordings-unchanged: 0 implementation/check-review-b-ia-recordings-unchanged-1795056248592-3771986.log`.
- Current proof covers the test and validator on the reviewed head. The handoff rebase leaves the fixture directory, test runner configuration and lockfile unchanged from the reviewed base. The full IA spine ran before the deliberate break, and the committed validator was restored. The verify receipt `550992ff-3b08-4177-b11e-f697f701f1a9` is green on the reviewed head. Read `implementation/check-cheap-1795056132300-3637569.log`.
- The new code adds only the root landing exception. The single-city-key branch and service-level merge rules retain their existing conditions. The recorded geo checks show the existing child URL and parent handling work. No service-route exception or model-choice gate was added. The only changed product doc is the contract, reached from the IA skill. No `AREA.md` or index changed.
- No grant, paid launch or live mutation. The leaf’s timing entries show local checks and a completed verify receipt.

## Test-Change trailers

`725865939` contains the only trailer in `origin/main..HEAD`.

> Test-Change: .claude/hooks/tests/ia-spine.test.ts adds the [mo-c1] stage 4 case for multi-office-home criterion 1; no existing expectation changed

The path is covered by `src/test-files.ts`. The diff adds one case with independent structural expectations and retains the existing expectations. Criterion 1 supplies the three-office accept and two required refusals. D1 supplies the landing-role and exact-pair boundaries.

## 2026-11-19 check.repair

Repaired A F1 and B F1 in `122ebe5e5ded66ebcc2b62a567ff0c3cbccd49ea`.

- Before, Kept URLs said “A page that replaces a live page keeps its URL,” and the default mapping step repeated that instruction with `/locations/<city-slug>` as the fallback. The contract allowed an operator record without saying which rule took precedence. Its Buffalo example named `goals/homepage-buffalo.md`, absent from the Buffalo project.
- After, Kept URLs points to the Local exception, which says “An operator record assigning `/` overrides any other listed landing URL for that office.” It calls for a single landing at `/` and the office and source under Handoff Notes Decisions. The default mapping step links to that same rule. Its example cites the verified `goals/homepage-buffalo-landing.md` file. Applied to Buffalo’s records, the rule keeps the office landing at `/` and gives the checkpoint reviewer the actual record. The Local rule still gives other offices their listed URL or the city-slug fallback, and Keyword Cells still calls for the landing cell.
- Read the route instructions, the two checklists that refer to kept URLs, and the local templates. The only repeated office landing default was in the mapping step. The plan’s dated implementation note supersedes D5 for that step.
- Criterion 3 passes by reading the repaired instructions and resolving the two references. Criteria 1 and 2 retain their green proof and the deliberate-break evidence because the repair touches only the model-facing contract and mapping instructions. The CLI, test, helpers, templates checked by the tests, fixtures, and runner inputs are unchanged. A fresh Buffalo IA run remains outside this proof.
- A N1 remains an existing diagnostic wording concern without a reproduced misunderstanding. The operator record also confirms the old Buffalo URL redirects to `/`, resolving the concern in A N2 for Buffalo.
- `akrogon verify` passed on `122ebe5e5ded66ebcc2b62a567ff0c3cbccd49ea`. Leaf receipt `c4cb9a1c-e17a-4d00-ad2a-37195cba70c0` records `cheap` exit 0 in `implementation/check-cheap-1795056431207-3916821.log`.
