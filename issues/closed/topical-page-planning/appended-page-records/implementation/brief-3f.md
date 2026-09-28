# Brief U3f: repair cross-site pending collisions (A-F1) plus two one-line nits

## 1. Goal

Repair review finding A-F1 against unchanged plan D7(c) (C3, design QP-O1): pending `new_article` collision sets must span every open site in the cycle, not the single site being planned. Fold in one-line nits A-N2 and B-N1.

## 2. Numbered acceptance criteria

1. Fail-first: identical pending `new_article` ideas (same slug and folded title, valid groups) on two open `info_or_blog` sites in one cycle currently both record the slug; after the repair exactly one records `planned_slug` and the other rejects `TITLE_COLLISION`. Proven by a new test in `network-plan.test.ts` written first and watched to fail.
2. After the repair, no two sites in one cycle hold the same recorded `planned_slug` for `new_article` ideas, and no recorded slug equals another pending idea's slug (same or cross site) unless it is a replay.
3. All 21 existing `network-plan.test.ts` tests still pass unmodified in behavior (new test added; no existing assertion weakened).
4. A-N2: the redundant `as string` cast in `update-units.ts` `ideaSlug` is gone; `update-units.test.ts` still passes.
5. B-N1: the collision-sweep sitemap read uses `PLAN_PEER_INPUT_MISSING` for peers and `PLAN_SITEMAP_INVALID` for affected sites.

## 3. Read-first list

- Plan D7 plus Repair notes (2026-09-28) in `plan.md`
- Review A-F1 in `review-A.md` (repro description)
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (pending-set build near lines 662-667, collision-set loop, `affectedSet`)
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` (`pushCycle` helper, two-city config)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `scripts/network-plan.ts`, `test/network-plan.test.ts` (one new test), `write-satellite-content/scripts/update-units.ts` (one line). Prerequisites: none (repair on lane HEAD). No shared test resource.

Binding mechanism (copy, do not redesign):

- Replace the per-site pending-set build with a per-site rebuild spanning every open site in `cycleEntry`'s cycle from the live `ledger` variable: for each `config.sites` entry in order, find that site in the cycle (`state === 'open'`), and for each non-rejected `new_article` idea set `pendingSlugs(idea.slug → idea_id)` and `pendingTitles(folded → idea_id)`. Config order makes exactly one holder per slug/title survive deterministically; rejected ideas drop out on rebuild; recorded-but-pending ideas stay as holders.
- Keep the holder label `pending idea <idea_id>` and all check order; keep replay, value check, and emitted dedup untouched.
- New test mirrors the A-F1 repro: `cycle-1` with identical pending article ideas on site-1 and site-2; assert one `planned_slug` recorded and one `rejected/TITLE_COLLISION`, and each sitemap holds the slug at most once.
- A-N2: `? ((entry.planned_slug ?? entry.idea.slug) as string)` becomes `? (entry.planned_slug ?? entry.idea.slug)` (both operands already `string`).
- B-N1: in the collision-set loop over `config.sites`, pass `affectedSet.has(configSite.site_id) ? 'PLAN_SITEMAP_INVALID' : 'PLAN_PEER_INPUT_MISSING'` as the read code.

## 5. Do-not, reasons and exceptions

- Do not touch schemas, types, cadence, briefs logic, e2e, fixtures, or docs: the repair is three lines plus one test; touching more risks cherry-pick noise.
- Do not weaken any existing assertion or the D7 check order: the repair extends scope, never relaxes it.
- Do not act on A-N1 (e2e-local `cycleIdeas`): the reviewer marked it out of scope.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict between this brief and the plan, return a mismatch with file, line, and smallest fix instead of changing scope or an interface; the exception is a revised brief from B authorizing the change.
- Restated: surrounding files stay untouched because the repair is surgical; assertions stay strict because repair must not weaken the net; A-N1 stays out because the reviewer scoped it away; `issues/` stays out of the branch because the gate rejects it; mismatches return to B because only B revises the contract.

## 6. Ordered steps

1. Write the cross-site test first and watch it fail with both slugs recorded (criteria 1-2 red).
2. Widen the pending-set build to all open-cycle sites (criteria 1-3).
3. Apply the two one-line nit fixes (criteria 4-5).
4. Run section 7 commands; repair only this unit's files. About 3 files, under 12 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root, after `bun install`:

```sh
export AKROGON_BASE=22eab2e7aa51c51c25254249c671e26ce530f01e
bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts
bun test ./.claude/skills/write-satellite-content/test/update-units.test.ts
bun run hooks:parity && bun run contracts:verify
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with section 7 output pasted green. Paste the fail-first output and the post-repair test line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
