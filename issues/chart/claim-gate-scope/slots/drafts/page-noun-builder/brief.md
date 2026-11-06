# Brief: page-noun-builder

## What

Every satellite reader builds a page's proper-noun allowlist with one shared builder, and uses one shared noun scan. The builder adds the page's own dilutor publishers, taken as name runs from its assigned dilutor titles and from the recorded citation publisher for those URLs. It also adds the site's recorded region and the network's recorded service-area names. The builder is called by brief preparation, assembly, network verification (including its repair briefs) and the home display check, on records that already exist. Assembly's copy of the noun scan is deleted.

## Why

On network dr-v-wellness-2026-11, writers lost "KFF Health News", "Cleveland Clinic" and "Gulf Breeze" to `unknown_proper_noun`, although the page's own brief assigned those sources. The site-4 home allowlist held three names, while its dilutors linked Cleveland Clinic and the City of Gulf Breeze (Tamdoma/tamdoma-framework#559). The allowlist is rebuilt four ways, and none of them includes dilutor or region names.

## Done-criteria

1. A body naming a publisher that appears as a name run in one of the page's assigned dilutor titles, or as the recorded citation publisher of one of its dilutor URLs, passes assembly and network verification. A name absent from every allowed input for this page still fails; another page's dilutor alone never admits it, and no name is guessed from a domain.
2. A body naming the site's recorded region or one of the network's recorded `service_area` entries passes assembly and verification. A place absent from every allowed input for the page still fails.
3. Brief preparation, assembly, verification and its repair briefs, and the home display check produce the same allowlist for the same page, and an already written brief passes on rerun without preparing briefs again.
4. Assembly, verification and the display check use one noun scan, which does not judge heading lines. Non-heading verdicts are unchanged except for names admitted by criteria 1 and 2, and display fields are judged as prose.
