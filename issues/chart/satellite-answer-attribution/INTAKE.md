# Intake: satellite-answer-attribution

## Scope

local_qa satellite JSON-LD names no author or URL it cannot support: the client expert and client site stop being bound automatically, and the network audit checks the same rule.

Split by A under autopilot at the shared opening map (merged notes: issues/chart/design-prep-reruns/slots/map-merged.md). Six charts, one per destination: design-prep-reruns (#496, #499), satellite-answer-attribution (#501), satellite-nav-contract (#497, #498, #500), renderer-output-signatures (#503), dilutor-overlap (#502), archetype-templates (#504). Reason: each outcome has its own authority and can pass alone (B rebuttal B6, C rebuttal R4); #500 sits with the measures because what the measures must locate depends on the nav contract (B,C; C rebuttal R5). Rejected: A's first grouping of #501/#502/#504 into one chart by shared feedback loop (a shared detection gap is not a shared destination), and #500 with #503 by renderer-version owner (version numbering is sequencing, settled at merge). Rejected: a global sameness census (B rebuttal B1); each chart adds a narrow measure only where no check exists (C rebuttal R6, B rebuttal B1). Standing dissent: B would split client-first ranking out of archetype-templates into its own chart; A keeps it as a fork there.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#501
- Operator: door pane wA:pMT, 2026-10-29T15:24Z, /chart-issues arguments

## Source: Tamdoma/tamdoma-framework#501

# Satellite local_qa JSON-LD attributes every answer to the client's expert and links the client site, tying satellite sites to the client and to each other

Source: Tamdoma/tamdoma-framework#501
URL: https://github.com/Tamdoma/tamdoma-framework/issues/501

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

On network `apollo-house-nyc-2026-q4` (blueprint `satellite-network-v2`), observed 2026-10-29, all 3 `local_qa` sites emitted client identity in JSON-LD:

- Every QA page (31, 25 and 41 pages) carried `acceptedAnswer.author` = the client's expert (Person, jobTitle CEO), with `url` and `sameAs` = the client primary_site URL.
- Every `Answer` carried `url` = the client primary_site URL.
- The about pages carried the same Person node (`@id <site>#answer-author`).

The expert's name appears on no visible page. The same author node and client URL on every satellite ties the satellites to the client and to each other in structured data.

## Location

- `.claude/skills/arch-discover-page-schema/SKILL.md:92` (Process step 5)
- `.claude/skills/arch-discover-page-schema/templates/local-qa-question-detail.json` (author `url`/`sameAs` and `Answer.url` = `{{client.primary_site}}`)
- `.claude/skills/arch-discover-page-schema/templates/local-qa-about.json` (`#answer-author` node)
- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts:378-385` (token binding)
- Phase: network plan / per-site schema, output `site-N/02-schema/schema.json`

## Reproduction

Plan any satellite network with a `local_qa` site and a client config that sets `expert_name`. Every `question_detail` page and the about page carry the client expert Person node and the client primary_site URL. Deterministic from the shipped templates. Seen on 3 of 3 `local_qa` sites.

## Expected behavior

Satellite schema never carries client identity. Answers are authored by the satellite's own persona or publisher, or carry no author.

## Urgency

Every `local_qa` site in every network exposes a shared client footprint in JSON-LD, which defeats the separation the satellite network depends on. Workaround used: edited `site-N/02-schema/schema.json` to set author to the site's own publisher Organization and remove `Answer.url` and the about-page Person node.

## Suspected cause

The framework binds the answer author to the client by design. `SKILL.md:92` says "For `local_qa`, resolve `answer_author` once from `client` ... Use `client.primary_site` for every client-owned `url` and `sameAs`." `schema-mapper.ts:378-385` sets `answer_author.type` to Person when `client.expert_name` is set, `answer_author.name` to `client.expert_name`, and `client.primary_site` from the client config. The question-detail template hard-codes `{{client.primary_site}}` for author `url`, `sameAs` and `Answer.url`, and the about template emits the same author node with a site-scoped `@id`.

Contributing condition: the audit enforces the client-derived shape. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1795-1798` (`networkQAChecks`) expects author type Person whenever `client.expert_name` is set and halts `ANSWER_AUTHOR_SHAPE_INCONSISTENT` otherwise. So the local workaround (publisher Organization as author) likely fails the network audit while `expert_name` is configured. This is inferred from the code and was not run.

Whose view: reporter (cause paths and workaround), agent (audit enforcement).

Files read: `arch-discover-page-schema/SKILL.md`, `templates/local-qa-question-detail.json`, grep of `templates/local-qa-about.json`, `arch-plan-satellite-network/scripts/schema-mapper.ts` (lines 337-385), `test-audit-satellite-network/scripts/audit-core.ts` (lines 1788-1815). All are consumer-repo copies of framework release `985ab996`.

Not inspected: `network-plan.ts` client config loading, the schema-mapper and audit tests, `fixtures/examples/local_qa.example.json`. Would disprove: a blueprint or config option that keeps client identity out of satellite schema.

Related reports: Tamdoma/tamdoma-framework#304 (satellites all link to the single client.primary_site, which is about the link target, not schema identity). #50 (other local_qa schema determinism issues, a different defect). Searched Tamdoma/tamdoma-framework, all states, limit 10: "answer_author", "local_qa schema", "local-qa-question-detail", "acceptedAnswer author", "client.primary_site", "expert_name", "JSON-LD client identity", "answer author Person", plus own reports since 2026-10-27 (limit 50).

## Source: operator 2026-10-29T15:24Z

Look at the latest pooled issues, use consultant slot B and slot c which are already active in this herder pane. Make sure to use autopilot mode, chart them out. After charting, nudge the watch framework tab here in Herder. This is the watcher tab. Tell it to move the handoffs to production.

## Agent findings

See the merged opening map at issues/chart/design-prep-reruns/slots/map-merged.md (A, B, C independent maps and rebuttals in the same folder). Chart-specific findings are recorded in this chart's forks.
