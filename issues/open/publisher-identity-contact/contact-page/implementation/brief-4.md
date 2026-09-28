# Brief 4: schema mapping for contact and thank-you

## 1. Goal

Map the new contact and thank-you cells to plain templates so schema rendering never halts on them. Plan D8.

## 2. Numbered acceptance criteria

1. `mapping.json` gains contact cells for info_or_blog, review_or_comparison, local_qa, each pointing at a plain ContactPage template with no NAP entities.
2. `mapping.json` gains thank_you cells for all four site types, each pointing at a plain WebPage template.
3. New template files exist beside existing ones and validate against the skill output schema.
4. partner_business contact mapping is byte-identical.
5. A sitemap containing the new cells renders schema without MAPPING_MISS (verify with the smallest existing mapper test or a direct render call, no new framework).
6. Changed tests pass.

## 3. Read-first list

- `.claude/skills/arch-discover-page-schema/mapping.json`
- `.claude/skills/arch-discover-page-schema/process.md`
- `.claude/skills/arch-discover-page-schema/templates/` (one info and one partner-business contact-adjacent template)
- `.claude/skills/arch-discover-page-schema/schema.schema.json`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the simplest existing about template in each site type for the plain-entity shape.

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `arch-discover-page-schema/mapping.json`
- `arch-discover-page-schema/templates/` (new files only: 3 contact, 4 thank-you)
- `arch-discover-page-schema/process.md` (only lines enumerating covered cells)

Prerequisites: none. No shared test resource. Consumed pin: page kinds `contact` and `thank_you` arrive from brief 1; this unit only names them in mapping cells.

## 5. Do-not, reasons and exceptions

- Do not touch the mapper script, sitemap, content, or renderer files. Reason: other briefs own them. Exception: none.
- Do not add LocalBusiness, NAP, or address entities to the new templates. Reason: locked design forbids invented business facts. Exception: none.
- Do not alter the partner_business contact cell or its template. Reason: locked scope. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: mapping plus new templates only, plain entities, partner_business untouched; mismatch back to B for anything else.

## 6. Ordered steps

1. Read one about template per site type; draft the plain ContactPage and WebPage shapes (criteria 1-3).
2. Add mapping cells and template files (criteria 1-3).
3. Diff partner_business contact cell for byte-identity (criterion 4).
4. Direct mapper render over the new cells (criterion 5).
5. process.md cell claims, only if enumerating.
6. Run section 7 command; fix failures inside owned paths.

Advisory size: about 9 files, under 30 turns.

## 7. Commands

Run `bun install` once first in this worktree, then:

```sh
export AKROGON_BASE=f79182091c11429755a51b822ce6e0030ec5f6c5; bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted command output. No e2e artifact from this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
