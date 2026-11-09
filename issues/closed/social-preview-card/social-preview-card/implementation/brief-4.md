# Sub-brief 4 (check.fix, F4): social tags in the deferred-gates-enable fixture build

Worktree (already created, detached at `68cfdab366`): `/home/ivan/.akrogon/worktrees/framework/social-preview-card-u4`

## Task

Review F4: `.claude/hooks/tests/deferred-gates-enable.test.ts` copies `.claude/hooks/tests/fixtures/deferred-gates-enable/project` and runs the live `sitemap-shape` gate (`scripts/verify-sitemap.js`) against its published build `build/`. The leaf added a social-image contract to that gate: every HTML page except 404 needs exactly one `og:image` and one identical `twitter:image`, absolute, same-site, resolving to a JPEG/PNG ≥1200×630 ≤8MB under the build root. The fixture's `build/` pages have no social tags and no image — 7 tests now fail on `SOCIAL_TAG_MISSING`.

Patch the fixture's `build/` tree to satisfy the contract:

1. `build/` site is `https://example.com`, base `/` (see `build/.build-origin.json`). For every HTML page under `build/` except `build/404.html` — that is `build/index.html`, `build/about/index.html`, `build/contact/index.html`, `build/noindex.html` — insert both tags inside `<head>`: `<meta property="og:image" content="https://example.com/og-image.jpg">` and `<meta name="twitter:image" content="https://example.com/og-image.jpg">`. The noindex page gets the tags too (social check covers noindex pages; HEAD-tag rules only cover canonical/og:url/twitter:url).
2. Copy a real 1200×630 JPEG to `build/og-image.jpg`: use `.claude/skills/dev-build-astro/scripts/fixtures/sitemap/pass/dist/og-image.jpg` (in the same worktree).
3. Do NOT touch `dist/` (it is the deliberate stale decoy; the "pointing a gate at the stale build" test only asserts non-zero exit).
4. Do NOT touch `deferred-gates-enable.test.ts`, any `.build-origin.json`, sitemap.xml, or any other file.

## Verify

Run exactly, from the u4 worktree:

```
akrogon run-check --name f4-deferred-gates -- bun test ./.claude/hooks/tests/deferred-gates-enable.test.ts
```

All tests in the file must pass. (The earlier failure run is at `<leaf>/implementation/check-merge-integration-red-1794171645323-3655682.log` for context.)

## Commit

One commit, message following repo style, with a `Test-Change:` trailer per changed test-matched path (single line each): the four patched HTML files and `build/og-image.jpg`, each citing `review-B F4: fixture valid-build prerequisites now carry the social tags and card bytes the sitemap-shape gate enforces`.

## Report back

Commit hash, the `check f4-deferred-gates:` line, and any mismatch found (return it, never silently fix outside your files).
