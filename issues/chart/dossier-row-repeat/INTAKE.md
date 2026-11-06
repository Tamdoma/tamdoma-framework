# Intake: dossier-row-repeat

## Scope

#561 (content-verify flags ranked-list rows holding only a provider's dossier name and town as cross-site repeated sentences, so each repair round moves the collision)

## Provenance

- GitHub: Tamdoma/tamdoma-framework#561
- Operator: door pane t3k (herdr-app session infra), 2026-11-05

## Source: Tamdoma/tamdoma-framework#561

# content-verify flags ranked-list rows holding only a provider's dossier name and town ("Ward Dean, MD, based in Pensacola") as cross-site repeated sentences, so each repair round just moves the collision

Source: Tamdoma/tamdoma-framework#561
URL: https://github.com/Tamdoma/tamdoma-framework/issues/561

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

content-verify's mechanical floor flags `cross_site_sentence_repeat` on ranked-list item lines that hold only a provider's name and town. Two sites in one network list the same dossier providers, so the lines match. Every repair round moves the collision to new wording instead of removing it.

Network `dr-v-wellness-2026-11` (sites 5, 6 and 7 share one Pensacola ranking), across three verify rounds:

- Round 1 flagged `"Living Waters Regenerative Medicine Center (Gulf Breeze)" also on site-7`.
- The repair workers then added street qualifiers ("Ward Dean, MD (Plantation Rd)") only to dodge the check.
- Round 3 flagged `"Ward Dean, MD, based in Pensacola" also on site-7`, `"Inspired Health & Wellness, based in Pensacola" also on site-7` and `"Living Waters Regenerative Medicine Center, based in Gulf Breeze" also on site-7`. These were on site-5 `glp-1-medicines-by-schedule` and site-7 `thyroid-blood-tests`.
- The round-3 repair rewrote the site-7 lines back to `Name (City)`, the form round 1 flagged.

## Location

`write-satellite-content` content-verify, `scripts/verify-network.ts`: `rawPageSentences` (around line 1170) and `repeatFindings` (around line 1402).

## Reproduction

1. Plan a network where two sites share one provider ranking.
2. Give two ranked pages on different sites overlapping windows (common after #544 and O3-style windows that start at rank 2, 3 or 4, because only the top ranks carry criterion values).
3. Write each list item as the provider name plus its city.
4. Run `verify-network.ts <network_id> <gate_handoff>`. Both pages get `cross_site_sentence_repeat` items.

Frequency: every round on this network.

## Expected behavior

A provider's dossier name and location in a ranked-list row is factual data shared across sites, not an authored sentence. It should not count as a repeated sentence. Authored copy around the list should still be checked.

## Urgency

Each false item uses a bounded copy-cycle repair round. Here, a third operator-approved round was needed partly because of it, and writers produce contorted rows (street qualifiers, "based in" phrasings) to get past it.

Workaround: none in-workflow except an operator `accept` at `VERIFY_COPY_BOUND`.

## Suspected cause

Agent view. `rawPageSentences` collects every `inline` token inside a `paragraph_open`/`paragraph_close` pair. markdown-it wraps each list item's text in a paragraph token (hidden in tight lists), so list rows become sentences. There is no minimum length, and the exemption set (`exemptNorms`, built from marks and headings) has no entry for dossier provider names or locations. `repeatFindings` then flags any normalized form found on two sites.

Contributing condition: windows on shared rankings overlap by design once only a few providers carry criterion values.

Files read:
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`, lines 1150-1200, 1286-1310 and 1398-1432. These are installed framework copies in the consumer repo, not the destination source.

Not inspected: `normalizeSentence` in `_shared/libraries/sentence-normalize`.

Related reports:
- Tamdoma/tamdoma-framework#428 (closed). Same floor, different input: list markers, decimals and domains.
- #558 (open). Overlapping windows on shared rankings.

Searched Tamdoma/tamdoma-framework, all states, with "sentence repeat list", "cross_site_sentence_repeat" and "provider name ranked list repeat" (limits 8-10), plus my own reports since 2026-11-03.

## Source: operator door pane t3k 2026-11-05

ok, elid, tell me exactly what you need. Consolidate all issues (the new ones as well), and tell me what you need. After you get everything you need from me, then chart it all out on autopilot. Also, there is one Akron issue that just flowed out through this conversation with you. Even on full autopilot mode, if the agent thinks it will need something from me during the charting process, the slot A has to ask me before. his is specific for that part that talks about API keys as something that only I can do.

Operator answers, door pane t3k 2026-11-05: "a1 - approved, a2 - yes | a3 - remove this issue completely, we're not testing that for now | a4 - approved | a5 - o1. use the existing token that's already there. If it doesn't have the permissions, check and tell me | a6 - seed it. It can also discover it after the signposts as well (if manual or automatic), but anything after that, no more."

Session context: full autopilot (signposts: A), consultants B codex fw-slot-b, C pi fw-slot-c, D agy fw-slot-d, from the operator's earlier words in this door session.

## Agent findings

none yet
