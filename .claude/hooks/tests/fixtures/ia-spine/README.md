# ia-spine fixtures

Inputs for `.claude/hooks/tests/ia-spine.test.ts`. Stages are listed in `stages.json`; each ia-revamp leaf adds its stage.

## Stage 1: records

- `buffalo/` holds only public facts about Buffalo Exterminators: the twelve service names (`business/services/`), the three office towns with their public address, phone and location page (`business/locations/<office>/info.md`), the record step input `offices.yaml`, and the hand-written operator confirmation `confirmation.yaml`. Buffalo and Sanborn share phone 716-800-2847, so the build stops without that confirmation.
- `buffalo/business/facts/gbp-profiles.yaml` is the record the build writes from those inputs. Later stages read it.
- The three `business-info` answers are `integrations/tests/fixtures/dataforseo/business-info-buffalo-exterminators-<office>.json`, captured 2026-11-15 with `integrations/dataforseo` `business-info` (Buffalo office keyword "Buffalo Exterminators", the other two "Buffalo Exterminators <town>", each at its town's location name, language `en`). The Sanborn listing hides its address and carries the secondary category "Service establishment".
- `recordings/locations-ads-us.json` is the `GET keywords_data/google_ads/locations/us` answer captured 2026-11-15 (62,775 rows, free), trimmed to the Country row, every State row and every `...,New York,United States` row. The SERP list is the committed full `integrations/tests/fixtures/dataforseo/locations-us.json`. 97 SERP names are absent from the full Ads list (for example `Acadiana,Louisiana,United States`); no Ads name is absent from the SERP list.
- `national/` and `ecommerce/` are synthetic business folders. Every record says so. The national business serves New York, New Jersey and Pennsylvania; the e-commerce shop ships to the United States only.
- `buffalo/trust-confirmation.yaml` is the hand-written trust confirmation: each claim found on the old buffaloexterminators.com pages (public) with where it was found, marked `confirmed: true` or `false`. `buffalo/business/facts/trust.yaml` is the record `build-trust-facts.ts` writes from it, holding only the confirmed claims.
- `national/business/facts/trust.yaml` and `ecommerce/business/facts/trust.yaml` are synthetic trust records, each with a disclosure and its page types.
