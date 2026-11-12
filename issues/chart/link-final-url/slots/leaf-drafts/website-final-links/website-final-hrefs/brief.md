# Brief: website-final-hrefs

## What

Website producers write each internal route in the form the project's URL policy serves: the `fileUrl` form, which is slash-free for the kit default `never`+`file`. An existing project reads its policy from `.build-published.json`. The dev-build-astro href-gate (`scripts/verify-href-gate.js`) accepts a same-site href to a static target in only three cases: it exactly matches the `fileUrl` pathname of a built page, base included; it exactly matches the path of a real non-HTML dist file; or it is the source of a 200 `_redirects` rule whose target is found. Every other static-target href fails, naming its final URL. That covers trailing-slash, `.html` and case variants; literal non-200 redirect sources, including chains that end on another host and sources that shadow a built page; and absolute self-links with another scheme or with the www/apex twin host. Server-route patterns stay `unproven`, and splat and placeholder sources stay a stated limit. The per-occurrence `HREF_TARGET_MISSING` lines keep their form, and a grouped repair summary follows them. (A,B,D)

## Why

#600: the gate passes a link that reaches a page through a `_redirects` chain, so after a migration links can keep pointing at redirected URLs. The gate also folds slash, `.html` and case. Meanwhile `write-content/kit/contracts.md` tells writers `route: "/[path]/"` (trailing slash), while the kit builds `never`+`file`. A real consumer ships 597 slashed internal hrefs, and its live host answers 308 for each (chart observations O2 and O3). The gate hides that mismatch on every build.

## Done-criteria

1. On a built `never`+`file` fixture with a page `about.html`, href-gate fails on hrefs `/about/`, `/about.html` and `/About`. Each failure is an `HREF_TARGET_MISSING:<page>:<href>:<detail>` line whose detail names `/about`. The href `/about` passes. Proof: href-gate self-test fixtures, run by `bun run test:href-gate`.
2. The fixture has the `_redirects` rules `/old /mid 301`, `/mid /new 301`, `/go https://example.com/ 302`, `/shadow /new 301` (with `shadow.html` built), `/proxy /new 200` and `/ghost /missing 200`. On it, href-gate does the following: (A,D)
   - `/old` fails, naming `/new`.
   - `/go` fails, naming `https://example.com/`.
   - `/shadow` fails, and the finding says the redirect map shadows a built page.
   - A built page with no rule passes.
   - `/proxy` passes.
   - `/ghost` fails as missing.

   Proof: href-gate self-test fixtures.
3. On a fixture whose `policy.site` is `https://www.example.com`, href-gate fails on `http://www.example.com/about` and on `https://example.com/about`, each naming `https://www.example.com/about`. `https://www.example.com/about` passes. On the base-path fixture (base `/docs`, `file`+`never`), `/docs/products/widget-a` passes, while `/docs/products/widget-a/` and `/products/widget-a` fail naming `/docs/products/widget-a`, and `/docs` fails naming `/docs/` while `/docs/` passes. A percent-encoded link to a built page (`/caf%C3%A9`) passes, and so does a percent-encoded link to a real non-HTML file. Proof: href-gate self-test fixtures. (A,B,C,D)
4. After the per-occurrence lines, href-gate prints one grouped line per unique pair of failing href and resolved final URL, with its count. The fixture must have the same slashed href on several pages, and one relative href that resolves to different final URLs on two pages. Proof: href-gate self-test fixtures. (A,B)
5. In the producer text in scope, a route is stated in the form the project's URL policy serves: slash-free for the kit default, with the IA route contract naming `.build-published.json` for an existing project. The scope is instruction and example text, not test fixtures, under `arch-create-ia/`, `write-content/`, `design-create-compositions/`, `design-create-components/`, `dev-build-astro/subroutines/`, `dev-build-emdash/` and `test-audit-technical-seo/`. No example in that scope shows a trailing-slash route for the kit default. `post-build-gate.md` states the splat and placeholder limit and the repair origin per project kind (source data and components for Astro, CMS content for EmDash). Proof: the implementation report lists each changed line and the search it ran over those folders, and slot B checks them in review. (A,C,D)
