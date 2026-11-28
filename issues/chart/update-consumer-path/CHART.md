# Chart: update-consumer-path

## Destination

`bun run framework:update` gives a consumer one way out of a clash on a path it created and a release now ships, and prints each stop line once. One standalone issue in the framework repo.

Territory map: slots/map-A.md, slots/map-B.md, slots/map-merged.md.

Route: lifecycle

## Forks taken

- [Seed decision #932](forks/seed-decision-932.md): taken at import, decided by ivanjuras
- [Signposts](forks/signposts.md): A's picks 1a 2b 3a 4a 5a, needs none
- [Stop recovery](forks/stop-recovery.md): A's pick 1a 2a 3a

## Open forks

None.

## Fog

None.

## Off route

- Cleanup in Tamdoma/yale-pest-control (not registered): consumer work, signpost 5a. After the release carrying this leaf, `bun run framework:update --overwrite` there takes the release's `admin-mini-blueprint/SKILL.md` and `admin-design-mini-blueprint/` per the seed decision; consumer-only files left under its renamed folder (for example `admin-mini-blueprint/kit/quickref.md`) are outside the owned set and are the consumer's to remove. Today's workaround in the intake works without the leaf.
- Other refusal reasons and root-files exit-1 stops naming their clearing step: signpost 3a.
- Markerless `unmatched-overlap` adoption: #781 closed not planned 2026-11-25, stands.
- A tracked gitlink at a consumer path (B, low confidence): rare, recorded only.

## Pending steps

None.

## Mode record

- mode 2026-11-26T09:35:39Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bd4247bd-1be2-4165-92bc-27aec5b9fef2.jsonl: on full autopilot (signposts by A); handed update-consumer-path (#932); consultants B t40n agy gemini-4-neon-high high (door-created); after handoff tell the w-framework agent to start the akrogon next process

## Autopilot

- switch-on: INTAKE.md `## Source: operator door t1xr 2026-11-26`
- consultant: B t40n, agy gemini-4-neon-high effort high, door-created
- signposts: A, original in this chart (forks/signposts.md)
- route: lifecycle
- pick against recommendation: none; A withdrew its stdout lean for B's stderr pick (forks/stop-recovery.md Q3)
- handed off: update-consumer-path/consumer-path-take (sources Tamdoma/tamdoma-framework#932), plan.synthesis, no slots block, no grants, no inputs
- main step: none
- dispatch observed: w-framework t1xw reported 2026-11-26 that akrogon next started consumer-path-take, seat A t40p (fw-consumer-path-take-a), plan.synthesis, working
- friction: draft readiness.yaml held an unquoted ': ' and failed the presence check once; quoted and rechecked green
- usage: chart update-consumer-path - operator wait 19.9 min, operator turns 1; A=50120, B=unmeasured output (outcome partial, before handoff; agy transcripts are unmeasured)
- recorded only: flaky tests from `akrogon flaky` (test:variant-parity, capture fetch chain, and 8 more) are outside the handed list; `akrogon status` shows no open or failed leaves

Handed off 2026-11-26
