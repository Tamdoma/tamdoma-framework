# Brief: about-sentence-urls

## What
`aboutSentences` in `write-satellite-content/scripts/verify-network.ts` splits prose only. Before splitting, markdown links become their anchor text, and bare URLs, autolinks and link reference definitions are removed. Shared URLs therefore never produce a `cross_site_sentence_repeat` finding.

## Why
live-replay's labelled run 14 halted at content-verify gate-1:

```text
fault gate expected one repair for site-1/dunbar-spring,
got ["site-1/dunbar-spring", "site-1/unique-selling-points", "site-3/approach-to-sustainability"]
```

Both extra findings are `cross_site_sentence_repeat: "cabq" also on <other site>`. `aboutSentences` (`verify-network.ts:710`) splits on `[.!?…]+` without removing URLs, so `https://www.cabq.gov/...` yields the "sentence" "cabq", shared by two sites that cite cabq.gov. The evidence is in `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md`, blocker #8.

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. Two about bodies that share only URLs (inline links, bare URLs, autolinks) with different surrounding prose produce no `cross_site_sentence_repeat` finding.
2. Two about bodies that share a real prose sentence still produce the finding, including when that sentence contains a link, compared on its anchor text.
3. A test reproduces the run-14 case with the cabq.gov links from site-1 and site-3 and asserts no finding.
4. `bun run test:satellite-fixture-network`, the write-satellite-content tests, `bun run hooks:typecheck` and `bun run framework:verify` pass.
