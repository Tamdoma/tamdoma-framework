# Intake: satellite-design-repair

## Scope

Destination framework (registered key `framework`). Two satellite design-lane defects: design-satellite-homepage step 4 shows a record-design-step.ts command without `--network`, so it fails "no log destination" (#950), and a live satellite site cannot get a scoped operator design repair in a later update cycle because design-prep blocks it under the one-repair allowance (#951). Grouping is A's, at the signposts (issues/chart/emdash-suite-truth/forks/signposts.md, pick 8a).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#950 (mirrored seed issues/seeds/950-design-satellite-homepage-step-4-gives-a.md)
- GitHub: Tamdoma/tamdoma-framework#951 (mirrored seed issues/seeds/951-live-satellite-site-cannot-get-an.md)
- Operator: door t1xr message 2026-12-01 (chart-issues arguments)

## Source: Tamdoma/tamdoma-framework#950

# design-satellite-homepage step 4 gives a record-design-step.ts command without --network, so every run fails "no log destination" (exit 2)

Source: Tamdoma/tamdoma-framework#950
URL: https://github.com/Tamdoma/tamdoma-framework/issues/950

Origin repo: MDConsultingNY/layna-young

Unverified intake.

## Observation

Running record-design-step.ts exactly as design-satellite-homepage SKILL.md step 4 shows it fails with "no log destination: pass --network <id> or set DESIGN_LOG_PATH" (exit 2). Adding `--network <id>` makes it work.

## Location

`.claude/skills/design-satellite-homepage/SKILL.md:51` and `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts:62-66`, during satellite-network-v2 design repairs inside network-review-verify.

## Reproduction

After a design repair dispatch returns, run `bun .claude/skills/design-satellite-homepage/scripts/record-design-step.ts --handoff <path> --step repair --site site-3 --revision <n>` with DESIGN_LOG_PATH unset. It fails every time.

## Expected behavior

The command the skill shows runs as written.

## Urgency

Low. The run stops at this step until the operator adds `--network <id>`. Workaround: add `--network <id>`.

## Suspected cause

SKILL.md step 4 leaves out `--network`, which the script needs to find its log path because no framework file sets DESIGN_LOG_PATH (grep over `.claude` finds it only in record-design-step.ts). Agent's view. Files read: SKILL.md, record-design-step.ts, release `80b634795` (both unchanged there). Not inspected: whether a harness is meant to set DESIGN_LOG_PATH. Related reports: none found (searched Tamdoma/tamdoma-framework, all states: "record-design-step", "DESIGN_LOG_PATH", "homepage-design-log", "no log destination").

## Source: Tamdoma/tamdoma-framework#951

# Live satellite site cannot get an operator design repair in a later update cycle: design-prep blocks it under the one-repair allowance, and the only path left is a full redesign

Source: Tamdoma/tamdoma-framework#951
URL: https://github.com/Tamdoma/tamdoma-framework/issues/951

Origin repo: MDConsultingNY/sincerely-skin

Unverified intake.

## Observation

On live network sincerelyskin-edgewater-nj-2026-11, the operator found a small empty decorative bubble on site-5's 404 hero at 1440 after launch. The site was republished into update cycle republish-3cbca2a7-86f7-4a68-a18e-97c9f0574959, and a reason was written to site-5/05-design-system/design-review-request.json. design-prep.ts emitted no repair unit and listed site-5 under "blocked" in homepage-design-blocked.json. Site-5 had spent its one repair before launch on a sticky-header anchor fix (revision 2, cycle 1). The only path left is operator_named_sites, a full redesign, which is far out of proportion to a one-element fix. The operator shipped with the flaw.

## Location

design-satellite-homepage / design-prep.ts, network-homepage-design phase of satellite-network-v2, entered via enter-blueprint --at content-review after admin-satellite-republish.

## Reproduction

1. Launch a network where a site used its design repair during the first walk.
2. /admin-satellite-republish <network> <site> --confirm.
3. Write a new reason to <site>/05-design-system/design-review-request.json, with no consumed_at.
4. Run design-prep.ts <network>: the site is listed as blocked, and no handoff is emitted.

## Expected behavior

A republish or update cycle allows a scoped repair of a live site's package without a full redesign. Not decided how.

## Urgency

Low to medium. This is cosmetic on 404 and noindex pages, but it hits any post-launch design fix. Workaround: ship as is, or run a full operator redesign with a full rendered review round.

## Suspected cause

Agent view. design-prep.ts:783 (D6) blocks a repair when pkg.repairs_used >= DESIGN_REPAIR_ALLOWANCE (1, set in _shared/libraries/homepage-design.ts:16). The package cycle is not advanced by admin-satellite-republish, so the allowance spent before launch still applies in the update cycle.
Files read: design-prep.ts lines 640-800, homepage-design.ts:16, design-satellite-homepage/SKILL.md step 3.
Not inspected: whether any other path increments pkg.cycle.
Related reports: #610 (design-blocked rows hold the gate; different), #548 (home display literal text forces redesign; different trigger). Searched Tamdoma/tamdoma-framework, state all, limit 4 for: "DESIGN_REPAIR_ALLOWANCE", "one repair per cycle design", "operator design repair blocked", "homepage-design-blocked operator".

## Source: operator door message 2026-12-01

I pulled 30 new issues from GitHub. You need to get them, consolidate them, and categorize them. Use the currently active consultants Fable and AGY in this tab. Full autopilot mode, even the signposts. Think about the problems from a systems perspective. Always lean towards removing redundancies while you are consulting with consultants. I do not want to stack code on top of code on top of code just to solve problems. Make all of the solutions elegant, clear, and functional. Function over form. Reducing complexity in the codebase is the key. Think about it as a systems thinker. Think about all the reinforcing and balancing loops as well as all of the stock and flow analysis. See the targets, too. For every chart when you release it, use Akrogon next and notify the watcher agent in w-framework

## Agent findings

- 2026-12-01 pull at 2026-12-01T07:43:22Z: split by A at the signposts; this chart holds #950 #951. Signpost 5a steers both: a script finds what it needs from its own inputs (#950), and the fix sits at the owning boundary (#951). #951's expected behavior says "Not decided how": the repair path is an open fork for the map.
- Needs sheet: no row for this chart (issues/chart/emdash-suite-truth/forks/signposts.md `## Needs`).
