# lens-review-set merged round (A + B)

Sources: slots/lens-review-set-A.md, slots/lens-review-set-B.md. Framework HEAD 09f8b8047, Lens HEAD 84f6433a3 (B), read 2026-10-06. A verified ensure-review-link.ts:18-71 (reuse by exact normalized start URL).

Bound, not asked (A,B): publication stages the active set from selection S2. No selection: every declared candidate (missing ones stay obligations). Selection: only the selected artifact, any filename.

Route repair, binding (A,B): restore `route: default` (doctor, provision, publish; dev-lens-connector SKILL.md:102-109) on the mockup lens-client-review phase in local-business-website.md:91-94, national-brand-website.md:89-92, ecommerce-website.md:89-92, advertising-landing-page.md:69-72. e9e8fa5df set all four to `site-review`, which only registers a site host and opens a site round. The built-site review (local-business-website.md:231-236) stays site-review.
- A addition: a blueprint conformance check that a mockup-review dev-lens-connector phase's route list includes publish, so a later route edit cannot silently drop publication. B agrees (rebuttal): it checks functional inclusion of connectors/publish in the resolved publication route, keeps legal same-phase pull and earlier-phase resolve overrides (validate-handoff-schema.ts:1390-1401), and adds no Lens simulation.

Publication mechanisms, binding (B, A agrees):
- Gallery and staging read explicit active artifact identities, not a directory scan (generate-gallery.ts:14-17, stage-publish-set.ts:18-22) or round number. Imported designs keep their admitted filename.
- Review evidence is checked against the active set and its dependency closure (check-review-evidence.ts:105-131 today compares the full summary set).
- Initial-vs-refine is decided by provenance, not round > 1 (check-review-evidence.ts:82-100; publish.md:43 skips incomplete rounds and increments). An interrupted initial upload still needs initial review. An operator-made initial final.html is not a refine exemption.
- Lens stays a file transport with no count or name rule (Lens mockups.ts:66-113, 143-170). Upload mirrors and prunes (upload.ts:64-72), so a publish after selection removes excluded designs from Lens. The upload is not atomic: an interrupted upload stays unresolved.
- Pending pre-handoff proof: upload mirror/prune and review-link reuse on a disposable scoped Lens project, with cleanup (B).

## Q1 · With one active design, does the client land on a hub page or the design itself?
- 1a (recommended, B; A after B's evidence) Always one hub at /<client_slug>/ listing exactly the active designs, one card when there is one. The review link never changes through selection and refinement. Cost: one extra click.
- 1b (A's first view) Hub for several designs, direct link for one. Cost: ensure-review-link reuses only an exact start URL (ensure-review-link.ts:18-30, 45-71), so switching gallery to design to final.html creates new links and old links can point at removed files.

## Q2 · When the operator relays the client's pick, save it right away or only after annotations pull succeeds? (B)
- 2a (recommended, A,B) Save the pick through the selection script at relay, resolved against the published path/hash. Checkpoint stays pending until edits-done, pull and approval. A failed pull keeps the pick. The selection record is the authority; the orchestrator rechecks it before refine dispatch and derives the handoff's chosen_variant_path from it, with the matching annotation snapshot (whole-skill-mockup-refine.md:8-15, 82-91). A caller-supplied competing path never overrides it (B rebuttal F1). Cost: the resume view must show pick saved, annotations pending.
- 2b (B) Pull first, save pick after. A failed pull leaves the pick as a non-authoritative pending preference that the operator re-relays or confirms before the selection write; an explicit operator lock still uses the selection path. Cost: two states (preference vs selection) consumers must never confuse (B rebuttal F3).

Pitfalls avoided (A,B): excluded designs are omitted from every later publish and removed from Lens by its successful mirror, while selection alone does not revoke already-published URLs and an interrupted mirror may leave them up (B rebuttal F2); the pick resolves to published bytes, never a card number or filename; ambiguous relays or changed bytes ask the operator; selection is not approval and pull is not selection; annotation snapshots stay whole; no new Lens test suite (pre-selection-review correction).
