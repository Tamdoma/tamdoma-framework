# Brief 1: anatomy foundation (contact + thank-you kinds)

## 1. Goal

Admit `contact` on the three editorial site types and `thank_you` everywhere in the sitemap layer. Plan D1, D3, D4.

## 2. Numbered acceptance criteria

1. `page-mix-tables.json` holds contact (min 1, max 1, route default) for info_or_blog, review_or_comparison, local_qa; partner_business unchanged.
2. `parent-child-rules.json` holds `contact: /` for those three types.
3. `siteTypePageKinds` in generate-sitemap admits contact for the three types and thank_you for all four types.
4. `sitemap.schema.json` gains optional `noindex` boolean and `thank_you` in the page_kind enum; `_schema_version` stays 0.1.0.
5. `satellite-vocabulary.ts` gains `thank_you` in PAGE_KINDS plus the contact-variant exports in section 4.
6. `generateSitemap` emits one thank-you entry per site: slug `thank-you`, nested under the contact URL, `noindex: true`, parented to the contact page.
7. `GenerateInput` gains optional `contact_slug` and `contact_pair`; when contact count > 0 and provided, the contact entry uses that slug and stamps that pair; when absent, contact draws from the pool and pair defaults to the first profile and first layout.
8. Changed tests pass.

## 3. Read-first list

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
- `.claude/skills/arch-differentiate-satellite-anatomy/data/page-mix-tables.json`
- `.claude/skills/arch-differentiate-satellite-anatomy/data/parent-child-rules.json`
- `.claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json`
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing partner_business contact entries in the mix, rules, and kind set.

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `arch-differentiate-satellite-anatomy/data/page-mix-tables.json`
- `arch-differentiate-satellite-anatomy/data/parent-child-rules.json`
- `arch-differentiate-satellite-anatomy/data/sitemap.schema.json`
- `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
- `workspaces/seo/satellite-network/lib/satellite-vocabulary.ts`
- `arch-differentiate-satellite-anatomy/SKILL.md` (only lines enumerating kinds or page mix)

Prerequisites: none. No shared test resource. Downstream pinned interfaces (briefs 2, 5, 6 consume these verbatim):

```ts
export interface ContactFieldDef { id: string; label: string; type: "text" | "email" | "tel" | "textarea"; required: boolean }
export interface ContactFieldProfile { id: string; fields: ContactFieldDef[] }
export const CONTACT_FIELD_PROFILES: readonly ContactFieldProfile[]; // >= 3, every profile has a textarea field
export const CONTACT_LAYOUTS: readonly string[]; // >= 2 layout ids
export interface ContactPair { field_profile: string; layout: string }
export function contactPairs(): ContactPair[]; // ordered profiles-major cross product
```

- Sitemap page entry gains optional `noindex?: boolean` and optional `contact_pair?: ContactPair`.
- `GenerateInput` gains `contact_slug?: string` and `contact_pair?: ContactPair`.
- Thank-you entry: `{slug: "thank-you", page_kind: "thank_you", parent_url_path: <contact url>, url_path: <contact url>/thank-you, noindex: true}` with depth = contact depth + 1.

## 5. Do-not, reasons and exceptions

- Do not touch network-plan, build-pools, content, schema mapping, or renderer files; briefs 2, 4, 5, 6 own them. Reason: parallel waves collide on shared files. Exception: none.
- Do not bump sitemap `_schema_version`; additive optional fields stay 0.1.0. Reason: version bumps cascade to every consumer snapshot. Exception: a revised brief from B.
- Do not change partner_business contact handling. Reason: locked scope keeps it. Exception: none.
- Do not invent a second pair source; the vocabulary list is the single source. Reason: planner and renderer must agree. Exception: a revised brief from B.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: stay in owned paths, no version bump, no partner_business change, one pair source; mismatch back to B for anything else.

## 6. Ordered steps

1. Vocabulary: add thank_you, profiles, layouts, ContactPair, contactPairs (criteria 5).
2. Mix, rules, schema JSON edits (criteria 1, 2, 4).
3. generate-sitemap kind sets, GenerateInput options, contact slug/pair use, thank-you emission (criteria 3, 6, 7).
4. SKILL.md kind claims, only if enumerating (criterion 3 support).
5. Run section 7 command; fix failures inside owned paths.

Advisory size: about 6 files, under 24 turns.

## 7. Commands

Run `bun install` once first in this worktree, then:

```sh
export AKROGON_BASE=f79182091c11429755a51b822ce6e0030ec5f6c5; bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-8 hold with pasted command output. No e2e artifact from this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
