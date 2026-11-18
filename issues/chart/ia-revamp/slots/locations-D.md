# Locations and landing pages: slot D

2026-11-15. No paid call, no browser call, no `.env` opened. `IA` = `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-create-ia`. Fixture = the Buffalo records, read only.

## 1. Landing pages

- 1.1 Single location: the homepage is the GBP landing page and holds "<business type> <city>" (intake Rule 1, Path A). No locations hub (`IA/subroutines/mapping/plb-locations.md`, PLB-1).
- 1.2 Multi-location: each office's location page is its GBP landing page and holds "<business type> <office city>" (Path B). The homepage holds the broad term with no office city, or it would duplicate the head office's page.
- 1.3 A locations hub exists when two or more location pages exist. It carries `-`.
- 1.4 Risk to record per client: the live profile may link to the homepage today. Sterling Sky advises checking which page ranks best before moving the link (Rule, 2023-02-13, paraphrased from a search summary). The fixture's own consultant file recommends keeping the Buffalo link on the homepage.

## 2. Two offices in one city

- 2.1 Pick: both profiles link to the one city location page, which lists both offices. Measured case: "Both listings linked to the same page.", "Each location kept its own unique address and phone number", and Google did not flag them (Hawkins, Sterling Sky, 2025-03-31). No second phrase is needed.
- 2.2 Against it: Google asks for "a website that represents your individual business location" (Business Profile guidelines).
- 2.3 If separate pages stay: the second page holds "<business type> <neighborhood>" only when the neighborhood has a place-name entry and passes the S7 test like a town. Otherwise it holds a navigational phrase, "<profile name> <neighborhood>".
- 2.4 Never "near <landmark>". Its results depend on where the searcher stands (my reasoning).

## 3. Service-area profile

- 3.1 A hidden-address office still has a base town. "Whether you are a storefront or an SAB, ranking is based on the address that the business used to verify their listing with", and adding towns to the service area "will not impact rankings" (Rule, Sterling Sky, comment 2024-12-05).
- 3.2 So the landing page and query are the same as for a storefront: "<business type> <base town>". This replaces SAB-6's "[business type] [county] ([base location])".
- 3.3 County pages go. Towns without an office follow S7, the same test as for storefronts.
- 3.4 The place-name read uses the base town. The operator confirms it, because the listing shows no address.
- 3.5 This removes the split. One local process serves both kinds. Address shown or hidden becomes a per-office fact that only decides whether the page prints the street address. Google: a service-area business "should hide your business address from customers".
- 3.6 Source of that fact: the saved `business-info` answer has an address or none. Today `IA/subroutines/detection/business-type.md` guesses one type per business from description words. The fixture is labelled PLB while its technicians travel, and Sanborn's listing hides the address.

## 4. A town claimed by two offices

- 4.1 The records decide. Each office folder lists its towns (`locations/<office>/geo-areas.md`).
- 4.2 A town listed under two offices is a blocking finding in the existing duplicate step, shown at IA's checkpoint. The fixture has this case: Wheatfield and Williamsville conflict between the client sheet and the old site.
- 4.3 The town read is evidence for the operator, not the decider. GBP service areas are not evidence (3.1).

## 5. Changes, risks, check

- 5.1 `IA/kit/process-local.md`:
  1. PLB-1 counts office cities and reads address shown per office.
  2. PLB-4 hub rule as 1.3.
  3. SAB-2 county mapping removed.
  4. SAB-4 ask replaced by S7.
  5. SAB-5 county pages become town pages.
  6. SAB-6 formulas become the PLB-5 forms.
  7. Checklist line "Service areas same as physical location (should be one level up)" removed.
- 5.2 `plb-locations.md`: PLB-1 and Keyword Assignment as above. `sab-service-areas.md` keeps only SAB-1 (base town), or merges into `plb-locations.md`.
- 5.3 Could break:
  1. A hamlet base town (Sanborn) may have no place-name entry, and S10 then stops every read for that office. The operator needs a way to name the listed place to use.
  2. The fixture lists 25 towns, so town reads may pass the search limit.
  3. Buffalo and Sanborn share one phone number, which weakens the identity check.
- 5.4 Free check on the fixture: list each office's base town, address state from the saved `business-info` proof, and its towns. Expect the two-office town conflict to be flagged and the town-read count printed against the limit.

## Challenges

- C1 (brief Q2, "each needs its own GBP landing page"): the measured case shows one shared page works (2.1).
- C2 (Path B): moving a ranking profile's link off the homepage is a risk to check per client (1.4).

## Sources

- https://www.sterlingsky.ca/google-business-profile-landing-pages/
- https://www.sterlingsky.ca/expand-in-a-large-city-without-hurting-seo/
- https://www.sterlingsky.ca/hiding-address-google-business-ranking/
- https://support.google.com/business/answer/3038177?hl=en
