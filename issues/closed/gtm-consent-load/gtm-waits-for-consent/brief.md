# Brief: gtm-waits-for-consent

## What

A site built from the kit's Google Tag Manager instructions, whose analytics config says `simple_banner`, default `denied` and `ad_signals` not true, sends Google nothing until the visitor accepts. Every other site loads Tag Manager as it does today.

## Why

These sites download 115 KB of Google's script for visitors who may never accept, and nothing recorded before Accept is reportable. On stopsol.rs, waiting cut mobile load from about 2.9 s to 2.2 s with tracking intact (#1016).

## Done-criteria

1. On a site built from the instructions for that config, a first visit, a return visit after Reject and a visit with JavaScript off each make no request to googletagmanager.com.
2. On the same site, Accept makes one `gtm.js` request, with the granted consent update in `dataLayer` before the `gtm.js` message. A returning visitor who accepted, in either stored form the consent contract names, gets it during page load without touching anything, also when the banner shows again because the offered choices changed. A second Accept on the same page adds no request.
3. `verify-consent-lifecycle.js` and `verify-analytics-id.js`, unedited, pass on that site.
4. A site built from the same instructions with `ad_signals: true` requests `gtm.js` during page load before any choice, and one with default `granted` does too.
5. The instructions say which sites wait and why, and no kit or doc text about Tag Manager loading says otherwise. The reviewing seat reads this; no test.
