# Intake: renderer-home-bindings

## Scope

Destination: framework. Satellite renderer home bindings and card defaults: homepages of networks planned before #504 render <title>Home</title> and a hidden <h1>Home</h1> (#547); site-design home templates bake home-display copy in as literal text, so new display copy needs a full redesign (#548); the section-background photo card has no inner padding on packages that do not style it (#550). Renderer changes ship as one new renderer version.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#547
- GitHub: Tamdoma/tamdoma-framework#548
- GitHub: Tamdoma/tamdoma-framework#550
- Operator: door pane t3k (herdr-app session infra), 2026-11-04T11:59Z

## Source: Tamdoma/tamdoma-framework#547

# Networks planned before #504 still render every homepage as <title>Home | <Brand></title> with a hidden <h1>Home</h1>, because network-plan keeps recorded sitemap titles

Source: Tamdoma/tamdoma-framework#547
URL: https://github.com/Tamdoma/tamdoma-framework/issues/547

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

Network `sun-aesthetic-2026-q4` has 10 sites on renderer 1.13.5, with site-design packages. It reached `network-human-gate` on 2026-11-04 after network-review-verify passed with 0 repairs. The operator found that all 10 built homepages emit `<title>Home | <Brand></title>`. Each package home template also prints `{{page.title}}` inside a `visually-hidden` wrapper, so the only h1 on every homepage is `<h1>Home</h1>`. The visible hero headline is a `<p class="cover-headline">`.

`site-N/03-ia/sitemap.json` `pages[0].display_title` is "Home" on 10/10 sites. Page frontmatter `title: Home` and the brief `title: "Home"` carry it from there.

#504 fixed this for new plans: `network-plan.ts:945` sets the home `display_title` to `personaDoc.business_name`. This network was planned before that change, and the line keeps `snapTitles.get(page.slug)` first. `network-plan` is not an entry phase, and the update-cycle idea kinds (`new_article`, `dilutor_refresh`) cannot retitle a drawn page. So a network planned before #504 has no route to the fix.

Even on new plans, the result is `<title><Brand></title>` with h1 `<Brand>` on every site. The homepage title never carries the `home-display.json` headline that describes the site.

## Location

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:934-947`: recorded titles win over the #504 home rule.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` `collectSources`: `title: page.fm.title`.
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:370-372`: `<title>` is `source.title + " | " + businessName`, and `{{page.title}}` is the h1 (rule SITE_PACKAGE_H1).
- Blueprint `satellite-network-v2`, phase `network-human-gate`.

## Reproduction

1. Plan a network on a release before #504, then build it on the current release.
2. Grep any `site-N/07-build/dist/index.html` for `<title>` and `<h1`.

This happens every time, on all 10 sites.

## Expected behavior

The homepage `<title>` and h1 name what the site covers, and they differ across sites, including on networks planned before #504.

## Urgency

The homepage title and h1 are identical across the 10 sites, which is a network footprint and weak SEO. The operator is blocked from approving at the human gate. Workaround: a local patch to the renderer, which then blocks `framework:update`.

## Suspected cause

The agent's view: the #504 fix lives only in the plan-time draw. Recorded titles take precedence, and the renderer has no home-specific title source, so built networks keep "Home".

Files read: network-plan.ts:925-947, site-dist.ts collectSources, site-package-render.ts:355-390, design-facts.ts loadDisplaySidecar, site-1 sitemap.json, pages/home.md, briefs/home.json and the site-design `templates/home.html`.

Not inspected: whether any audit or review rule checks the homepage title.

Related reports:
- #504: closed, fixed the home title for new plans only.
- #542: open, the shared home skeleton. A different failure.

Search: `home display_title`, `homepage title Home` and `snapshot display_title`, all states, limit 6.

## Source: Tamdoma/tamdoma-framework#548

# Satellite site-design home templates bake the home-display headline and lines in as literal text, so new display copy needs a full operator redesign once the one design repair is spent

Source: Tamdoma/tamdoma-framework#548
URL: https://github.com/Tamdoma/tamdoma-framework/issues/548

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

Network `sun-aesthetic-2026-q4` has 10 sites on renderer 1.13.5. `site-1/05-design-system/site-design/templates/home.html` contains the hero copy from `04-content/home-display.json` as literal markup, for example `<p class="cover-headline text-role-heading">Do the prep work before you book a med spa treatment</p>`. The only bindings across all 10 home templates are `{{page.title}}` and `{{{body}}}`, with 10 uses of each.

At network-human-gate, the operator asked for new homepage copy on all 10 sites, because the hero lines read alike across the network (see #542). Rewriting `home-display.json` does not change the rendered hero. Only a design-lane rewrite of `home.html` does.

`design-prep.ts` routes a package change through a design repair, which is capped by `DESIGN_REPAIR_ALLOWANCE`. Eight of the 10 manifests already show `repairs_used: 1`. The only remaining route is an operator-named redesign through `00-network/homepage-design-request.json`, which starts a new design cycle per site just to change the text.

Nothing checks that the literal hero text still matches `home-display.json`, so the two can drift silently.

## Location

- `seo/satellite-network/<id>/site-N/05-design-system/site-design/templates/home.html`: the design output.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts:520-600`: the repair, allowance and operator-redesign routing.
- `.claude/skills/_shared/libraries/site-design.ts:60-64`: the binding sets for templates are `page.title`, `site.name`, `body` and `logo`. There is no `display.*`.
- `.claude/skills/dev-render-satellite/scripts/homepage-design-render.ts:52,101`: the legacy path required `{{display.headline}}` in the h1.

## Reproduction

1. Edit `site-N/04-content/home-display.json` on a built package site.
2. Rebuild. The hero text is unchanged.
3. Run `design-prep.ts` on a site with `repairs_used: 1`. A design-review request lands the site in `blocked`.

## Expected behavior

The home display copy reaches the rendered hero from `home-display.json`, so a copy change needs no design cycle. A mismatch between the two is caught.

## Urgency

Copy-only fixes at the human gate cost a full redesign round per site, followed by a re-review. No workaround exists inside the workflow other than the operator redesign.

## Suspected cause

The agent's view: the site-design package contract (1.12.0+) dropped the legacy `display.*` bindings, so designers copy the display text into the template.

Files read:
- site-design.ts:55-70 and 160-175
- design-prep.ts:500-600
- homepage-design-render.ts:45-110
- design-facts.ts:79-110
- site-1 `templates/home.html` and `home-display.json`

Not inspected: the design worker instructions for whether they ask for literal copy.

Related reports: #542 (open), the shared home skeleton. Its fix will hit this limit. Search: `display.headline`, `home.html literal` and `home-display package template`, all states, limit 6.

## Source: Tamdoma/tamdoma-framework#550

# Section-background photo card renders with no inner padding on sites whose package does not style section[data-section] > .bg-surface-card (5 of 10 sites)

Source: Tamdoma/tamdoma-framework#550
URL: https://github.com/Tamdoma/tamdoma-framework/issues/550

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

On network ayang-pbn-2026-q4 (renderer 1.14.0), section-background photos render with the text card pressed against its own edges. On site-8 `/consultation-process`, the section "Your question list stays with you" shows its heading and paragraphs touching the card's border, with no inner padding.

The renderer wraps the section as `<section data-section="…" style="background-image:…"><div class="bg-surface-card">…</div></section>`. The section gets the renderer default padding. The `.bg-surface-card` inside it has a background color but no padding.

Five of ten site packages have no `section[data-section] > .bg-surface-card` rule: site-2, site-6, site-7, site-8 and site-10. Pages that hit it:
- site-2 `/about`
- site-2 `/nonsurgical-facial-rejuvenation-options/thread-lift-pros-and-cons`
- site-6 `/nasal-airway-surgery-and-breathing/deviated-septum-symptoms-and-repair`
- site-7 `/otoplasty`
- site-8 `/about`
- site-8 `/consultation-process`
- site-10 `/facelift/what-is-involved-in-recovery`

The other five packages pad the card themselves. check-site-design, the audit and network-rendered-review all passed.

## Location

- `.claude/skills/dev-render-satellite/templates/styles.ts:126`: `:where(section[data-section][style]) { background-size: cover; background-position: center; padding: clamp(1.5rem, 4vw, 3rem); }`. There is no default for the inner card.
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md:115` documents only the wrapper default and does not ask packages to style the card.

Blueprint `satellite-network-v2`, network-photo-gate and network-build. Framework release 8e87f3ad9b7ebaea7f81d44e797eda0889e08967.

## Reproduction

1. Place a `section-background` photo on a page of a site whose package has no `section[data-section] > .bg-surface-card` rule.
2. Build, then open the page.

Seen on 5 of 10 sites, 7 pages.

## Expected behavior

The text card inside a section-background photo has inner padding by default, as the wrapper does. A package can still replace it.

## Urgency

The defect is visible on every affected page, and the operator caught it before deploy. Workaround used, and it worked: append these rules to `05-design-system/site-design/site.css` on sites 2, 6, 7, 8 and 10, then rebuild:

```css
section[data-section] > .bg-surface-card { padding: clamp(1.25rem, 4vw, 2.25rem); }
section[data-section] > .bg-surface-card > :first-child { margin-top: 0; }
section[data-section] > .bg-surface-card > :last-child { margin-bottom: 0; }
```

## Suspected cause

The renderer injects the card wrapper but ships a zero-specificity default only for the outer section, at `styles.ts:126`. The inner `.bg-surface-card` padding is left to each package. The site-design contract (`site-design.md:115`) names only the wrapper hook, so design workers who do not happen to style the card produce a box with no padding.

Contributing condition: neither check-site-design nor the rendered review measures inner spacing on the photo card.

Whose view: both. The operator reported site-8. The agent found the same gap on four more sites.

Files read: `styles.ts` (around line 126), `site-design.md:115`, all ten `site.css` files, the built HTML of the 16 pages with section-background photos.

Not inspected: the rendered-review rule set, for whether it is meant to catch spacing defects.

Related reports:
- Tamdoma/tamdoma-framework#379 (closed): hero-background photos tiled with a seam. That is a different section-photo defect.
- None found for card padding. Searched repo Tamdoma/tamdoma-framework, state all, limit 8, with the queries "bg-surface-card padding", "section-background padding" and "data-section padding", plus the filing account's reports since 2026-11-02.

## Source: operator door pane t3k 2026-11-04T11:59Z

I just pulled the latest issues. We're gonna do autopilot mode with auto signposts. Use slot b (codex) and slot c (claude code fable 5.1 high reasoning) consultants. This is the new herdr-app that I'm going to be updating. Please look at the herdr-app issue, and also Read ~/.config/herdr-app/AGENTS.md. We'll be moving to this architecture soon, but not right now.

Operator answers in the same pane, 2026-11-04: pane mode "Chart door (Recommended)"; handed work "All 19 seeds" (framework issues/seeds #506-#550).

## Agent findings

none yet
