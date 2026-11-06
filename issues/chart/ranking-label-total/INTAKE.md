# Intake: ranking-label-total

## Scope

Destination: framework. The satellite claim-binding check stops reading the fixed ranking label's category total (and "of the N" category-total sentences) as a client website figure that needs the client host in the same sentence, so ranked/comparison/profile pages can drop page-level `Source:` lines (#554 outcome) and pages that passed verification keep passing on untouched text. One issue, grouping proposed at the map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#566
- Operator: door pane wA:pMT 2026-11-06T11:14Z

## Source: operator door pane wA:pMT 2026-11-06

chart the newly pulled issues if they haven't been charted. Use slot b consultant (codex). Autopilot mode fully.

## Source: Tamdoma/tamdoma-framework#566

# Satellite ranked and profile pages still cannot drop page-level "Source:" lines after #554: the claim-binding check fails the category total "15" in the fixed ranking label on 22 of 28 pages

Source: Tamdoma/tamdoma-framework#566
URL: https://github.com/Tamdoma/tamdoma-framework/issues/566

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

On network `apollo-house-nyc-2026-q4` (framework release f06a7fc77bd7268074731bf8ca93b2744e58c48c), a content-review re-entry (write-review-copy, handoff `.spec/workspaces/seo/orchestrator/handoffs/2026-11-06-content-review.json`, log `.spec/workspaces/seo/logs/writing/write-review-copy/2026-11-06-content-review.md`) asked to remove every page-level `Source:` line on 28 review/comparison/profile pages on sites 5-7 and credit each figure inline. This is the same request #554 covered.

Only 3 pages passed (site-7 future-face-body-medspa, rejuvamed, zohar-aesthetics-wellness). 22 halted CONFLICT_WITH_SCRIPTS. 3 more hit approved-text conflicts, which this report does not cover.

The worker reported these blocks:

- Every topn and comparison page must print the ranking label "Number of 15 longevity and wellness services offered" word for word (`assertMethodologyNote`). The claim-binding check reads its "15" (the category total) as the client's website figure. It then requires `apollohousenyc.com` inside that sentence, which no copy edit can add to a fixed label.
- Every "of the 15" sentence fails the same way.
- A trial removal of the Source lines gave 65 "15" failures across 22 pages.
- 17 of the 28 pages already fail on "15" with no edits at all.

Example: `seo/satellite-network/apollo-house-nyc-2026-q4/site-5/04-content/pages/testosterone-clinics-new-york-reviewed.md` line 20:

```
In the data, the number being sorted goes by the name "Number of 15 longevity and wellness services offered". Apollo House reads 15 of 15 at apollohousenyc.com, a full checklist no other clinic here matches.
```

## Location

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `sentenceCredit` (~976-977) and `namesHost` (~1111), both inside the claim-binding check
- `assertMethodologyNote` (~1381) requires the label word for word
- Surfaces: write-review-copy content-review re-entry, and content-verify on an existing network

## Reproduction

1. On a network planned and verified before release fb7bf3f509508fe04ea1dd8bb2ddabf93f1df671, whose ranked pages print the ranking label with a category total, update to f06a7fc77.
2. Re-enter satellite-network-v2 at content-review.
3. Ask write-review-copy to remove page-level Source lines and credit figures inline.
4. Result: CONFLICT_WITH_SCRIPTS on the label and every "of the 15" sentence. 17 of 28 pages fail before any edit.

Seen once, on all 22 affected pages.

## Expected behavior

The ranking label and the category total in it are not read as a client website claim that needs a host in the same sentence. Pages that passed verification earlier keep passing on untouched text.

## Urgency

This blocks the #554 outcome (removing stacked Source lines) on 25 of 28 pages, and content-verify may fail untouched pages on existing networks. Workaround: keep the page-level Source lines.

## Suspected cause

The website-figure credit rule is per-sentence: `sentenceCredit` returns `namesHost(sentence.text, urlHost(entry.binding.source_url))` for every non-Google binding. The claim-binding check does not exempt the ranking label's category total. Contributing condition: the label is fixed text required by `assertMethodologyNote`, so its sentence can never satisfy a per-sentence host rule.

The worker reports that before release fb7bf3f, a host named anywhere on the page counted as credit. I did not compare the two releases' code to confirm when this changed.

Whose view: both (worker report; agent read the code).

Files read: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (lines ~960-990, ~1100-1113, ~1381-1386), the example page above, and the run log path above (via the worker's report).

Not inspected: how the binding for "15" is resolved (which dossier_ref kind maps the category total to the client website), and the fb7bf3f diff of this file. Evidence against this hypothesis would be a binding table that does not map the label's "15" to the client website source.

Related reports: Tamdoma/tamdoma-framework#554 (closed). Same goal, but its fix covered digits in names, headings and differing hosts, not the category total in the ranking label. Searched Tamdoma/tamdoma-framework, all states: author @me created >= 2026-11-04 (limit 30), "assertClaimBindings" (limit 8), "namesHost sentence" (limit 8).

## Agent findings

(see forks/ and the opening map)
