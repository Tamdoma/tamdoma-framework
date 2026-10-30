# Chart: satellite-answer-attribution

## Destination

local_qa satellite JSON-LD names no author or URL it cannot support: the client expert and client site stop being bound automatically, and the network audit checks the same rule.

Route: lifecycle

## Forks taken

- [answer-attribution](forks/answer-attribution.md): the new frozen renderer removes Answer author/url and the `#answer-author` node from local_qa JSON-LD; templates, mapper and stored schema unchanged; the audit drops both client-binding rules and refuses those fields plus any client-host url/sameAs/@id on package local_qa sites at every version (A's pick 1a 2a 3a; B dissents on the host rule and exact id, C on pooled scope)

## Open forks

none

## Fog

none

## Off route

- QAPage eligibility: Google's QAPage guidelines exclude a single site-written answer with no way for users to add answers, and the template lacks `answerCount` (A,B). A schema-type change is its own outcome, not needed for attribution; recorded only.
- `expert_bio` slot name on the about page claims a biography while the renderer fills it from `meta_description` (C). Off this destination; recorded only.
- Conditional truthful author (client expert with visible byline and provenance): a future feature with its own chart (B3).
- Pooled local_qa sites: not checked by the new audit rule and not fixed by the renderer; they keep the client author until moved to a package renderer (fork Q3).
- Deleting `client.expert_name`/`expert_title`: would change stored schema bytes under the drift lock (fork Q2).

## Pending steps

none

## Mode record

- mode 2026-10-29T15:24:23Z wA:pMT fe0cd6a0-0d0f-448d-a85c-63d74f96c053: on (autopilot from the operator words in INTAKE.md; handed: design-prep-reruns, satellite-answer-attribution, satellite-nav-contract, renderer-output-signatures, dilutor-overlap, archetype-templates, split by A from pooled #496-#504 at the shared opening map; consultants B wA:p1PH codex, C wA:p1PJ pi)
- mode 2026-10-29T15:50:25Z wA:pMT fe0cd6a0-0d0f-448d-a85c-63d74f96c053: handover 2026-10-29T15:50:25Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/design-prep-reruns/handover-2026-10-29T15:50:25Z.log: handed satellite-answer-attribution (#501), satellite-nav-contract (#497 #498 #500), renderer-output-signatures (#503), dilutor-overlap (#502), archetype-templates (#504), in that order; consultants B codex wA:p1PH, C pi wA:p1PJ; instructions: operator, door pane wA:pMT, 2026-10-29T15:24Z, scope after every handed chart is handed off (verbatim in each INTAKE.md): "After charting, nudge the watch framework tab here in Herder. This is the watcher tab. Tell it to move the handoffs to production." The watch-framework tab is wA:t7V, its agent pane wA:pF9 (claude); the last A prompts it once with herdr after the last handed chart is handed off, naming the handed-off issues/open folders. Door practice carried: the shared opening map and rebuttals live in issues/chart/design-prep-reruns/slots/map-*.md and count for every chart; each chart's INTAKE.md Scope holds the split reason; restart consultants at each chart entry; stay in turn while consultants work; one fork file per chart where its questions present together; blind notes, merge, one rebuttal each, A's round and pick, one focused final-shape check (another only when a correction adds a mechanism), leaf drafts in the scratchpad reviewed by B and C, then transfer with state.yaml last; seats.yaml for each remaining chart is created by the A that enters it. Cross-chart: satellite-nav-contract and renderer-output-signatures each cut a renderer version; the later merger re-freezes at the next number (sequencing, not blocked-by).
- mode 2026-10-29T15:51:07Z wA:pMT 7d895bfa-bea4-4c22-8d78-6ed972a78f96: continue autopilot (handover 2026-10-29T15:50:25Z)

## Autopilot

- switch-on: INTAKE.md Source: operator 2026-10-29T15:24Z
- consultant: B wA:p1PH codex, C wA:p1PJ pi, none dropped
- route: lifecycle
- recorded only: seed #505 (content-verify cross-site copy judgment) appeared at the pre-handoff pull, outside the handed list and not this scope; no close offers under autopilot.
- handed off: local-qa-answer-attribution (issues/open/satellite-answer-attribution/), sources #501
- main step: none
- friction: C's pane stayed working for minutes after writing its final-check return, so the leaf-review prompt went to B first and to C after C went idle; the final-shape check found the exact-id mismatch with caller-passed site URLs, and the leaf review found the shared CLIENT_ORIGIN_VIOLATION code (B) and a command-named criterion (C)
- usage: USAGE.md, chart satellite-answer-attribution - operator wait 37.7 min, operator turns 1; A=41075, C=33902, B=10537 output

Handed off 2026-10-29
