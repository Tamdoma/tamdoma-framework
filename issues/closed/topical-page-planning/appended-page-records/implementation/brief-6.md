# Brief U6: docs for appended records

## 1. Goal

Land plan checklist 11-14: every agent doc naming the changed surface describes authored slugs, record fields, group source, and group-match parenting (C1-C6 doc coverage).

## 2. Numbered acceptance criteria

1. `suggest-new-article.md` names `subject/slug/group`, the sitemap `topic_hub` group source, and the article-string/blog-null split.
2. `quickref.md` (cadence) names the record fields, group source, and title-plus-slug pre-filter with the `titles_dropped_duplicate` counter.
3. `arch-plan-satellite-network/SKILL.md` no longer claims slug derivation or rotation/modulo parenting; it states authored slug, value check, collision scope, group-match parenting, persisted `record_id/subject/group`, and the two halt/reject codes with their exact shapes.
4. `write-satellite-content` docs: every claim about slug derivation or brief subject matches the new behavior, or the return proves by pasted grep that no such claim exists.

## 3. Read-first list

- Plan checklist 11-14 plus Docs affected in `plan.md`
- `.claude/skills/write-satellite-publish-cadence/subroutines/mapping/suggest-new-article.md`
- `.claude/skills/write-satellite-publish-cadence/kit/quickref.md`
- `.claude/skills/arch-plan-satellite-network/SKILL.md` (network-plan paragraph near line 71)
- U3/U4 landed behavior (read from lane HEAD; docs must match code)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: the three cadence/planner docs above plus `write-satellite-content/SKILL.md` and brief subroutines only where a grep hit names slug derivation or brief subject. Prerequisites: U2, U3, U4 landed (docs describe landed wording). No shared test resource.

Binding wording (match code exactly):

- Group source: `same-site 03-ia/sitemap.json topic_hub groups, sitemap order`.
- Split: `article requires nonempty group; blog_post (parent /) requires group null`.
- Planner: `planned_slug = idea.slug verbatim; value check via assertValidPageRecord; TITLE_COLLISION is idea-level rejection; PLAN_IDEA_UNPLACEABLE halts as "site_id: idea_id: group <group>"`.
- Brief: `new-article briefs carry the idea subject; no title-derived slugs anywhere except dilutor-choice ids`.
- Grep set (paste all): `slugify`, `modulo`, `%`, `rotation`, `title-from-slug`, `planned_slug`, `titles_dropped_duplicate` across each touched doc; fix every stale sentence, not just the first per file.

## 5. Do-not, reasons and exceptions

- Do not touch any `.ts`, `.json`, fixture, or test file: this unit is docs-only; touching code causes cherry-pick conflicts.
- Do not rewrite untouched sections or reformat docs: minimal claim-level edits only.
- Do not touch human docs: the plan states none mention these surfaces.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict between this brief and the plan, return a mismatch with file, line, and smallest fix instead of changing scope or an interface; the exception is a revised brief from B authorizing the change.
- Restated: code stays untouched because this unit is docs-only; edits stay minimal because broad rewrites hide stale claims; human docs stay out because they lack the surface; `issues/` stays out of the branch because the gate rejects it; mismatches return to B because only B revises the contract.

## 6. Ordered steps

1. Grep each target doc with the section 4 set and record hits (criteria 1-4 scope).
2. Edit the cadence mapping doc plus quickref (criteria 1-2).
3. Edit the planner SKILL paragraph (criterion 3) and settle content docs by grep proof or edit (criterion 4).
4. Run section 7 commands; repair only this unit's files. About 4 docs, under 12 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root, after `bun install`:

```sh
export AKROGON_BASE=22eab2e7aa51c51c25254249c671e26ce530f01e
bun run hooks:parity && bun run contracts:verify
```

Run only these, never the full suite. Docs have no unit tests; the gates catch contract drift.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with section 7 output pasted green plus every grep in section 4 pasted with its disposition (fixed line or no-hit proof).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
