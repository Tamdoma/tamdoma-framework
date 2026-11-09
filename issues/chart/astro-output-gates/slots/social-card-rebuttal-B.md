# social-card: disagreement-only rebuttal B

2026-11-08. Read only social-card-merged.md for this exchange, using retained evidence from the blind notes.

## Misstatement of B

none.

## Remaining disagreements

- **R14. Name the authoritative origin record separately for each runtime.** Q2 says the gate resolves against “the build-origin site/base.” For EmDash, using dist-emdash/.build-origin.json would contradict Q3's pinned production URL identity. Retained source evidence F13 shows crawl-compare writes that record's site as the transport origin, often localhost, while conversion pins SEO URLs to the approved static origin. The R10 summary states the right distinction but leaves the actual policy source unnamed. Specify the static output's validated URL policy for Astro and the same approved static policy used by conversion for EmDash. The crawl record remains transport/build evidence. Test production-host metadata through a localhost crawl with production requests disabled.

  Evidence: previously inspected dev-build-emdash/scripts/crawl-compare.ts main, scripts/lib/convert-shared.ts readBuildOrigin, and scripts/lib/offer-routes.ts pinSiteUrl. Tier: better-than-training. Date: 2026-11-08.

- **R15. “Works for every brand” is not established by the font measurements.** I accept A's reported result that the tested Fontsource WOFF/WOFF2 inputs were ignored. It removes those inputs as a proven font solution. It does not prove that a consumer machine's default sans can render every brand's script. Wrapping or scaling text cannot supply missing glyphs. Remove the universal claim and require a rendered check of the actual site name, including the relevant non-ASCII script, in the supported execution environment. The default card must contain readable brand text. Do not add a new font-management subsystem on the strength of this concern.

  Evidence: A's measurement as summarized in Q1 establishes byte equality for the tested font inputs. My F16 probe rendered only “Social card probe” and explicitly did not establish font portability. The missing-glyph concern is an inference from those measurement limits, not a newly reproduced failure. Tier: better-than-training for the measured results, design inference for the coverage limit. Date: 2026-11-08.

## Parts accepted

- **A's font measurement:** none beyond R15's limit on the conclusion. Brand-font fidelity is not necessary to fix missing social previews. System sans is acceptable when the actual card renders correctly.
- **Two-leaf split:** none. The proposed static leaf creates the shared checker and generated default that the EmDash leaf consumes, so blocked-by static is a real dependency. This differs from the rejected dependency on the raster-rule leaf. Both leaves remain required to finish #570.
- **Other producer, gate and capture rules:** none.
