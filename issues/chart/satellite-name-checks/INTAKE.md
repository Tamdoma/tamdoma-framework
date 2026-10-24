# Intake: satellite-name-checks

## Scope

Destination: satellite proper-noun and methodology checks accept sourced names and print the ranking criterion in reader form, so verify and content assembly stop rejecting sourced text (#318, #319, #328). Part of the autopilot handed list (#313-#341). The handed list names this chart without its seeds; A grouped these three by title on 2026-10-21 (proper-noun allowlist and methodology criterion printing), and the chart's opening map confirms or regroups.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#318
- GitHub: Tamdoma/tamdoma-framework#319
- GitHub: Tamdoma/tamdoma-framework#328
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#318

# satellite-network verify: methodology note must print ranking.criterion verbatim, but the proper-noun check rejects capitalized runs inside it (UNKNOWN_PROPER_NOUN "GLP-1, IV")

Source: Tamdoma/tamdoma-framework#318
URL: https://github.com/Tamdoma/tamdoma-framework/issues/318

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

In network `sun-aesthetic-2026-q4` (blueprint seo/satellite-network-v2), content-verify failed with 14 paragraph repairs, all `unknown_proper_noun: paragraph-8: GLP-1, IV`, on every topn_list and comparison page of the three sites that have a ranking.

The ranking criterion (from `00-network/providers.json`, produced by arch-discover-providers research) is:

`treatment_menu_breadth: number of 20 fixed med spa treatment categories named as offered on the provider's own website (neurotoxin, HA filler, ..., medical weight loss/GLP-1, IV therapy, hair restoration)`

`assertMethodologyNote` requires the body to contain this criterion verbatim. `assertKnownProperNouns` then matches `GLP-1, IV` as a capitalized run and rejects it, because the allowlist built by `buildReviewProperNounAllowlist` does not include anything from the criterion. The two checks cannot both pass on plain text.

Workers worked around it by putting the criterion inside link text (`stripMarkdownLinks` removes link text before the proper-noun check). That passes the check but reads badly, and a copy review that moves the criterion out of the link reintroduces the failure. Editing the brief's `proper_noun_allowlist` has no effect at verify, because `verify-network.ts` rebuilds the allowlist from `buildReviewProperNounAllowlist` and `buildPageProperNounAllowlist`.

Linux, Claude Code 2.1.303, framework release f6b0f0b4937b30e7a9dfcb8356a785674bc7c632.

## Location

`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `buildReviewProperNounAllowlist` (~line 1010), `assertKnownProperNouns` (~line 1060), `assertMethodologyNote` (~line 1072). Callers: `verify-network.ts:322`, `prepare-briefs.ts:231`.

## Reproduction

1. Have a ranking criterion that contains two adjacent capitalized tokens (here `GLP-1, IV`).
2. Write a topn_list or comparison body whose methodology note contains the criterion as plain text.
3. Run content-verify. Every such page fails `unknown_proper_noun`.

Frequency: every page with a methodology note, whenever the criterion holds such a run.

## Expected behavior

A criterion the framework requires to be printed verbatim passes the proper-noun check as plain text.

## Urgency

Blocks content-verify for every ranked page. Workaround: keep the criterion inside link text, or locally add the criterion's capitalized runs to `buildReviewProperNounAllowlist` (done locally in this repo; it makes `framework:update` stop on a local edit).

## Suspected cause

Agent view. `buildReviewProperNounAllowlist` adds provider names, cities, persona credentials and supplied facts, but not the ranking criterion, while `assertMethodologyNote` forces that criterion into the body. The criterion is free text from research, so any capitalized run in it is unlisted.

Files read: content-weaver-contract.ts, verify-network.ts, prepare-briefs.ts (installed copies in this consumer repo at the release above).

Not inspected: whether other page kinds print other dossier free text verbatim.

Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "proper noun criterion", "buildReviewProperNounAllowlist", "ranking criterion", limit 10, plus own reports since 2026-10-18).

## Source: Tamdoma/tamdoma-framework#319

# write-satellite-content: review allowlist ignores provider facts, so a sourced physician name fails assembly as unknown_proper_noun

Source: Tamdoma/tamdoma-framework#319
URL: https://github.com/Tamdoma/tamdoma-framework/issues/319

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

In a satellite network for a medical practice, `providers.json` holds a sourced fact naming the client's physician: claim "Offers bioidentical hormone therapy, peptide therapy and concierge medicine; physician Dr. Vaidehi Patel, MD", source_url the provider's own site. A `review_or_comparison` provider-review body that names that physician fails assembly with `ASSEMBLY_FINDING paragraphs <slug> paragraph-N unknown_proper_noun`. The briefs' `proper_noun_allowlist` holds provider names, cities, `Google`, the author name and persona credentials/affiliations, but no names from provider facts. Ranking pages for medical providers therefore cannot name a physician even when the dossier sources one.

## Location

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:1016` `buildReviewProperNounAllowlist`
- Callers: `prepare-briefs.ts:231` (baked into briefs) and `verify-network.ts:322` (rebuilt at verify)
- Enforced in `assemble-page.ts:308` against `brief.proper_noun_allowlist`

## Reproduction

1. Satellite network whose `providers.json` geography has a provider fact naming a person ("Dr. First Last").
2. Run content-prep, then write a provider-review body that names that person.
3. `assemble-page.ts` reports `unknown_proper_noun`. Every time.

## Expected behavior

A person named in a sourced provider fact can be named in review bodies for that geography.

## Urgency

Medium. The client's physician cannot appear on review pages. Workaround used: locally extend `buildReviewProperNounAllowlist` to read `provider.facts`, then refresh briefs. Refreshing is costly: `prepare-briefs.ts` is network-wide only and also queues a new create round for every unfinished unit, so it had to be run on a throwaway copy and only the changed brief files copied back. A local framework edit is also lost on the next `--overwrite` update.

## Suspected cause

`buildReviewProperNounAllowlist` (content-weaver-contract.ts:1016-1037) loops `geography.providers` and adds only `provider.name` and `provider.city.value`. It never reads `provider.facts`, so names inside sourced claims never reach the allowlist. Contributing: briefs bake the allowlist at prep time, and there is no per-brief refresh path, so fixing the source does not reach already-prepared briefs without a network-wide re-prep.
Whose view: both.
Files read: content-weaver-contract.ts, prepare-briefs.ts, verify-network.ts, assemble-page.ts (on tamdomasource/release and the consumer copy).
Not inspected: how other page kinds (`about`, `service`) source person names; whether facts are meant to be prose-only by design.
Related reports: none found. Searched Tamdoma/tamdoma-framework, states all, limit 10, queries "proper_noun_allowlist", "buildReviewProperNounAllowlist", "unknown_proper_noun", "physician name", "allowlist provider facts", plus @me reports created since 2026-10-18 (limit 20).

## Source: Tamdoma/tamdoma-framework#328

# Satellite methodology notes must print the raw ranking criterion key, so public pages show "google_review_count"

Source: Tamdoma/tamdoma-framework#328
URL: https://github.com/Tamdoma/tamdoma-framework/issues/328

Origin repo: MDConsultingNY/skinsation-aesthetics-website

Unverified intake.

## Observation

In network `skinsation-aesthetics-2026-q4` (blueprint seo/satellite-network-v2), `00-network/providers.json` has `ranking.criterion: "google_review_count"`, which is a field key, not a phrase. Every topn_list and comparison page must contain that string verbatim in its body, so all 18 ranked pages across the network print the snake_case key as visible text, for example:

> The ranking criterion is the number of Google reviews a listing shows (google_review_count), highest first, ...

Readers see a database field name on a public page. It reads as machine-generated, which is the opposite of what a satellite page needs.

There is no clean way to hide it. The renderer builds pages with `MarkdownIt({ html: false })`, so an HTML comment renders as visible text. The only ways to keep the key out of sight are hacks such as placing it inside a link title.

Linux, Claude Code, framework file at commit be563daf30897863810370f42f70448095980020.

## Location

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `assertMethodologyNote` (~line 1068) requires `body.includes(criterion)`. Caller at ~line 1156 passes `ctx.geography.ranking.criterion` for every page kind except `provider_review`.
- `.claude/skills/dev-render-satellite/scripts/render-page.ts:75`: `new MarkdownIt({ html: false, linkify: false })`.
- `00-network/providers.json` `ranking.criterion` produced by arch-discover-providers.

## Reproduction

1. Run arch-discover-providers so `ranking.criterion` is a key such as `google_review_count`.
2. Write any topn_list or comparison page whose methodology note describes the criterion in plain words only.
3. Assembly or content-verify fails `METHODOLOGY_NOTE_MISSING: google_review_count` until the raw key is added to the body.

Frequency: every ranked page whenever the criterion is a key rather than prose.

## Expected behavior

A methodology note that describes the ranking criterion in plain language passes, and no internal field key has to appear in public page text.

## Urgency

Cosmetic but network-wide: 18 public pages in one network show a raw key, which weakens the pages' credibility. No clean workaround. The key stays visible on deployed pages.

## Suspected cause

Agent view. The check uses the dossier's `criterion` string both as a machine identifier and as required reader-facing text. When research records the criterion as a key, the verbatim match forces that key into copy, and the renderer's `html: false` removes any way to keep it out of the visible text.

Files read: content-weaver-contract.ts (`assertMethodologyNote` and its caller), render-page.ts (`createMarkdown`), this network's providers.json and page bodies. These are installed copies in this consumer repo.

Not inspected: whether arch-discover-providers can emit a human-readable criterion label alongside the key, and whether verify-network.ts runs the same check separately.

Related reports: Tamdoma/tamdoma-framework#318 is related but different. It covers the proper-noun check rejecting capitalized runs inside a prose criterion, not a key printed as visible text. Searched Tamdoma/tamdoma-framework, all states, "methodology criterion" (limit 10) and "google_review_count" (limit 10), plus own reports since 2026-10-18 (limit 30).

