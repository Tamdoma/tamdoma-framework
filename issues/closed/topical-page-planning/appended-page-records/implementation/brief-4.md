# Brief U4: briefs resolve authored slugs and carry subject

## 1. Goal

Land plan D5 and D10 in `update-units.ts` plus `prepare-briefs.ts`: no title-derived slugs, new-article briefs carry the idea subject (C2, C6).

## 2. Numbered acceptance criteria

1. `update-units.test.ts` and `prepare-briefs.test.ts` pass with `new_article` fixtures in the U1 shape; no test relies on a title-derived slug.
2. `ideaSlug()` and both `prepare-briefs.ts` resolution sites return `planned_slug ?? idea.slug` for `new_article` and never call a title slugifier; grep for `slugify(idea` finds zero hits in those two files.
3. A brief for a not-yet-written `new_article` page carries the idea's `subject` verbatim; proven by one new assertion in `prepare-briefs.test.ts`.
4. `prepare-briefs-live-plan.test.ts` passes unchanged or with fixture-only reshapes (no logic change beyond criteria 2-3).

## 3. Read-first list

- Plan D5, D10 plus Interfaces in `plan.md`
- `.claude/skills/write-satellite-content/scripts/update-units.ts` (`slugify`, `ideaSlug`)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`slugify`, `fallbackFields`, `sitemapFields`, both resolution sites near lines 341/350)
- U1's landed `UpdateIdea` shape (read from lane HEAD)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `update-units.ts`, `prepare-briefs.ts`, `test/update-units.test.ts`, `test/prepare-briefs.test.ts`, `test/prepare-briefs-live-plan.test.ts` fixtures if needed. Prerequisites: U1 landed. No shared test resource. Consumed by U5 (e2e spawns `prepare-briefs.ts`).

Binding changes (copy, do not redesign):

- `update-units.ts ideaSlug`: `return entry.idea.kind === 'new_article' ? ((entry.planned_slug ?? entry.idea.slug) as string) : entry.idea.slug;` narrow the union before access. Keep the exported `slugify` (dilutor-choice uses stay) but remove its call from `ideaSlug`.
- `prepare-briefs.ts` both page-idea groupings: `const slug = idea.kind === 'new_article' ? (entry.planned_slug ?? idea.slug) : idea.slug;` If both are absent (unreachable per U1 types), halt `PREP_SITEMAP_PAGE_MISSING` with the idea id; never derive.
- `fallbackFields(inputs, slug, title, pageKind, subject?)`: add optional fifth param; include `...(subject === undefined ? {} : { subject })` in the returned fields. The `isNew` call site passes `(pendingForSlug[0].idea as { subject?: string }).subject`. `sitemapFields` unchanged (already copies subject).
- Test reshapes: every `new_article` literal gains `subject/slug/group`; one literal uses a slug that differs from its slugified title and asserts the differing slug plus subject land in the brief.

## 5. Do-not, reasons and exceptions

- Do not touch `update-cycle.ts`, either schema, cadence files, `network-plan.ts`, or any doc: other units own them; touching them causes cherry-pick conflicts.
- Do not delete the shared `slugify` export or the dilutor-choice `slugify(cycleId)`/`slugify(idea_id)` uses: only title-derived page slugs go.
- Do not change `page-brief.schema.json`: the optional `subject` already exists from `page-records`.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict between this brief and the plan, return a mismatch with file, line, and smallest fix instead of changing scope or an interface; the exception is a revised brief from B authorizing the change.
- Restated: other units' files stay untouched because parallel waves share the lane; the slugifier stays exported because dilutor choices still need it; the brief schema stays frozen because the field exists; `issues/` stays out of the branch because the gate rejects it; mismatches return to B because only B revises the contract.

## 6. Ordered steps

1. Reshape test literals to U1 and add the differing-slug plus subject assertions; watch them fail (criteria 1-3 red).
2. Fix `ideaSlug` and both `prepare-briefs.ts` sites plus `fallbackFields` (criteria 2-3).
3. Settle the live-plan suite with fixture-only changes (criterion 4).
4. Run section 7 commands; repair only this unit's files. About 4 files, under 16 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root, after `bun install`:

```sh
export AKROGON_BASE=22eab2e7aa51c51c25254249c671e26ce530f01e
bun test ./.claude/skills/write-satellite-content/test/update-units.test.ts
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts
bun run hooks:parity && bun run contracts:verify
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with section 7 output pasted green plus the `slugify(idea` grep output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
