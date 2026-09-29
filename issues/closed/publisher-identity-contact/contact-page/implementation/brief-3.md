# Brief 3: content kinds, brief schema, writing docs

## 1. Goal

Admit `thank_you` through the content vocabulary and schemas, carry `contact_pair` in the brief schema, and rewrite the contact writing doc plus a new thank-you doc. Plan D7, D9, D10.

## 2. Numbered acceptance criteria

1. `CANONICAL_PAGE_KINDS` includes thank_you; `page-frontmatter.schema.json` kind enum includes thank_you.
2. `page-brief.schema.json` gains optional `contact_pair: {field_profile, layout}` (both strings, minLength 1); `_schema_version` stays 1.0.0.
3. `page-kind-contact.md` requires nap-block, hours, map-placeholder only when entity_intake holds real business facts; otherwise anatomy is a short invitation plus a response note with no reply-time promise, no email, no phone, no address; copy follows the brief editorial_identity.
4. New `page-kind-thank-you.md` writes per-site copy from the brief, no NAP, never hosts a body link, follows the editorial_identity.
5. `write-satellite-content/SKILL.md` dispatch table gains the thank-you row; any kind list gains thank_you.
6. No second stale kind enumeration survives in the skill (grep weaver, frontmatter, dispatch, anatomy fixtures together).
7. Changed tests pass.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
- `.claude/skills/write-satellite-content/data/page-frontmatter.schema.json`
- `.claude/skills/write-satellite-content/data/page-brief.schema.json`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md`
- `.claude/skills/write-satellite-content/SKILL.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the page-kind-about subroutine (identity-grounded sections, disclaimer rule) for the contact rewrite and thank-you doc.

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `write-satellite-content/scripts/content-weaver-contract.ts` (kind list only)
- `write-satellite-content/data/page-frontmatter.schema.json`
- `write-satellite-content/data/page-brief.schema.json`
- `write-satellite-content/subroutines/targeted/page-kind-contact.md`
- `write-satellite-content/subroutines/targeted/page-kind-thank-you.md` (new)
- `write-satellite-content/SKILL.md` (dispatch row, kind lists)
- `write-satellite-content/test/fixtures/page-kind-anatomies.example.json` (only if it enumerates contact anatomy)

Prerequisites: none. No shared test resource. Pinned shape (brief 5 consumes verbatim): brief `contact_pair` is `{field_profile: string, layout: string}`, present on contact briefs only.

## 5. Do-not, reasons and exceptions

- Do not touch prepare-briefs, assemble-page, verify-network; brief 5 owns them. Reason: parallel waves collide. Exception: none.
- Do not touch weaver logic beyond the kind list. Reason: out of scope. Exception: none.
- Do not bump brief `_schema_version`; additive optional field stays 1.0.0. Reason: version bumps cascade to snapshots. Exception: a revised brief from B.
- Do not invent personal, credential, headcount, or treatment facts in the rewritten docs. Reason: QQ-O1 forbids invented person facts. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: kinds plus schemas plus docs only, no pipeline logic, no version bump, no invented facts; mismatch back to B for anything else.

## 6. Ordered steps

1. Weaver kind list and frontmatter enum (criterion 1).
2. Brief schema contact_pair (criterion 2).
3. Contact doc rewrite (criterion 3); mirror the about doc's identity grounding.
4. Thank-you doc plus SKILL.md dispatch row (criteria 4, 5).
5. Joint grep for kind enumerations across the skill; fix stragglers in owned paths (criterion 6).
6. Run section 7 command; fix failures inside owned paths.

Advisory size: about 7 files, under 28 turns.

## 7. Commands

Run `bun install` once first in this worktree, then:

```sh
export AKROGON_BASE=f79182091c11429755a51b822ce6e0030ec5f6c5; bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted command output. No e2e artifact from this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## Repair 1 (2026-09-29)

Review findings A/F1 and B/F2: the contact doc cited nonexistent
`page_kind_anatomy.contact.conditional_sections` and (B/F1) claimed form
delivery contradicting QU-O1. Repaired in brief-r1: optional_sections naming
with entity_intake gating prose, no delivery claim. Plan D10 unchanged.
