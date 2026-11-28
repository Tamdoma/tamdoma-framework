# Brief: contact-forms-take-a-message

## What

The satellite contact draw hands a site only a contact field profile that has a `message` field. Profiles stay unique across a network while an unused drawable profile remains; past that, the `(field_profile, layout)` pair stays unique. One drawable-pair helper feeds the draw, the peer reservations, both `CONTACT_PAIRS_EXHAUSTED` guards and the sitemap fallback. The five no-message profiles stay in the catalog so recorded pairs and built sites still resolve.

## Why

Tamdoma/tamdoma-framework#866: three of ten contact pages invited a typed question while their drawn form had no box to type it in. The draw picked from all 16 profiles, five of which have no `message` field.

## Done-criteria

1. A network draw at each configured size (5, 10 and 15 sites, `package.size`) gives every site a contact pair whose profile has a `message` field; at 11 sites or fewer no two sites share a profile; above 11 no two sites share a `(field_profile, layout)` pair. Proof: the leaf's own test of `previewSiteDraws`/`drawContactPair` with the real catalog at size 15 (must pass) and with a too-small drawable pool (must get `CONTACT_PAIRS_EXHAUSTED`), reading the drawable set from the catalog, never a hand-copied list.
2. `CONTACT_PAIRS_EXHAUSTED` in `site-draws.ts` and `network-plan.ts` fires exactly when sites exceed the drawable pair count, and a 15-site network previews and plans without it. Proof: the same own test plus the `network-plan.ts` path.
3. A peer site holding `(p, stacked)` blocks profile `p` for the next site while unused drawable profiles remain, and blocks only `(p, stacked)` after. Proof: own test through `peerDrawState` and the reservation path.
4. A recorded contact pair naming a no-message profile replays unchanged through `recordedContactPair`, and `check-site-design.ts`, `design-prep.ts` and `site-package-render.ts` still resolve it by id. Proof: own test on a recorded pair.
5. The `generate-sitemap.ts` `buildPages` fallback takes its pair from the drawable-pair helper, so it never names a no-message profile. Proof: own test.
6. The plumbing plan baseline (`plumbing-plan-baseline.json`) is re-recorded by the capture its `_note` names (stage snapshot, seed eligibility, `runPlan`, sha256 each artifact file), with one `_note` line stating which drawn `contact_pair` fields moved. Proof: the plumbing-plan baseline comparison in the destination's checks.
7. The writer brief (`page-brief.ts`, `page-kind-contact.md`) is unchanged.
