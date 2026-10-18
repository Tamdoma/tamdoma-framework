# Slot B: rebuttal, video-range

## R1. Item 7(a) confuses the page's hostname with the media hostname

`forks-merged.md:14` says O1 cannot serve review mode without a Worker. Cloudflare requires the **R2 custom domain's zone** to be in the bucket's account. It does not require the consuming page to have a custom domain. A workers.dev review page could reference a separately controlled R2 media domain. That is an architectural inference, not evidence that such a domain is already available here. The docs confirm that r2.dev is for non-production use, is rate limited, and lacks caching and access-management features. It is unsuitable as the common production media origin. [R2 public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/)

**Exact fix:** Replace 7(a) with: “R2 needs a separately provisioned media custom domain in the bucket's account to serve review and production consistently. The review page can remain on workers.dev. This adds domain, publication and URL/CSP configuration.” Do not claim a Worker is unavoidable.

I concede 7(b): the current limit is **25 MiB per static asset**, on both Free and Paid. That bounds prefix consumption per request, although repeated seeks can repeat it. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)

I also concede O2 over O1 for this bounded static-asset scope: keeping the existing asset publication and URLs is a stronger simplicity argument than my initial preference for R2. Retain streaming without whole-file buffering and cancellation after the requested window. This concession does not settle O3 below.

## R2. Item 8 rejects Cache API using a restriction absent from current docs

`forks-merged.md:15` and `forks-map-A.md:15` claim Cache API has no effect on workers.dev. The current Cache API page limits the no-effect warning to dashboard editor and Playground previews, and explicitly discusses workers.dev cache-key behavior. It documents Range-to-206 matching for a cached response with Content-Length and rejection of 206 responses by `put()`. These docs do not justify excluding deployed workers.dev. They also distinguish Cache API from Workers Caching. [Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/)

**Exact fix:** Replace item 8 with: “O3 remains a candidate: cache the complete 200 response with Content-Length, then match the Range request. Deployed workers.dev behavior needs proof.” Compare it with O2 on cold-request behavior, publication freshness and cache misses before choosing. Cache contents are local to a data center, and `put()` resolving does not guarantee storage. A design must handle an absent entry after population without returning a full 200 as successful range delivery. O2 may still win on fewer moving parts, but not on the stated workers.dev prohibition. If O3 is selected, prove cold and warm behavior on the authorized disposable deployment. [Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/)

## R3. Items 1–2 turn a limited observation into a universal conclusion

`forks-map-A.md:4-5` explicitly limits the new probe to one JPEG, cache HITs and a deployed configuration inferred from a local file. `forks-merged.md:4-5` then declares native Range unsupported and closes routing around the wrapper. The seed MP4 exercised the wrapper, not a verified assets-only media deployment. The evidence supports the observed failures, but does not establish every native audio/video path's behavior.

**Exact fix:** Replace the closing sentence of item 1 and item 2 with: “The observed review MP4 and presumed assets-only JPEG returned full 200 responses. Routing around the wrapper is not an evidenced fix. A verified assets-only audio/video baseline remains untested.” Include that baseline in the existing disposable live proof, using the same media bytes and known deployed configuration before and after enabling the selected handler. Do not add another leaf or claim native support from documentation silence.
