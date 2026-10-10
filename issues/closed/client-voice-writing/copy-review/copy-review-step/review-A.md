---
slug: copy-review-step
phase: check.review
seat: A
base: d112fde3ade107402c0655d4e1670fa62ac36ae1
reviewed_head: edb4534a9194de2d14ea241a3d41dad0d5692a20
date: 2026-10-09
verdict: fix
---

# Review A: copy-review-step

## Scope and evidence

I judged the whole diff `d112fde3a..edb4534a9` against brief criteria 1-7, plan D1-D14 and IN1-IN5, the design's exclusions and the report.

- Checks at the reviewed head come from the implement pass, which ran them on a clean tree with no code change since: parity, contracts, test and test_changed exit 0, typecheck exit 0, selftest 3151 pass, 3 todo, 0 fail (125s). I made no rerun, because there was no code change or specific concern for a check.
- Stage 5 (b) proves the child's model and effort. It compares `meta.pin` with the live `declaredPin` of `write-review-copy` and runs `checkChildTier`, which fails on `effort-mismatch` (`session-trace.ts:243`). All four `transcript-child.jsonl` files show only `claude-opus-5-5`.
- The recorded website verify handoff chains through the review handoff (`02-verify/handoff.json` `previous_phase_handoff_path` = `review-website-001.json`), as D5 requires.
- The `review-plants.ts` Test-Change was checked against its source. The fixture `website/business/locations/summit/geo-areas.md:8` reads "Berkeley Heights | older adults, balance program", with no quantity, so the stage-4 "many" was a real writer defect and the whole-file control was wrong. The section scope is backed by that source, and a deliberate edit inside `location-details` turns (g) false.
- No `AREA.md` is in the diff. The doc changes are the `llm-context.md` skill line and the dropped count in `docs/reference-index.md`. Both are accurate, and no other documented behavior changed.
- No `checksums.json` is tracked (`git ls-files | grep checksums.json` is empty), so plan U5's lesson-172 step has nothing to compare.

## Fixes

### F1. The review phases list `voc_research_path` as a fixed input for a file nothing on this branch writes

- **Where.** `content-writing-review` in `local-business-website.md:52`, `national-brand-website.md` and `ecommerce-website.md`, and `copy-review` in `advertising-landing-page.md:38`. Each sets `voc_research_path: /.spec/shared/business/voc/research.md` as a fixed phase input. Plan D4 makes it an optional input "read when the file exists" and sets only `writer_brief_path`/`writer_brief_section` as fixed phase inputs, so this input goes beyond the plan.
- **Realistic source.** A real LBW, NBW, ECOM or landing build in any consumer today. No skill or `skill-dependencies.yaml` entry on this branch produces `voc/research.md` (`grep -rn "voc/research.md" .claude/workflow/skill-dependencies.yaml .claude/skills/*/SKILL.md` is empty), because voc-research-step has not merged.
- **Trace.** The orchestrator carries the phase's fixed inputs into the handoff. `invoke-contract.md` Step 3 and `input-resolution.md` "Pre-Handoff Path Verification" say to verify every path and list the verified ones, with no rule for an absent optional path. `validate-handoff-schema.ts:1146-1149` then refuses any optional path input that is present in `inputs` and missing from `verified_inputs`. Live P1 shows the result: the driver passed the blueprint's own phase `inputs` and real `validate-handoff` refused website and landing with `Required path input "voc_research_path" is not listed in verified_inputs`. The report records this under Known limitations, but the leaf created the condition.
- **Consequence today.** The review handoff for every website and landing build is refused at dispatch, unless the orchestrator improvises a rule the docs do not give.
- **Criterion.** Brief criterion 1 ("`voc/research.md` when present").
- **Smallest repair.** Remove the fixed `voc_research_path` from the four review phases and keep it as the optional SKILL.md input. The resolver supplies it once voc-research-step adds its producer (design voice-voc plumbing: "`voc_research_path` dependency key with its producer"). Extend `review-phase-placement.test.ts` so a review phase may not carry a fixed path input outside D4.

### F2. The satellite live replay now always fails its own checker on `phase-order`

- **Where.** `run-satellite-live-replay.ts:1224-1225` advances `content-review` with `advanceOrdinary` and emits no phase event. The runner emits `completed` only for phases it runs (`emit(...)` at :1078, :1090, :1136, :1196, :1310). `check-satellite-live-replay.ts:80-92` now includes `content-review` in `EXECUTED_PREFIX`, and `checkPhaseEvents` (:210-211) requires the `completed` events to equal that prefix exactly.
- **Realistic source.** An operator run of the satellite live proof, `run-satellite-live-replay.ts` followed by `check-satellite-live-replay.ts`. That is the real integration this pair exists for.
- **Consequence today.** Every fresh receipt fails with `phase-order`, because the completed list skips `content-review`. The checker's test passes only because its events are built to include a `content-review` completion that the runner never emits. The report's limitation line says this but does not resolve it.
- **Criterion or gap.** Plan D14 (phase-list consumers gain `content-review`), with brief criterion 4 for satellite, through the live proof chain.
- **Repair options.** A real `write-review-copy` satellite session in the replay matches the blueprint, but it is a live run outside this leaf's grant. Emitting a `completed` event for a phase that never ran would be false evidence. A decides in check.fix. This is likely a handoff item if the real session cannot run under the grant.

## Nits

- **N1. The pin-test table has no per-lens catch column.** Criterion 5 asks for "catches per lens". The P3 table gives valid plants fixed and names each miss by kind (repeated, brief miss), which supports the pass/fail choice. It is deferred because the pin decision does not change. It becomes a Fix if a reader cannot tell which lens a passing pin missed, and the evidence that would show that is a pin whose misses are not named.
- **N2. The report does not say plan U5's lesson-172 checksum step had no target.** No `checksums.json` is tracked. It is deferred because it has no effect on correctness. It becomes a Fix if a tracked manifest of hook-tree hashes turns out to cover `fixtures/client-voice-spine/review/`.

## Verdict

fix: F1 and F2.
