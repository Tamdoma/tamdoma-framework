# Chart: halt-prose-match

## Destination

A worker reply or gate log is read as a halt only from a line starting `HALT:` (or a whole `status: failed` line), through one shared matcher, so a passing gate whose reply says "no halt:" closes, while every real halt still blocks with the same code (#545).

Route: lifecycle

## Forks taken

- [Signposts](forks/signposts.md): session signposts, A's picks (original for this door session).
- [Halt signal](forks/halt-signal.md): one shared line matcher for every reader; no migration of the stuck record (A's pick 1a 2a 3a; B dissents on 1a).

## Open forks

none

## Fog

## Off route

- `run-internal-gate-function-proof.ts` `HALT_RE` (accepts dash forms on live proof text): no report; unchanged.
- The `missing-halt` WARN heuristic in `analyzeToolOutput`: advisory, no report.
- Clearing stored `failure_evidence` on a later pass: the sanctioned re-dispatch already supersedes; the r8 record on sbb-greenwich is client data.

## Pending steps

none

## Mode record

- mode 2026-11-04T11:59:22Z t3k 18bc70d0-f2b3-4e27-9814-97336048e14f: on full autopilot (signposts: A). handed: all 19 seeds under issues/seeds pulled 2026-11-04 (#506, #507, #508, #512, #518, #536, #538, #539, #540, #541, #542, #543, #544, #545, #546, #547, #548, #549, #550); consultants B codex gpt-6.1-sol high hc fw-slot-b t3y, C claude claude-fable-5-1 high hc fw-slot-c t3z

## Autopilot

- breach: none
- switch-on: INTAKE.md "Source: operator door pane t3k 2026-11-04T11:59Z"
- consultant: B codex fw-slot-b t3y, C claude Fable 5.1 fw-slot-c t3z, started fresh 2026-11-04T11:59:22Z as hc children of t3k with panes (B right of A, C below B); both answered ready
- route: lifecycle
- friction: herdr-app has no HERDR_ENV, peer-create/peer-ask/peer-wait/peer-restart/door-reset call old herdr; consultants run by hand per akrogon issues/chart/herdr-app/INTAKE.md (hc run, terminal.keep, hc send reports); seat sessions read from transcript files, not herdr agent list
- signposts: A — original at issues/chart/halt-prose-match/forks/signposts.md
- consultant: B and C ran signposts, opening map, one rebuttal each, one focused final-shape check and one leaf review each (no loss)
- recorded only: open-time close offers for #506, #507, #508, #512, #518 (owned by unfinished charts renderer-purchase-lane and site-identity, not delivered); #536 partial (items 1, 2, 4 delivered by network-spread, item 3 handed into home-about-formula); 23 flaky tests listed by `akrogon flaky`, all `verify`, outside the handed list
- recorded only: destination check 2026-11-04 (akrogon pull, 19 seeds); #545 full match confirmed by A
- handed off: framework issues/open/halt-prose-match/halt-line-signal (sources Tamdoma/tamdoma-framework#545); grants none; no paid launch; no live run; no seats block; route lifecycle
- usage: USAGE.md
Handed off 2026-11-04
