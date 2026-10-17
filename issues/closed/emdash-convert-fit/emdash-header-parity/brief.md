# Brief: emdash-header-parity

## What
On a converted EmDash site, the Worker's response wrapper becomes the one place that sets security headers and preview noindex.
- Every Worker response outside `/_emdash` (pages, redirects, 410, 404, `/_image` images) carries the same security headers a static site's `_headers` gives it: the csp library's baseline headers, with the site's analytics `security.headers` overrides and additions applied, replacing any value the response already had.
- Every Worker response on a host other than the site's canonical host carries `X-Robots-Tag: noindex`, so workers.dev and version preview URLs are never indexed.
- The compiled CSP is set exactly as today.
- `/_emdash` responses, media files under `/_emdash/api/media/file/` included, keep EmDash's own security headers, as today, plus the compiled CSP and the non-canonical noindex. (C)
- The middleware no longer merges security headers. Its media cache and 404 rules stay.
- The canonical host comes from the deploy config `worker.canonical_host`, written into the generated site by write-profile, and that file is in the export's list of written files. (B)

## Why
Tamdoma/tamdoma-framework#186 and #233: conversion must not lose site behaviour. EmDash pages are made by the Worker, so the static `_headers` file never reaches them. Today a converted site's workers.dev preview has no noindex, a Worker redirect or 410 gets no security headers, and with no analytics `security.headers` the middleware adds no baseline headers at all (`security-headers.json` is `{}`).

## Done-criteria
1. A converted site with no analytics `security.headers`: a page, a redirect, a 410 and a 404 served on the canonical host each carry the three baseline headers with the csp library's values and the compiled CSP, and no `X-Robots-Tag`. Shown failing on the base revision first.
2. The same requests on a workers.dev host and on a version preview host each also carry `X-Robots-Tag: noindex`. Shown failing on the base revision first.
3. With analytics `security.headers` overriding one baseline header and adding one other header, a page response carries the override value (replacing an upstream value for that header) and the added header.
4. A `/_emdash` admin response gets no baseline or `security.headers` value from the wrapper: the values EmDash set for those headers stay, and none is added. The compiled CSP still replaces an upstream CSP there, as today, and on a non-canonical host noindex is still set. (B)
5. A media response under `/_emdash/api/media/file/` or `/_image` keeps `Cache-Control: public, max-age=3600`, and a 404 keeps `Cache-Control: no-store`.
6. Headers on the response that the wrapper does not own (for example `Content-Type`, `Location`, `Cache-Control`) are unchanged.
7. The export's written-files list and receipt include the generated canonical host file. (B)
8. The convert route docs and the EmDash kit docs say the Worker wrapper owns these headers and where the canonical host comes from.
