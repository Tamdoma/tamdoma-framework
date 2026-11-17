# Intake: framework-model-judgment

## Scope

Framework side of loosening the deterministic and probabilistic parts of the system (Tamdoma/tamdoma-framework#650). Akrogon's half (Tamdoma/akrogon#140) has landed and is deployed: akrogon release 39e203a7, whose standing design, shapes, questions, plan-issue and check-issue now carry the model-choice line.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#650 (mirrored seed issues/seeds/650-framework-checks-and-lessons-keep-making.md)
- Operator: door t1xr, 2026-11-17, verbatim below.

## Source: operator 2026-11-17 door t1xr

look at the latest pulled issue that's about loosening the deterministic vs probabilistic parts of the system. It was posted an hour or two ago As a part of what's going on in the wireframe-skill-revamp  tab right now. Let's chart it out. Use all slot consultants. Full autopilot mode, including the signposts.

## Source: Tamdoma/tamdoma-framework#650

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Framework-side half of Tamdoma/akrogon#140. The akrogon seed owns the lifecycle rule that stops new proxies at charting, planning and review. This report covers what the framework itself holds:

1. **A batch phase can't close on a model judgment.** `advance-phase.ts` closes an execution phase only when every unit has a complete, current outcome or accepted residue (`.claude/workflow/orchestrator/parallel.md`, step 8). A model decision recorded with its reason has no complete-outcome form of its own. Designers therefore route uncertainty through a failed unit, a gate-bound checker finding and operator residue triage. The serp-wireframing record shows this step by step: "only a gate-bound checker problem covers a unit at close" (`issues/chart/serp-wireframing/forks/stops-locks-trust.md:47`). That is how the per-page THIN_READ stop (F5) came to exist.
2. **Lessons point the other way.** `learnings/LESSONS.md` lines 146, 148, 156, 172, 178, 214 and 243 state the "judge meaning, check literal paths" lesson. They keep gaining new cases in their history files (2026-09-30, 2026-10-01, 2026-10-08, repeated on 2026-11-04 and 2026-11-14) and never an Applied line. Lines 72 and 268 tell the reader the opposite. Line 268 (2026-10-29) moves a model call to "the deterministic floor". Slot D's single-pass count, low confidence: about 48 lines say add, tighten or keep a check, and 7 warn against one.
3. **Current instances.** #645: `check-extracted-entries.js` reports 42 findings on correct ecommerce data. #647: `verify-astro-architecture.js` fails 7 blocking checks on a correct build.
4. **A standing duty with no trigger.** The "Check reviews" pending step in `issues/chart/agent-latitude/CHART.md` says "Owner: operator, who asks for each listing or review ... Done when: never". The block ledger has been read once, on 2026-11-11, after the operator complained again. It does not see leaf-owned gates, planned tests or capture drivers, so it gives false cover.

Operator, 2026-11-17: "There should be no slop checks and tests." / "Everything that the model needs to decide should be loose, and not suffocated by endless tests." / "The intent is to never suffocate the agentic workflow with tests that go against the probabilistic nature of the agent. This has happened a while ago inside of the framework as well."

## Location

- Framework orchestrator: `.claude/workflow/orchestrator/parallel.md` and `.claude/workflow/scripts/advance-phase.ts` (batch close).
- `learnings/LESSONS.md` and `learnings/history/`.
- Chart `agent-latitude` pending steps.
- Checks named in #645 and #647.

## Reproduction

The latest case is serp-wireframing / wireframe-skill-revamp: four paid Buffalo capture attempts ran through the THIN_READ path before the gate was removed by the 2026-11-17 loose-judgment amendment (`issues/open/serp-wireframing/wireframe-skill-revamp/design.md`, "loose judgment"). Earlier cases: #389 (satellite-check-latitude), agent-latitude, halt-prose-match, writer-checker-rule-source.

## Expected behavior

- A unit whose model records a judgment and its reason (for example "facts-only, read too thin because ...") closes as a complete outcome. It needs no failed unit, checker finding or operator acceptance.
- Judgment lessons are retired by transfer into the akrogon rule from Tamdoma/akrogon#140 once it lands, with `Transferred` lines in their history files, not kept as Nits.
- #645 and #647 are judged under the same rule inside the existing framework-check-review chart, not in a second review chart.
- The agent-latitude "Check reviews" duty is dropped once akrogon#140's audit and review rules land.
- Real function checks stay: schema, references, checksums, spend, required records, security, accessibility minimums.
- No new scanner, registry or ledger.

## Urgency

High. It blocks paid runs and leaves repeatedly, and every chart that meets a quality concern rebuilds the pattern. Workaround: the operator asks for named checks to be removed after a blocked run.

## Suspected cause

Supported hypothesis, door A plus consultants B, C and D, blind review 2026-11-17. Earlier framework fixes changed the checks that already existed and left the creation paths alone:
- satellite-check-latitude removed named checks and rejected a general sweep "(scope)" (`forks/test-pinning.md:15`).
- agent-latitude changed admission in one satellite segment and left widening and reviews as operator pending steps. Its pilot still produced 11 form-only rounds against 6, with 8 from one deterministic log-facts check (`issues/closed/agent-latitude/new-rules-pilot/implementation/labels-new.md:223,231`).
- halt-prose-match anchored a text match instead of removing it (`forks/halt-signal.md:31`, dissent).
- The batch-close rule (item 1) is the framework's own reinforcing loop. Any quality worry has to become a gate-bound finding before a phase can close around it.

Whose view: agent, four seats agreeing, with operator words quoted.

Files read: the paths above, plus `issues/chart/{verifier-boundaries,agent-latitude,satellite-check-latitude,halt-prose-match,writer-checker-rule-source,copy-judgment-convergence,serp-wireframing}`.

Not inspected:
- `advance-phase.ts` code beyond the parallel.md rule text.
- Whether an existing outcome field could already carry a recorded judgment. The plan should check this first and reuse it if so.

Related reports:
- Tamdoma/akrogon#140: the lifecycle rule, the main fix.
- #389, closed: earlier satellite case.
- #645 and #647, open: current instances.
- #115: tests pinned to incidental details.
- #640, open: lesson-retirement test red. It is related only in that lessons are touched, a different defect.
- Searched Tamdoma/tamdoma-framework, all states: the author's issues from the last 2 days (limit 30), and the keywords "model judgment check" and "deterministic judgment". None covers this.

## Agent findings

- Akrogon side delivered: akrogon commits 5f3d1999, 12c8897f, b85d0990, d6079d29 and 39e203a7 are deployed at release 39e203a7 (2026-11-17T12:13Z). standing-design.md:11 now says "A script decides only what has one right answer ...".
- Related open seeds, recorded only under autopilot: #645 (check-extracted-entries.js) and #647 (verify-astro-architecture.js). Both are already routed by #650 to the existing framework-check-review chart.
- Seat files from the blind review behind #140 and #650: issues/chart/model-judgment/slots/framework-review/ in the akrogon repo.
