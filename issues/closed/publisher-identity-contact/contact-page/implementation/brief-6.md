# Brief 6: renderer (form, noindex, footer, freeze)

## 1. Goal

Render the contact form from planned data, exclude noindex pages from sitemap.xml and nav with a robots meta, link contact in every footer, and freeze a new renderer version. Plan D4, D5, D6, D7, D12.

## 2. Numbered acceptance criteria

1. `PageContext` gains `contactUrlPath`; `PageSource` gains `noindex: boolean` and `contactForm: ContactPair | null`.
2. Contact pages render `<form method="get" action="<thank-you route>">` with fields from the profile, arrangement from the layout, zero `name` attributes, `required` plus typed inputs, no script tag, no third-party URL.
3. Contact page without a pair halts naming the page.
4. Thank-you pages render with `<meta name="robots" content="noindex">` and are absent from `sitemap.xml` and nav.
5. Footer emits a contact link in both variants (grid, default) on every rendered page including thank-you and 404.
6. `site-dist.ts` resolves contact URL and thank-you route from the sitemap, joins the pair from the brief, filters noindex explicitly.
7. `RENDERER_VERSION` bumps 1.1.0 to 1.2.0 and `freeze-renderer.ts` runs last, after all renderer edits.
8. Changed tests pass.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (footerModule near line 168, form module is new beside it)
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (collectSources near line 260, sitemap.xml near line 448)
- `.claude/skills/dev-render-satellite/templates/context.ts`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (RENDERER_VERSION)
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: footerModule's variant branch plus escAttr escaping for the new form module.

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `dev-render-satellite/templates/context.ts`
- `dev-render-satellite/scripts/render-page.ts`
- `dev-render-satellite/scripts/site-dist.ts`
- `dev-render-satellite/scripts/render-sites.ts` (version const only)
- `dev-render-satellite/renderers/1.2.0/` (freeze output only)

Prerequisites: none (consumes plan-pinned shapes; briefs 1 and 3 land in wave 1). No shared test resource. Consumed pins verbatim: `CONTACT_FIELD_PROFILES`, `CONTACT_LAYOUTS`, `ContactPair` from satellite-vocabulary (brief 1); brief `contact_pair` on contact briefs (brief 5); sitemap thank-you entry nested under contact URL with noindex (brief 1). Thank-you route resolves as the sitemap entry with page_kind thank_you whose parent_url_path is the contact url_path; missing route halts naming the site.

## 5. Do-not, reasons and exceptions

- Do not touch vocabulary, planner, content, or schema mapping files. Reason: other briefs own them. Exception: none.
- Do not let the writer emit form HTML; the form is renderer-owned. Reason: locked design. Exception: none.
- Do not emit a `name` attribute, script tag, or third-party URL in the form. Reason: QU-O1 sends nothing anywhere. Exception: none.
- Do not freeze before all renderer edits are done and green. Reason: freeze output must match source. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: renderer files only, writer writes no form HTML, form sends nothing, freeze last; mismatch back to B for anything else.

## 6. Ordered steps

1. Context and PageSource fields (criterion 1).
2. Form module plus contact rendering branch with missing-pair halt (criteria 2, 3).
3. Noindex meta plus sitemap.xml and nav filters (criterion 4).
4. Footer contact link in both variants (criterion 5).
5. site-dist joins: contact URL, thank-you route, pair (criterion 6).
6. Version bump, full renderer test run, freeze last (criteria 7, 8).
7. Run section 7 command; fix failures inside owned paths.

Advisory size: about 5 files, under 24 turns.

## 7. Commands

Run `bun install` once first in this worktree, then:

```sh
export AKROGON_BASE=f79182091c11429755a51b822ce6e0030ec5f6c5; bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-8 hold with pasted command output. No e2e artifact from this unit (brief 7 owns it).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
