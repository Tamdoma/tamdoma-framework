# Review B — check.review

Date: 2026-10-05
Base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76`
Reviewed head: `e2a87e2e7e49bf5a7a75a75c326a3061ae78080f`
Verdict: **nits**

## Scope and criteria

Initial blind review. No peer review read or peer contacted. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. Read plan.md, design.md, brief.md and the complete implementation report, including the proposer, judge and second-agent records. Reviewed the complete base-to-head diff and 15 commit subjects.

All 18 changed paths are inside `.claude/skills/arch-create-ia/`. Each of the 15 fixed rows has its own commit. The description, excluded pageType values and template pageType cells are unchanged. Look-alike/unsure rows remain, and outside occurrences are recorded as seeds. The known C3 pageType mismatch belongs to the explicitly excluded pagetype-forms surface and is not a new blocking finding here. C8's residual Contact/Sign Up is a page assignment rather than the navigation-order rule that row fixes.

Opened docs/reference-index.md, .claude/skills/AREA.md, the live SKILL.md, contracts.md, changed process and subroutine instructions, local output templates, context-loading-coverage.md and the cited page-assembly consumer. The skill documents the changed behavior directly. No AREA.md is in the diff, so the changed-area path listing requirement does not apply.

The report contains every candidate's quoted sides, classification, deciding record and accepting second-agent record. S1 and S2 have second-agent confirmation before their respective fix commits. Independently opened both Google pages: pagination guidance confirms the retired rel=next/prev signal, and the SEO Starter Guide confirms canonical selection and that duplicate URLs alone do not violate spam policy. Both footers show 2025-12-10. Sources:
- https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading
- https://developers.google.com/search/docs/fundamentals/seo-starter-guide

## Verification evidence

Inspected `/tmp/akrogon-1000/ia-contradictions-421d6fe8fb7f/base-checks.log` and `head-checks.log`, rather than relying only on the report table. Both retain terminal results and EXIT:0 for all four proof commands:
- hooks:parity: 17 pass, 0 fail.
- contracts:verify: contracts: ok.
- hooks:selftest: 2196 pass, 0 fail.
- skills:scan: compliant=92, failures=0, arch-create-ia COMPLIANT.

`git diff --check e612d10ee...HEAD` passed. No code, tests or fixtures changed, and the recorded proof covers this head. Checks were not rerun because there is no missing command evidence or runtime concern requiring it. No prose-pinning test is requested.

Test-Change trailers in `e612d10ee07104ad28aa51abe8a1a6520b4dad76..HEAD`: **none**. Read `/home/ivan/Work/infra/akrogon/src/test-files.ts`: no changed path matches its test-file rule, so no trailer is required.

## Fixes

None.

## Nits

### N1 — C4 consumer evidence names a different field

The report's row-decisions appendix calls `dev-build-astro/subroutines/phases/page-assembly.md:133` a confirmed same-field TYPE reader. The live table header at :131 is `IA pageType`, and its preceding instruction and checklist also say pageType. The table does not establish TYPE consumption. Its later HOME/CUSTOM/SECONDARY enumeration likewise does not explicitly establish that field.

Deferred because HOME TYPE remains directly supported by the IA registry, explicit local checklist, all home template rows and the accepted blind judge decision. There is no demonstrated incorrect result from the C4 edit. The report should distinguish that policy decision from the claimed consumer proof and avoid treating this citation alone as an evidenced calibration row. Promote to Fix if a real reader or generated output shows that removing Home from the CUSTOM TYPE lists breaks homepage assignment, or if this incorrect field claim becomes the sole justification for a protected-output change.

### N2 — F7 does not explain CUSTOM utility pages without keywords

`kit/quickref.md:68` now requires a keyword for every content page and explicitly permits `-` for FUNCTIONAL/SECONDARY pages. The PLB template still uses `-` for CUSTOM Locations/About/Contact (:36, :41-42), and the SAB template does likewise (:38, :43-44). These are real full-local-IA output templates selected by SKILL.md Step 4.

Deferred because `content page` can reasonably exclude utility and navigation hub pages regardless of TYPE, and the parenthetical permission does not explicitly prohibit CUSTOM pages from carrying `-`. No rejected output or consumer failure establishes a remaining contradiction. Promote to Fix if the live content-page definition or a real downstream validator requires keywords on these CUSTOM rows. Any clarification should preserve the existing template exceptions rather than add a prose-pinning test.

## Operator actions

None.

## Merge — 2026-10-05

Fetched origin and rebased without conflicts onto `33d21cb7ba508dba3bb2bd5a0ce36d991ce7a583`. Prior reviewed head: `e2a87e2e7e49bf5a7a75a75c326a3061ae78080f`. Rebased head: `242a4bcc74c52887a001a92cf8ed9c448dd939de`. Refreshed AKROGON_BASE from akrogon config to the rebase target. Range-diff preserves all 15 patches:

```text
 1:  c741c4335 =  1:  bd38559f2 k4-policy: C1 policy pages TYPE SECONDARY
 2:  03fdb9efd =  2:  169a2bea3 k4-policy: C2 pillar length
 3:  60e8e6799 =  3:  d0d9f4349 k4-policy: C3 about type CUSTOM
 4:  10269ee3b =  4:  7b1f424b3 fix(arch-create-ia): C4 home type HOME
 5:  601bca51d =  5:  ed6aa7d3f k4-policy: C5 business-type step 2
 6:  9440794b5 =  6:  bab793c89 k4-policy: C6 catalog depth bands
 7:  cf4cd5d5b =  7:  afa519ddf k4-policy: C8 b2c nav last item
 8:  93a568756 =  8:  4c84a1feb fix(arch-create-ia): S1 rel next prev retired
 9:  477dd688a =  9:  c82d1bafa fix(arch-create-ia): S2 duplicate content wording
10:  847eadff7 = 10:  b43704b29 k4-policy: F5 conditional functional pages
11:  299faf7d3 = 11:  02946ad06 k4-policy: F6 trailing slash
12:  ddd78e617 = 12:  0277b3601 k4-policy: F7 keyword scope
13:  06f27d402 = 13:  37d5865c3 fix(arch-create-ia): F13 content-hub scope claim
14:  9bbd87bac = 14:  3df6ce31b k4-policy: F15 solution depth
15:  e2a87e2e7 = 15:  242a4bcc7 k4-policy: F16 emoji matches type
```

The worktree had no scoped outstanding edits. N1 was recorded as a reusable field-provenance lesson in the registered checkout learnings/LESSONS.md and history/2026-10-05-ia-type-pagetype-consumer-evidence.md, left uncommitted for the operator. N2 remains a deferred interpretation concern.

### Merge check results

All configured checks completed with exit 0 on rebased head `242a4bcc74c52887a001a92cf8ed9c448dd939de`, using AKROGON_BASE `33d21cb7ba508dba3bb2bd5a0ce36d991ce7a583`:

- `bun run hooks:parity`: exit 0. Evidence: `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-parity.log`.
- `bun run contracts:verify`: exit 0. Evidence: `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-contracts.log`.
- `bun run hooks:parity && bun run contracts:verify`: exit 0. Evidence: `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-test.log`.
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0. Evidence: `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-test_changed.log`.
- `bun run hooks:selftest`: exit 0. Evidence: `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-selftest.log`.
- `bun run framework:verify`: exit 0. Evidence: `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-verify.log`.

No advisory commands configured. Variant-parity FAIL messages belong to intentional negative fixtures; its selftest and the complete framework check passed. No code changes or test changes were needed during merge. All epic leaf briefs were gathered before completion.

Preflight initially refused the untracked Python __pycache__ generated by verification. Removed that generated cache. No source or integration change occurred, so green checks are reused.

### Competing push retry

Fast-forward push of 242a4bcc74c52887a001a92cf8ed9c448dd939de was refused because main advanced. Fetched and rebased without conflicts onto `fa33d707b9cc5d17a311a34a0df63b91f8606116`. New head: `0b06731db69cf2a75c65ce31876c5762aad25b0a`. Refreshed AKROGON_BASE and rerunning every check. Prior logs remain preserved.
- Retry `bun run hooks:parity`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-retry-parity.log`.
- Retry `bun run contracts:verify`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-retry-contracts.log`.
- Retry `bun run hooks:parity && bun run contracts:verify`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-retry-test.log`.
- Retry `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-retry-test_changed.log`.
- Retry `bun run hooks:selftest`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-retry-selftest.log`.
- Retry `bun run framework:verify`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-retry-verify.log`.

Retry completed: every configured check and framework:verify exited 0. Removed the verification-generated Python cache again. No source or integration changes after the successful run.

### Second competing push retry

The first retry passed all checks but its push was refused because main advanced again. Fetched and rebased without conflicts onto `8e787e1c734fce5976abf28a1dff27bdba9da15d`. New head: `4211e0af2741f5a1e839f778e661703b146a3dc6`. Refreshed AKROGON_BASE and rerunning every check. Earlier logs remain preserved.
- Second retry `bun run hooks:parity`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-retry2-parity.log`.
- Second retry `bun run contracts:verify`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-retry2-contracts.log`.
- Second retry `bun run hooks:parity && bun run contracts:verify`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-retry2-test.log`.
- Second retry `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-retry2-test_changed.log`.
- Second retry `bun run hooks:selftest`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-retry2-selftest.log`.
- Second retry `bun run framework:verify`: exit 0, log `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/merge-retry2-verify.log`.

Second retry completed: every configured check and framework:verify exited 0. Removed only the generated Python cache. No source or integration changes after the green run.

### Artifact-only competing push retry

The second retry was green but its push was refused after main advanced. Fetched and rebased without conflicts onto `0364eb018a1d64ef14961ee8d5c9a11e7b4b1eb9`; refreshed AKROGON_BASE. Final head `c3139e93a5ec36f8ecd6330bb3a768f630472c5c`. All 625 remote changed paths are under issues/ or learnings/. Comparing previous checked head `4211e0af2741f5a1e839f778e661703b146a3dc6` to `c3139e93a5ec36f8ecd6330bb3a768f630472c5c` likewise has no changed path outside issues/ or learnings/. Code, integration inputs, checks, dependencies and all leaf patches are unchanged. Reused the completed green second-retry check run under the merge skill unchanged-code/integration rule.

Merge preflight passed. Fast-forward push `git push origin HEAD:main` succeeded: `0364eb018..c3139e93a HEAD -> main`. Pushed head: `c3139e93a5ec36f8ecd6330bb3a768f630472c5c`.
