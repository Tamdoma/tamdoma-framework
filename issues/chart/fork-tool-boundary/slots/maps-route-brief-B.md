# Fork notes brief: maps-route (slot B)

You are slot B, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. The door runs under full autopilot: A picks each fork after merging your blind notes with its own. Work read-only except your return file. You may run free read-only observations (a public Google Maps page read through the installed `blepsis` CLI in a hidden browser it launches, `blepsis --self-check`); record each with command, date, result and limits. No paid calls, no model sessions, no logged-in accounts, no use of the operator's own Chrome.

## Task

Write blind notes for this fork, per the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section `## Blind peer exchange` (the paragraph defining the five parts of a returned peer file). Your own position, not a review of anyone.

## Fork question

Which path reads Google Maps profile facts (profile URL, Google rating, review count) for `arch-discover-providers`, and what does a failed read do (#568)? Today `subroutines/discovery/search-providers.md` requires a confirmed Maps profile URL (`/maps/place/...` or `/maps/search/?api=1&query=...&query_place_id=...`) and rating/review values with `source_url`, names WebSearch as the only tool, and lets "genuinely unavailable" become `null`. The worker reached for the personal browser. The enforcement-point fork is taken: subagent calls to `mcp__claude-in-chrome__*` are now denied with a tool error naming `connectors/browser-automation`. Say which path the step uses (agent-driven blepsis ops, a deterministic script over blepsis, WebSearch-only with a narrowed contract, an official API, or other), who owns it, what the observations record as source, how a connector or page failure (blepsis missing, browser not launchable, consent wall, captcha, layout change, timeout) is kept apart from a real "no profile" result, and which free observation proves the path before handoff.

## Permitted context

- Intake (verbatim report): /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/INTAKE.md, section `## Source: Tamdoma/tamdoma-framework#568`.
- Signposts (locks, A's picks): /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/forks/signposts.md. Binding here: 1a; 2a smallest change that removes the reported failure; 3a free charting proofs only, no new recurring paid spend, consumers stay runnable on their own, no shared credential; 4a fix forward, affected consumers recover through existing reruns; 5a fix at the source; 6a a check whose failure would ship silent wrong output halts with a named fix, no waiver flags.
- Taken fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/forks/enforcement-point.md, section `## Taken`.
- Shared opening map you co-wrote: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ended-child-launches/slots/map-merged.md, section `## fork-tool-boundary (#568)`.
- Live surface: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-discover-providers/ (SKILL.md, subroutines/discovery/search-providers.md, scripts/build-providers.ts and its tests, schemas/provider-observations.schema.json), .claude/skills/_shared/subroutines/connectors/browser-automation.md, .claude/workflow/orchestrator.md section `## Browser Access`, .claude/docs/browser-default.md, consumers of `google_business_profile`, `google_rating`, `google_review_count` (write-satellite-content/scripts/content-weaver-contract.ts, arch-differentiate-satellite-anatomy). `blepsis --help` lists the ops; `blepsis launch` starts a hidden browser with a dedicated profile.

Questions to settle in your notes, at minimum: what downstream does with a null profile, rating or review count (ranking null-tail, `CLIENT_NOT_RANKABLE`, review-page links) and therefore which nulls ship silent wrong output; whether a Maps read is needed for every provider or only to confirm a profile WebSearch surfaced; Google's terms and robots stance on automated Maps reads and what a practitioner doing local-SEO data at scale uses; whether a script or the agent should drive blepsis; how the observation's `source_url` names the Maps page read.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/slots/maps-route-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/slots/maps-route-B.md"
