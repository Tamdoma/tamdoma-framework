# Spam Signals Kit

## Scope

This kit contains site-agnostic spam-signal vocabulary for [16] toxicity tiering. It is not a substitute for target vocabulary and does not contain customer, market, or competitor-specific tokens.

## Composition

- `spam-vendor-tokens.md`: broad link-vendor and link-scheme terms observed in the project-agnostic seed corpus.
- `telegram-patterns.md`: Telegram and chat-handle link-selling patterns.
- `generic-anchors.md`: generic spam-anchor phrases that are not target-owned services.

## What is not in this kit

- `DOMAIN_TOKENS`
- `BRAND_TOKENS`
- `LOCATION_TOKENS`
- `SERVICE_TOKENS`
- `cluster_taxonomy`
- `competitor_domain_tokens`
- `body_scrape_sentinels`

Those values belong to `manifest.target_site_tokens`, produced by `prep/target-resolution`.

## Extension contract

Add new entries only when they are site-agnostic, have provenance, and do not duplicate target-owned vocabulary. A new entry must add one `spam-signal-*` resolver row to `INDEX.md`.

