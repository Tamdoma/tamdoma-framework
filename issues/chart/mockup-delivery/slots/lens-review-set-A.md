# lens-review-set: A view (HEAD 09f8b8047, read 2026-10-06)

Evidence
- e9e8fa5df ("name explicit routes on every routed phase") set the mockup lens-client-review phase to `route: site-review` in four blueprints: local-business-website.md:94, national-brand-website.md:92, ecommerce-website.md:92, advertising-landing-page.md:72. Before it the phase had no route and ran `default` (doctor, provision, publish; dev-lens-connector SKILL.md:102-109). site-review registers a site host and opens a site round, no publish. The real site review phase (local-business-website.md:232-235, scope site-review) is correct.
- Publish reads a directory census, not the active set: generate-gallery.ts:15-16 links every .html in the dir; stage-publish-set.ts:6,22,99-112 stages variant-*.html on round 1, final.html on loop rounds. check-review-evidence.ts requires summary accepted plus hashes.
- Client pick today: the operator relays the chosen variant at the checkpoint; mockups-refine receives `chosen_variant_path` on its handoff (local-business-website.md:833). This is a second selection channel beside selection S5's selection script.

Options
Q1 route repair
- 1a (recommended) Mockup lens-client-review declares `route: default` in all four blueprints, plus a blueprint conformance check that every dev-lens-connector phase whose purpose is mockup review routes through publish (fixture replay of the dispatched route list). Cost: one check to maintain.
- 1b Name a new explicit route `mockup-review` (doctor, provision, publish) and keep `default` only as fallback. Cost: rename churn, same fix.
- 1c Add publish to the site-review route. Rejected: site review would publish mockups.
Q2 what Lens shows
- Bound by selection S2: publish stages the active set. No selection: all N planned designs plus gallery. Selection: only the selected design.
- 2a (recommended) With one active design, the review link opens that design directly, no gallery. Cost: gallery and single-design paths differ in start_url.
- 2b Always a gallery, even with one link. Cost: one extra click for the client, simpler code.
Q3 client pick
- Binding (no question): a client pick relayed at the checkpoint is recorded through the selection script (S5), and refine reads the selection record instead of a separate chosen_variant_path. With one active design there is nothing to pick.

Pitfalls
- Publishing a directory census leaks dropped designs to the client.
- A selection after publish must republish or the client sees stale designs.
