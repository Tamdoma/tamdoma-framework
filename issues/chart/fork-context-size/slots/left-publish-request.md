# Short round: who publishes the analytics install (fork-context-size)

Your final-shape findings (left-final-B.md, left-final-C.md) are accepted as shape fixes. One question remains, Q29: how the installed analytics code reaches the preview site.

- 29a Two phases after `analytics-apply-execute`: install (dev-build-astro, route `analytics`, local build, consent and ID checks) then publish (dev-cf-workers-deploy, a new route for an exact-file commit, push and build wait, without Lens).
- 29b Move account creation earlier. Run `analytics-apply-preflight` and `analytics-apply-execute` before `deployment-prep`, with the GA4 stream `defaultUri` set to the planned production domain instead of the `workers.dev` URL (`resolve-target.md:39,172` is the only use of `website_url` A found). Install right after execute, so bring-up's first push publishes it. No new publish phase.

Write slots/left-publish-<your slot letter>.md: which option, with evidence. For 29b check: whether the production domain is known before bring-up in each blueprint, why preflight requires "User confirmed website is live at production URL" (`local-business-website.md:1433`) and whether anything else in preflight or execute needs the live site, and what the move does to emdash-cms attach points and the advertising offer-import verify. Short answer, problems and evidence only.
