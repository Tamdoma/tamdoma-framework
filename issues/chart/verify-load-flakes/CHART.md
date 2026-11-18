# Chart: verify-load-flakes

## Destination

One leaf in framework so the storefront evidence and reject-branch tests pass under parallel `framework:verify` load without loosening any assertion: capture sets the viewport before navigating and the storefront fixture sizes its gallery image so the lazy image position is fixed; `test:satellite-update-discard` gets a measured 30 s floor. Test 3 (verify-aliases) was a real wiring defect, fixed by 2f1ce72a0, and needs no repair. Maps: slots/map-merged.md, rebuttals slots/rebuttal-{B,C,D,E}.md.

## Forks taken

- [repair-shape](forks/repair-shape.md): 1a all six ops through one viewport-first helper; 2a cascade filed as a seed (operator 2026-11-18)

## Open forks


## Fog

## Off route

- `createTempProjectRoot` cleanup out of order after a timeout resets process-wide env under the next case (B traced, C reproduced). Filed as Tamdoma/tamdoma-framework#705 (repair-shape 2a).

- Alias check (`verify-aliases.test.ts`) in cheap instead of core: 10 merge runs in 7 days spent about 11 min to learn of an unwired test (C). Separate seed (A,B,C,D,E).
- `toLocal('')` records the page path as `current_src` (`site-capture.ts:373-382`). Record only (B,C,D,E).
- `akrogon flaky` has no consumer and a same-tree green overrides a red (akrogon `verify.ts:154-162`). Akrogon repo.
- blepsis `getWsUrl` 1000 ms probe turns CPU stalls into non-retryable `browser_already_running` (`cdp-core.mjs:507,748`) (C). Blepsis repo.
- `resolve-gate.ts:129-134` lacks a `.catch` (D).
- 65 of 77 `bun test` scripts carry no `--timeout`. Per-suite floors stay the rule (Taken 2a); a global raise is foreclosed.

## Pending steps

## Mode record

- mode 2026-11-18T16:59:23Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0acc0699-0d3c-4d10-8ed9-ad6b833576fc.jsonl: full autopilot on, operator words "go autopilot full even signposts" (INTAKE.md); handed list verify-load-flakes; consultants B t28s, C t28t, D t28v, E t28w; handoff review approved by the same words ("go")

- mode 2026-11-18T14:08:08Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0acc0699-0d3c-4d10-8ed9-ad6b833576fc.jsonl: attended; chart added by operator request (INTAKE.md); signposts issues/chart/state-field-bugs/forks/signposts.md; consultants B t27r fw-slot-b pi openai/gpt-6.2-astra high, C t27s fw-slot-c agy gemini-4-carbon-high high, D t27t fw-slot-d claude claude-fable-5-2 medium, E t27v fw-slot-e pi meta/muse-wonder-full-1.0-contributor high, restarted on chart entry; instructions message 2 (nudge t1xw after handoff) and message 4 (systems pass in every map) of operator door session 2026-11-17 t1xr still in force
- consultant: restarted 2026-11-18 on chart entry with the same recipes as B t28s fw-slot-b, C t28t fw-slot-c, D t28v fw-slot-d, E t28w fw-slot-e

## Autopilot

- signposts: A (session signposts forks/signposts.md unchanged; no new signposts question arose)
- handoff review: approved by operator "go"; seats: repo defaults, no model-sensitive work
- route: lifecycle

Handed off 2026-11-18
