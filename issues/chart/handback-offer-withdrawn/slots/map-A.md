# Opening map A: #336, #342-#356 (main bdf91be0b, read 2026-10-21)

All evidence tier better-than-training (inspected code at main) unless marked.

## Causes at main

- #342 holds. `effort-evidence.ts` `offerSignal` reads only `addedNames` of `deferred_tools_delta`; a delta removing SubagentHandback is no signal. Lock resumed-agent-completion/refused-handback: latest own signal wins, refused call = not-offered. Fork: none material; removal = `not-offered` is the same rule.
- #343 holds in part. `render-page.ts` `heroModule` emits `<h1>` from `source.title`; `page-kind-article.md` Output tells the writer `title`: H1. Lock satellite-page-titles fixed only the hero h1 text ("Home"), not the second h1 or section-id headings. Fork: who owns the single h1 (renderer hero vs body), and where home section ids leak from (template heading text).
- #346 holds. `render404` sets `metaDescription: notFound.body` and body = same text; `heroModule` prints `metaDescription` as lede for lede/split/band. Fork: none material (one source for the message).
- #348 holds. `audit-core.ts` finds the ranked list by the h2 slug `ranked-list`; `page-kind-topn_list.md` never states the heading text and `assemble-page.ts` does not check it. Fork: writer states and assembly checks the audit's rule (writer/checker share one rule) vs audit finds the list without the heading name.
- #344 report only (not verified in depth). Blueprint has no design step; rendered review cannot fail plain or look-alike sites. Lock satellite-favicon: favicon "separate from its logo" conflicts with #344's "logo with a matching favicon". Forks: add a per-site design step vs widen renderer module variety; what the review fails on (plain, alike) and how a model judge is tested at target size; logo/favicon relation (reopens a lock, needs its own question); mobile menu and phone headers are renderer defects with no fork.
- #347 holds. `satellite-network-v2.md` `entry_phases: [review-prep]` only. Fork: sanctioned rework path from the human gate (new entry phases vs a reject-to-phase route in `resolve-gate.ts`), and what evidence must rerun after a content change. Lock satellite-network-simplify: one human gate stays.
- #349 holds. `satellite-review-records.ts` `reviewFreshness` returns `failed` before `freshnessFromHashes`. Fork: none material (hash check first for pass and fail).
- #355 holds. `page-measure.mjs` `measureFocusOrder` stop key `tag|id|text`. Fork: element identity key (DOM node reference compared in page) vs richer label. Model-free.
- #345 holds. `prepare-rendered-review.ts` `line.split(" ")[0]`. #356 holds: `checkout-guard-shared.ts` `snapshotIgnoredEntries` runs `git status --porcelain --ignored` without `-z`; sibling `run-with-checkout-guard.ts` uses `-z`. Locks test-paths-with-spaces, emdash-fleet-unattended fixed other space sites. Fork: fix these two sites vs sweep the class (whitespace-split path output).
- #350 holds. `render-sites.ts` verifies/commits favicon only when `rendererVersion === RENDERER_VERSION` (now 1.9.1); `audit-core.ts` `verifyFavicon` runs whenever the assignment record exists. Lock satellite-favicon: "a site pinned to an old renderer must not gain one". Fork: audit skips favicon for older pins vs old pin keeps no assignment record vs render writes the file (reopens the lock).
- #351 holds. `deploy-core.ts` halts `SITEMAP_MULTIPLE_ARTIFACTS` when both roots read 200; fetch follows redirects. Fork: manual redirect and accept a root that 301s to the other as one sitemap; also whether go_live dry run lists missing config_sync_smoke.
- #352 holds. `readPublishedCspHeader` needs `.build-published.json`, absent for Workers Builds. Lock csp-authority: production CSP holds only origins the live site uses. Fork: where the expected CSP comes from for remote builds (built artifact fetched, config-derived policy, or skip with a recorded reason), and moving the check before domain attach.
- #353 holds. `pattern-emdash-astro-config.mjs` `cloudflareEmail({ from: '[EMAIL_FROM]' })`. Report says the binding needs a name. Fork: object `from` with name (if plugin accepts it) vs patch. Needs one real send proof.
- #354 holds per report (WebAuthn rpId bound to host; tier practitioner-free, spec: W3C WebAuthn rpId). Fork: warn and gate before cutover vs keep a host where old passkeys work vs re-enrol after cutover. Depends on #353 (email is the fallback login).
- #336 holds per report. `performance-checklist.md` LCP Contract forbids opacity-0 on LCP; `design-create-mockup` motion-reference and template teach `opacity-0` reveal. Lock mockup-delivery: motion checks judge real reveal mechanisms. Fork: fix guidance only vs guidance plus a build gate flagging a hidden above-the-fold element (how "above the fold" is found).

## Pitfalls

- Reopening locks (#344 favicon, #350 old pins) silently. Removed by a fork question citing the lock.
- Model-facing template changes (#343, #348, #336, #344) need a fresh recorded session only where the criterion is the model's behavior; a deterministic check is cheaper.
- Live Cloudflare proofs (#351-#354) need a grant and a disposable Worker; never the client's live site for writes.

## External operations needing proof

- #351: GET with `redirect: "manual"` on a site serving the 301 (read-only).
- #352: reading a deployed Worker's served CSP header (read-only); Workers Builds identity if the fix reads build metadata.
- #353: one `send_email` from a disposable Worker with `{email, name}` (grant, verified sender).
- #354: none if the fix is a warning; a passkey proof is not automatable.
- #344: model judge on target-size pools (paid launches) if the review gains a visual-quality check.

## Supply (best guess)

- Cloudflare API token and account for a disposable Worker (#352, #353), in the framework repo .env.
- A verified Email Sending sender domain and a readable inbox (#353).

## Proposed split (by shared outcome)

1. handback-offer-withdrawn: #342.
2. satellite-page-structure: #343, #346, #348 (writer, assembly and renderer agree on page headings and text).
3. satellite-visual-design: #344.
4. satellite-gate-rework: #347.
5. rendered-review-evidence: #349, #355.
6. paths-with-spaces: #345, #356.
7. satellite-favicon-pin: #350.
8. workers-go-live: #351, #352.
9. emdash-admin-login: #353, #354 (#354 depends on #353's working email).
10. astro-hero-lcp: #336.

No cross-chart dependency. Order: blocking halts first (1, 7, 8, 5, 6), then 2, 9, 10, 4, 3.
