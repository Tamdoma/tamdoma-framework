# Design: header-mark

## Binding decisions, verbatim

### Logo and favicon ([fork](../../../chart/satellite-visual-design/forks/logo-favicon.md))

A's pick (autopilot, 2026-10-21): `1a`, asset form `/favicon.png` itself (B,C).

- Header identity is the recorded favicon mark plus the business name once as HTML text in the profile heading font. Favicon assignment, recipe, bytes, catalog and records stay unchanged.
- `/favicon.png` is written in every page-emitting mode, prepare and preview included, from the existing assignment. The header reads the assignment and never reassigns. No second allocator and no fallback to the old logo.
- Header only. The leaf inventories `logo.svg` consumers (prepare preview, schema, og-card) and keeps those still consumed.
- Final-size visual inspection of the mark in the header, and the mark checked against the header surface in each theme mode the profile declares.
- Old pinned sites keep template logos (simplify Q16). The upgrade note names the header change.
- Rejected 1b: keeps two identity selections and the logo artwork work.
- Standing dissent: none.

Exclusions: profile fonts belong to `design-profiles`; this leaf puts the name in the existing heading text role, which `design-profiles` maps to the profile heading font. Brand wrap and toggle belong to `phone-chrome-fit`. The review rules do not change here.

### Off route (chart)

- Restyling sites on older pinned renderers: simplify Q16 keeps recorded versions; the held sbb-scarsdale network gets the change only through an operator renderer upgrade.
- Calibrating or blocking on near-similarity: simplify Q11 needs operator-labelled pairs first.
- Wiring design-create-mockup or design-create-components into the blueprint.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: criterion 1 is proven on renderer fixtures by reading the rendered header and comparing the served `/favicon.png` bytes with the site's favicon file in each render mode. Criterion 2 compares assignment records and PNG bytes before and after renders. Criterion 4 is visual and is shown in the report, checked in code review. No model call, no grant.

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` `headerModule`: the mark from `ctx.assets` favicon path plus the name as text in `text-role-heading`; the logo image removed.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts`: the assets record gives the favicon path in prepare (relative, beside the preview pages) as well as final (`/favicon.png`) (C).
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (the prepare caller) and its use of the existing `favicon-assign.ts` plan and commit functions, so a fresh site's first assignment and PNG exist before preview pages are read; `render-sites.ts` final render reuses that record; the `render-bundle-entry.ts` prepare contract stays unchanged (B,C).
- `templates/styles.ts`: mark size and alignment.
- Renderer freeze and upgrade note; parallel renderer leaves refreeze at rebase (commit f4c0e6ac5).

Changed state and its consumers:

- `favicon: null` in prepare and preview becomes a path: consumers are every reader of the assets record in prepare and preview. Open for the plan: list them, including the prepare preview and gate STATUS pages.
- `logo.svg`: consumers include the prepare preview, schema and og-card. Open for the plan: the inventory and which consumers keep the file.
- Favicon assignment (`favicon-assign.ts`, satellite-favicon-pin records): existing records are never changed; only a fresh site's first record is created, earlier than today, by the existing allocator (B,C).

Exclusions: no favicon catalog, recipe or record change; no review change.
