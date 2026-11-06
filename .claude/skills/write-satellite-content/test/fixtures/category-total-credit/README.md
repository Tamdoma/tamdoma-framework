# category-total-credit fixture

Recorded replay input for the category-total claim-binding exemption
(Tamdoma/tamdoma-framework#566, leaf `ranking-label-total/category-total-credit`).

- Source: `MDConsultingNY/apollo-house` @ `dcd1aaac3156c0f7cee59f942e2a82b885a561d4`,
  network `apollo-house-nyc-2026-q4`, captured read-only 2026-11-06 with
  `gh api "repos/MDConsultingNY/apollo-house/contents/<path>?ref=dcd1aaac3156c0f7cee59f942e2a82b885a561d4" -H 'Accept: application/vnd.github.raw'`
  for `<path>` under `seo/satellite-network/apollo-house-nyc-2026-q4/`:
  `00-network/providers.json`, `site-5/04-content/pages/testosterone-clinics-new-york-reviewed.md`,
  `site-5/04-content/pages/apollo-house.md`,
  `site-7/04-content/pages/prp-or-microneedling-renewal.md`.
- `pages/`: the three committed pages verbatim (with `Source:` lines).
- `pages-source-removed/`: declared derivatives — whole `Source:` lines deleted, nothing else.
- `excerpts/<slug>/<NN>.md`: every sentence that prints the figure `15`, under
  its enclosing headings, `Source:` lines absent. Each is a verbatim slice of
  the committed page.
- `bindings/<slug>.json`: REBUILT bindings — per-page evidence files are not in
  the source repo, so each binding copies `provider`, `dossier_ref` kind and
  key, `source_url` and `observed_at` from the dossier entry the page cites
  (ranking evidence, google_rating, google_review_count, fact claims).
- `expected.json`: the frozen outcome matrix. `before` = the check at
  `framework b30897538c`; `expected` = the outcome with the exemption; each
  computed once during plan.synthesis by replaying the real check and a scratch
  copy carrying the planned exemption. `no_total` = the outcome under the
  criterion-3 mutation (criterion `google_rating`, derived label `Google rating`
  — no "of N" anywhere), where exempting nothing makes today's outcome the
  expectation.

`dilutor_urls` per page record the off-site link targets the committed page
carries; excerpt runs pass `dilutorUrls: []` because an excerpt is not a page.
