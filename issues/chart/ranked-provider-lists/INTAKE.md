# Intake: ranked-provider-lists

## Scope

Destination: framework. Ranked provider data: a network frozen with a label-less custom ranking criterion cannot assemble any ranked page after #528 and prints the raw criterion (#539); every review page opens with the same four providers in the same order when cities share one operator ranking (#544).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#539
- GitHub: Tamdoma/tamdoma-framework#544
- Operator: door pane t3k (herdr-app session infra), 2026-11-04T11:59Z

## Source: Tamdoma/tamdoma-framework#539

# After #528, a network frozen with a label-less custom ranking criterion can no longer assemble any ranked page (PROVIDERS_SCHEMA_INVALID requires a label), and no phase can add the label

Source: Tamdoma/tamdoma-framework#539
URL: https://github.com/Tamdoma/tamdoma-framework/issues/539

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

Network `sun-aesthetic-2026-q4` (satellite-network-v2, framework release 047c522, renderer 1.13.5) was at `network-human-gate`. The operator re-entered `content-review` for a scoped pass that rebinds 8 pages after small hand edits (two home headings, five about-page meta descriptions). `assemble-page.ts` refused 4 of the 8 pages, which were site-7 home, site-7 meet-our-team, site-5 meet-our-team and site-5 thank-you:

```
PROVIDERS_SCHEMA_INVALID: ranking criterion treatment_menu_breadth ... requires a label
```

`00-network/providers.json` has three geography rankings with a custom criterion (`treatment_menu_breadth: number of 20 fixed med spa treatment categories named as offered on the provider's own website (...)`) and no `label`. The dossier was frozen before #528. The same dossier also produces the #528 symptom on live pages. 14 built pages on sites 5, 6 and 7 print the raw criterion, for example `site-5/07-build/dist/selecting-a-laser-hair-removal-clinic-in-bellevue/index.html`: "Word for word, that rule is treatment_menu_breadth: number of 20 fixed med spa treatment categories ...". No content, verify, review or audit gate flagged it. The network passed review round r13 with 0 findings.

## Location

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `parseRanking` (~line 520-535, `providersInvalid(... requires a label)`) and `validateDossierRanking` (~line 538-547)
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` ~line 362-368 (label read only from the `operator_ranking` input)
- `seo/satellite-network/sun-aesthetic-2026-q4/00-network/providers.json` lines ~493, 1070, 1647
- satellite-network-v2 entry phases: content-review, network-photo-gate, network-homepage-design, network-build, review-prep

## Reproduction

1. Take a network whose frozen `providers.json` ranking has a custom criterion and no `label`, written before #528's fix.
2. Update to a release with #528's fix.
3. Re-enter `content-review` and reassemble any page that loads the dossier.

This affects every page that reads the ranking.

## Expected behavior

Not provided.

## Urgency

The network is blocked before approval. Any content edit on these sites now requires reassembly, which refuses. The visible raw-criterion text on 14 pages can't be repaired through the content lane either. arch-discover-providers is not an entry phase, and `build-providers.ts` accepts the label only through the `operator_ranking` input of the original discovery run, so no phase can add a label to a frozen dossier. The only workaround is hand-editing the frozen `providers.json`.

## Suspected cause

Agent's view. #528's fix ("delivered by earned-rank") made `label` mandatory for custom criteria at read time in the content weaver. It added no migration or relabel route for dossiers frozen before the fix. The main condition is a read-time requirement on frozen upstream data. The contributing condition is that the producing phase cannot be re-entered once the network is past planning. The same gap left the #528 symptom on already-written bodies, because the bodies stay frozen and print the raw criterion.

Files read: `content-weaver-contract.ts` (lines 515-547), `build-providers.ts` (lines 320-370), `arch-discover-providers/SKILL.md` (inputs, line 102 and line 116), the network's `providers.json` rankings and built `index.html` files. These are the installed framework copies at release 047c522.

Not inspected: whether hand-adding `label` to `providers.json` trips any frozen-dossier digest check downstream. The file's sha256 was found only in hook-state dispatch baselines.

Related reports:
- Tamdoma/tamdoma-framework#528: closed. Same dossier shape, and its fix introduced this refusal.
- Tamdoma/tamdoma-framework#328: closed. The same visible symptom for google criteria.

Searched Tamdoma/tamdoma-framework, all states: "requires a label" (limit 10) and "PROVIDERS_SCHEMA_INVALID" (limit 10).

## Source: Tamdoma/tamdoma-framework#544

# After #529, ranked lists still open with the same four providers in the same order on every review page when cities share one operator ranking

Source: Tamdoma/tamdoma-framework#544
URL: https://github.com/Tamdoma/tamdoma-framework/issues/544

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

This is a fresh network, `dr-v-wellness-2026-11` (blueprint `satellite-network-v2`, framework release 9acb2a19, which includes the #529 "earned-rank" delivery). It replaces `dr-v-wellness-2026-q4`, which the operator rejected under #529. After `network-research`, `00-network/providers.json` ranks the three review cities like this:

- Pensacola Beach: Dr. V Wellness > Living Waters Regenerative Medicine Center > Ward Dean, MD > Inspired Health & Wellness > ChiroYoga Wellness Clinic
- Milton: Dr. V Wellness > Living Waters Regenerative Medicine Center > Ward Dean, MD > Inspired Health & Wellness > Back2Health Chiropractic Wellness
- Perdido Key: Dr. V Wellness > Living Waters Regenerative Medicine Center > Ward Dean, MD > Inspired Health & Wellness > Island Life Personalized Medicine

The writer contract (`page-kind-topn_list.md:34`) prints "a contiguous run of `ranking.order` from rank 1". Every topn_list page on every review site will therefore open with the same four names in the same order, under a `##` heading that must end in "ranked list". This is the visual footprint the operator rejected in #529. Content is not yet written; the footprint follows from the contract and the frozen dossier.

## Location

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md:34` (contiguous run from rank 1, heading ends in "ranked list")
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` (`operator_ranking` evidence applied to every geography)
- `seo/satellite-network/dr-v-wellness-2026-11/00-network/providers.json`
- Workflow: satellite-network-v2 network-research, then content-writing

## Reproduction

Run `network-research` with one `operator_ranking` whose evidence covers providers that appear in several target cities. Then read `geographies[].ranking.order`. Frequency: 3/3 cities in this network share the top four.

## Expected behavior

Ranked pages across sites and cities don't share an identical opening run of providers or one heading formula.

## Urgency

This blocks operator approval of the rebuilt network. The operator rebuilt from scratch to clear this footprint. Workaround: Not provided. The operator ranking is one network-wide input, and the contract fixes the run start and the heading suffix.

## Suspected cause

Supported hypothesis: #529's delivery removed the client-first requirement, but rank is still one sort of one network-wide `operator_ranking` evidence set. When cities share their top providers, every geography gets the same head of the order. `page-kind-topn_list.md:34` then requires every list to start at rank 1 and its heading to end in "ranked list", so per-page variety is limited to list length.
Whose view: agent (derived from the frozen dossier and contract, before content is written).
Files read: `page-kind-topn_list.md:10-36`, the network's `providers.json`, and the network-research handoff `2026-11-03T23-30-00Z__network-research.json`. These are the consumer's vendored copies at release 9acb2a19, not the destination source.
Not inspected: whether the network-review or audit gates compare ranked-list heads across sites.
Related reports: Tamdoma/tamdoma-framework#529 (closed, delivered by earned-rank; same footprint, this is the shared-evidence case that remains). #348 (closed, "ranked list" heading naming). Searched Tamdoma/tamdoma-framework, all states, "ranked list", limit 6, plus the filing account's reports since 2026-11-02.

## Source: operator door pane t3k 2026-11-04T11:59Z

I just pulled the latest issues. We're gonna do autopilot mode with auto signposts. Use slot b (codex) and slot c (claude code fable 5.1 high reasoning) consultants. This is the new herdr-app that I'm going to be updating. Please look at the herdr-app issue, and also Read ~/.config/herdr-app/AGENTS.md. We'll be moving to this architecture soon, but not right now.

Operator answers in the same pane, 2026-11-04: pane mode "Chart door (Recommended)"; handed work "All 19 seeds" (framework issues/seeds #506-#550).

## Agent findings

none yet
