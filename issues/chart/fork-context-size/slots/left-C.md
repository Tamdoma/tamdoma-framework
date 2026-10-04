# Leftover owners: slot C

2026-10-04, HEAD 89714d0ae. Independent view. I did not read left-A.md or the other peer's answer.

## Q24 r0-substrate-verify

### Evidence

- F1 The phase has `scope: substrate-coverage` and no `route:` (`journey-strategy-audit.md:34-37`). The injector does not resolve a route from `scope`, so it gets test-verify `default`: 22,463 chars of render, image, meta and nav checks. None applies to a substrate file.
- F2 The sibling phase `report-verify` (`:88-90`) has `scope: report-coverage` and also no `route:`. Its route exists (`report-coverage`, 4,829 chars delivered). It only needs the line.
- F3 No skill or library holds a substrate verifier. test-verify has 14 `verify/` subroutines, none for substrate. test-audit-journey-strategy has no verify route. `_shared/libraries/r0-intel-method/` describes how to produce the substrate, not how to check it.
- F4 The only written check list is the producer's own (`r0/synthesize-substrate.md:46-51`): `substrate.md` exists, upstream `kind`/`source`/`date` provenance and `## Capabilities` are carried, the 16 input slots are represented or gap-labeled, the WHO layer is present where the evidence has it, the six diffusion fields are present. Line 51 says the output "is ready for `test-verify` with `scope=substrate-coverage`".
- F5 "16 input slots" appears once in the skill and in the r0 libraries (that line). I found no list of the 16.
- F6 Real runs: one. `reference-7r-audit`, 2026-06-20, blueprint then named `seven-r-audit`. Copies of its promoted pack sit in three consumers (MDConsultingNY corporate-site, Yale Pest, Reliable Clinical Experts). No other run under `~/Work` reached the phase.
- F7 That run did not use the framework lane. `execution-deviation.md:3`: "executed in Codex, where the framework Claude Code canonical spawn lane ... is not exposed". The handoff has no `route` and no `subroutines` (`handoffs/2026-06-20T00-07-00Z__r0-substrate-verify.json`). No fork ran and no test-verify context was delivered.
- F8 What it did, in full (`verification/substrate-coverage.md`): "PASS", then three lines. The five upstream files exist and are cited by `substrate.md`. The substrate represents audience problem, desire, concept promise, VOC spine, OCEAN application, awareness stage and 7R feed. Missing live evidence is labeled as a gap. The worker made up this list. It overlaps F4 but is not the same.
- F9 `report-coverage` does not fit. It reads report sections 3, 4, 11 and 15 (`verify/report-coverage.md`), which do not exist at R0. `invariant-adherence` does not fit. It checks only declared operator invariants and passes when there are none.

### Options

- O1 Add `verify/substrate-coverage` to test-verify with a route of the same name. Content: the F4 list, checked against the five upstream files instead of by the producer. About 5,000 chars delivered, like `report-coverage`.
- O2 Change the phase to `skill: manual`, checkpoint only. The operator approves on the producer's self-check.
- O3 Name an existing route (`report-coverage`, `invariant-adherence`, `default`). Each one passes without checking the substrate (F1, F9).
- O4 A route with an empty list. The worker gets the skill body and invents the checks, as in F8.

Recommend O1. The blueprint calls substrate synthesis "the lossy R0 producer" (`:185`) and puts the R0 checkpoint on this phase (`:353`). O3 and O4 put a PASS in front of the operator that checked nothing. O2 is honest but drops the check the blueprint asks for. O1 is one small file, one route line, and `route: substrate-coverage` on the phase. Add `route: report-coverage` to `report-verify` in the same change (F2).

## Q25 fixture-evidence-review

### Evidence

- F10 The phase is `skill: test-verify`, `checkpoint: true`, nothing else (`extension.yaml:16-18`).
- F11 Two tests use it. `phase-actor.test.ts:559-562` checks it is inserted with `checkpoint === true`. `hook-state.test.ts:982-990` checks checkpoint approval advances through it. No test dispatches it or checks what it receives (`inject-context.test.ts:151,295` cover `fixture-evidence-capture` only).
- F12 Delivered sizes of the candidate routes: `invariant-adherence` 4,167, `report-coverage` 4,829, `fixture-final` 6,306.
- F13 `fixture-evidence-capture` already uses `fixture-final`.

### Options

- O5 `route: invariant-adherence`.
- O6 `route: fixture-final`, the same as capture.
- O7 `skill: manual`, no route.
- O8 Delete the phase.

Recommend O5, with one test that dispatches the review phase and asserts it receives `verify/invariant-adherence` and not `verify/render-coverage`.

- It is the smallest route (F12).
- Two inserted phases with two different routes prove each inserted phase resolves its own route. Under O6 a bug that gave every inserted phase the first one's route would pass.
- O7 and O8 need both tests in F11 rewritten and drop the proof of an inserted checkpoint phase that dispatches a skill.
- This is not a replacement for the contribution dropped under 22a. The review phase runs before `fixture-final-check`, so it does not restore the old claimed order. The fixture doc must not say it does.

## Q26 Analytics.astro

### Evidence

Two consumer sites have `src/components/Analytics.astro`: D&R and Above N Beyond. Fifteen other consumer projects have a `BaseLayout.astro` and no such file.

| Run | Phase | What the handoff named | What the worker loaded | Result |
|---|---|---|---|---|
| D&R, 2026-09-10 | page-assembly-prep | `subroutines: [analytics/apply-config, prep/compute-batch-assignments]` | apply-config, then consent-lifecycle and gtm from disk | Layouts first, then analytics, then batch assignments (`...page-assembly-prep.md:16-29`). Wrote `Analytics.astro`, `utils/analytics.ts`, `data/analytics.public.json`, mounted in `<head>` of BaseLayout (`:235`, `:372-375`) |
| Above N Beyond, 2026-05-20 | page-assembly (single phase then) | `subroutines: []` plus a free-text key `analytics_injection_subroutine: "analytics/gtm ..."` (handoff `:25`, `:62`) | `analytics/gtm` (log `:22`, `:108`) | Wrote `Analytics.astro` and `AnalyticsNoscript.astro`, mounted in BaseLayout (log `:111-116`, `:265`) |

- F14 Both runs did it in the phase that writes BaseLayout, right after the layout step. D&R's reason: "Analytics.astro is mounted from BaseLayout, and BaseLayout imports src/styles/app.css" (`:22-23`).
- F15 In both runs the orchestrator named the work by hand. D&R's worker also ran two subroutines that were not in its list (`:27-28`). Under exact delivery it would not have them.
- F16 Other built sites got analytics some other way or not at all. Reliable Clinical Experts and All American have tag code inline in `BaseLayout.astro`. Yale Pest has none in `src`. No route delivered the job, so each run improvised.
- F17 apply-config cannot finish alone. Step 5 says "Invoke: analytics/gtm" or "Invoke: analytics/ga4-direct", passing "analytics/consent-lifecycle output" (`apply-config.md:170-204`).
- F18 Sizes. Route `analytics` today: 43,796 delivered (handoff, kit, apply-config 13,201, and its two libraries `csp-security-guide` 6,667 and `view-transitions-guide` 6,613). The three missing files: consent-lifecycle 8,180, gtm 17,305, ga4-direct 11,613. They map to the same two libraries (`SKILL.md:183-195`). Completed route: about 80,900. Without ga4-direct: about 69,300.
- F19 The blueprint already sends the input. Page assembly lists `analytics_config_path` (`local-business-website.md:1044`), and the skill requires it for the three website blueprints (`SKILL.md:113-127`).
- F20 The consent check runs in the post-build gate and passes when nothing was built: "analytics output has a closed consent lifecycle, or no analytics output exists" (`verification-gates.md:308-309`).

### Options for the owner

- O9 page-assembly-prep. Its route becomes: plugin-dependency-setup, layouts, analytics/apply-config, analytics/consent-lifecycle, analytics/gtm, analytics/ga4-direct, pre-page gate, compute-batch-assignments.
- O10 A new blueprint phase after page-assembly-prep on route `analytics`.
- O11 page-assembly-finalize.

Recommend O9.

- It matches 9a. The job edits `BaseLayout.astro`, and page-assembly-prep is the phase that writes it and runs alone.
- It matches both real runs (F14).
- Size: about 39,000 (my 9a estimate) plus about 64,000, so about 103,000 plus gate libraries. Under the ten-page limit.
- O10 adds a dispatch and a second writer of BaseLayout. O11 puts the head mount after the pages are built and loads the largest route further.

### Options for the route

- O12 Complete `analytics` to all four subroutines and keep it for Direct re-runs.
- O13 Split by provider: `analytics-gtm`, `analytics-ga4`.
- O14 Delete `analytics`. The job exists only inside page-assembly-prep.

Recommend O12. As it stands the route delivers a file that tells the worker to invoke three files it does not have (F17). One route with both providers costs 11,613 to 17,305 unused chars and keeps the choice where it is today, in apply-config reading `container.type`. O13 makes the orchestrator read `analytics-config.yaml` to pick a route. O14 leaves no way under 21a to re-apply analytics after a config change without re-running layouts.

## Pitfalls

- R1 O1 adds verifier content. `journey-strategy-audit.md:378` says more journey-strategy verifiers "remain a 09s decision". 5a refuses the blueprint at commit until the route exists, so the file must land with the 5a change or the phase takes O2 until it does.
- R2 F5: the verifier cannot check "16 input slots" unless the list is written down. Either the subroutine names them or that check is dropped.
- R3 After O9, apply-config's "Invoke:" wording points at files that are now delivered beside it. One sentence fix in apply-config. Other wording goes to skill-model-rewrite.
- R4 Offer runs pass through page-assembly-prep. Analytics must follow the same skip rule as Layouts for shared `BaseLayout.astro`, or an offer run rewrites the head mount.
- R5 The mount line. Layouts owns `BaseLayout.astro` under 9a, and apply-config mounts into it. Keep the mount in the analytics step, after layouts, as D&R did. If layouts also writes it, the two steps disagree on re-run.
- R6 Four blueprints besides the template have page-assembly-prep (local-business, national-brand, ecommerce, advertising-landing-page). O9 changes the skill route once and reaches all of them. Check that the landing-page blueprint sends `analytics_config_path`, since `SKILL.md:113` names only the three website blueprints.

## Missing forks

- M1 F20: the post-build gate passes when the analytics job was skipped. With O9 the job always runs when the route runs, so the gate could fail on "config given, no analytics output". Should it? This is the gap behind F16.
- M2 Who writes real IDs into the site after `analytics-apply-execute`. Above N Beyond's log says "Phase 20+21 ... populates real IDs", and no dev-build-astro phase runs after it. Already an open consumer issue (`analytics-id-provisioning.md`). Not this chart, but it is the one use for a Direct `analytics` route.
- M3 Who authors `verify/substrate-coverage` and its fixtures (R1).

## Locks

None new.

## Summary

- Q24: new route `substrate-coverage` with one small subroutine built from the producer's own check list. No existing route checks a substrate. The one real run was done by hand in Codex and made up its three checks.
- Q25: `route: invariant-adherence`, plus one test of what the review phase receives.
- Q26: page-assembly-prep owns it, after layouts. Complete the `analytics` route to four subroutines, about 80,900 chars.
