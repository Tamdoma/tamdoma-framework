# A search page's result containers can hold zero external URLs — check hrefs, not markup shape

## Case

provider-dossier's report declared every reachable engine bot-walled. Review A probed `bing.com/search` with `curl`, saw 10 `b_algo` containers, and recorded "real results" — wrong: every href on the page was Bing-internal filler, zero external result URLs. The fix worker re-probed, confirmed Bing yields nothing extractable, and used Brave Search HTML instead, which returned real provider URLs.

## Evidence

`curl -s -A "Mozilla/5.0 ... Chrome/120" "https://www.bing.com/search?q=plumbing+in+Austin"` → 200 with `b_algo` ×10 but `grep -oP 'href="https?://[^"]+"' | grep -v bing/microsoft/msn` → 0 external links. `search.brave.com/search?q=...&source=web` → 20 real result URLs per query (recorded in `test/evidence/queries-2026-09-22.txt`).

## Learning

Bot-wall and filler pages both return 200 with plausible markup. A reachability probe only counts when it extracts at least one external result URL; container-class names and status codes are not evidence. When one engine is walled, probe alternates before declaring the whole surface unreachable.
