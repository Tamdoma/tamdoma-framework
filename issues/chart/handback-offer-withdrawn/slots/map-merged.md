# Opening map merged: #336, #342-#356 (main bdf91be0b, 2026-10-21)

Sources: [map-A](map-A.md), [map-B](map-B.md), [map-C](map-C.md) in this folder. Tags show agreeing slots. Code reads are better-than-training at main unless marked; seed claims not reproduced are operator-relayed (OP).

## Causes at main

- #336 holds (A,B,C). motion-reference "Staggered reveals" teaches `.reveal{opacity:0}`; performance-checklist "LCP Contract" bans it; `verify-motion-coverage.js` has no LCP check. Kit `pattern-motion-styles.css` hides only JS-armed elements (C). mockup-delivery covered eventual reveal, not first paint (A,B,C).
- #342 holds (A,B,C). `offerSignal` reads only `addedNames`. Parent needs a fresh stop after the child turns terminal; `evaluateAgentStopBefore` judges events before the recorded parent stop (B,C).
- #343 holds (A,B,C). `heroModule` emits h1 from `source.title`; article/blog_post templates ask for a body H1; page-kind-home gives only section ids; no h1 count in audits (B,C). satellite-page-titles fixed only the home h1 text (A,B,C).
- #344 partly holds (A,B,C). No design step in the blueprint; rendered review checks header_fit only at 1024/1440 and advisory findings never fail (B,C). B: menu is styled in `templates/styles.ts`, so "raw details" is overstated; C: `siteMenu` still emits bare details with no close control. Locks: satellite-favicon "separate from its logo"; satellite-network-simplify Q11 similarity advisory until calibrated, Q16 renderer pinning (A,B,C).
- #345 holds (A,B,C). `split(" ")[0]` on `batch-lane.ts` `<path> <count>` lines.
- #346 holds (A,B,C). `render404` puts the message in metaDescription and body; non-plain heroes print metaDescription as lede. Check thank_you for the same shape (C).
- #347 holds (A,B,C). `entry_phases: [review-prep]`; `resolve-gate.ts` reenters review-prep at most.
- #348 holds (A,B,C). Audit finds the ranked list by an h2 slug ending `ranked-list`; template never states the heading text; no assembly check.
- #349 holds (A,B,C). `reviewFreshness`/`reviewFreshnessSync` return `failed` before hash checks. Other callers: approve resolver, status gather, live replay (B,C).
- #350 holds (A,B,C). Favicon commit gated on `rendererVersion === RENDERER_VERSION` (1.9.1); audit requires the asset whenever the record exists. Frozen 1.8.4 bundle references favicon.png (B).
- #351 holds (A,B,C). Fetch follows redirects; no alias case; `assertConfigSyncSmokeSettled` skips dry runs.
- #352 holds (A,B,C). `readPublishedCspHeader` needs `.build-published.json`, read after domain attach. C: `crawl-compare.ts` writes it only when the local convert flow ran.
- #353 pattern holds (A,B,C). B: Cloudflare Workers API docs (read 2026-10-21) mark `name` optional, so the seed's required-name claim is not established; needs a version-specific probe. Plugin not installed in this checkout (B,C).
- #354 holds structurally (A,B,C). B: go-live checks require GitHub OAuth admin sign-in on the canonical host, so email is not the only fallback everywhere. C: saved `EMDASH_ADMIN_PASSKEY` automation credential also dies.
- #355 holds (A,B,C). Stop key `tag|id|text`; separate 20-Tab cap (B,C).
- #356 holds (A,B,C). `snapshotIgnoredEntries` without `-z`; sibling reader uses `-z`.

## Material forks (each becomes a fork in its chart)

- #336: guidance only vs guidance plus build check of first-viewport hidden content; how the check finds the LCP candidate; class check misses keyframes (A,B,C).
- #342: removal = `not-offered` with latest-signal order (A,B,C); same-delta add/remove precedence (B); keep historical-stop rule, fresh parent stop required (B,C).
- #343/#348: single h1 owner (renderer vs body); reader headings vs machine section markers, which must agree between #343 and #348 (A,B,C); h1-count audit (C).
- #346: one visible owner for the message; do not text-equality strip (B,C).
- #344: design step vs richer renderer vs review-only; reopen favicon/logo lock; calibration examples for a model judge (A,B,C). Split functional mobile defects from visual acceptance (B).
- #345: parse trailing count vs structured producer output (A,B,C). #356: `-z` reader (A,B,C).
- #347: rework transition and what evidence it invalidates; who picks the re-entry phase (A,B,C).
- #349: reorder (stale first) vs separate freshness and verdict axes; failed never approvable (B,C).
- #350: capability-aware commit vs audit skips older pins vs refuse at run start with upgrade remedy (A,B,C).
- #351: manual redirect with bounded same-host alias; dry-run surfacing missing smoke (A,B,C). #352: expected-CSP source for remote builds; no new reads after attach (A,B,C).
- #353: named sender vs plugin repair after probe (A,B,C). #354: re-enrol after cutover vs stable origin vs keep workers.dev until a canonical login is proven; automation credential re-mint (B,C).
- #355: in-page element identity; whether the 20-Tab cap is in scope (B,C).

## Pitfalls

- Reopening locks silently (#344 favicon, #350 pins, #343 titles). Removed by explicit fork questions citing the lock (A,B,C).
- Renderer fixes reach pinned sites only through an approved upgrade; each satellite fix states its policy for built sites (C).
- Enforcement before capability stalls every network (#344 review) (C).
- Consumers carry local patches for #343, #355; framework fix must match or supersede them (C).

## External operations and supplies

- #351/#352: read-only redirect and served-CSP reads; any bring-up/go-live proof only on a disposable Worker and zone under a grant (A,B,C).
- #353/#354: one real `send_email` from a disposable Worker on the reported compatibility date with both `from` shapes, plus a magic-link round trip, to an operator inbox (A,B,C). Passkey register/login needs a real browser and an operator for WebAuthn (C).
- #336: browser first-paint capture; PageSpeed only if scripted (B,C).
- #344: model judge launches only if that branch is chosen (A,B,C).
- Everything else local (A,B,C).
- Supply guess: Cloudflare token and account with Workers, Builds and DNS rights; a disposable zone or host; a verified Email Sending sender; an operator-read inbox (A,B,C).

## Split: where slots differ

| Reports | A | B | C |
|---|---|---|---|
| #342 | alone | alone | alone |
| #343 #346 #348 | one chart | #343+#346; #348 alone | one chart |
| #344 | alone | alone, mobile defects maybe separate | alone |
| #347 | alone | alone | with #349 |
| #349 | with #355 | alone | with #347 |
| #355 | with #349 | alone | alone |
| #345 #356 | one chart | separate | one chart |
| #350 | alone | alone | alone |
| #351 #352 | one chart | separate | one chart |
| #353 #354 | one chart | separate | one chart (#353 leaf first) |
| #336 | alone | alone | alone |

Dependencies: none forces order in code (A,B,C). #354 relies on #353 only if email is the chosen continuity path (B,C). #347 is what lets stuck networks receive the other satellite fixes honestly (C).
