# Located search, other types, final shape: slot A, 2026-11-15

## Part 1
F1-F4 agree (A wrote them from the operator's answers).

## Part 2
1. Measured: P25 and the Haiku runs used `uule` in the operator's Chrome; pages showed "Buffalo, NY" and Buffalo competitors (Ehrlich, Orkin, Freedom Force, Fox), map pack matching. So `uule` already moves organic and map results in a real browser for this case (one city, one day).
2. Outside (vendor tier only, no Google doc found): DevTools/CDP geolocation override changes `navigator.geolocation`, which Google uses only after the site is granted location permission ("precise location"); vendors call it a rough check (keyword.com help, llmrefs 2026); uule shifts the pack reliably and organic usually (Linkody, SerpApi, Blumenthals; one Apify report of uule ignored). IP still counts.
3. Framework fit: blepsis `set_geolocation` exists in the connector (`Emulation.setGeolocationOverride`), so option (b) adds no mechanism; Google also needs a location permission grant (`Browser.grantPermissions`), not in the connector table today (unchecked). claude-in-chrome has no geolocation control. chrome-cdp is a global operator skill, not a framework connector.
4. Recommend: both signals together — `uule` from the office coordinates plus the CDP geolocation override at the office coordinates — only if the free proof shows the override changes anything; otherwise `uule` alone. If CDP is needed, Haiku drives blepsis by Bash (connector pattern), and the claude-in-chrome hook exception (E15d) is not needed.
5. Free proof: one phrase, four reads in one sitting: no location, uule only, geo override only (permission granted), both; compare top 8 and the location label in the footer.
6-8. National/e-commerce: defer to consultants; national = bare head terms, country-level volume, searches from the country (uule country or none); e-commerce = category head terms distinct from product terms (ecommerce-keywords keyword-ownership).
