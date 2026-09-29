# Intake: client-link-footprint

## Scope
v2 satellites stop naming the client on every page, and every outbound link reads as a useful citation. Owns #72, #76, #77, #80, #81.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#72
- GitHub: Tamdoma/tamdoma-framework#76
- GitHub: Tamdoma/tamdoma-framework#77
- GitHub: Tamdoma/tamdoma-framework#80
- GitHub: Tamdoma/tamdoma-framework#81
- Operator: 2026-09-28 "go, create the handoff structure", "for everything needed"

## Source: Tamdoma/tamdoma-framework#72
# write-satellite-content emits footer-position client links as bare, context-free <footer><a> blocks after the article body

Source: Tamdoma/tamdoma-framework#72
URL: https://github.com/Tamdoma/tamdoma-framework/issues/72

Unverified intake.

## Observation
`write-satellite-content` emits every footer-position client link as a bare, context-free block appended after the article body.

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `clientLinkSource()` returns `<footer><a href="URL">ANCHOR</a></footer>` for `position: "footer"`, and `injectClientLink()` appends it to the end of the body.
- `subroutines/finalize/link-plan-injection.md` says "place the link in the template footer", but nothing in `dev-build-astro` consumes a footer client link, so the build renders it inline as a lone link under the article's last paragraph.
- With naked-URL anchor types the page ends in nothing but a raw URL. Examples:
  - site-3 `/peels-and-sensitive-skin/gentle-exfoliation-versus-chemical-peels/` ends with the bare text `https://myethosspa.com/services/chemical-peels/`.
  - site-4 `/why-this-site-exists/` ends with a lone "a Hoboken aesthetics practice".
- 129 pages across 10 sites carry the identical `<footer><a>` pattern. This is both a reader-facing defect (a stray link with no sentence) and a cross-site footprint (the same structural tell on every footer-position page network-wide).

Operator report during localhost review, 2026-09-25: "What's the point of this link just sitting there like this at the very bottom of the page?"

## Location
satellite-network blueprint, release 44612466. `write-satellite-content` (`finalize/link-plan-injection`, `scripts/content-weaver-contract.ts`) and its interaction with `dev-build-astro` (`per-site-build`). Observed on network `hoboken-nj-aesthetics-2026-q3`.

## Reproduction
Weave any satellite site whose `04-content/link-plan.json` has pages with `client_link.position: "footer"`, then build it with `dev-build-astro`. Every such page ends with a standalone `<footer><a>…</a></footer>` under the last paragraph. Seen on all 129 footer-position pages across the 10 sites.

## Expected behavior
A footer-position client link is either:
- rendered by the build inside the site's footer chrome, or
- woven by the writer into a short contextual sentence that varies per page and relates to the anchor and target.

It is never emitted as an unexplained standalone link.

## Urgency
Every footer-position page shows a stray link or raw URL to readers, and all of them share one structural footprint across the network. Workaround: an operator-side targeted re-weave that wraps each footer link in a contextual sentence.

## Source: Tamdoma/tamdoma-framework#76
# write-satellite-content uses the fetched page <title> verbatim as dilutor anchor text ("Home - LA Conservancy", "Attention Required! | Cloudflare")

Source: Tamdoma/tamdoma-framework#76
URL: https://github.com/Tamdoma/tamdoma-framework/issues/76

Unverified intake.

## Observation
Every dilutor (outbound authority) link on every satellite page uses the target page's raw HTML `<title>` as its visible anchor text.

- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` sets `anchor_text: dilutor.title` (around line 152).
- `scripts/content-weaver-contract.ts` `injectDilutors()` replaces `[[DILUTOR_PLACEHOLDER_N]]` with `[${dilutor.title}](${dilutor.url})` (around line 222).

The result in reader-facing prose looks like this:

- `[Home | USC Libraries](https://libraries.usc.edu/)`
- "Home - LA Conservancy"
- "KCRW 89.9FM | Music, NPR News, Culture Los Angeles | KCRW"
- "Getty: Resources for Visual Art and Cultural Heritage"
- "santamonica.gov - Home Page"
- "California Academy of Sciences - Aquarium in San Francisco"
- "Attention Required! | Cloudflare", a bot-challenge interstitial captured as the title (2 occurrences)

On this network, 264 dilutor anchors contain a `|` title separator. Because the dilutor pool is shared, the identical title strings repeat across sibling sites. For example, "Home - LA Conservancy" appears on sites 3, 8 and 9, and "KCRW 89.9FM | …" on sites 4, 8 and 10.

This was flagged by the content weaver itself in its site-1 log ("Dilutor anchors are the full page titles from dilutors.json; some are 20-word news titles and read heavily"). The operator put it on the pre-launch fix list.

## Location
satellite-network blueprint, release 44612466. `write-satellite-content` (`scripts/per-site-dispatch.ts`, `scripts/content-weaver-contract.ts` `injectDilutors`), fed by the dilutor pool's `title` field. Observed on network `my-aesthetic-doctor-2026-q3`, all 10 sites.

## Reproduction
Weave any satellite site whose handoff has `dilutors_by_slug` entries, then build it. Every dilutor link's text equals the fetched `<title>` of its target. This happens on every dilutor link.

## Expected behavior
Dilutor anchors read as natural prose, such as "the LA Conservancy" or "KCRW", and vary with the sentence and the site. Interstitial or error-page titles (Cloudflare challenge, 403, "Just a moment…") are never used as anchor text.

## Urgency
Readers see it on every page, and it's a cross-site footprint: identical long title strings linking to the same URLs on several sibling sites. Workaround: a manual rewrite of the anchor texts per site before launch.

## Source: Tamdoma/tamdoma-framework#77
# write-satellite-content review page kinds print raw source URLs in code spans inside reader prose ("Google rating (`https://www.google.com/maps/...`)")

Source: Tamdoma/tamdoma-framework#77
URL: https://github.com/Tamdoma/tamdoma-framework/issues/77

Unverified intake.

## Observation
On the review_or_comparison sites, every sourced provider fact renders with its full source URL printed inline as a monospace code span in brackets, instead of as a link on the words.

Examples as built:

- `That provider's Google listing showed a rating of 5 from 216 reviews when the dossier was compiled (`https://www.google.com/maps/place/My+Aesthetic+Doctor/@34.0768116,-118.3238246,17z/data=!3m1!4b1!4m6!3m5!1s0x80c2b9bfcd7cb457:0x2f2efef5b51b684d!8m2!3d34.0768116!4d-118.3238246!16s%2Fg%2F11h4l0w_kp `).`
- Table cell: `Stated on its website: a physician gives every treatment (`https://www.bhaesthetics.com/ `)`
- `ZAVANT Aesthetics, Google rating (`https://www.google.com/maps/place/ZAVANT+Aesthetics/...`)`

Scale on this network: 309 occurrences in 37 content files across all three review sites (site-6 13 files, site-7 10, site-8 14). They also carry into the build's data JSON, and on site-7 into JSON-LD strings. Each URL keeps a trailing space inside the backticks.

The prose rule in `subroutines/targeted/page-kind-provider_review.md:20`, `page-kind-topn_list.md:19` and `page-kind-comparison.md:20` reads:

> a number, date, or named credential about a provider appears only with its `source_url` in the same sentence or a footnote line `Source: <url>, <observed_at>`

It gives no rendering form for the URL, and every generated page chose a bracketed code span.

Operator report during localhost review, 2026-09-25: "Google rating (https://www.google.com/maps/place/My+Aesthetic+Doctor/...) -> why are links laid out in full and not just linked to the words in front of the brackets?"

## Location
satellite-network blueprint, release 44612466. `write-satellite-content` targeted page kinds `provider_review`, `topn_list` and `comparison`. Observed on network `my-aesthetic-doctor-2026-q3`, sites 6, 7 and 8.

## Reproduction
Weave any review_or_comparison satellite site from a provider dossier, then build it. Sourced facts render as `(`<url> `)` code spans. This happens on every sourced fact.

## Expected behavior
Source citations render as ordinary links on the phrase they support, for example "[216 Google reviews](url)" or "[its website](url)", or as a readable footnote. Raw URLs never appear as visible body text. Also, a citation of the client's own domain never pushes a page over its client-link budget.

## Urgency
It's visible on every review, list and comparison page and looks broken to readers. Workaround: a manual rewrite of every citation into a linked phrase, in both the content md and the build data/schema JSON.

## Source: Tamdoma/tamdoma-framework#80
# write-network-link-plan gives every page on every satellite exactly one client link, most of them footer-position, so the whole network links to the client from 100% of its pages

Source: Tamdoma/tamdoma-framework#80
URL: https://github.com/Tamdoma/tamdoma-framework/issues/80

Unverified intake.

## Observation
`write-network-link-plan` plans exactly one client link for every page of every satellite site, in either footer or body position. `SKILL.md:112` says:

> every page receives exactly one `client_link` with `position: "footer" | "body"`

For local_qa, the rule is that `topic_cluster`/`geo_cluster` are "always footer-only" and every non-selected question page is "footer-only".

On network `my-aesthetic-doctor-2026-q3` the result is that all 207 content pages across 10 sites link to the client domain, 1 link per page. Most of those links are footer-position. Counted in the built HTML as links rendered after `</main>` versus inside it:

| Site | Footer | Body |
|---|---|---|
| site-1 | 8 | 6 |
| site-2 | 10 | 7 |
| site-3 | 10 | 7 |
| site-4 | 7 | 5 |
| site-6 | 8 | 7 |
| site-7 | 6 | 6 |
| site-8 | 9 | 7 |
| site-9 | 34 | 16 |
| site-10 | 25 | 11 |

site-5's footer links had already been moved into body text by hand before this count.

So the network shows the same two signals on every site:
- a link to one domain from 100% of pages
- the majority of those links in a footer slot

No per-site variation in link density, and no pages without a client link, are available as plan outputs.

Operator question during localhost review, 2026-09-25: "How come all 10 sites have the money site link in the footer? Is that how it should be? Or should the money site links exist in subtle places across internal pages on most and only live in a couple of site's footers?"

This is related to #72 but separate from it. #72 covers how a footer-position link is rendered (a bare `<footer><a>` block). This report covers the plan itself: link coverage of every page, and the footer share.

## Location
satellite-network blueprint, release 44612466. `write-network-link-plan` (`prep/select-eligible-pages`, `SKILL.md` output contract for `04-content/link-plan.json`). Observed on network `my-aesthetic-doctor-2026-q3`, all 10 sites.

## Reproduction
Run write-network-link-plan for any satellite site, then weave and build it. Every page carries one client link, and the pages that aren't selected for body position get footer position. This happens on every site.

## Expected behavior
The plan can leave pages with no client link, and it varies link density across sites. Contextual body links on topically relevant pages are favoured, and footer placement is limited to a minority of sites and pages, so the network does not show one uniform "every page links to the client" pattern.

## Urgency
It's a network-wide footprint on every page, and footer placements carry little value. Workaround: a manual per-site re-plan that keeps in-body links on a relevant subset of pages and removes the rest, before launch.

## Source: Tamdoma/tamdoma-framework#81
# Footer-position client links render as the same set-apart end-of-article note on every satellite site

Source: Tamdoma/tamdoma-framework#81
URL: https://github.com/Tamdoma/tamdoma-framework/issues/81

Unverified intake.

## Observation
Footer-position client links produce the same end-of-article pattern on every satellite site.

- **How the link is injected.** write-satellite-content's link-plan injection (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:158`) appends each footer-position client link to the page Markdown as a literal `<footer>` element: `<footer><a href=...>anchor</a></footer>`. The writer then expands it to `<footer><p>sentence with link</p></footer>`.
- **How often.** With the default `body_link_rate_per_site` of 0.4 (write-network-link-plan `prep/select-eligible-pages`), roughly 60% of each site's pages end this way. On network hoboken-nj-aesthetics-2026-q3 it is 129 of 191 pages across the 10 sites:

  | Site | Footer-position pages |
  |---|---|
  | site-1 | 10 of 16 |
  | site-2 | 11 of 18 |
  | site-3 | 9 of 15 |
  | site-4 | 7 of 11 |
  | site-5 | 7 of 12 |
  | site-6 | 32 of 41 |
  | site-7 | 8 of 13 |
  | site-8 | 8 of 14 |
  | site-9 | 11 of 18 |
  | site-10 | 26 of 33 |

- **How the builds render it.** The Markdown carries a semantic `<footer>`, so all 10 per-site builds rendered it as a set-apart note after the article. Their class names include coda, endnote, closing, filed-note, signoff and postscript, and most add a divider, mark or icon. That note holds the page's only link to the client.
- **The operator saw it during the 2026-09-26 localhost review.**
  - On sites 3, 4 and 5: "The Ethos links seem to be coming from the same place on the site ... the content, and then there's a divider, and then there's an icon in the line in which Ethos is mentioned and linked to ... this looks suspicious".
  - On site 2: "every page has a link to the ethos website at the very bottom of the page".
- **The anonymizer does not change it.** `dev-anonymize-dom` only rewrites identifiers, so the structure stays.
- **Body text calls it "the footer".** This misleads readers, because the link is not in the site footer. Example: site-1 `04-content/pages/home.md:59` says "there's one Hoboken option linked in the footer." There are similar lines in site-1 `about.md`, site-4 `why-this-site-exists.md` and site-10 `our-story.md`.

## Location
- Blueprint: satellite-network, release 44612466.
- Skills: write-satellite-content (`finalize/link-plan-injection`, `scripts/content-weaver-contract.ts`), write-network-link-plan (`prep/select-eligible-pages`, `body_link_rate_per_site`), and dev-build-astro per-site builds.
- Network: hoboken-nj-aesthetics-2026-q3.

## Reproduction
1. Run the satellite-network blueprint with the default `body_link_rate_per_site` of 0.4.
2. Build the sites.
3. Open any footer-position page on any site. The article ends with a separate `<footer>` block containing one sentence and the client link.

This happens on all 10 sites.

## Expected behavior
- Footer-position links should not produce the same structural and visual marker on every site. For example, they could be emitted as an ordinary closing paragraph, or placed in varied positions.
- The body/footer ratio should not leave most pages ending on a client link.
- A network audit check should flag an end-of-article client-link block that the sites share.
- Written copy should not call the link "the footer".

## Urgency
- **Impact:** a visible pattern repeated on every page and every site in a network that is meant to look independent, and it survives anonymization.
- **Workaround:** the operator is unwrapping `<footer>` into a plain closing paragraph in each per-site build and rewriting the "in the footer" sentences by hand.

## Agent findings
Full drain maps: [merged](../legacy-route-retirement/slots/drain-map-merged.md), with A, B, C maps and rebuttals beside it. Framework read at 2708b59f1 on 2026-09-28. All reports came from legacy Astro runs.
- #80: plan-script criterion 6 locks exactly one primary-client referral per page. link-allocator.ts:83,216-250 makes it mandatory and assigns body or footer. site-dist.ts:173-189 plus render-page.ts:169 also put one footer client link on 100% of pages site-wide. (A,B,C)
- #81: the end-of-article note is gone on v2. The uniform site footer (copyright plus one hostname link, two footer variants in modules.json) persists. (A,B,C)
- #72: covered by satellite-build (render-page.ts:42,168-184). content-weaver-contract.ts:157-173 still emits the bare footer anchor, which v2 strips. (A,B,C)
- #76: dilutor anchor is the raw fetched title (link-allocator.ts:286-289, content-weaver-contract.ts:210). Research also accepted challenge pages as sources. (A,B,C)
- #77: page-kind-topn_list.md:19 asks for the source URL in the sentence or a footnote. Code spans are the observed output, not an instruction. (B)
- link-allocator.ts is v2 only. Legacy uses write-network-link-plan (satellite-network.md:41). (B)
