# Design: ecommerce-team-intake

## Binding decisions, verbatim

### ecommerce-team (issues/chart/business-write-orchestrator/forks/ecommerce-team.md), A's pick under autopilot 2026-10-21, round 3 "1a"

Add `team/overview.md` to the ecommerce blueprint's Phase 0 business tree, Phase 1 required information and Phase 1 exit validation criteria, mirroring local-business, so the record `write-content` Step 0.5 requires is asked at info-gathering. Text only. Rejected: a TypeScript checkpoint validator for team (machinery no other blueprint has for team), team optional for ecommerce (lets generic copy through on eight page types). Product coverage stays per unit and is completed through the lane.

### Correction 2026-10-21 (A under autopilot, from leaf review B R5 and C D4)

Local-business and national-brand list `team/overview.md` only in their Phase 0 business tree; neither asks in Phase 1 nor requires it at exit. Ecommerce therefore adds the tree line and a Phase 1 required-information line, and leaves its exit validation criteria unchanged, so it is not stricter than the other two. The agreement check covers the Phase 0 tree of every website blueprint that runs `write-content`. (A,B,C)

### lane-home (issues/chart/business-write-orchestrator/forks/lane-home.md), A's pick under autopilot 2026-10-21, round 1, Q1 1a only

One named collection skill writes missing business records through the existing declared-output lane in any phase, and ecommerce info-gathering collects team so the team halt stops recurring. This leaf owns only the info-gathering part.

### Excluded here

- lane-home Q2 (korvat delivery) and all of lane-shape (collection skill, admission, create-only, approval) belong to leaf `business-record-lane`.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: the blueprint list is a second copy of `write-content`'s team requirement, so writer and checker share one rule through an agreement check that reads `write-content`'s instructions rather than a hand-copied path list; the check shows one deliberate break (ecommerce team line removed) turning it red. No live run.

## Leaf architecture

Owned surfaces: `.claude/workspaces/website/blueprints/ecommerce-website.md` (Phase 0 business tree, Phase 1 required information) and one agreement test in the hook or workflow test suite. (A,B,C)

States and consumers: the blueprint text is read by the orchestrator at info-gathering and by blueprint parsers. Open for the plan: whether any parser or snapshot test (for example a blueprint fixture or `contracts:verify`) reads the Phase 0 tree and needs its expected output updated.

Requirement source: `.claude/skills/write-content/SKILL.md` Step 0.5 and `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (team read). Open for the plan: the narrowest place the check can read the required path from without copying it, and how it finds the website blueprints that run `write-content` (ecommerce, local-business and national-brand today; local-business and national-brand already list the path in their Phase 0 tree).

Exclusions with owners: product records stay per unit and are added through leaf `business-record-lane`; local-business and national-brand text is unchanged; exit validation criteria are unchanged in all three.
