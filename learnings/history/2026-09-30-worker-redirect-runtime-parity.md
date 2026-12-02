# Worker redirect runtime parity

## Case

The emdash-kit Worker passed a relative redirect destination directly to `Response.redirect`. Its unit tests covered only the pure table matcher, and its e2e suite started Astro dev rather than exercising the custom Worker entry.

## Evidence

At framework leaf head `9d4b48231d82a3a57ed7f72c0baa8615187dc856`, the fixture table maps `/old.html` to `/`. Bun 1.4.2 accepts `Response.redirect('/?a=1', 301)`. The workerd runtime installed with Wrangler 4.143.1, using compatibility date `2026-09-01`, instead returns HTTP 500 with `TypeError: Unable to parse URL: /?a=1`.

Slot B bundled the unchanged fixture Worker entry and matcher, substituting only the external EmDash adapter dependency. Miniflare returned 500 for `/old.html?utm=x`, while `/missing` reached the adapter dependency and returned 200. The leaf's 91 unit tests still passed.

## Learning

Verify custom Worker request handlers in the pinned workerd runtime. A host-runtime unit test or Astro dev test does not establish the behavior of the custom Worker entry. Resolve same-site redirect destinations against the request URL before passing them to `Response.redirect`, and test the resulting status and Location header through that entry.

Applied 2026-12-01 by .claude/skills/dev-build-astro/kit/emdash/worker-redirects.ts:37 (commit 9c29d626eb): the redirect destination resolves against the request URL; worker-response.test.ts:322 runs the bundled Worker in workerd under test:emdash-kit at merge verify
