# Review B: social-preview-card

Date: 2026-11-08
Phase: check.review
Base: `0e502866b988a0bd52a9a6b96a1a0455908561a5`
Reviewed head: `270de7ff9da91104ae13cfb8e44dad447e06e27b`
Verdict: **fix**

## Fixes

### F1 — Reject social-image paths outside the configured base

Location: `.claude/skills/dev-build-astro/scripts/verify-sitemap.js:142-145`.

Real source: a static Astro build with `site=https://example.com`, `base=/docs`, and the unchanged `kit/pattern-layout-template.astro`. Its default is `ogImage='/og-image.jpg'` and it constructs `new URL(ogImage, Astro.site)`, yielding `https://example.com/og-image.jpg`, without `/docs`.

The checker strips the base only when it is present. When it is absent, it still resolves the URL to `dist/og-image.jpg` and passes. A host serving the build beneath `/docs` has the card at `/docs/og-image.jpg`, so the accepted tags point outside the deployed site. The prefix test also lacks a path-segment boundary.

Evidence: copied the existing passing `base-file-pass` fixture to a temporary directory, changed only its social-image URLs from `https://example.com/docs/og-image.jpg` to the kit-produced `https://example.com/og-image.jpg`, and invoked the real verifier CLI with its explicit dist root. It printed `sitemap-shape: ok`, exit 0. Temporary files were removed.
`check review-b-base-path-real: 0 implementation/check-review-b-base-path-real-1794170509253-2591366.log` (read back with `akrogon log`).

This violates the locked design's D6 handoff correction: a non-root-base site's tags that miss the base must fail D7 with a named fix. Reject a pathname outside the configured base before mapping it into dist, matching the base as a complete path segment. Keep the kit layout unchanged. Add one red-before/green-after reproduction at the existing verifier boundary.

### F2 — Document equality between the two tags on each page

Location: `.claude/skills/dev-build-astro/libraries/seo-structured-data.md:100`.

Real source: `dev-build-astro/SKILL.md` explicitly loads this library for page assembly, post-build gate work, and targeted failing-check repairs (lines 234, 236, 262). Those consumers now read that the gate requires social URLs to be “identical across pages.”

That instruction forbids valid page-specific cards and directs an agent handling a page-specific image to replace it unnecessarily. The actual checker compares og:image with twitter:image within each page. Brief criterion 5 explicitly permits a page-specific 1200x630 PNG, and the design excludes generating per-page cards, not using explicit page overrides.

Replace the cross-page requirement with equality between each page's og:image and twitter:image. No wording test is needed. The existing `social-page-image-pass` case already proves the permitted behavior.

## Verification and acceptance audit

- The final commit is trailer-only. `git diff 5ab6bc4ee3..270de7ff9d` is empty, so the implementation's final proofs exercise the same code, tests, fixtures and runner configuration as the reviewed head. No package, runner, skip or filter configuration changed in this leaf.
- Read back `implementation/check-cheap-1794167600448-3851358.log`: configured `akrogon verify` cheap check passed on the identical tree. No new full-check run was needed for this review.
- Read back `implementation/check-social-card-1794167603925-3872750.log`: 3 passing tests covering dimensions/format/size, missing inputs without writing, and replacement after a color change without changing the marker file.
- Read back `implementation/check-sitemap-shape-1794167603584-3872555.log`: the planned static self-test passed, including old passing fixtures, missing/empty/duplicate tags, relative/protocol-relative URLs, mismatched valid images, remote host, missing file, WebP bytes, SVG, undersize, oversize, noindex, page-specific PNG and base-path cases. The existing base case exercises only correct URLs and misses F1.
- Read back `implementation/check-sitemap-emdash-gate-1794167604559-3873168.log`: 11 passing gate tests. The static undersize case exercises the same shared image inspector used by EmDash.
- Read back `implementation/check-crawl-full-1794160140818-72068.log`: 8 passing tests, including the production-origin social-tag/local-runtime capture, byte equality, EmDash gate, HTML response refusal and unsuccessful-status refusal. Later test changes only produce the required card in the setup and swapped-image pipeline. The later completed full-suite log also shows the crawl cases passing.
- Offer routes are not separately crawled by the new social test. Inspected both offer route templates: they pass getSeoMeta's result through the same generated BaseLayout as the tested home/entry routes, and the origin is pinned in the shared layout independently of those route props. This introduces no distinct untested social-image decision and does not require another end-to-end case.
- The additional, unplanned `bun test --isolate ./.claude/skills/dev-build-emdash/test/` run has a recorded unrelated timing failure: `implementation/check-emdash-conversion-1794169373168-3875245.log`, 635 pass/1 fail, `served-page-proof.test.ts:31` expected at least 3 polls, received 2. Read back that failure and the targeted 3/3 green retry in `implementation/check-served-page-proof-1794170351540-2457538.log`. The targeted retry is narrower than the original command, so it does not establish a same-command inconsistent result. The whole suite is not a planned criterion proof or a configured checks command, and this review does not turn it into a new whole-suite requirement. The report should retain this distinction rather than claim a protocol-equivalent retry.
- No live or paid operation was launched or required, and the plan has no grants. Reviewed both non-blank cleared-run records. No operator action is open.
- No AREA.md, index, dependency or lesson file changes are present. Opened the affected SEO library and both phase instructions. F2 is the documented-behavior discrepancy.

## Accented-name artifact

Closed the implementation report's missing visual artifact during this review using the real card CLI, fixture tokens and `Café Ñandú & Co.`. Saved `implementation/review-B-accented-card.jpg` (22,283 bytes, displayed at 1200x630). Visual inspection confirms é, Ñ, ú and & render correctly in white on the accent background.

`check review-b-setup: 0 implementation/check-review-b-setup-1794170491647-2578028.log` ran the configured locked install before this dependency-using proof.
`check review-b-accented-card: 0 implementation/check-review-b-accented-card-1794170618511-2675731.log` was read back with `akrogon log`. Only the evidence JPEG remains in the leaf. The temporary project was removed. Criterion 1's visual proof is now recorded here and requires no repair.

The earlier `check review-b-base-path: 0 implementation/check-review-b-base-path-1794170468899-2561041.log` is empty because run-check did not forward heredoc stdin. It is not proof. The executed `review-b-base-path-real` command above supersedes it.

## Test-Change audit

Read the installed `src/test-files.ts` rule. The range contains 10 commits and 234 Test-Change trailers, listed verbatim below. The reasons match the brief: planned new criterion tests, real social tags/card bytes for existing passing fixtures, required card generation before crawls, and the executable convert sequence's added command/input. Existing behavior assertions were preserved except the documented executable-command count (6 to 7), justified by the new required card step. The lint changes are behavior-neutral.

The per-commit audit found no trailer on patch-social-tags.ts's lint commit itself, but the later trailer-only commit `270de7ff9d` supplies it. This is explicitly allowed by implement-issue's later-trailer exception. Its second trailer names verify-sitemap.js, which is outside the test-files path rule and needs no such trailer.

`check review-b-trailers: 0 implementation/check-review-b-trailers-1794170649985-2699252.log` (read back with `akrogon log`).

No Nits are held. No code was edited and no commit was created in check.review.

## Test-Change trailers in base..HEAD

### a1b2f7a9de0cc424eddd51c4f5fca36cd223853a

- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/base-directory-pass/dist/about/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/base-directory-pass/dist/contact/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/base-directory-pass/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/base-directory-pass/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/base-file-pass/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/base-file-pass/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/base-file-pass/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/base-file-pass/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/base-file-pass/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/base-noindex-listed/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/base-noindex-listed/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/base-noindex-listed/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/directory-format-dirty-loc/dist/about/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/directory-format-dirty-loc/dist/contact/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/directory-format-dirty-loc/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/directory-format-dirty-loc/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/directory-format-pass/dist/about/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/directory-format-pass/dist/contact/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/directory-format-pass/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/directory-format-pass/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/duplicate-loc/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/duplicate-loc/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/empty/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-cross-page-canonical/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-cross-page-canonical/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-cross-page-canonical/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-duplicate-tag/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-duplicate-tag/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-html-suffix/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-html-suffix/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-missing-tag/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-missing-tag/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-noindex-tagged/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-noindex-tagged/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-noindex-tagged/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-query-hash/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-query-hash/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-relative-url/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-relative-url/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-tag-disagree/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-tag-disagree/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-wrong-base/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-wrong-base/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-wrong-host/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-wrong-host/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/malformed/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/malformed/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/missing-route/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/missing-route/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/missing-route/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/mixed-host-loc/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/mixed-host-loc/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/mixed-host-loc/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/multiple-artifacts-review/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/multiple-artifacts-review/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/multiple-artifacts-review/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/multiple-artifacts-review/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/noindex-listed-multifile/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/noindex-listed-multifile/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/noindex-listed-multifile/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/noindex-listed-multifile/dist/thank-you.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/noindex-listed/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/noindex-listed/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/noindex-listed/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/origin-bad-site/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/origin-bad-site/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/origin-missing-format/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/origin-missing-format/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/over-limit-multifile-pass/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/over-limit-multifile-pass/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/over-limit-multifile-pass/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/over-limit-multifile-pass/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/pass/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/pass/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/pass/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/pass/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/pass/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/patch-social-tags.ts social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/relative-loc/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/relative-loc/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/sitemap-dirty-loc-tags-repeat/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/sitemap-dirty-loc-tags-repeat/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-duplicate-tag/.build-published.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-duplicate-tag/dist/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-duplicate-tag/dist/404.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-duplicate-tag/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-duplicate-tag/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-duplicate-tag/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-duplicate-tag/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-duplicate-tag/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-duplicate-tag/dist/sitemap.xml social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-empty-tag/.build-published.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-empty-tag/dist/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-empty-tag/dist/404.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-empty-tag/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-empty-tag/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-empty-tag/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-empty-tag/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-empty-tag/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-empty-tag/dist/sitemap.xml social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-mismatch/.build-published.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-mismatch/dist/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-mismatch/dist/404.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-mismatch/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-mismatch/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-mismatch/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-mismatch/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-mismatch/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-mismatch/dist/page-card.png social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-mismatch/dist/sitemap.xml social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-file/.build-published.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-file/dist/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-file/dist/404.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-file/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-file/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-file/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-file/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-file/dist/sitemap.xml social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-tag/.build-published.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-tag/dist/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-tag/dist/404.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-tag/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-tag/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-tag/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-tag/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-tag/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-missing-tag/dist/sitemap.xml social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-noindex-untagged/.build-published.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-noindex-untagged/dist/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-noindex-untagged/dist/404.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-noindex-untagged/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-noindex-untagged/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-noindex-untagged/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-noindex-untagged/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-noindex-untagged/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-noindex-untagged/dist/sitemap.xml social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-oversize/.build-published.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-oversize/dist/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-oversize/dist/404.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-oversize/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-oversize/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-oversize/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-oversize/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-oversize/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-oversize/dist/sitemap.xml social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-page-image-pass/.build-published.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-page-image-pass/dist/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-page-image-pass/dist/404.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-page-image-pass/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-page-image-pass/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-page-image-pass/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-page-image-pass/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-page-image-pass/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-page-image-pass/dist/page-card.png social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-page-image-pass/dist/sitemap.xml social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-protocol-relative/.build-published.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-protocol-relative/dist/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-protocol-relative/dist/404.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-protocol-relative/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-protocol-relative/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-protocol-relative/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-protocol-relative/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-protocol-relative/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-protocol-relative/dist/sitemap.xml social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-relative-url/.build-published.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-relative-url/dist/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-relative-url/dist/404.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-relative-url/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-relative-url/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-relative-url/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-relative-url/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-relative-url/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-relative-url/dist/sitemap.xml social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-remote-host/.build-published.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-remote-host/dist/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-remote-host/dist/404.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-remote-host/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-remote-host/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-remote-host/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-remote-host/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-remote-host/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-remote-host/dist/sitemap.xml social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-svg/.build-published.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-svg/dist/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-svg/dist/404.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-svg/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-svg/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-svg/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-svg/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-svg/dist/og-image.svg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-svg/dist/sitemap.xml social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-undersize/.build-published.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-undersize/dist/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-undersize/dist/404.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-undersize/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-undersize/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-undersize/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-undersize/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-undersize/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-undersize/dist/sitemap.xml social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-webp-bytes/.build-published.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-webp-bytes/dist/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-webp-bytes/dist/404.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-webp-bytes/dist/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-webp-bytes/dist/contact.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-webp-bytes/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-webp-bytes/dist/noindex.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-webp-bytes/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-webp-bytes/dist/sitemap.xml social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/unnecessarily-split/dist/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/unnecessarily-split/dist/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/scripts/verify-sitemap.js social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-astro/test/social-card.test.ts social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-emdash/test/crawl-compare.test.ts social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/sitemap-emdash/pass/dist-emdash/about.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/sitemap-emdash/pass/dist-emdash/index.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/sitemap-emdash/pass/dist-emdash/locations/north-town.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/sitemap-emdash/pass/dist-emdash/og-image.jpg social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/sitemap-emdash/pass/dist-emdash/products/widget.html social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/sitemap-emdash/pass/dist-static/.build-origin.json social-preview-card planned criterion test or social-tag fixture seed
- Test-Change: .claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts social-preview-card planned criterion test or social-tag fixture seed

### de42a7dcab943f3b42d0fa0e3d98b6983b8585f6

- Test-Change: .claude/skills/dev-build-emdash/test/crawl-compare.test.ts brief criteria 7-10 contract: the product requires public/og-image.jpg before crawl; added card generation to setupFilledProject and the swap-images pipeline, no existing expectation changed

### f04326e2a440f0ffbc7887f21d6a3e126ab7903e

- Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/crawl-pass/dist-emdash/about.html social-preview-card criterion 9 social tag seed for gate fixture
- Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/crawl-pass/dist-emdash/index.html social-preview-card criterion 9 social tag seed for gate fixture
- Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/crawl-pass/dist-emdash/privacy.html social-preview-card criterion 9 social tag seed for gate fixture
- Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/crawl-pass/dist-emdash/og-image.jpg real 1200x630 card bytes the social check decodes
- Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/crawl-pass/dist-static/.build-origin.json approved static origin the EmDash social check reads
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/public/og-image.jpg card bytes for the built pages' social tags

### 05a123214b296d801382a2f72f0e877eebf12a05

- Test-Change: .claude/skills/dev-build-emdash/test/simple-banner.test.ts social-preview-card criteria 7-10 contract: the product requires public/og-image.jpg before crawl

### 5a32f76ed1919da8db49f25b2929f8c7651f9a60

- Test-Change: .claude/skills/dev-build-emdash/test/simple-banner.test.ts lint-only import drop, no behavior change

### 5ab6bc4ee3f6e7ddcce013501d8e439b0595b27f

- Test-Change: .claude/skills/dev-build-emdash/test/route-fidelity.test.ts social-preview-card: convert.md documents seven commands; card step needs a design-system input
- Test-Change: .claude/skills/dev-build-emdash/test/fixture/public/og-image.jpg real 1200x630 card the spine crawl serves

### 270de7ff9da91104ae13cfb8e44dad447e06e27b

- Test-Change: .claude/skills/dev-build-astro/scripts/verify-sitemap.js social-preview-card brief criteria 3-5: checkSocialImages is the sitemap-shape test surface the planned fixtures exercise
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/patch-social-tags.ts social-preview-card: one-shot fixture patcher writing the social tags and card bytes the planned tests assert


## 2026-11-08 — check.repair

Repair base/reviewed head: `270de7ff9da91104ae13cfb8e44dad447e06e27b`.
Repair head: `68cfdab36` (trailer-only final commit; product/test tree equals `177e1425fe`).

### Completed repairs

- **B-F1 (F1 above):** `e57b46428d` adds the single CLI reproduction test, committed before product repair. It copies the real base-file fixture, emits the kit's default image URL without /docs and requires the gate to reject it. `6168f76f14` fixes the shared inspector: a non-root base must match a complete pathname prefix before it maps into dist. Existing file-existence checks cannot establish that deployed URL prefix, and the existing file-route helpers only construct page URLs, so the check belongs here once for both callers. The unchanged kit layout remains untouched. `68cfdab36` supplies the later Test-Change citation for the frozen verifier/self-test surface.
  - Before: `check repair-b-base-red: 1 implementation/check-repair-b-base-red-1794170808807-2819721.log`, expected gate exit 1, received 0.
  - After: `check repair-b-base-green: 0 implementation/check-repair-b-base-green-1794170830450-2835759.log`, 1 passing test, 3 assertions.
  - Searched both call sites: verifyDist passes the normalized static base; verifyEmdashDist passes /. Both use the same repaired inspector. A's N2 prefix-boundary concern disappears through this fix.
- **B-F2 (F2 above):** `bc68942a88` corrects the SEO library. Before: “identical across pages.” After: “identical within each page.” Page-specific overrides remain valid. This also resolves A's N4 without a prose assertion test.
- **A-F1 (review-A.md):** `177e1425fe` declares `inputs.optional.design_system_path` in convert.md as a path to the design-system deliverable directory or tokens.yaml file. Before: the command's placeholder had no declared input. After: it has the requested declared input and description. The command itself and its expectations are unchanged.

### Proofs on the repaired tree

All logs below were read back with `akrogon log`.

- Setup: `check repair-b-setup: 0 implementation/check-repair-b-setup-1794170808599-2819522.log` — configured locked install under the install flock, no dependency changes.
- Criteria 4–6, independent planned proof B did not write: `node .claude/skills/dev-build-astro/scripts/verify-sitemap.js --self-test`; `check repair-b-sitemap-shape: 0 implementation/check-repair-b-sitemap-shape-1794170856091-2854941.log` — all fixtures pass, including both non-root-base passing fixtures and page-specific PNG.
- Criteria 7, 8, 10, and the verifier used in criterion 8: `bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts -t social`; `check repair-b-crawl-social: 0 implementation/check-repair-b-crawl-social-1794170935073-2854942.log` — 3 pass, 5 filtered out as planned, 49 assertions, 79.07 seconds. This independently exercises the repaired checker through the real local crawl and EmDash gate.
- Criterion 9 product behavior, replaying the invocation already used in implementation/report.md: `bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts`; `check repair-b-emdash-gate-path: 0 implementation/check-repair-b-emdash-gate-path-1794170879518-2872526.log` — 11 pass, 24 assertions. This supports the product outcome but does not silently replace the plan's broken command; see F3.
- Narrow repository lint semantics: `node_modules/.bin/biome lint .claude/skills/dev-build-astro/test/social-image-base.test.ts .claude/skills/dev-build-astro/scripts/verify-sitemap.js`; `check repair-b-lint-configured: 0 implementation/check-repair-b-lint-configured-1794170929096-2911314.log`. The initial ad-hoc `biome check` used formatter/import-order checks absent from package.json's `biome lint` command and failed those extras (`check repair-b-lint: 1 implementation/check-repair-b-lint-1794170907723-2894690.log`). No unrelated formatting changes were made.
- Criteria 1–3 retain their earlier green card-script proof and the saved accented-name JPEG. The card script, its tokens, test, dependencies and fixtures are unchanged.
- No covered live or paid operations, no operator actions, no changed test expectations. A's speculative N1/N3 remain outside this repair and are not additional Nits held by B.

### F3 — Criterion 9's planned command runs no tests

The plan's exact command is `bun test .claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts`. Bun 1.4.4 treats that hidden-directory argument as a test-name/file filter and exits 1 without running a test. It explicitly instructs the caller to prefix the path with `./`.

- `check repair-b-emdash-gate: 1 implementation/check-repair-b-emdash-gate-1794170856000-2854940.log`.
- Same-command retry: `check repair-b-emdash-gate-retry: 1 implementation/check-repair-b-emdash-gate-retry-1794170879011-2872528.log`.
- Exact relevant output: “The following filters did not match any test files.”

This is missing executable planned proof for criterion 9, not a product failure or a base-red test: neither rejected run reached a test name, so no known-red filing is warranted. The same existing test file's 11 cases pass with the explicit relative-path invocation above.

### Handed to A

- **F3 — proof-command correction exception:** correct the criterion-9 command in plan.md from `bun test .claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts` to `bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts`. Under plan-issue's equivalence guard, record old/new commands, reason, the same 11 tests/cases executing, and evidence a deliberate product break still fails the corrected invocation, in implementation/report.md. Existing runner and fixtures are present. No product/test-expectation change is requested.

No original review Fix remains unrepaired. No operator action is open. The worktree is clean. Routing to check.fix for F3 only. Per check.repair, this move runs no akrogon verify or merge_checks.

## 2026-11-08 — check.review re-check after check.fix

Base: `0e502866b988a0bd52a9a6b96a1a0455908561a5`.
Prior reviewed head: `270de7ff9da91104ae13cfb8e44dad447e06e27b`.
B repair handoff and current reviewed head: `68cfdab3663045133a450d435003a6387b13d9fd`.
Verdict: **ready**.

Reviewed only the repair diff from the prior reviewed head, together with A's F3 plan/report correction. A did not refresh/rebase the branch or commit any code change in check.fix, so no range-diff is required. The worktree is clean and HEAD still equals B's repair handoff.

### Findings resolved

- **F1:** confirmed the shared image inspector requires a complete non-root base prefix before resolving a file. The previously recorded CLI reproduction is red before and green after the repair. The existing planned static fixtures and real local social-crawl proofs pass on this exact product/test tree.
- **F2:** the SEO library now requires identical social-image tags within each page. Valid page-specific images remain allowed.
- **A-F1:** convert.md now declares the design_system_path input consumed by its card-generation command.
- **F3:** accepted A's proof-command correction. plan.md criterion 9 now uses `bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts`. Its dated implementation note and implementation/report.md record the old command, new command, Bun path/filter reason and equivalence evidence. The same file and all 11 cases execute without added filters or changed expectations. A's temporary early `return []` in checkSocialImages makes six social-image cases fail while five other cases pass, proving the corrected invocation still detects a broken checker. The temporary break is absent from the clean worktree.

### Evidence

Read back with `akrogon log`:
- `check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1794171123865-3066289.log` — four changed files in the repair, exactly the inspector, reproduction test and two documentation fixes.
- `check emdash-gate-corrected: 0 implementation/check-emdash-gate-corrected-1794171053458-3003395.log` — same 11 tests, 24 assertions, on the reviewed head.
- `check emdash-gate-break: 1 implementation/check-emdash-gate-break-1794171057137-3006345.log` — intentional break, 6 fail / 5 pass, all 11 cases still execute.
- Current-tree configured-check evidence: `implementation/check-cheap-1794171082220-3013487.log`. Re-running `akrogon verify` returned exit 0 and reused passing receipt `0241b0c3-06d1-463b-9482-9026e0bcbca1` for tree `fba8f3fc334ad42bdf93ba0be7c7f6345ae26ed1`. No code or test changed since the repair proofs, so no repeated criterion run was needed.

Opened the changed SEO-library passage and conversion input declaration against their consumers. No further documented-behavior discrepancy, AREA.md change or index change was introduced. No live/paid operation, operator action, new defect or Nit is held. All previous Fixes are resolved.

### Additional Test-Change trailers since the initial review

The earlier base..initial-head list remains above. The repair adds these two trailers, both justified by the real kit-default/non-root-base source of F1. The first cites the single reproduction and the second is the allowed later citation for the verifier's frozen self-test surface. No old test expectation was changed.

- Commit `e57b46428d`: Test-Change: .claude/skills/dev-build-astro/test/social-image-base.test.ts Review B F1: the kit default new URL(/og-image.jpg, Astro.site) omits /docs on a base-mounted build, which the gate must reject.
- Commit `68cfdab366`: Test-Change: .claude/skills/dev-build-astro/scripts/verify-sitemap.js Review B F1 and locked design D6: reject image paths outside the configured base while preserving the planned sitemap self-test expectations.

## 2026-11-08 — merge attempt rejected

Attempt: `f43f3b4e-0f62-4566-b6e4-922dc6ffe6f0`.
Rejected verify run: `293a5536-b396-4abf-8423-be8d8657f5ec`.
Rebase target / batch built_on: `0e502866b988a0bd52a9a6b96a1a0455908561a5`.
Recorded top and tested HEAD: `68cfdab3663045133a450d435003a6387b13d9fd`.
The command already applied the top. B fetched nothing, rebased nothing and changed no code. Worktree remains clean. No push occurred.

### Failed command and evidence

The command's land run invoked `akrogon verify --attempt f43f3b4e-0f62-4566-b6e4-922dc6ffe6f0`. Configured merge unit `verify` exited 1 after 301346 ms (about 5 minutes).

`check verify: 1 implementation/check-verify-1794171477032-3104067.log`, read back using `akrogon log`. The full framework merge verification reaches hooks:selftest, beyond the earlier cheap-check receipt. Its eight actual failing tests are seven deferred-gate integration cases and one test-runner closure case. The log's variant-parity negative-fixture failures and remote-image attempted-fetch failure are deliberate controls: their fixture/control completion lines pass. They are not additional red commands.

The failing configured inner command is package.json's hooks:selftest:

```sh
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests
```

### F4 — Existing deferred-gate fixture no longer satisfies the social-image contract

Real source: `.claude/hooks/tests/deferred-gates-enable.test.ts` freshSite copies `.claude/hooks/tests/fixtures/deferred-gates-enable/project` and invokes the live sitemap verifier through both hook completion and gate-list execution. The fixture's build HTML has canonical/og:url/twitter:url but no og:image/twitter:image, and the fixture has no social-card JPEG/PNG.

The new checker correctly blocks that fixture. Seven tests that isolate other gates now fail or leave a pending sitemap-shape gate:
- correct build passes the four gates through the hook;
- correct build passes the four gates through the gate-list procedure;
- hook pends architecture-compliance on its own functional break;
- gate-list procedure fails only architecture-compliance on its break;
- gate-list procedure fails only consent-lifecycle on its break;
- gate-list procedure fails only schema-conformance on its break;
- stale populated build beside the published build keeps the hook green.

Representative observed output:

```text
SOCIAL_TAG_MISSING:/:og:image:fix=set og:image to an absolute same-site URL
SOCIAL_TAG_MISSING:/:twitter:image:fix=set twitter:image to an absolute same-site URL
Received pending gateId: "sitemap-shape"
```

All four fixture routes, noindex included, produce those missing-tag findings. Update the test fixture's valid-build prerequisites with real social tags and valid card bytes. Preserve the existing gate-isolation assertions.

### F5 — Both new Astro tests are missing from framework verification

Real source: `.claude/hooks/tests/verify-aliases.test.ts:417` derives current framework:verify coverage and rejects newly added tracked test files that no reached script executes. The branch adds the card test and B's base-path regression test but does not register them in that closure. Observed assertion diff:

```text
unwired: [
  ".claude/skills/dev-build-astro/test/social-card.test.ts",
  ".claude/skills/dev-build-astro/test/social-image-base.test.ts"
]
```

Wire both tests into the existing framework verification structure. Keep the closure assertion intact. This includes the regression test B introduced during check.repair.

### Disposition and A's reproduction

These failures have direct causes in this leaf: the newly enforced social-image contract and its two newly added tests. An unchanged full-suite retry or base-red classification cannot clear them. No mechanical repair, test expectation correction, or proof-command change was made at merge.

A must reproduce the rejected head with the narrow failing unit before repairing it. The existing wrapper and runner can run just the affected files:

```sh
akrogon run-check --name merge-integration-red -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests/deferred-gates-enable.test.ts ./.claude/hooks/tests/verify-aliases.test.ts
```

Record that red on `68cfdab3663045133a450d435003a6387b13d9fd`, the repairs with their Test-Change citations, and the same command/arguments green on the repaired head in implementation/report.md. Rerun any affected done-criterion proofs and configured checks under the check.fix rules. A runs no whole merge suite; the next merge attempt owns that verification.

Routing this attempt to check.fix for F4/F5 under merge-issue's red-check ending. No operator action or covered live/paid operation is involved.

## 2026-11-08 — check.review re-check after merge-failure repair

Base: `0e502866b988a0bd52a9a6b96a1a0455908561a5`.
Prior reviewed / rejected merge head: `68cfdab3663045133a450d435003a6387b13d9fd`.
Reviewed repair head: `5468ef7e2a28e215946b45bf2300dd1c35ae4d02`.
Verdict: **ready**.

Inspected only the two repair commits after the rejected merge head: `9093513a2f` and `5468ef7e2a`. The report records no branch refresh, and the history is the original head followed by those two commits, so no rebase range-diff is required. Worktree is clean.

### F4 and F5 resolved

- **F4:** the four non-404 HTML pages in the deferred-gates fixture's published build now carry one og:image and one matching twitter:image at https://example.com/og-image.jpg, including noindex. A real JPEG is added at that served path. No other fixture content, decoy dist, test assertion, gate-isolation scenario or product code changed. The fixture changes are justified by the actual rejected merge's SOCIAL_TAG_MISSING findings and the brief's all-non-404-page contract.
- **F5:** the existing test:sitemap-shape alias still executes the verifier's complete self-test, then runs both new Astro test files with bun test --isolate. No tests are skipped or disabled. The unchanged verify-aliases closure checks now confirm coverage, isolation and no duplicate execution. No runner assertion was weakened.

### Evidence and rejected-run replay

- **E1:** `check recheck-b-merge-repair-diff: 0 implementation/check-recheck-b-merge-repair-diff-1794171824373-3804369.log`, read back with akrogon log. The repair changes exactly the four fixture HTML pages, its JPEG and package.json.
- **E2:** `check merge-integration-red: 1 implementation/check-merge-integration-red-1794171645323-3655682.log` on rejected head `68cfdab366`: 37 pass, 8 fail. `check merge-integration-green: 0 implementation/check-merge-integration-green-1794171774830-3753847.log` on repair head `5468ef7e2a`: 45 pass, 0 fail. Read both logs, confirmed the same two files and 45 cases, including each of the eight rejected tests. The report records the rejected merge run/base/head, both reproduction results and the exact-arguments reference to B's command above. No proof-command correction was used for this repair.
- **E3:** the reproducing command, unchanged between red and green apart from its run-check label, is:
```sh
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests/deferred-gates-enable.test.ts ./.claude/hooks/tests/verify-aliases.test.ts
```
- **E4:** `check f5-script: 0 implementation/check-f5-script-1794171744369-3732312.log`, read back: the complete verifier self-test runs before all four tests across social-card.test.ts and social-image-base.test.ts pass. The worker's script, test files and checker are unchanged in the handed-off tree; the separate fixture repair is not an input to these tests.
- **E5:** read `implementation/check-cheap-1794171795027-3759813.log`. Running akrogon verify on the current head returned exit 0, reusing passing receipt `f2293815-b674-43af-ac7f-36480a80ff41` for tree `ad90b950a82bc923ec5b8be333ac99d04b4714f0`. Merge_checks were not rerun in review.

Earlier criterion proofs remain valid: no product code, criterion test, dependency or lockfile changed in this repair. The changed package script adds executions without changing their planned direct invocations. Reopened the SEO contract and testing guide. No documented product behavior changed, and no AREA.md/index/lesson file changed. No new defect, Nit, operator action or live/paid operation is held.

### Additional Test-Change trailers

All five trailers in `9093513a2f` cite F4's real merge failure and match the changed fixture files. The test assertions remain unchanged. package.json is outside the test-file path rule and requires no trailer.

- Test-Change: .claude/hooks/tests/fixtures/deferred-gates-enable/project/build/index.html review-B F4: fixture valid-build prerequisites now carry the social tags and card bytes the sitemap-shape gate enforces
- Test-Change: .claude/hooks/tests/fixtures/deferred-gates-enable/project/build/about/index.html review-B F4: fixture valid-build prerequisites now carry the social tags and card bytes the sitemap-shape gate enforces
- Test-Change: .claude/hooks/tests/fixtures/deferred-gates-enable/project/build/contact/index.html review-B F4: fixture valid-build prerequisites now carry the social tags and card bytes the sitemap-shape gate enforces
- Test-Change: .claude/hooks/tests/fixtures/deferred-gates-enable/project/build/noindex.html review-B F4: fixture valid-build prerequisites now carry the social tags and card bytes the sitemap-shape gate enforces
- Test-Change: .claude/hooks/tests/fixtures/deferred-gates-enable/project/build/og-image.jpg review-B F4: fixture valid-build prerequisites now carry the social tags and card bytes the sitemap-shape gate enforces

All recorded Fixes are resolved. Ready for a new merge attempt; that attempt owns full merge verification.
