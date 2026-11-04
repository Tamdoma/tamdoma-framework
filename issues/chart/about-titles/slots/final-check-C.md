# Slot C final check: final-shape.md, 2026-11-03

- K1 holds. Verified: 4 about pages (sites/site-1/awards-and-recognition, site-2/licensed-bonded-and-insured, site-3/our-story, site-4/licenses-certifications-and-insurance, all `kind: about` front matter); README:60-61 records 04-content/07-build as recorded inputs with no capture command; Command inventory lists only the fixture spine and a consumed G23 homepage-chain capture. My earlier "one recorded about page" note was wrong; the re-record scope is 4 sites plus any brief carrying the title via link anchor or child titles.
- K2 holds. prepare-briefs.ts:950 copies `editorial_identity` wholesale; page-brief.schema.json:136-138 forbids added properties, so explicit projection is required and other brief bytes stay unchanged.
- K3 holds. site-draws.ts:857-858 passes a thin `{persona_id, brand_archetype}` stub while generate-sitemap.ts:756 prefers `input.persona` over the path; the preview sitemap cannot see `editorial_identity`, so the leaf must own the preview change or preview and committed titles diverge.
- K4 holds. Optional field, no version bump: correct disposition of recorded 1.0.0/1.1.0 personas.
- K5 holds. pagesHash covers display_title (dilutor-contract.ts:151-161); snapshot titles keep it stable on recorded replans, worth proving.
- K6 holds. Normalization pinned.
- K7 holds. link-allocator.ts:174, :287 consume display_title.
- K8 holds. Arithmetic consistent (1 proof + at most 4 weaves + at most 2 reruns = 7); G23 is marked consumed in README :123-124, so the new grant literal is required.
