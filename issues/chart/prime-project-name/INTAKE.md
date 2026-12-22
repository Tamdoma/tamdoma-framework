# Intake: prime-project-name

## Scope

A Prime Indexer project is named for what it is and who it is for, so the operator can find it in the Prime dashboard.

Grouping (A): eight reports, three destinations. site-check-truth (#1078, #1080, #1081, #1082, #1083), prime-project-name (#1084), docs-match-code (#1085, #1079).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1084
- Operator: door message 2026-12-17 (switch-on)

## Source: Tamdoma/tamdoma-framework#1084

# dev-index-urls names every Prime Indexer project indexing-<quote id>-b<n> (a UUID), so projects in the Prime dashboard cannot be told apart by client or network

Source: Tamdoma/tamdoma-framework#1084
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1084

Origin repo: MDConsultingNY/jc-signature-aesthetics

Unverified intake.

## Operator decision (Rudolf Novak, 2026-12-17)

- The Prime Indexer project name must be human readable and follow a what-who(-when) pattern, for example `PBN - JC Signature Aesthetics - 12/2026`, or only what and who (`PBN - JC Signature Aesthetics`), because the project can be reused later to index additional pages.

## Observation

The satellite-network-v2 `url-indexing` phase sent 102 URLs to Prime Indexer (network `jc-signature-aesthetics-cranford-nj-2026-12`, quote `q-64fb5aa9-8d11-45d9-927b-77cc9d63ad69`). The Prime project it created is named `indexing-q-64fb5aa9-8d11-45d9-927b-77cc9d63ad69-b1`. The name says nothing about the client, the network or the date, so the operator cannot find it in the Prime dashboard among other networks' projects.

## Location

`.claude/skills/dev-index-urls/scripts/run-index-urls.ts` submit path (satellite-network-v2 `url-indexing`, route `submit-indexing`, indexer `prime`).

## Reproduction

Run a satellite network through `url-indexing-quote` with `indexer: prime`, approve the quote, then run `url-indexing`. Every Prime send creates a project named `indexing-<batch id>`. Frequency: every Prime send.

## Expected behavior

A readable project name built from what the batch is, for whom and (optionally) when, per the operator decision above.

## Urgency

Operator usability. Nothing fails and credits are spent correctly, but Prime projects across clients look alike and must be matched by hand through `indexing-record.json` (`projectId`). Workaround: rename the project in the Prime dashboard by hand.

## Suspected cause

Agent's view. `run-index-urls.ts:353` hardcodes the name: `primeClient().createProject(\`indexing-${batch.id}\`, batch.urls)`, and `batch.id` is `<quote id>-b<n>` where the quote id is a UUID. No handoff input or network value (client name, network id) reaches the name, so the operator cannot change it. `libraries/prime-indexer-rest.ts` `createProject(name, urls)` passes the name to `POST /projects` unchanged.

Files read: `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`, `.claude/skills/dev-index-urls/scripts/libraries/prime-indexer-rest.ts` (installed consumer copy from the framework release, last touched by cc876206c6).

Not inspected: whether the website (non-satellite) indexing route uses the same name.

Related reports: Tamdoma/tamdoma-framework#1053 (closed; the Prime feature request. Its live example used the readable name `Michigan Foot & Ankle Southfield PBN 2026-12`, and it documents `POST /api/v1/projects/{project_id}/urls` for appending URLs to an existing project). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-12-15 (limit 30), and "prime indexer project name", "createProject indexing", "dev-index-urls name" (limit 8 each).

## Source: operator door message 2026-12-17 (switch-on)

I just pulled the 8 issues. I need you to consolidate them and chart them out. Easiest, most elegant solutions that won't pollute the codebase. Simplicity, clarity, elegance. Slot b consultant: pi gpt 6.3 astra high. Full autopilot mode. After every chart, run akrogon next.

## Agent findings

- `run-index-urls.ts` submit path names the project `indexing-${batch.id}` on every route, website and satellite alike (the only caller of `createProject`).
- The quote request carries no client or network name. Submit carries only the record path and action, by design (SKILL.md: the agent never carries the page list or the indexer into payment).
- Earlier live sends: a project named `Michigan Foot & Ankle Southfield PBN 2026-12` (#1053 intake) and `framework-probe-1053-2026-12-14` (prime-indexer forks/provider-choice.md Charting proofs, 201). A name holding `/` has not been observed.
