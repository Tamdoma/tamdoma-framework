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