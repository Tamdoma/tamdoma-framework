# Brief 6 — U6 skill docs: earned-rank wording (plan D10)

## 1. Goal

Remove the client-first claims from the provider-discovery and sitemap skill docs. Plan decision D10, criterion 5. Leaf: earned-rank.

## 2. Numbered acceptance criteria

1. `grep -n "strictly first\|client.name first\|order\[0\]" .claude/skills/arch-discover-providers/SKILL.md .claude/skills/arch-discover-providers/kit/quickref.md .claude/skills/arch-differentiate-satellite-anatomy/SKILL.md .claude/skills/arch-differentiate-satellite-anatomy/process.md .claude/skills/arch-differentiate-satellite-anatomy/kit/quickref.md` prints nothing.
2. `CLIENT_NOT_RANKABLE`'s remaining description names only: client missing/no value under the criterion (and missing override evidence). Permutation/evidence/sorted-order checks stay documented.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/SKILL.md` — L3 description, L95.
- `.claude/skills/arch-discover-providers/kit/quickref.md` — L52 `CLIENT_NOT_RANKABLE` row, L67 Client row.
- `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md` — L115, L132.
- `.claude/skills/arch-differentiate-satellite-anatomy/process.md` — L9 step 5.
- `.claude/skills/arch-differentiate-satellite-anatomy/kit/quickref.md` — L31.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Own (prose only):
- `.claude/skills/arch-discover-providers/SKILL.md`
- `.claude/skills/arch-discover-providers/kit/quickref.md`
- `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md`
- `.claude/skills/arch-differentiate-satellite-anatomy/process.md`
- `.claude/skills/arch-differentiate-satellite-anatomy/kit/quickref.md`

Edits:
1. `arch-discover-providers/SKILL.md` L3 and L95: "ranks each geography with the client strictly first or halts" / "places the client strictly first or halts" → "ranks each geography by evidence order, halting `CLIENT_NOT_RANKABLE` when the client has no value under the criterion" (or a faithful one-phrase equivalent).
2. `kit/quickref.md` L52: → `| CLIENT_NOT_RANKABLE | Client missing or has no value under the ranking criterion (or missing from override evidence); a comparison table prints on stdout |`.
3. `kit/quickref.md` L67: `order[0] is the client` → `order is the evidence sort; the client needs exactly one provider record per city`.
4. `arch-differentiate-satellite-anatomy/SKILL.md` L115 and L132 and `kit/quickref.md` L31: remove "with client.name first" / "in order with client.name first" → `ranking.order.slice(0, count) in order` / "provider_name drawn from ranking.order in order".
5. `arch-differentiate-satellite-anatomy/process.md` L9: `ranking.order as a duplicate-free permutation of provider names with client.name first` → `ranking.order as a duplicate-free permutation of provider names sorted by evidence`.

## 5. Do-not, reasons and exceptions

- Prose only: do not touch `.ts`, `.json`, tests or fixtures.
- Do not remove mention of the remaining checks (permutation, evidence, sorted order, null-field rules).
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.

Reasons and exceptions restated: prose-only diff; plan is the contract; mismatches return, they do not self-fix.

## 6. Ordered steps

1. Read the five files; apply edits 1-5.
2. Run the criterion-1 grep; confirm clean.

Advisory size: 5 files, under 12 turns.

## 7. Commands

- `akrogon run-check --name skill-doc-grep -- sh -c 'grep -nE "strictly first|client\.name first|order\[0\]" .claude/skills/arch-discover-providers/SKILL.md .claude/skills/arch-discover-providers/kit/quickref.md .claude/skills/arch-differentiate-satellite-anatomy/SKILL.md .claude/skills/arch-differentiate-satellite-anatomy/process.md .claude/skills/arch-differentiate-satellite-anatomy/kit/quickref.md; test $? -eq 1'`

## 8. Done-when, evidence and report

Commit the five prose files. Report the commit ID, the `check skill-doc-grep:` line, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
