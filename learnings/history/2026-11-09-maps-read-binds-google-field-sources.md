# 2026-11-09 — a source URL for a Google field that never came from that URL

Case: providers-maps-read implement/check.review, framework leaf, commits `7474f8fd05`..`6ce5b95936`.

Evidence: recorded provider observations carried `google_rating.source_url` values like `https://maps.example/biz/<slug>` while `google_business_profile` pointed at the real Maps listing — the rating's cited source was a URL the pipeline never opened. Downstream `claim_binding` resolution (`content-weaver-contract.ts` `resolveBinding`) trusts `binding.source_url === measurement.source_url` for crediting, so the stale source both misattributed the fact and silently broke every binding when the read URL became the true source. The readable-outbound-links e2e fixtures needed binding source_urls and `gbp.value` re-pointed to the read URL, not the old profile-domain URLs.

Learning: a sourced field's `source_url` must name the URL the value was actually read from. When a new read source replaces a provisional one (here, the headed Maps read replacing WebSearch capture), every downstream fixture, evidence binding and expected dossier that cites the old source fails its equality check — re-derive them from the build, don't hand-edit one field. The binding check `source_url === read.url` (`assertMapsReadConsistent`) is the mechanical guard for product input; fixture updates are the repair surface for test data.

Applied 2026-12-01 by .claude/skills/arch-discover-providers/scripts/build-providers.ts:171-204 halts PROVIDER_MAPS_READ_INVALID on a Google field source_url that differs from maps_read.url, and .claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:890 throws CLAIM_BINDING_UNKNOWN_FACT on a mismatch
