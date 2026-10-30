# Chart: website-checkers

## Destination

dev-build-astro and test-verify gates judge a correct website from what its producers declare and what the browser paints: composition page/variant/template fields, navigation action entries, the analytics consent mode, painted background under out-of-flow text, and the kit's root route spelling, while still refusing real defects.

Route: lifecycle

## Forks taken

- [declared-facts](forks/declared-facts.md): A's picks 1a 2a 3a 4a 5a 6a (autopilot) with Corrections 1 to 3 after the final-shape check, leaf review and focused re-check: declared records replace each checker's guess (composition `page` + page-map `unit_id` + resolved imports; closed footer action entry; grant-then-poll on deny-first sites; out-of-flow and aria-hidden text unresolved; `""` read as `/`)

## Open forks

none

## Fog

none

## Off route

- Runtime proof that a `data-consent-open` button reopens the banner: no gate in the set clicks it today; a second outcome (declared-facts Q2).
- One built fixture site running the whole gate set (C): machinery outside these outcomes.
- Framework consent guidance contradicts itself: `arch-create-analytics-config/libraries/consent-patterns.md` says no analytics requests before consent; `dev-build-astro/subroutines/analytics/ga4-direct.md` and `gtm.md` load the loader before consent with denied defaults. Recorded only (declared-facts Correction 2).
- Three spellings of a page's data path (`src/data/pages/`, `src/data/_approved/pages/`, page-map `data_file`) (C): recorded; Q1 reads the page-map.

## Pending steps

none

## Mode record

- mode 2026-10-29T07:34:42Z wA:pMT db276aa6-045c-47f3-b845-d0b785cac07d: on autopilot, handed list [26 open framework reports #434 #471-#495, split at the opening map into hook-budget, phase-validity, satellite-package-seams, website-checkers, satellite-content-output, website-page-weight], consultants [B wA:p1PH codex, C wA:p1PJ pi]. Operator words in INTAKE.md Source: operator 2026-10-29T07:14Z.
- mode 2026-10-29T08:13:20Z wA:pMT db276aa6-045c-47f3-b845-d0b785cac07d: handover 2026-10-29T08:13:20Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-budget/handover-2026-10-29T08:13:20Z.log: handed phase-validity (#486 #492 #493), satellite-package-seams (#471 #472 #473 #480 #489 #494; #495 recorded), website-checkers (#483 #484 #485 #490 #491), satellite-content-output (#474 #475 #477 #478 #487; #434 recorded), website-page-weight (#481 #482); consultants B codex wA:p1PH, C pi wA:p1PJ; instructions none beyond the operator words in each INTAKE.md; door practice carried from this session: one chart per destination in the listed order; the shared opening map (A,B,C) and its rebuttals live in issues/chart/hook-budget/slots/map-*.md and count for every chart; consultants restart at each chart entry; stay in turn while consultants work (no background peer waits); one fork file per chart where its questions present together; merge, one rebuttal each, A's round and pick, one focused final-shape check (a further check only when a correction adds a mechanism), leaf drafts in the scratchpad reviewed by B and C, then transfer with state.yaml last; cross-chart record: hook-budget Taken Q2 assigns historical attempt-record retention in hot state (rule and implementation) to phase-validity (consumers residue-triage hardBreakReplaced, advance-phase attempt evidence, step-commit predecessor ownership).
- mode 2026-10-29T08:59:43Z wA:pMT 7fe10ff8-3c8a-4c18-b3e8-f103b9cc63b6: handover 2026-10-29T08:59:43Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-validity/handover-2026-10-29T08:59:43Z.log: handed satellite-package-seams (#471 #472 #473 #480 #489 #494; #495 recorded), website-checkers (#483 #484 #485 #490 #491), satellite-content-output (#474 #475 #477 #478 #487; #434 recorded), website-page-weight (#481 #482); consultants B codex wA:p1PH, C pi wA:p1PJ; instructions none beyond the operator words in each INTAKE.md; door practice carried from this session: one chart per destination in the listed order; the shared opening map (A,B,C) and its rebuttals live in issues/chart/hook-budget/slots/map-*.md and count for every chart; consultants restart at each chart entry; stay in turn while consultants work (no background peer waits); one fork file per chart where its questions present together; A's own notes file before reading peers; merge, one rebuttal each, A's round and pick, one focused final-shape check, leaf drafts in the scratchpad reviewed by B and C as the further check, then transfer with state.yaml last; done-criteria are proven by leaf-own tests because `cheap` runs no hook tests; cross-chart record: phase-validity handed off (issues/open/phase-validity/), lesson learnings/history/2026-10-29-veto-recovery-illegal-after-advance.md; the lesson rule file /home/ivan/.claude/skills/lesson-rule.md is absent.
- mode 2026-10-29T09:34:22Z wA:pMT 8f0391e4-0409-40f7-a453-fd0b84d62f5b: handover 2026-10-29T09:34:22Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-package-seams/handover-2026-10-29T09:34:22Z.log: handed website-checkers (#483 #484 #485 #490 #491), satellite-content-output (#474 #475 #477 #478 #487; #434 recorded), website-page-weight (#481 #482); consultants B codex wA:p1PH, C pi wA:p1PJ; instructions none beyond the operator words in each INTAKE.md; door practice carried from this session: one chart per destination in the listed order; the shared opening map (A,B,C) and its rebuttals live in issues/chart/hook-budget/slots/map-*.md and count for every chart; consultants restart at each chart entry; stay in turn while consultants work (no background peer waits); one fork file per chart where its questions present together; A's own notes file before reading peers; merge, one rebuttal each, A's round and pick, one focused final-shape check, leaf drafts in the scratchpad reviewed by B and C as the further check, then transfer with state.yaml last; done-criteria are proven by leaf-own tests because `cheap` runs no hook or render-satellite tests (`test:renderer-expectations` runs only in merge verify); cross-chart record: satellite-package-seams handed off (issues/open/satellite-package-seams/); its Off route assigns menu-label variety (short-label exemption in `dedupe-chrome.ts`) to #475 in satellite-content-output; seed #496 (design-prep display-copy handoff id) pulled 2026-10-29, outside the handed list, recorded only.
- mode 2026-10-29T09:35:12Z wA:pMT debc05af-f1af-4605-8d76-6fbeecca698e: continue autopilot (handover 2026-10-29T09:34:22Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-29T07:14Z
- consultant: B wA:p1PH codex; C wA:p1PJ pi
- route: lifecycle
- handed off: issues/open/website-checkers/ (composition-page-map, footer-action-entry, consent-script-execution, overlay-contrast, root-route-spelling); akrogon status validated 2026-10-29; dispatch waits for the operator's watcher
- pick against recommendation: none; standing dissent B (RB4, RB6: real-browser proofs for reopen and grant), B (RB8) and C (C-7) on aria-hidden, C (C-3) actions in every container
- recorded only: seeds #496, #497 (rendered-review capture on custom-menu packages), #498 (rendered-review side-rail rows) pulled at the pre-review check, outside the handed list
- friction: three correction batches; the final-shape check found the pre-page caller and the writer-manifest join, the leaf review found that the framework's own provider instructions load the loader before consent (a pre-grant check would have been a new false finding) and the shared template route, the re-check found the file-name import match; real blepsis probe run once (`pkill -f` matched A's own shell twice; cleanup by port)
- usage: [USAGE.md](USAGE.md)

Handed off 2026-10-29
