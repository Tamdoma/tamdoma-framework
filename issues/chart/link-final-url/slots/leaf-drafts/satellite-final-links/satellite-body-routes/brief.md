# Brief: satellite-body-routes

## What

A satellite body link whose target has no URL scheme must be exactly one of the site's sitemap routes. One membership function in `write-satellite-content/scripts/content-weaver-contract.ts` reads the site's `03-ia/sitemap.json` routes. Two existing passes call it: page assembly (`assemble-page.ts`) and the network verify pass (`verify-network.ts`). It refuses a target that is not a route, naming the target and the matching route when one differs only by a trailing slash, `/index.html` or case. The writer and repair briefs list the site's routes, and the writer and repair instructions tell the writer to copy one exactly. The satellite audit's reachability check stops folding a trailing slash on link targets. (A,B,C,D)

## Why

#593: a body link written `/contact/` passed assembly, audit, rendered review and deploy readiness on 10 of 10 about pages. Deploy url-smoke then halted `URL_SMOKE_FAILED` (307) after the Worker was live. Under `html_handling: "drop-trailing-slash"`, only `/contact` answers 200 (chart observations O1 and O3). Every other satellite href already derives from sitemap `url_path`. The body writer is the one producer that writes a free path, and the audit's slash fold hides the mismatch.

## Done-criteria

1. Assembling a fixture page whose body links `/contact/` (the sitemap route is `/contact`) ends in an assembly finding that names `/contact/` and `/contact`. The same body linking `/contact` assembles with no link finding. Proof: an own test in `write-satellite-content/test/`, run by `bun run test:satellite-content`.
2. At assembly, these targets are refused: a path that is no sitemap route (`/pricing`), `/404`, and a protocol-relative `//other.example/contact`. These pass: `/contact?x=1#form`, a fragment-only `#section`, `mailto:` and `tel:` targets, and the page's own route. A fragment-only target on a page whose brief `url_path` carries a trailing slash also passes. Proof: own tests in `write-satellite-content/test/`. (A,B)
3. A brief written without the route list still validates and assembles, and the membership check still refuses `/contact/` for that page. Proof: an own test in `write-satellite-content/test/`. (A,D)
4. The network verify pass (`verify-network.ts`) reports a link finding naming `/contact` for a body that was assembled earlier and holds `/contact/` in its page file, run over a built fixture network. This is the path that carries the fix to a built network after `framework:update`. Proof: an own test in `write-satellite-content/test/`.
5. The page brief built by `page-brief.ts` for a fixture site, for both a first write and a repair, lists every sitemap route (slug, title, `url_path`). Proof: an own test in `write-satellite-content/test/`. (A,B,C)
6. The audit's reachability check reports `/contact` unreached for a rendered fixture site whose only link to that page is `/contact/`. It reports nothing unreached for the same site when that link is `/contact`. Proof: an own test in `test-audit-satellite-network/test/`, run by `bun run test:audit-satellite-network`. (A,D)
7. The writer and repair subroutines that tell the writer how to write body links state the rule: copy a listed route exactly, with no added trailing slash. Proof: the implementation report quotes each changed line, and slot B checks them in review. (A,C)
