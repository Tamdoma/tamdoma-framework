# Brief U3: planner records authored slugs and group-matches parents

## 1. Goal

Land plan D5-D9, D11 in `network-plan.ts`: authored slug, record-value check, wide collision scope with replay exemption, group-match parenting, persisted metadata, byte-identical drift behavior (C2, C3, C4, C5).

## 2. Numbered acceptance criteria

1. `network-plan.test.ts` passes with all `new_article` fixtures in the U1 shape; the authored `idea.slug` lands as `planned_slug` verbatim even when it differs from the slugified title.
2. A pending idea with a bad slug form, reserved slug, or smell-banned title rejects `TITLE_COLLISION` with the check detail; pool minimums are never consulted (single article with no siblings plans clean).
3. A pending idea whose folded title or exact slug matches frozen `page-records.json`, any site sitemap (affected or peer), or another pending idea rejects `TITLE_COLLISION` naming the holder; a replay of a deployed `applied` entry with identical slug/title/subject/group reuses its `planned_slug` and does not reject.
4. An article appends under the drawn `topic_hub` whose `group` equals `idea.group` (first in sitemap order); absent group or no match halts `PLAN_IDEA_UNPLACEABLE` with `site_id: idea_id: group <group>`; groupless sections never match; parent rule `/` stays `/`; no `ordinal %` code remains.
5. Appended pages persist `record_id=slug`, `subject`, and `group` for article only; drawn pages and peer trees stay byte-identical and the drift suite still passes.

## 3. Read-first list

- Plan D5-D9, D11 plus Interfaces in `plan.md`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`slugifyTitle`, slug recording block, `appendedPages`, `checkDrift`, `peerRecordIds`)
- `.claude/workspaces/seo/satellite-network/lib/page-records.ts` (`assertValidPageRecord`, `PageRecordError`)
- `.claude/skills/_shared/scripts/pool-smell.ts` (`loadPoolSmellBans`)
- U1's landed `UpdateIdea` shape (read from lane HEAD)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `scripts/network-plan.ts` plus `test/network-plan.test.ts` (fixture reshapes and new assertions). Prerequisites: U1 landed. No shared test resource. Consumed by U5 (e2e drives `runPlan`).

Binding changes (copy, do not redesign):

- Delete `slugifyTitle` entirely. Slug recording uses `const slug = entry.idea.slug` (narrow `entry.idea` to the `new_article` union first). `setPlannedSlug` conflict behavior unchanged.
- Before recording, synthesize and check: `assertValidPageRecord({ record_id: idea.slug, subject: idea.subject, title: idea.title, slug: idea.slug, group: idea.group ?? '', page_kind: idea.page_kind === 'article' ? 'article' : 'topic_hub', route_key: 'default' }, bans)` with `const bans = loadPoolSmellBans()` once per `runPlan`; catch `PageRecordError` and reject `TITLE_COLLISION` with its detail.
- Collision sets built once per site before the mutation loop: folded titles plus exact slugs from (a) `00-network/pools/page-records.json` records, (b) every config-site `03-ia/sitemap.json` (read directly for peers and affected alike; affected reads use the pre-run files), (c) other pending `new_article` ideas in the same open cycle entry. Replay exemption: skip sets for an idea whose `idea_id` matches a deployed `applied` entry with identical `slug/title/subject/group`, and reuse that entry's `planned_slug` via `setPlannedSlug`. Keep the existing drawn/snapshot/plannedTaken checks as the mechanism for (b)/(c) where they already cover it; extend, do not duplicate.
- `appendedPages`: delete `emittedKinds`/`drawnKindCounts`/modulo. For parent rule `/`, parent is `/`. Else candidates are `pages.filter(p => p.page_kind === parentRule && (p as {group?: string}).group === (idea as {group: string}).group)`; empty halts `PLAN_IDEA_UNPLACEABLE` with `` `${site.site_id}: ${idea.idea_id}: group ${idea.group}` ``; else first candidate's `url_path`. Missing parent rule also halts `PLAN_IDEA_UNPLACEABLE` (replaces the old reject path for that case).
- Appended entry spreads `record_id: slug, subject: idea.subject` plus `...(idea.group === null ? {} : { group: idea.group })`.
- Test updates: every `new_article` literal gains `subject/slug/group` per U1; add cases for differing-slug verbatim, value rejection, peer-title rejection, replay reuse, group-match parent, unplaceable halt, and metadata persistence. Keep byte-identity and drift tests green unchanged.

## 5. Do-not, reasons and exceptions

- Do not touch `update-cycle.ts`, either schema, cadence files, `prepare-briefs.ts`, `update-units.ts`, or any doc: other units own them; touching them causes cherry-pick conflicts.
- Do not add pool-minimum checks or a second reserved/smell list: reuse is the point of D6.
- Do not change `checkDrift`, link/schema/slot allocation, or peer exclusion: byte identity depends on them staying still.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict between this brief and the plan, return a mismatch with file, line, and smallest fix instead of changing scope or an interface; the exception is a revised brief from B authorizing the change.
- Restated: other units' files stay untouched because parallel waves share the lane; checks stay single-sourced because duplication is the defect class; drift/allocation stay frozen because identity is the criterion; `issues/` stays out of the branch because the gate rejects it; mismatches return to B because only B revises the contract.

## 6. Ordered steps

1. Reshape the test literals to U1 and add the new assertions; watch them fail (criteria 1-4 red).
2. Delete `slugifyTitle`, wire authored slug plus value check plus collision scope plus replay (criteria 1-3).
3. Replace parenting with group match and add metadata persistence (criteria 4-5).
4. Run section 7 commands; repair only this unit's files. About 2 files, under 16 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root, after `bun install`:

```sh
export AKROGON_BASE=22eab2e7aa51c51c25254249c671e26ce530f01e
bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts
bun run hooks:parity && bun run contracts:verify
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with section 7 output pasted green. Paste one differing-slug assertion and one halt message verbatim.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
