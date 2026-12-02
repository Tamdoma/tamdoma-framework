# Field rename updated SKILL.md but not its sibling process doc

Date: 2026-09-26
Leaf: fixture-network (check.review, slot A)

## Case

`generate-sitemap.ts` moved from `persona.id` to `persona_id` (plan D4). The
skill's `SKILL.md` was updated (input description, checklist, Step 2 formula)
but `process.md` in the same skill dir still documents
`sha256(persona.id + "|" + niche + ...)` at line 20 — a wrong claim teaching the
field that no longer exists.

## Evidence

`grep 'persona\.id' .claude/skills/arch-differentiate-satellite-anatomy/` —
only `process.md:20` remains; SKILL.md and code both read `persona_id`.

## Learning

When a leaf renames a field, grep the whole skill directory for the old name,
not just the files named in the plan's doc list. Sibling process/kit docs carry
the same claim and there is no mechanical check for prose field references.

2026-12-01: rewritten against /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/check-issue/SKILL.md § check.review "Start from the changed behavior" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras: check-issue opens one doc page for the changed behavior; the sibling process doc stays
