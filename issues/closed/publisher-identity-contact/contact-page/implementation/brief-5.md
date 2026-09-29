# Brief 5: content pipeline (briefs, assembly, verification)

## 1. Goal

Carry contact_pair from sitemap into contact briefs (initial and update) and admit thank_you through assembly and verification. Plan D7, D9.

## 2. Numbered acceptance criteria

1. `prepare-briefs.ts` reads optional `contact_pair` from sitemap contact entries and writes it onto contact briefs only, in initial and update briefs.
2. Non-contact briefs never carry contact_pair.
3. `assemble-page.ts` assembles thank_you pages through the existing flow with the thank-you subroutine dispatch.
4. `verify-network.ts` verifies thank_you pages through the existing flow with no new halt kind.
5. Changed tests pass.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (briefJson near line 690, editorial_identity join as the pattern)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` (contact_pair from brief 3)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the editorial_identity join from persona into every brief for the contact_pair join from sitemap.

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `write-satellite-content/scripts/prepare-briefs.ts`
- `write-satellite-content/scripts/assemble-page.ts`
- `write-satellite-content/scripts/verify-network.ts`

Prerequisites: brief 3 landed (brief schema contact_pair, thank-you subroutine). No shared test resource. Consumed pins verbatim: sitemap contact entry carries optional `contact_pair: {field_profile, layout}` (brief 1); brief schema field is optional (brief 3); subroutine id is `targeted/page-kind-thank_you` (renamed by brief 8 for the underscore convention).

## 5. Do-not, reasons and exceptions

- Do not touch schemas, subroutine docs, weaver, planner, or renderer files. Reason: other briefs own them. Exception: none.
- Do not add a new halt kind or repair kind. Reason: out of scope. Exception: a revised brief from B.
- Do not write contact_pair onto update briefs for non-contact pages. Reason: criterion 2. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: pipeline joins only, no new halts, pair on contact briefs only; mismatch back to B for anything else.

## 6. Ordered steps

1. SitemapPage interface plus contact_pair join into briefJson for contact pages, initial and update paths (criteria 1, 2).
2. assemble-page thank_you admission (criterion 3).
3. verify-network thank_you admission (criterion 4).
4. Run section 7 command; fix failures inside owned paths.

Advisory size: about 3 files, under 16 turns.

## 7. Commands

Run `bun install` once first in this worktree, then:

```sh
export AKROGON_BASE=f79182091c11429755a51b822ce6e0030ec5f6c5; bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted command output. No e2e artifact from this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
