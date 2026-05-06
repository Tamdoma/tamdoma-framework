# Per-Site Phase

## Purpose

Run the full weave for one active site.

## Procedure

1. Execute `validation/preflight`.
2. Build persona and banned-word prompt fragments.
3. Iterate sitemap pages in source order.
4. Generate the page body through the matching canonical page_kind target.
5. Run banned-word paragraph scanning and deterministic rerolls.
6. Inject the client link, then inject dilutor links.
7. Wrap body Markdown with deterministic YAML front matter.
8. Write `pages/<slug>.md`, update manifest state, and continue.
9. Write `weave-manifest.json`, `refusals.json`, and `refusals-explained.md`.
10. Execute `validation/post-weave`.

## Halt

On any halt code, finalize manifest, refusals, and halt log before invoking the narrow halt handler for the active site's `04-content/`.
