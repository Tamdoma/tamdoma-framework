---
version: "1.0.0"
type: method
title: Diffusion Curve — Geo Emulation
description: Per-market observation dressing — gl/hl/uule URL parameters as the workhorse plus CDP locale, timezone, and geolocation overrides — with the real-IP bias stated.
tags: [diffusion, geo, locale, emulation]
timestamp: 2026-07-09
---

# Geo Emulation

Every browser observation the supply signal makes (ads libraries, SERP fallback) presents as local to the target market. No proxy procurement in v1.

## The workhorse — URL parameters

`gl` (country), `hl` (interface language), and `uule` (encoded canonical location) on Google surfaces select the market's result context. These parameters carry most of the geo effect and cost nothing.

## CDP locale dressing (blepsis operations)

So the browser itself presents locally, apply the blepsis overrides before observing:

| operation | what it sets |
|---|---|
| `set_locale <target> <locale> [accept-language]` | JS-visible locale (`Emulation.setLocaleOverride`: `navigator.language`, `Intl` defaults) plus the `Accept-Language` request header (`Network.setExtraHTTPHeaders`) |
| `set_timezone <target> <timezone-id>` | IANA timezone (`Emulation.setTimezoneOverride`: `Date`, `Intl` timezone) |
| `set_geolocation <target> <lat> <lon> [accuracy]` | Geolocation API coordinates |

All three clear on `stop` and daemon teardown — no override leaks into a later session. See `.claude/skills/_shared/subroutines/connectors/browser-automation.md` for the canonical operation table.

## Stated bias — real IP

Emulation dresses the **query context**, not the observer's network location: the originating IP remains non-local, and IP-sensitive surfaces may still vary. This is a known, stated bias of every browser observation.

Volume figures are NOT subject to this bias: per-market search volumes come from Ahrefs' own market segmentation (`country` parameter), not from the emulated browser. Keep the two provenance stories separate — the real-IP bias attaches to SERP/ads observations only.
