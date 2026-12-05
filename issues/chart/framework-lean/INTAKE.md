# Intake: framework-lean

## Scope

Framework-wide removal of redundant, overgrown or dead parts (skills, subroutines, workspaces, blueprints, phases, hooks, workflow scripts, tests and checks) without losing a working behavior, plus a per-part test plan that proves each cut keeps the behavior. This chart holds the session's signposts original, the territory map and the split proposal. Product leaves land in the charts the split creates.

## Provenance

- Operator: 2026-12-03 door message (chart-issues arguments)
- Operator: 2026-12-03 second and third messages

## Source: operator 2026-12-03

I need you to make the framework 100% better by cutting redundancies, complexities and any other category of crap without degrading how it works. I need you to chart out the changes and process testing on a micro level (all aspects like workspaces, blueprints, phases, skills, subroutines and smaller parts) so that overall the framework works 100% better, faster, cheaper, etc. Slot b consultant: claude fable 5.2 high effort. Slot c consultant: agy neon xhigh.

## Source: operator 2026-12-03 (second and third messages)

Yes, also check all of the latest research on agents from the past 3 months that will strengthen the opinions. Notify subagents abotu that. You need to create those slots according to the skill. Name them differently, it doesn't matter.

Also look at the last 2 months of issues (not including issues related to satellite-network) and see where most of the fixes and problems went. This charting process if full creative process, there are no limits, except for the fact that I want the core to stay the same (workspaces, blueprints, phases, skills, subroutines with subcommand loading). Relay that to consultants and yourself.

## Source: operator 2026-12-03 (fourth message)

Parallelism is required sometimes. Like writing articles. I can't wait for a single agent to output 50 articles one at a time. So speed is also a factor.

## Source: operator 2026-12-03 (fifth message)

One other thing, we also need to prepare the framework for a project that I'm building that will use this as a factory in the backend to produce stuff while also putting all the deliverables into the client portal. So we will need to be shipping change logs as well as the reports and everything that's done in an easy to understand manner for the clients to see on the portal, which would be a separate application. This is not something that I want you to focus too much on, but I just need to make sure that this is doable, that we have a mechanism to transfer the data from the deliverables in a standardized way that is not too strict, so not only deterministic, into the client portal on the internet behind the logins.Send it off to the sub-agent consultants to think about this as well.

## Source: operator 2026-12-03 (sixth message)

But in general, I like the way this is going. I want to make sure that all of the redundancies are removed, that a lot of the things that are too complicated are simplified so that the system is scalable again.

## Source: operator 2026-12-03 (seventh message)

As many charts as we need. We need to be meticulous and test along the way. This will be a long process that you will need me to answer in detail all about from the high level of architecture and structure. So I don't mind spending time on this as long as the process will output a much better, more scalable tool that will also work to export stuff into the portal for the clients.

## Source: operator 2026-12-03 (eighth message, with whiteboard photo)

You can look up the portal inside of this infra folder. I think it's a sibling repo. But I'm also rebuilding it and making it much better based on the requirements that I will give you here. This is just for your information.

Photo: sources/whiteboard-2026-12-03.png. A's transcription, not operator words:

- Akrogon -> Master Factory (builds all).
- Into Factory: SEO, GA4, GTM, Ads, Social media, more; Dev -> Factory.
- Factory -> Portal. Also into Portal: Client Dashboard, Lens, further apps.
- Portal -> Payments; API -> Agents (permissions); Email -> Notifications; Ticketing system (001, 002) fed by Client Requests.
- Portal -> Backend (AM): hide from reports, proposals; Changelogs ("We ..." list); Reports (charts); Resources (PDF, images, text).
- Agentic Project Management: Not started -> Started -> Finished -> "Email Report!!!", feeding the Portal.

## Source: operator 2026-12-03 (ninth message)

Again, I will be rebuilding the portal from scratch. It will also have the project management aspect. It will have the payment system where the clients will be able to pay for deliverables right away. And they will have their own login system where we will get everything we need from them. They will get all the change logs on what's been done in an easy to understand way. And they will also get the reporting charts from all of the doings that are inside of this framework and all of the workspaces, blueprints, etc. Just keep that in mind and tell the sub-agents to keep that in mind.

## Source: operator 2026-12-03 (tenth message)

Find the best human expert way to resolve this problem in agentic engineering. Only last 3-4 months of data. You can take it into account. Tell the consulants to also find this. WE need to spend time and consult with real human research on this to solve it in the most elegant way.

## Source: operator 2026-12-03 (eleventh message)

Also, look at this discussion on X: [Image #2]. I'd rather have fewer key e2e headless tests that are fast and cheap to prove something, than thousands of pointless tests. Deterministic code and tests where it's actually needed, like we discussed. BUt kept to minimum and for important things like linting, etc.

(The first attached image repeated the whiteboard; the operator then sent the X post.)

Peter Albert (@peter_albert_), X post, 2026-12-01 9:23 AM, transcribed by A from the operator's screenshot sources/x-peter-albert-2026-12-01.png:

"The biggest enabler for us to ship hundreds of PRs per day per engineer and stop reading any code was to go all-in on headless e2e tests with digital twins.
Unit tests mostly became useless, current agents are good enough to not get some local logic wrong.
But if your tests test only user level behavior in a deterministic and fully realistic environment, you can make it very difficult for your agents to ever break anything in production.
Headless e2e tests means that you give your agents a way to control the product in a programmatic way without needing to use UI. You still need a lot of additional tests with UI, but these are typically slower, and much more flaky.
Digital Twins are fully functioning mock versions of all the services you integrate with. For us this is Stripe, Slack, Gmail and hundreds more. We have per test an fastapi web server running, that mirrors all the api routes of all these services. i.e /slack/messages/... And the app during testing then just swaps the base urls.
They get seeded with the initial state the test needs and are fully statefull (i.e if you send a slack message to it, it will later be visible in the search endpoint). This means we never have to worry about a flaky google oauth process in tests or about difficult to test race conditions with stripe.
It's honestly now very easy to build all this in a day and instantly make it very difficult to break anything. Just give above as prompt to your agents."

## Source: operator 2026-12-03 (twelfth message)

[Image: sources/x-peter-albert-replies-2026-12-01.png] <- but only when needed so tokens aren't wasted for non-important things.

A's transcription of the replies in the image (X, 2026-12-01), not operator words:
- Francois Laberge asks how UI code is detangled from headless code.
- Peter Albert: "Yeah we still run E2E tests with UI for anything thats client side, there is no real way around it. The headless thing is more about backend logic you can test from the user perspective, and avoiding needing to deal with flaky clicks and similiar"
- maciek asks whether e2e tests are a kept collection or written by agents on the go.
- Peter Albert: "Our agents build e2e tests for each new feature and bug fix. Because all the tests are very high level, we didn't have many issues that they were testing something not usefull. We keep a library thats constantly expanding. And have agents that autofix / remove flaky tests"

A's reading of the operator's note (operator may correct): adopt this pattern only where it matters; UI end-to-end tests and new end-to-end tests are added only for important behavior, so tokens are not spent on unimportant cases.

## Agent findings

- Size at 8db219ee4b (2026-12-03): 105 skill folders, 7 workspaces (apps, global, landing-pages, pitch, seo, strategy, website), 18 blueprint YAML files. Lines: `.claude/skills` 133k md + 400k ts (431 test files), `.claude/hooks` 62k md + 243k ts (412 test files), `.claude/workflow` 7.5k md + 47k ts, `.claude/workspaces` 15k md + 15k ts, `integrations` 28k ts.
- `framework:verify:cheap` runs 26 scripts in parallel. `framework:verify` adds `framework:verify:core` under the root-state guard.
- Seeds not imported: the operator note does not ask for them. 20 mirrored seeds exist.
- Prior charts with the same aim: framework-systemic-wins (Closed 2026-11-10, split into six charts), satellite-network-simplify (Handed off 2026-09-26), legacy-scripts-machinery (Handed off 2026-09-13), test-cost (Handed off 2026-10-13), verify-speed (Handed off 2026-10-08).
- `akrogon flaky`: font-gate browser tests (7, 5, 3, 3, 2 runs), capture goto wait (10), `(script) test:variant-parity` (7), `(log gone)` 35. Shown as intake candidates, not imported.
- `akrogon status`: walk-exits leaves deferral-unit-supersede, withdrawn-dilutor-drop and provider-path-resolve in plan.synthesis. No leaf in `failed`.
- "100% better" is not a measurable target. The signposts round turns it into ranked priorities and limits.
- Hotspots 2026-10-03..2026-12-03, satellite excluded by name (Haiku Explore, spot-checked by A on timings.jsonl): 854 non-satellite leaves created; 1,940 `fix` and 3,305 `test` commits of 7,496. Most fix commits: hook tests (330), dev-build-astro (297), skills `_shared` (267), workflow scripts (239), hook infrastructure (172), dev-build-emdash (95), test-audit-technical-seo (73), test-verify (71), dev-cf-workers-deploy (67), design-create-compositions (59). Merge attempts: merged 860, red 445. Leaf check time: `verify` 1,811 runs, 891 nonzero (49%), 244.7 h; `test_changed` 31.6 h; `cheap` 2,468 runs, 17.5 h (A recount). Failure-kind counts are keyword matches, low confidence.
- Portal: `/home/ivan/Work/infra/tamdoma/portal` has no commits, only `userinput/` (intakeprompt.md: rebuild the old portal, new UI, account types and stack; old-portal-spec.md; tamdoma-app-standard.md). The old app is `/home/ivan/Work/infra/tamdoma/portal-old`. The framework already holds a portal bridge, `integrations/portal/` (push-report, push-update, push-resource, push-input, pull-client-credentials, create-info-request), under `integrations/docs/app-api-contract.md`; no skill calls it (slot C, checked by A).

## Operator, 2026-12-05, semi-autopilot signposts round reply (verbatim)

1a | 2 - These were used, but not by me, but by other repo consumers on other computers. So do what you think is the best | 3 - Isn't this resolved by subroutines and subcommands that only enter the particular text or library when needed? How does that work today? Look it up in detail. | 4a | 5a | 6 - What do you mean by several projects? What do you consider projects in this case? | 7a | n12 - what is this how can I do this? What's up with all those Ns, when are they decided on?

## Operator, 2026-12-05, reply to the re-asked round (verbatim)

Okay, but these m-backlink and data-led PRs tests still need to go through trimming and pruning, okay? | 3 - How is this doable? What is the most elegant way to do this? How do we split the libraries and make them load exactly as they need to be loaded? Is there a way to create some kind of a system or a rule inside of the framework of what the biggest file size chunk can be? How do we split it? I don't understand. I want to understand. What is the best way to do it? Ask the consultants. | 6a | n3 ok

## Operator, 2026-12-05, on Q3 scaling (verbatim)

Okay, this is okay, but you need to take into account that we're going to be adding new skills and new subroutines as well. So, is this the most scalable solution? Give me your opinion and also ask the consultants. This is very important.

## Operator, 2026-12-05, authoring rules audit (verbatim)

Because we, while we find the best solution that reduces the context the most, we also need to update the rules files that skill creation and subroutine creation uses. What are those files, anyways?

Please look into this matter. Do we have duplicates? Do we have the skills as well as the rules for creating skills and subroutines? Are they conflicting?

## Operator, 2026-12-05, one place of change (verbatim)

But can we make the entire process more simple so there's no multiple places where this happens? Can you ask the consultants to see if only one point of failure but one point of change?

## Operator, 2026-12-05, final Q3 and session lease (verbatim)

3a, ok, let's do it
