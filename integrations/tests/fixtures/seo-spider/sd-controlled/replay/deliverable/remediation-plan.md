# Remediation Plan — sd-controlled replay

Triage of `integrations/tests/fixtures/seo-spider/sd-controlled/replay/deliverable/findings.json` per validation/spider-findings-triage. Counts below are classification output, not dedup.

## Errors

- `structured-data-detail` http://localhost:18765/about?x=1&y=two: bogusProperty (JSON-LD) [Schema.org]: 'http://schema.org/bogusProperty' property is not defined by schema.org [version 30.00]
- `structured-data-detail` http://localhost:18765/: Offer (JSON-LD) [Google Product Snippet]: Offer must contain either schema:price or schema:priceSpecification/schema:price. in 'Offer'
- `structured-data-detail` http://localhost:18765/: bogusProperty (JSON-LD) [Schema.org]: 'http://schema.org/bogusProperty' property is not defined by schema.org [version 30.00]
- `structured-data-detail` http://localhost:18765/: Offer (JSON-LD) [Google Product Merchant Listings]: 'http://schema.org/priceCurrency' or 'http://schema.org/priceSpecification' property is required for 'Offer'
- `structured-data-detail` http://localhost:18765/: Product (JSON-LD) [Google Product Merchant Listings]: 'http://schema.org/name' property is required for 'Product'
- `structured-data-detail` http://localhost:18765/: Product (JSON-LD) [Google Product Merchant Listings]: 'http://schema.org/image' property is required for 'Product'
- `structured-data-detail` http://localhost:18765/: Product (JSON-LD) [Google Product Snippet]: 'http://schema.org/name' property is required for 'Product'
- `structured-data-detail` http://localhost:18765/: Offer (JSON-LD) [Google Product Merchant Listings]: 'http://schema.org/price' or 'http://schema.org/priceSpecification' property is required for 'Offer'

## Warnings

- `schema-review` site: self-rating — the LocalBusiness aggregateRating 5 with 40 reviews appears on http://localhost:18765/ and http://localhost:18765/about?x=1&y=two; the rating may be self-assigned and needs review (evidence: id https://test.local/#biz)
- `schema-review` site: hours-conflict — one identity (id https://test.local/#biz) carries two normalised hour sets, Mo-Fr 09:00-17:00 on http://localhost:18765/ and Mo-Fr 08:00-18:00 on http://localhost:18765/about?x=1&y=two; needs review
- `schema-review` site: incomplete-entity — the main LocalBusiness is missing geo, openingHoursSpecification, priceRange, telephone, url on http://localhost:18765/ and http://localhost:18765/about?x=1&y=two; needs review

- `structured-data-summary` http://localhost:18765/: Errors 2, Warnings 0, Rich Result Errors 6, Rich Result Warnings 16; Total Types 5, Unique Types 5: AggregateRating, LocalBusiness, Offer, PostalAddress, Product; Rich Result Features 5: Google Aggregate Rating, Google Local Business Listing, Google Organization, Google Product Merchant Listings, Google Product Snippet
- `structured-data-summary` http://localhost:18765/about?x=1&y=two: Errors 1, Warnings 0, Rich Result Errors 0, Rich Result Warnings 7; Total Types 3, Unique Types 3: AggregateRating, LocalBusiness, PostalAddress; Rich Result Features 3: Google Aggregate Rating, Google Local Business Listing, Google Organization
- `data_not_available` site: content export absent
- `data_not_available` site: pagination export absent
- `data_not_available` site: hreflang export absent
- `data_not_available` site: javascript export absent
- `data_not_available` site: pagespeed export absent

## Info

- `structured-data-detail` http://localhost:18765/rdfa: Organization (RDFa) [Google Organization]: 'http://schema.org/address' property is recommended for 'Organization'
- `structured-data-detail` http://localhost:18765/about?x=1&y=two: PostalAddress (JSON-LD) [Google Organization]: 'http://schema.org/addressCountry' property is recommended for 'PostalAddress'
- `structured-data-detail` http://localhost:18765/about?x=1&y=two: PostalAddress (JSON-LD) [Google Organization]: 'http://schema.org/postalCode' property is recommended for 'PostalAddress'
- `structured-data-detail` http://localhost:18765/about?x=1&y=two: LocalBusiness (JSON-LD) [Google Local Business Listing]: 'http://schema.org/geo' property is recommended for 'LocalBusiness'
- `structured-data-detail` http://localhost:18765/about?x=1&y=two: LocalBusiness (JSON-LD) [Google Local Business Listing]: 'http://schema.org/priceRange' property is recommended for 'LocalBusiness'
- `structured-data-detail` http://localhost:18765/about?x=1&y=two: LocalBusiness (JSON-LD) [Google Local Business Listing]: 'http://schema.org/telephone' property is recommended for 'LocalBusiness'
- `structured-data-detail` http://localhost:18765/about?x=1&y=two: LocalBusiness (JSON-LD) [Google Local Business Listing]: 'http://schema.org/url' property is recommended for 'LocalBusiness'
- `structured-data-detail` http://localhost:18765/about?x=1&y=two: LocalBusiness (JSON-LD) [Google Local Business Listing]: 'http://schema.org/openingHoursSpecification' property is recommended for 'LocalBusiness'
- `structured-data-detail` http://localhost:18765/micro: Product (Microdata) [Google Product Snippet]: 'http://schema.org/review' property is recommended for 'Product'
- `structured-data-detail` http://localhost:18765/micro: Product (Microdata) [Google Product Snippet]: 'http://schema.org/offers' property is recommended for 'Product'
- `structured-data-detail` http://localhost:18765/: PostalAddress (JSON-LD) [Google Organization]: 'http://schema.org/postalCode' property is recommended for 'PostalAddress'
- `structured-data-detail` http://localhost:18765/: Offer (JSON-LD) [Google Product Merchant Listings]: 'http://schema.org/availability' property is recommended for 'Offer'
- `structured-data-detail` http://localhost:18765/: Product (JSON-LD) [Google Product Merchant Listings]: 'http://schema.org/aggregateRating' property is recommended for 'Product'
- `structured-data-detail` http://localhost:18765/: Offer (JSON-LD) [Google Product Snippet]: 'http://schema.org/availability' property is recommended for 'Offer'
- `structured-data-detail` http://localhost:18765/: LocalBusiness (JSON-LD) [Google Local Business Listing]: 'http://schema.org/geo' property is recommended for 'LocalBusiness'
- `structured-data-detail` http://localhost:18765/: Offer (JSON-LD) [Google Product Merchant Listings]: 'http://schema.org/itemCondition' property is recommended for 'Offer'
- `structured-data-detail` http://localhost:18765/: Product (JSON-LD) [Google Product Merchant Listings]: 'http://schema.org/gtin' or 'http://schema.org/gtin8' or 'http://schema.org/gtin12' or 'http://schema.org/gtin13' or 'http://schema.org/gtin14' or 'http://schema.org/isbn' property is recommended for 'Product'
- `structured-data-detail` http://localhost:18765/: PostalAddress (JSON-LD) [Google Organization]: 'http://schema.org/addressCountry' property is recommended for 'PostalAddress'
- `structured-data-detail` http://localhost:18765/: LocalBusiness (JSON-LD) [Google Local Business Listing]: 'http://schema.org/priceRange' property is recommended for 'LocalBusiness'
- `structured-data-detail` http://localhost:18765/: LocalBusiness (JSON-LD) [Google Local Business Listing]: 'http://schema.org/telephone' property is recommended for 'LocalBusiness'
- `structured-data-detail` http://localhost:18765/: Product (JSON-LD) [Google Product Snippet]: 'http://schema.org/aggregateRating' property is recommended for 'Product'
- `structured-data-detail` http://localhost:18765/: Product (JSON-LD) [Google Product Snippet]: 'http://schema.org/review' property is recommended for 'Product'
- `structured-data-detail` http://localhost:18765/: Product (JSON-LD) [Google Product Merchant Listings]: 'http://schema.org/description' property is recommended for 'Product'
- `structured-data-detail` http://localhost:18765/: LocalBusiness (JSON-LD) [Google Local Business Listing]: 'http://schema.org/url' property is recommended for 'LocalBusiness'
- `structured-data-detail` http://localhost:18765/: Offer (JSON-LD) [Google Product Snippet]: Offer should contain either schema:priceCurrency or schema:priceSpecification/schema:priceCurrency. in 'Offer'
- `structured-data-detail` http://localhost:18765/: LocalBusiness (JSON-LD) [Google Local Business Listing]: 'http://schema.org/openingHoursSpecification' property is recommended for 'LocalBusiness'
- `http-status` http://localhost:18765/: Status Code 200 (OK)
- `indexability` http://localhost:18765/: Indexability Indexable with empty Indexability Status
- `meta-description` http://localhost:18765/: Meta Description 1 is empty
- `h1` http://localhost:18765/: H1-1 is empty
- `canonical` http://localhost:18765/: Canonical Link Element 1 is empty
- `http-status` http://localhost:18765/café: Status Code 200 (OK)
- `indexability` http://localhost:18765/café: Indexability Indexable with empty Indexability Status
- `meta-description` http://localhost:18765/café: Meta Description 1 is empty
- `h1` http://localhost:18765/café: H1-1 is empty
- `canonical` http://localhost:18765/café: Canonical Link Element 1 is empty
- `http-status` http://localhost:18765/about?x=1&y=two: Status Code 200 (OK)
- `indexability` http://localhost:18765/about?x=1&y=two: Indexability Indexable with empty Indexability Status
- `meta-description` http://localhost:18765/about?x=1&y=two: Meta Description 1 is empty
- `h1` http://localhost:18765/about?x=1&y=two: H1-1 is empty
- `canonical` http://localhost:18765/about?x=1&y=two: Canonical Link Element 1 is empty
- `http-status` http://localhost:18765/micro: Status Code 200 (OK)
- `indexability` http://localhost:18765/micro: Indexability Indexable with empty Indexability Status
- `meta-description` http://localhost:18765/micro: Meta Description 1 is empty
- `h1` http://localhost:18765/micro: H1-1 is empty
- `canonical` http://localhost:18765/micro: Canonical Link Element 1 is empty
- `http-status` http://localhost:18765/rdfa: Status Code 200 (OK)
- `indexability` http://localhost:18765/rdfa: Indexability Indexable with empty Indexability Status
- `meta-description` http://localhost:18765/rdfa: Meta Description 1 is empty
- `h1` http://localhost:18765/rdfa: H1-1 is empty
- `canonical` http://localhost:18765/rdfa: Canonical Link Element 1 is empty
- `http-status` http://localhost:18765/café/a-very-long-path-segment-that-keeps-going-and-going-to-test-file-naming-limits-in-screaming-frog-page-source-exports/: Status Code 200 (OK)
- `indexability` http://localhost:18765/café/a-very-long-path-segment-that-keeps-going-and-going-to-test-file-naming-limits-in-screaming-frog-page-source-exports/: Indexability Indexable with empty Indexability Status
- `meta-description` http://localhost:18765/café/a-very-long-path-segment-that-keeps-going-and-going-to-test-file-naming-limits-in-screaming-frog-page-source-exports/: Meta Description 1 is empty
- `h1` http://localhost:18765/café/a-very-long-path-segment-that-keeps-going-and-going-to-test-file-naming-limits-in-screaming-frog-page-source-exports/: H1-1 is empty
- `canonical` http://localhost:18765/café/a-very-long-path-segment-that-keeps-going-and-going-to-test-file-naming-limits-in-screaming-frog-page-source-exports/: Canonical Link Element 1 is empty
- `structured-data-summary` http://localhost:18765/café: Errors 0, Warnings 0, Rich Result Errors 0, Rich Result Warnings 0; Total Types 0, Unique Types 0: none; Rich Result Features 0: none
- `structured-data-summary` http://localhost:18765/micro: Errors 0, Warnings 0, Rich Result Errors 0, Rich Result Warnings 2; Total Types 2, Unique Types 2: AggregateRating, Product; Rich Result Features 2: Google Aggregate Rating, Google Product Snippet
- `structured-data-summary` http://localhost:18765/rdfa: Errors 0, Warnings 0, Rich Result Errors 0, Rich Result Warnings 1; Total Types 1, Unique Types 1: Organization; Rich Result Features 1: Google Organization
- `structured-data-summary` http://localhost:18765/café/a-very-long-path-segment-that-keeps-going-and-going-to-test-file-naming-limits-in-screaming-frog-page-source-exports/: Errors 0, Warnings 0, Rich Result Errors 0, Rich Result Warnings 0; Total Types 0, Unique Types 0: none; Rich Result Features 0: none

## Data Gaps

- handler `content`: content export absent
- handler `pagination`: pagination export absent
- handler `hreflang`: hreflang export absent
- handler `javascript`: javascript export absent
- handler `pagespeed`: pagespeed export absent

## Unrecognized Exports

- none
