# Brief: schema-guide-types

## What
The structured-data guide stops offering `MedicalSpa`, which is not a schema.org type. The `HealthAndBeautyBusiness` row keeps its other subtypes, and no substitute type is added in its place.

## Why
`schema-structured-data-guide.md:202` lists `MedicalSpa`, `https://schema.org/MedicalSpa` returns 404, and planning picked it for a med-spa site, so all 14 indexable pages carried an organization type search engines do not recognize (#253).

## Done-criteria
1. The guide names no `MedicalSpa` type anywhere.
2. The `HealthAndBeautyBusiness` row still lists `BeautySalon`, `DaySpa`, `HairSalon` and `NailSalon`, and no other row changes.
