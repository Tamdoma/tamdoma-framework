# N2 — deliberate-break: offer_slug guards inverted

Scratch doc set: .tmp-f2/N2/scratch-docs/. Applied diff in scratch-*.diff: "When offer_slug is bound" -> "When offer_slug is absent" in all four entries.

Re-ran C3 inputs (offer_slug="f2-offer" bound; full integrations) against the scratch prose.

## Observed (wrong outcome, as expected)
- consent-lifecycle: guard requires offer_slug ABSENT; offer_slug is bound -> guard false -> entry proceeds, emits granted default.
- ga4-direct: same -> proceeds; container.type=ga4-direct -> installs Analytics.astro and edits layout.
- gtm: proceeds -> container.type not gtm -> self-ends (unrelated guard still works).
- apply-config: proceeds -> resolves G-F2PROOF123 -> writes analytics.public.json -> DONE.

## Artifacts written despite bound offer (wrong)
- src/components/Analytics.astro, src/data/analytics.public.json, layout diff — all retained here.
- Build exit 0; verify-analytics-id "ok" (id=G-F2PROOF123 in dist), verify-consent-lifecycle "ok" — verifiers can't see offer_slug; only the prose guards stop this install. Confirms the bound-offer no-op lives in the four guard sentences alone.
