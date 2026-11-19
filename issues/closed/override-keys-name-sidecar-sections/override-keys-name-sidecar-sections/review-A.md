# Review A: override-keys-name-sidecar-sections

- Base: `122ebe5e5` (AKROGON_BASE)
- Reviewed head: `785ab37ba`
- Diff: 6 files, +104 −20 (`ia-spine.test.ts`, `kit/contracts.md`, `wireframe-scripts.ts`, `assemble-wireframes.ts`, `check-prep.ts`, `verify-section-traceability.ts`)

## Verification evidence

- `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts` on `785ab37ba`: `check ia-spine: 0 …/implementation/check-ia-spine-1795057986374-746316.log`, 133 pass, 0 fail. This run is after the last change to the test and to the product files. No rerun is needed because the code is unchanged since then.
- `akrogon verify`: `verify leaf 785ab37ba9170600c409b9a1aab4f0786621171f: green`.
- Red first: `wf-c13-red-base` exit 1 on the old code. The v1-v10 deliberate breaks each went red at their case (logs cited in `plan.md`).
- No paid, live or covered operation. No grants. The count audit has nothing to count.

## Criteria

- **C1.** `staleOverrides` matches seed points 1 and 2. Own ids come from sidecars where `sidecar.stem === K || sidecar.base_stem === K`. `required_sections` is checked against the library only. The two other fields are checked against library ∪ own. All three callers make the same call, which is point 4. `[wf-c13]` covers both applying fields at prep (sidecars present), assemble and the gate. It covers each halting class with exactly one `OVERRIDE_STALE` line naming the key, assemble exit 1, and an unchanged snapshot. Met.
- **C2.** An unknown stem returns `[stem]` before any id is checked. The `[wf-c13]` last case requires exactly one line per caller and no `no-such-stem.` key. Met.
- **C3.** `kit/contracts.md:35` names the two vocabularies and says library ids are needed only for added sections. `kit/contracts.md:292` names `check-prep.ts`, `assemble-wireframes.ts` and `verify-section-traceability.ts`, and says `prohibited_sections` and `required_topics` may name any section id of the stem's sidecars. Met.
- **C4.** The full suite is green, the stage 6 replays pass, and no fixture is in the diff. Met.

The design's Open question: `operatorSection` (the only `patterns.get(...)!`) is reached only from `added`, which comes from `ov.required_sections`, and that stays library-only. Sidecar-id topics merge through `operatorTopics(section.id)` in the stem brief and in `pageSection`. Confirmed in the code and by `[wf-c13]`'s brief assertions.

Exclusions hold: no preloaded library ids, no `required_topics` gap work, no dotted ids, no #713 work.

## Docs

`kit/contracts.md` changed as planned. Five other docs describe the check without listing its vocabularies, and they stay accurate apart from N1: `SKILL.md:247`, `subroutines/prep/plan-units.md:115`, `subroutines/finalize/pool-stems.md:88`, `subroutines/finalize/section-traceability.md:58`, `verification-gates.json:21`. No `AREA.md` is in the diff.

## Findings

No Fix.

- **N1 (Nit).** The halt wording for a sidecar id under `required_sections` is a little off:
  - The gate detail reads `<key> names no stem or section id` (`verify-section-traceability.ts:237`).
  - `SKILL.md:247` and `plan-units.md:115` say the "stem or section id no longer exists".

  The id does exist; it is just not a library id. Deferred because the code and key are right and the operator sees the exact key. Evidence that would promote it: an operator run where this wording led to a wrong correction.
- **N2 (Nit).** `contracts.md:292` says all three scripts check keys "before any entry applies". The gate applies no entries, it only reports. Deferred because the behavior is correct and the sentence is not misleading about outcomes. Evidence that would promote it: a reader taking the gate as a writer.

## Verdict

nits
