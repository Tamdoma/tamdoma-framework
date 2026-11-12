# Brief: opening map, chart topic-theme-fit

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The door turns operator notes and reports into work orders ("leaves") that other agents implement later. Before any question is settled, A and you each draw a map of this chart on your own. A does not see your map until both are finished, and you do not see A's.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `f754f69c54`).

## Task

Write your own territory map for this chart. Working statement: report Tamdoma/tamdoma-framework#583 says the satellite network plan picks each site's topic hubs and articles without looking at the site's theme. A site the operator named and themed for joints got spine pages, a site themed for PRP got back-pain and elbow pages, and the spine site got the PRP pages. The chart decides how a site's planned pages come to fit its theme, what happens when the pool cannot give every site enough on-theme pages, and how that work is split into leaves.

Words: a "satellite network" is a group of small sites built for one client. The "config" is the operator's network file, one entry per site with `persona_angle`, `target_keywords`, `working_title` and `domain`. The "pool" is the set of page records the research phase froze for the network. The "draw" is the seeded pick of each site's sections ("topic hubs") and child pages ("articles") from that pool during the `network-plan` phase. "In flight" means planned or partly built and never deployed. "Live" means at least one site deployed.

The map holds, grounded in code and files you inspected:

1. The mechanism today. How one site's topic hubs and articles are picked, from config to the written sitemap: which inputs seed the pick, how the pool is grouped into sections and children, how sibling sites are kept apart, and which later steps consume the pick (schema, link plan, image slots, content prep, writers, renderer). Name the file and function for each step. Confirm or correct the report's suspected cause (`seedDigest`, `jointSelection`, no theme input).
2. The pool. How `build-pools.ts` and the research phase produce page records and their groups, what a record carries that could be matched to a theme (group, slug, title, keywords, facts), and whether a real or fixture pool holds enough on-theme records for each site of a network with narrow themes. Use the reported network's shape (three themes: joints, PRP and prolotherapy, spine) and any pool on this machine, including the fixture network. Say what you could not check.
3. The theme signal. What in the config or the plan could state a site's theme: `persona_angle` and `target_keywords` as they are, the site name and domain, a new per-site field, or something research already writes. For each, say who writes it, when, whether it is free text or a closed set, and whether a script can match it to pool records without a model.
4. The shapes the fix could take, with what each could break or invite later, not only now. At least: the script scores pool records against the site's existing fields and picks the best fit; the operator pins or weights topics per site in the config; a model assigns hubs to sites once at research or plan time and the script only checks the result; research builds a pool per site from its theme, so no cross-site pick is needed; record only. Say which shape removes the whole class (a pick that ignores what the site is about) and which only this case. The operator's values: simplicity, function over form, removing over adding, and a model's judgment over deterministic code where the question is one of meaning.
5. What a fitted pick does to the properties the draw holds today: sibling sites stay disjoint, the pick is repeatable from recorded inputs, counts are covered, and the existing refusals fire when the pool is too small. Name each existing refusal code and the test that proves it. Say what a too-small on-theme pool should do: refuse, fall back to off-theme records, or shrink the site.
6. Networks in flight and live. The session's rule: a network still being built must be able to receive fixes, and a live one stays as it is. Say what a changed pick does to a network already planned and never deployed (the reported network is paused before `content-prep`), how it reaches such a network (the open leaves under `issues/open/predeploy-replan/` build a replan route), and what must not change for a live network (update cycles, drip pages, recorded seeds).
7. Earlier decisions that bind. Read each chart's `CHART.md` `## Forks taken` and `## Off route`: `issues/chart/in-flight-plan-upgrade` (replan route, "a replan may change what today's planner picks", the config-edit lock), `issues/chart/network-distinct-values` (scope 1a "the draws stay", its Off route line on one helper for all draws), `issues/chart/satellite-config-evolution`, `issues/chart/satellite-topic-facts`, `issues/chart/satellite-identity-spread`, and any other chart or closed leaf that fixed how the draw or its seed works (search `issues/chart/` and `issues/closed/` for the draw, the seed and the sitemap generator). Say which decisions stand as locks for this chart, which this chart would have to reopen, and name every open leaf under `issues/open/` that touches the same code.
8. Related reports. The intake names #68 (articles filed under sections round-robin), #462 (siblings drew the same QA questions), #512 and #280 (name versus domain). Say whether each is delivered, open, or part of this class, with the leaf or commit that shows it.
9. The proof. What free test would show a fitted pick on a three-theme network and one deliberate break turning it red, with the existing fixtures and tests. Say whether any model-facing input changes (a writer prompt, a research instruction, a recording), because that would need a paid re-record.
10. The material forks, the questions a practitioner would ask, and the pitfalls over the lifetime of the change. Known pitfalls to test, not to assume: a keyword match on free text is brittle; a new config field changes the config hash and every recorded seed; a fitted pick can starve a sibling; a theme the pool does not cover.
11. The split you would propose: which leaves, in which order, and which questions need a decision before any leaf is written. Say whether one chart is the right container, and name a simpler plan if you find one.

This is your own position. Mark each claim with the file and function you read, or say that you did not check it.

## Limits

- Read-only in the repo and in akrogon. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- Do not run `bun run framework:verify`, `bun run framework:verify:cheap` or any whole verify lane. Running one existing free test file or script is allowed when it writes nothing inside the checkout.
- A free local probe is allowed in a new temp folder outside the repo, for example a run of the sitemap generator over a fixture pool with three themed sites. Delete it and say so.
- No git write of any kind.
- Say what you did not reach.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text. You choose your own evidence.

## Context you receive

- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/INTAKE.md`. The report is under `## Source: Tamdoma/tamdoma-framework#583`. It is unverified intake: its suspected cause is a reading to check, not a finding.
- Session signposts (the operator's priorities and limits): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/forks/signposts.md`, sections `## Taken` and `## Needs`. In short: remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded, and the leaf names what still catches the failure. Cheap paid tests are allowed with operator approval per call, inside a USD 15 cap for the whole session. This repo only. A site still being built must be able to receive fixes, and a live one stays as it is. Every win found is charted. A rule a chart touches must first earn its place, and the operator decides every change to what blocks: a blocking check names the outcome it prevents and one valid variation it accepts.
- Lessons: `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md`. Lessons are observations, not rules.
- Area indexes: `/home/ivan/Work/infra/tamdoma/framework/docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/workflow/AREA.md`.

## Live surfaces

- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`: `seedDigest`, `jointSelection` and the sitemap generator.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/site-draws.ts`: the per-site draws and the `generateSitemap` call.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`: the plan route and the draw seed.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-discover-providers/scripts/build-pools.ts` and that skill's `SKILL.md` and subroutines: how the pool and its groups are made.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`: `$defs.site`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/satellite-network/`: the blueprint, the fixture network under `test/fixture-network/` and the tests beside these scripts.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/` and `/home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/`: open leaves near this code.

These are starting points. Other surfaces may matter. Finding them is part of the task.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/slots/map-B.md`. Plain words, short lines, a file and function for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/slots/map-B.md"
```
