# Intake: issue-loops

## Scope

Shared opening chart for the 2026-12-02 door session. Holds the session's signposts original and the shared opening map over every pulled seed. After the map it keeps only the cross-cutting category its map assigns to it; every other category gets its own chart with its sources copied verbatim there.

## Provenance

- Operator: 2026-12-02 door session, two messages in the door terminal (t1xr)

## Source: operator 2026-12-02 message 1

I just pulled another series of issues. Where are they coming from?

## Source: operator 2026-12-02 message 2

Okay, I need you to consolidate all the issues into categories and chart them out properly. Use slot B consultant, which is AGY Neon High Effort and Fable 5.2 Medium Effort. Full autopilot mode. Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants. After every chart, use Akrogon Next and notify the watcher (w-framework).

## Agent findings

- Pull 2026-12-02T07:50:20Z: 56 open reports mirrored in `issues/seeds/`.
- Owned elsewhere, skipped: #650 (chart report-owner-sweep, open), #936 (chart local-landing-services, open), #723 (leaf akrogon/bun-test-path-refusal).
- #795, #809, #810, #811, #848, #855, #856, #858: no owner; ended charts ownerless-reports, analytics-port, truthful-gates, walk-stop-truth, satellite-live-edge and satellite-state-truth name them. ownerless-reports `wait:` line holds them on needs rows N5 (#795), N6 (#809-#811), N7 (#855), N8 (#848, #858), N9 (#856), all pending operator supplies. Drafts exist in those charts. They are carried onto this session's needs sheet and enter the map for loop analysis only; they are not re-charted until their rows are supplied.
- #795, #809, #810, #811 hold `## Operator decision (Ivan Juras, …)` sections; their decision forks already exist in ownerless-reports/forks (taken at that chart's import). #936's decision belongs to local-landing-services.
- #957-#1001 (45 reports): no owner. 37 (#960-#996) were filed by the operator's /learn-issues run 2026-12-01 16:30 UTC (Checkable outcome, `learn-issues/SKILL.md` § Sort), each with a `Lesson history:` line. #957, #959, #998, #999, #1000 come from consumer projects (filed by CastrumS). #958, #997, #1001 were filed by the operator outside that run.
- Reading of "slot B consultant, which is AGY Neon High Effort and Fable 5.2 Medium Effort" (A's): two door-created consultants, B = agy gemini-4-neon-high at effort high, C = Fable 5.2 at effort medium on C's default harness pi (`opencode/claude-fable-5-2`).
- Reading of "After every chart, use Akrogon Next and notify the watcher (w-framework)" (A's): after each chart's handoff, run `akrogon next` at the registered root and `hc send` a one-line notice to the w-framework terminal (t1xw at 2026-12-02). This operator instruction overrides the default "handoff runs no `akrogon next`".
