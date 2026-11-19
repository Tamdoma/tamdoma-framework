# Subroutine: output/site-tree-diagram

## Purpose

Build the complete ASCII site tree for the IA deliverable. Supports all scopes.

## When to Use

Last on every full route, after `structure/url-design`.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `pages` | array | Yes | All pages with URLs, types and keywords |
| `scope` | string | Yes | From the route: `default` local, `national-brand` national, `ecommerce` e-commerce |

## Process

1. Write one row per page in the Site Tree Format of `kit/contracts.md`, with the emoji its Unified Emoji Legend gives the row's TYPE.
2. Nest each row under its tree parent per the Tree Structure Rules there. Breadcrumb and link parents come from this tree.
3. Put the tree in a fenced block under `## Page Hierarchy`.
4. Write one `page-plan.yaml` entry per tree row, in the same order, per Page Plan in `kit/contracts.md`. Never write `name`, `type`, `page_type`, `keyword`, `tree_parent` or `borrows`: the Page Identity Stamp (`scripts/stamp-page-plan.ts`) writes them.

## Output

Returns the complete ASCII tree and the matching page plan entries.

## Validation

- [ ] Tree diagram included under `## Page Hierarchy`
- [ ] Correct emoji per TYPE
- [ ] Home page uses 🏠 with HOME type
- [ ] All five columns present: Name | URL | TYPE | pageType | Keyword
- [ ] Every tree row has one page plan entry, and every entry one row
