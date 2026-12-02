# 2026-09-30: offer-output fixtures must exercise the downstream readers

## Case

`offer-join-deploy` initial review B at `62e214d468e5518fb52a7710ec79e7c375843562`. The privacy and scoping fixture runners implemented independent models of agent procedures and checked that documentation contained selected literals. They reported success without passing their output through the deployment gate or font verifier.

## Evidence

- Reservation omits `/<slug>/privacy`, but assembly requires that route when vendors or purposes differ. A real `reserveOffer` followed by real `captureSite`/`compareSites` rejected `/offer-b/privacy` as undeclared.
- Font setup writes `src/offers/<slug>/font-delivery.json` and claims the verifier consumes it. The real `checkFontDeliveryEvidence` still reads only the project-root note. A scoped-note fixture returned `Missing note: font-delivery.json not found at project root`.
- The existing model fixtures verify their own writes and documentation substrings, so neither reader disagreement is observable in those fixtures.
- Full framework checks still passed: parity 17/17, contracts ok, selftest 1,974/1,974.

## Learning

When a writer introduces scoped output, run the smallest representative generated output through the actual downstream reader. Test the privacy split through reservation plus the gate, and scoped font evidence through the font checker. An independent model and matching documentation literals cannot prove writer/reader agreement.

## Repair round 2 evidence

At `6908d25f4297adcaeb0f5884e5cf6a6297fb0689`, the real font checker reads the root note plus the currently checked offer note, while scanning all built CSS. A hub with root `HubFont`, scoped offer-a `OfferAFont`, and scoped offer-b `OfferBFont`, each with declared and built faces/files, fails offer-b checking because `OfferAFont` is undeclared in the reader's partial inventory.

The new merged-note test passes with a root font and one scoped offer. That is not the two-scoped-offer target. A reader that scans the whole hub must obtain the corresponding whole declaration inventory, or narrow its scan to the declared scope. Verify the target number of scoped participants through the actual reader, and retain a genuinely undeclared-family failure case.

Applied 2026-12-01 by .claude/skills/dev-build-astro/scripts/lib/architecture/css-checks.js:244-248: the font reader merges root, bound-offer and every sibling offer note; the two-scoped-offer case runs under test:font-delivery at merge verify
