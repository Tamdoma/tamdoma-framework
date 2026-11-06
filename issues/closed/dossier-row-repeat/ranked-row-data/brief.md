# Brief: ranked-row-data

## What

The cross-site sentence repeat check in content-verify stops treating a ranked-list row as authored copy when the row holds only a provider's dossier facts. A row counts as data when it is exactly the provider's name, the name and the provider's own dossier city ("Name (City)"), or the name, "based in" and that city. Only rows inside the page's one ranked list are judged this way, and only against the provider that row belongs to. Everything else stays checked as today: blurbs in ranked items, prose around the list, other lists, and any sentence that just mentions a provider. The copy evidence file is unchanged.

## Why

On MDConsultingNY/dr-v-wellness (network `dr-v-wellness-2026-11`), sites 5, 6 and 7 share one Pensacola ranking. Verify flagged rows like "Ward Dean, MD, based in Pensacola" as repeated across sites. Each repair round could only reword the row, and the next round flagged the new wording, so bounded repair rounds were wasted and writers produced contorted rows (Tamdoma/tamdoma-framework#561).

## Done-criteria

1. Two sites whose ranked lists print the same provider as "Name (City)", or as "Name, based in City", with the provider's dossier city, get no repeat finding for those rows.
2. A row whose provider name contains dotted credentials ("Ward Dean, M.D. (Pensacola)") is judged as one data row.
3. These still produce a repeat finding when repeated across sites: a row with any other words (for example "Name leads in City"), a row with a city other than that provider's dossier city, a blurb sentence inside a ranked item, prose outside the ranked list, an item in any other list, and an authored sentence outside the ranked list that mentions a provider. A sentence elsewhere on the page with the same words as a data row is still checked.
4. A page without a findable ranked list, or a site without a geography, behaves as today.
5. Affected sites and read-only peer sites judge rows the same way.
6. On an existing network with a stored copy verdict, the next verify run keeps that verdict valid: the copy evidence, its exempt sentences and client mentions are unchanged.
