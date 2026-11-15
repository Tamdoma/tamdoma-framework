# fit final-shape check, slot C: disagreements

## C3

- Wrong: "needs it to fill its seeded counts" cannot be carried out or proved as stated. The proposed B1 gives the model `persona_angle`, `target_keywords`, `working_title` and domain, but no seeded counts. A raw owned-record count is also not the fill test: a joint pair fills only when a drawn set of sections has enough group-matched children.
- Evidence: `slots/fit-final-shape.md`, section `## B1, proposed`, C3 (proposed shape, 2026-11-13). `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`, functions `resolveCounts` (seeded per-kind counts), `jointSelection` (section combination must group-match `childNeed` children) and `buildPages` (record and QA joints) (code at HEAD 7f6b9be9a4, 2026-11-13). `.claude/skills/arch-discover-providers/scripts/build-pools.ts`, function `planSites` (counts come from `requiredPoolCounts` inside the build script, with a persona cell and seed hash) (code at HEAD 7f6b9be9a4, 2026-11-13). `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`, section `## Procedure` step 4 (needed kinds come from build-script error output, never from running plan code in the session) (code at HEAD 7f6b9be9a4, 2026-11-13).
- Change: State what supplies the need before the first judgment, per site and per section/child kind, using the build script's existing count path. Define C3 need by that supplied need plus joint group capacity for both candidate sites, not by owned-id totals. If no such input is added, drop "to fill its seeded counts" from C3 and leave need to the gate-named shortfall that drives C4's second judgment.

## C2

- Wrong: The example calls PRP for the knee clearly the PRP site's, but under C1 it fits two sites in the reported network at once: the knee, hip and shoulder site by body region, and the PRP site by treatment family. The shape gives no rule for which axis wins, so a builder and the C6 map author cannot tell whether this record class is clear, or `either` decided by C3. The example only proves the easy half, that the spine site never owns it.
- Evidence: `slots/fit-final-shape.md`, section `## B1, proposed`, C1 to C3 (proposed shape, 2026-11-13). `INTAKE.md`, section `## Source: Tamdoma/tamdoma-framework#583`, Observation (site-2 knee, hip and shoulder; site-3 PRP and prolotherapy; site-1 spine drew `prp-for-knee-osteoarthritis`) (intake report, 2026-11-09 network-plan run).
- Change: Rewrite the C2 example so PRP for the knee is clear only against the spine site, and is a C3/C6 `either` record between the joint site and the PRP site. Do not call it clearly one site's across the whole network unless a body-region-versus-treatment precedence is stated.

## C1

- Wrong: The main broad-theme definition is written only in medical words (conditions, treatments, body region, treatment family), but B1 applies to every satellite network. A builder copying C1 into the new subroutine leaves non-medical networks with no usable definition of a broad theme.
- Evidence: `slots/fit-final-shape.md`, section `## B1, proposed`, C1 (proposed shape, 2026-11-13). `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`, section `## Procedure` step 2 (pool search is templated on a generic `<industry>`) (code at HEAD 7f6b9be9a4, 2026-11-13). `.claude/skills/arch-discover-providers/scripts/build-pools.ts`, function `main` (`buildFiles` receives `config.client.industry`) (code at HEAD 7f6b9be9a4, 2026-11-13). Fixture configs under `.claude/workspaces/` and `.claude/skills/` carry industries including cleaning, HVAC, plumbing and independent bookstores (code at HEAD 7f6b9be9a4, 2026-11-13).
- Change: Make the C1 rule industry-neutral (the named subjects plus closely related subjects in the same subject or service family, problem area or audience), and keep conditions, treatments and body region only in the medical example.

## C6

- Wrong: "`either` and pass on any of those sites or unowned" contradicts C3 when one of those sites is the planted short site and needs the record. It can also erase the paid proof the operator bought: if adjacent records in the starting stock count toward the short theme's fill, the theme may no longer be short, so no themed search has to happen. C6 never says the planted shortage is measured after counting core plus adjacent stock.
- Evidence: `slots/fit-final-shape.md`, sections `## B1, proposed` C3 and `## Proof contract, proposed` C6 (proposed shape, 2026-11-13). `forks/shortage-and-recording.md`, section `## Question` 3a and section `## Taken` (operator pick, 2026-11-13: one theme planted short, so the session must search that theme and then sort; at most 2 tries at a USD 4 stop).
- Change: State that the planted short theme stays short with its core plus adjacent starting stock counted together, under the joint fill test. An `either` record passes on a sibling or unowned only when the short site's need is already met without it; when the short site needs it under C3, it passes only on the short site.

## C5

- Wrong: C5 cannot be proved by the C6 map as stated. The map lists core records, clear sibling records and `either` records, but no record that belongs to no site. A model could give the short site a nearest-related record outside its broad area to fill the count, which is the rejected 1b filler, and the map would not fail it.
- Evidence: `slots/fit-final-shape.md`, sections `## B8, proposed` C5 and `## Proof contract, proposed` C6 (proposed shape, 2026-11-13). `forks/shortage-and-recording.md`, section `## Question` 1a, 1b and section `## Taken` (operator pick, 2026-11-13: 1a refusal taken, 1b nearest-related filler not taken). `forks/fit.md`, section `## Taken` B5 (binding decision, 2026-11-11: scripts check function only, never meaning, so no script can catch an outside-broad-area filler).
- Change: Add clear no-site records to the C6 map, including at least one nearest-related filler candidate for the planted short theme, passing only when unowned even while that theme is short.
