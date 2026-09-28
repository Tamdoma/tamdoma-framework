# Brief 7: remaining page-inventory prose and prompt hash rollover

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-apply`. Run from the worktree root. Follows brief 6, which reported three surviving `page inventory` prose lines (space form, missed by earlier hyphen-form greps).

## 1. Goal

Remove the last stale page-inventory prose in the skill and roll the canned-output key for the edited prompt template.

## 2. Numbered acceptance criteria

- H1 `subroutines/phases/per-site.md:15` and `subroutines/mapping/suggest-new-article.md:3` say site pages (sitemap plus manifest), not page inventory.
- H2 `kit/prompt-templates/new-article.md:3` says site pages and requires `page_kind` (`blog_post` or `article`) in returned ideas; the `# version:` header line is untouched.
- H3 `scripts/verify-prompts.ts` passes; if it pins template bytes beyond the version header, stop and return a mismatch with the pinning evidence instead of forcing it.
- H4 Fixture regenerated (new canned hash key), full `test/run-fixture.ts` green, `validate-schemas.ts` and `verify-shape.ts` pass, section 7 command passes.

## 3. Read-first list

- The three files plus `scripts/verify-prompts.ts` (full read before editing the template).
- `scripts/regenerate-fixture.ts` (canned filename is the sha256 of template bytes; regenerate recreates keys).
- `scripts/run-drip-cadence.ts` (`promptMetadata`, `llmIdeate` canned fallback).
- Pattern to copy: brief 6's replacement wording for the page source.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `subroutines/phases/per-site.md`: `page inventory` becomes `site pages`.
- `subroutines/mapping/suggest-new-article.md`: `page inventory` becomes `site pages`; note each `new_article` carries `page_kind`.
- `kit/prompt-templates/new-article.md`: `Use persona, page inventory, topic tags` becomes `Use persona, site pages, topic tags`; `with concise titles, topic tags, and rationale` becomes `with concise titles, topic tags, page_kind (blog_post or article), and rationale`.
- Regenerated fixture tree (new canned-output filename; old hash file goes away with it).
- No interface changes.

## 5. Do-not, reasons and exceptions

- Do not touch the `# version:` header or any other template; reason: version bump is out of scope and other templates are clean; exception: none.
- Do not touch engine, tests, schemas, or other docs; reason: other briefs own them; exception: none.
- Do not hand-edit generated fixture files; reason: regenerate owns them; exception: none.
- Do not change scope on conflict; return a mismatch with evidence instead; exception: a revised brief from B.
- Reasons restated: three prose lines plus regeneration only, versions stay put, and mismatches come back to B.

## 6. Ordered steps

1. Read `verify-prompts.ts` fully; if body edits are safe, apply the three prose edits (H1-H2), else mismatch and stop.
2. Regenerate the fixture; confirm exactly one canned file replaced (H4 partial).
3. Run `verify-prompts.ts` (H3), full `test/run-fixture.ts`, `validate-schemas.ts`, `verify-shape.ts` (H4).
4. Section 7. Advisory size: about 3 files, under 12 turns; beyond that return a mismatch, not a cutoff.

## 7. Commands

`export AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when H1-H4 hold with pasted command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
