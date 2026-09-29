# Intake: emdash-cms

## Scope
Optional EmDash CMS extension for every website and landing-page blueprint that builds a real site (local-business, national-brand, ecommerce for its non-commerce content, advertising-landing-page). Astro stays the frontend. Every piece of content, including the homepage, is editable in the EmDash dashboard. New skill `dev-build-emdash`, EmDash routes in `dev-build-astro`, a runtime deploy profile, and admin branding. Prerequisite chart: `extension-routing`. Satellite networks and ecommerce selling are out.

## Provenance
- Operator: 2026-09-29, `/chart-issues` note and later messages in the same session
- Operator file: `emdash-integration.md` at the repo root (untracked working note)
- Operator files added 2026-09-29: `emdash-extension-pitfalls.md` and `emdash-big-picture-pitfalls.md` in this chart folder, field reports from another operator's integrations done without the extension. Operator, verbatim: "These are just the potential pitfalls that we don't want to take in. But keep in mind they didn't have the extension built out, so they were doin it on their own." Kept in place unchanged; findings filed per fork from `slots/field-pitfalls-B.md` (A,B).

## Source: operator 2026-09-29
/chart-issues

- Use slot B (codex) and slot C (claude with claude-fable-5-1 with high effort)

## Intent
- We need an extension for all website workspace, website build-outs. This will be a CMS extension.
- We are going with EmDash, The open source CMS built by Cloudflare, which is now one point oh and production ready.
- It's a spiritual successor to WordPress, and we don't want to go to WordPress because we don't want to have stacks that are not very compatible to each other. We are already deploying all Astro websites to Cloudflare, which means that EmDash will fit perfectly in.
- The intent of this chart is to produce a seamless integration in the form of a framework extension. You can look it up. Basically, the blueprint will ask during whatever phase as decided in the mechanism for extensions on whether the client's website will contain the CMS, EmDash or not.

## My thoughts (everything needs to be charted, not just this, but all details)

- This needs to be an epic.
- Read the docs. Also use Context7 connector to get everything you need.
- New skill dev-build-emdash, fits the framework way.
- Complete integration - it needs to be an added extension phase according to the extension mechanism.
- New subroutines for both dev-build-astro and dev-build-emdash. New subcommads get those emdash subroutines loaded IF emdash was approved as an extension.
- This extension is available in ALL website workspace blueprints that are building actual websites.
- Astro is always the frontend. This is an extension phase.
- It doesn’t contain the ecommerce aspect in the first iteration, so products and selling is usually done with Shopify or something else.
- This is going to be a full integration, which means that if we choose to go with the CMS, all of the content, not just the blog posts, all of the different content types, including the homepage etc., have to be editable from the EmDash dashboard.
- If the dashboard is customizable, for example logo of the agency that we are building this for, this also has to be counted in. Look into the documentation.
- I need you to help me out with everything including this. Create detailed charts on all possible pitfalls and try to avoid them in your reasoning.

## Docs

https://emdashcms.com/blog/emdash-1-0
https://docs.emdashcms.com/getting-started/
## Operator corrections (verbatim)
- 2026-09-29: "satellite websites won't have emdash, so you can cross that immediately."

Operator correction, verbatim (2026-09-29):
"When transfering the content over, we need to make it as deterministically as possible, so the spend doesn't go out of control. There are also things inside of prose (like SEO conversion blueprint prose) that shouldn't go in. Make sure to count all of that in. Also, as far as the custom pages go (most of them), they need to have component-like custom fields that match. Something like mapping Astro components and props to the EmDash fields. If it makes sense."

Operator lock, verbatim (2026-09-29):
"ok that's fine. We just need to make sure that all content changes are always in the src/data then. Even when we write something new with writer skills. We don't need to sync the old markdown files, but the source of truth is always the src/data."

Operator constraint, verbatim (2026-09-29):
"just need to make sure this is not complex and doesn't start increasing complexity, costs or speed. Need an elegant solution for this."

Operator message, verbatim (2026-09-29):
"1a - we need the optimum for users right away. Make sure we're using the EmDash way of doing this. | 2a | 3a - this needs to be fast and performant | 4a | 5a | Additional thoughts: I just remembered we also need to do this for the landing pages workspace as well because the clients oftentimes want to change or add their stuff inside. But this should also only be an extension, not a rule. One more thing. Does EmDash support some kind of a repeater field? Meaning that we can create the component that is based on astro and the component can actually repeat itself in the content so the client can add it. For eample, a section that contains some content inside, like an image or text, if we have it built out as an astro component, is it possible inside of m dash to also add it again as a new section on the page on the side of the user?"

## Agent findings
- EmDash research, sources S1-S17: `slots/A-research-notes.md`.
- Blind territory maps: `slots/map-A.md`, `slots/map-B.md`, `slots/map-C.md`. Merged: `slots/map-merged.md`.
- EmDash 1.0.1 (2026-09-28) is the pin. 1.0.0 is a deprecated mispublish (C).
- Build today is static (`kit/pattern-astro-config-template.mjs:83-84`), deploy is assets-only (`deploy-core.ts:1754` proves `main_absent`), and wrangler is pinned to 4.54.0 while EmDash needs >=4.99 (A,B,C).
- `dev-build-astro/SKILL.md` is 493 of 500 lines, so EmDash routes must live in subroutines.
