# Implementation report: within-site-heading-floor

2026-12-03, implement pass, slot A, delegated mode (`implement: subagents`, wave 1 held two units).

## Base, head, refresh

- Base: `563656203535d191cc6be1de5fcbcb320706c4ba` (origin/main at implement start and at implement end — no second movement).
- Committed head: `41460027dc5acb768ed9d99d908b3fcc5c92fa7f`.
- Refresh 1 (implement open): prior base `a565da8da13ad2248cb2fedc4c9f981f94279c8b`, prior head `2d5b4084edcb3f752bc35cd97d96bb8ef6d8ab98`; new base `5636562035…`, new head `e95cb0ece3aff71dc9b3d26da983267c7d569b0c`. Clean rebase, no conflicts; no upstream drift on leaf surfaces (verified by diff). Reds re-established on the rebased head: `check ws-floor-red-rebased` (implementation/check-ws-floor-red-rebased-1796304187988-3462143.log) — exactly the three planned within-site tests fail.
- Refresh 2 (implement end): fetch showed origin/main unmoved; no rebase.

## Changed files and reasons

Product and docs (worker units, cherry-picked serially):

- `.claude/skills/_shared/libraries/network-text/index.ts` — new exported `withinSiteHeadingRepeats` + `WithinSiteHeadingGroup` interface (plan D1/D2); heading entry exemption gains `bareNameNorms` (D5). `repeatGroups`, `isCarrier`, `hasPair`, `pairQualifies` byte-identical before/after (worker-verified by extraction, spot-confirmed in the diff). Worker commit `d68da30793`.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — emission loop in `networkTextFindings` after the cross-site group loop, per flagged page through the existing `emit`/`seen` closure, dedupe key `<siteId>\n<page>\nwithin\n<norm>` (D6/D3). Same worker commit.
- `.claude/skills/write-satellite-content/scripts/finding-records.ts` — `within_site_heading_repeat` record, kind `paragraphs` (D4). Same worker commit.
- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` — first Rule bullet widened to "another page, on this site or another network site", producer sentence folded into the same single bullet; the two `cross_site_copy_review` bullets and all exempt bullets byte-identical (D7). Worker commit `1ab4826067`.
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — floor list gains `within_site_heading_repeat`, judgment widened to within-site and cross-site framing, post-`write-review-copy` rerun states it rechecks the within-site floor under the shared HALT Protocol round bound with no separate page-by-page cap (D7). Same worker commit.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` — finding list gains `within_site_heading_repeat` (D7). Same worker commit.

Test corrections by A (the fourth exception, one wrong expectation each, own commits):

- `test(within-site-heading-floor): differentiate body_h1 fixture headings` — the body_h1 test carried `## a section` on both page-02 and page-03; under brief criterion 1 that is a real within-site repeat, so "page-03 emits nothing" was a false expectation. Correction preserves every h1 assertion by differentiating page-03's headings (`## a closing section`, `### a deeper heading`). `Test-Change:` trailer cites brief criterion 1.
- `test(within-site-heading-floor): expect the House style within-site flag` — the cross-site floor test's comment claimed a norm carried by one site never repeats whatever its page count, false under brief criterion 1. Correction: units list gains `site-2/page-02`, its `within_site_heading_repeat` item naming `House style` kept on page-01 is asserted, the comment rewritten; all cross-site assertions unchanged. `Test-Change:` trailer cites brief criterion 1.
- `test(within-site-heading-floor): retarget the copy-rule occurrence probe` — `writer-contract-context.test.ts` hardcoded the pre-leaf bullet wording as its once-per-context probe, so the rewrite criterion 5 mandates made it count zero occurrences of a present rule. Probe retargeted to the rewritten bullet's phrase; the count-once contract is unchanged. `Test-Change:` trailer cites brief criterion 5. This correction was found at integration (the probe is outside the two files the plan's blast-radius audit read); it is the complete set — the full suite is green on the final head.

## Worker returns folded in

- **U1** (worker `wsf-u1`, terminal t4wy): commit `d68da30793`, report pasted in the pass transcript. network-text.test.ts 20 pass 0 fail (`check u1-final-network-text: 0`, implementation/check-u1-final-network-text-1796305034337-3953238.log); verify-network.test.ts 207 pass 2 fail (`check u1-final-verify: 1`, implementation/check-u1-final-verify-1796305043644-3953494.log), the two reds exactly the announced expected-known pair with the within-site-emission failure mode. Also ran `bunx tsc --noEmit -p tsconfig.skills.json` exit 0. Worktree removed after cherry-pick.
- **U2** (worker `wsf-u2`, terminal t4wz): commit `1ab4826067`. cross-site-copy-rule.test.ts 14 pass 0 fail (`check final-green: 0`, implementation/check-final-green-1796304880688-3945791.log). Baseline red on exactly the two within-site cases recorded first. Worktree removed after cherry-pick.
- No mismatch returns, no provider-error relaunches, no stuck runs.
- Integration after each pick: `check ws-pick-u1-tests` (…-3960642.log) — 4 fails: the two announced expected-known tests plus the two rule-text tests whose docs had not landed yet, all predicted. `check ws-pick-u2-tests` (…-3964028.log) — 5 fails: the expected-known pair plus the three `rule statements reach each context once` cases that exposed the FE3 stale probe (corrected by A, above).

## Commands run and proof results

All through `akrogon run-check` except `akrogon verify` (exempt). Wall times: every command sized seconds except the full verify (~30 s of checks); nothing minutes-or-more.

| Proof | Command | Commit | Result |
|---|---|---|---|
| Red re-establishment on rebased head | `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` | `e95cb0ece3` | red, exactly the 3 planned within-site tests — `check ws-floor-red-rebased: 1` implementation/check-ws-floor-red-rebased-1796304187988-3462143.log |
| Criteria 1/2/3/5 (boundary + rule text) | `bun test --isolate ./.claude/skills/write-satellite-content/test/ ./.claude/skills/_shared/libraries/ranked-window.test.ts ./.claude/skills/_shared/libraries/provider-ranking.test.ts ./.claude/skills/_shared/libraries/network-text/network-text.test.ts` | `41460027dc` | 1012 tests, 0 fail, 9017 expect() calls, 28.76 s — `check ws-final-changed-tests-r1: 0` implementation/check-ws-final-changed-tests-r1-1796306077806-281111.log |
| Criterion 4 (render gate unchanged) | `bun test --isolate ./.claude/skills/dev-render-satellite/test/text-gate.test.ts` | `41460027dc` | 14 tests, 0 fail, 6.42 s — `check ws-crit4-text-gate: 0` implementation/check-ws-crit4-text-gate-1796306087592-288085.log |
| Checks + verify | `akrogon verify` | `41460027dc` | `verify leaf 41460027dc5acb768ed9d99d908b3fcc5c92fa7f: green` — setup 0 (check-setup-1796306091157-289196.log), cheap 0 (check-cheap-1796306111783-289196.log) |

The first full-suite run (`ws-final-changed-tests`, run id 6097cd3b-8802-4a92-b8af-899634a5e8e6) died at the 600 s harness timeout mid-suite with no `check` line and no failure output while host load average was 13–14 from sibling leaves. Recovery per the run-check rule: capture pair read (output ends mid-`direction-gate.test.ts` with no error), no external effects exist for this leaf's tests (in-process tmp fixtures only, confirmed no leftover `bun test` processes), recovery record written at implementation/cleared-6097cd3b-8802-4a92-b8af-899634a5e8e6.md. The single retry passed in 28.76 s, consistent with a load hang; the retry is recorded here and holds only for head `41460027dc`.

## Criterion-by-criterion evidence

1. Criterion 1 — `within-site heading floor > criterion 1` passes in the green suite run above: three writable pages carrying `## Questions readers bring` flag exactly `site-1/page-02` and `site-1/page-03`, kind `paragraphs`, items naming the heading and `kept on page-01`, repair briefs carry the remedy; the base emitted nothing (red log above).
2. Criterion 2 — `criterion 2` case passes in the same run: read-only page-02 of a cycle site is the keeper (`kept on page-02` on both flagged carriers) while not first in manifest order, so the fallback-only keeper is disproven.
3. Criterion 3 — `criterion 3` case passes in the same run: zero within-site items for the one-page repeat, the `Topics` section-root title and the `Rosewood Garden Surgery Center` bare-name headings, and zero cross-site items naming the provider; the base emitted the cross-site bare-name item (red log). The cross-site positive control (existing `cross-site heading floor` suite incl. the #530 network-scale test) passes in the same run.
4. Criterion 4 — text-gate suite green unchanged, plus the byte-identity check on `repeatGroups`/`isCarrier`/`hasPair`/`pairQualifies` (worker verification confirmed in the diff).
5. Criterion 5 — cross-site-copy-rule.test.ts fully green (14 tests) in the suite run: writer bullet widened with the producer sentence, verify.md names the floor/rerun/round bound without `per-page`, repair-paragraphs resolves the code, the pre-existing agreement pins intact.

## Docs

Plan-named docs updated (rule file, verify.md, repair-paragraphs.md). Audited and deliberately unchanged: `SKILL.md` and `kit/quickref.md` (they only point at the rule file, verified by the agreement test), `prep.md` (excluded by design Q3.3). No human docs (`docs/`, `README.md`) carry copy-rule or finding-code text — no edit needed. No AREA.md files exist in the touched areas.

## Model-choice reading

Recorded in plan.md `## Implementation notes` (2026-12-03 implement): which within-site framing repeat the copy judge flags is the judge's model choice; the leaf pins only the rule text, verify.md statements and the agreement test. No judge or outside stage ran — the leaf's proofs are all mechanical.

## Known limitations

- The `within_site_heading_repeat` detail lists the carrying pages with the keeper moved last (`"X" repeated on page-02, page-01, kept on page-01`) — the worker's reading of plan D3's "keeper last"; the plan pins no raw order and every assertion passes either way. Consistent signal: the last listed page is the keeper.
- No removal of any check, gate, test or driver step happened in this leaf; nothing to list under the removal record.
- One flaky-host incident (load-induced suite hang) handled per the run-check recovery rule; no product implication.

## Unverified criteria

None — all five done-criteria verified green on the committed head.
