# Slot B — disagreement-only rebuttal

Reviewed the merged map against framework HEAD `09f8b8047c826a5cc98d1d02b925427b3afcc062`. These are the remaining disagreements.

## R01 — #169: “the worker did not follow an existing rule once” is not established

The emission owner exists, but that does not establish worker noncompliance as the cause. There is a concrete input/read-contract gap at HEAD:

- `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md:11,15` requires reading the schema artifact and obtains its binding from `handoff.inputs.*`.
- `.claude/skills/_shared/scripts/batch-size-fit.ts:67-75` constructs batch handoffs with only `batch_id`, `manifest_path`, `batch_assignments_path`, and `output_path` as inputs. It does not carry the parent's schema binding.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md:125-143` declares page units containing identity/type/output path, without the schema artifact as a unit read.
- `.claude/skills/dev-assemble-batch/SKILL.md:55-57` forbids reading outside `work.items` and prescribes only item `spec_path`/`path` reads. Injecting the library at `:21` injects instructions, not the artifact those instructions require.

A read-only call to the real `batchHandoffJson` constructor produced exactly those four input keys and the declared page-unit fields, with no schema binding. This proves the current transport gap, not the historical Stopsol failure's cause.

**Correction:** Keep the missing-emission incident pending replay, but replace the worker-noncompliance conclusion with an unresolved cause. Record schema binding/read transport as a verified contract gap to investigate alongside M7's declared reads, or as an assembly-context leaf. M7 currently names only #156's extraction worker. This is not a request to create another JSON-LD owner.

## R02 — M8 does not depend on all of M9

The chart-wide dependency blocks unaffected gate registration behind unrelated verifier repairs. `.claude/hooks/posttool/skill-completion.ts:552-559` selects each gate independently by phase. `.claude/skills/dev-build-astro/verification-gates.json:6-12` registers `default-404`, and `:141-147` registers a hermetic `mockup-prefix` self-test. Neither consumes M9's schema Markdown parser, sitemap route calculation, consent/visible-copy scanners, or render-coverage dist handoff reader.

Some activation dependencies are real: the sitemap gate at `verification-gates.json:69-75`, consent gate at `:105-111`, schema gate at `:123-129`, and architecture gate at `:33-39` consume affected verifiers. The #174 dist-input reader is not one of those registered script entrypoints.

**Correction:** M8's applicability design, registration repair and selection tests can proceed independently. If activation is staged, constrain the dependency to enabling the specific affected gates after their matching M9 repairs. Do not declare all M8 blocked by all M9, or turn every gate on indiscriminately before its inputs exist.

## R03 — M10's shared `repairs.json` collision is functional, not cosmetic

`.claude/skills/test-verify/SKILL.md:214,231-233` writes every gate's findings and repairs to fixed basenames under the log directory, leaving previous repairs untouched on HALT. `.claude/skills/_shared/scripts/gate-repairs.ts:156-158` writes the new envelope directly over that path. Two gate runs sharing the log parent therefore replace the earlier run's durable acceptance/repair evidence.

The existing identity guards prevent a foreign envelope from being accepted: `.claude/skills/_shared/scripts/batch-lane.ts:361-363` rejects a different `gate_handoff_id`; `.claude/workflow/scripts/advance-phase.ts:375-385` refuses progression when no envelope bound to the selected gate remains. Those guards make receipt loss fail closed. They do not preserve the overwritten receipt. If that earlier receipt is still needed, closure/repair fails rather than merely displaying a confusing filename.

**Correction:** Retain run-bound evidence ownership as a material M10 pitfall, especially if the chosen repair-owner design introduces separate gates. Do not claim a stale envelope can falsely accept a different gate, and do not dismiss overwritten evidence as cosmetic. A specific Stopsol collision remains unverified.

## R04 — M13 needs an explicit #154 shape-acceptance decision

The `role-fields` fork addresses required eyebrow/CTA fields. The `D6 shared shape detector` Fog addresses detector ownership. Neither settles which writer structures a role accepts or how they project into component data.

`.claude/skills/_shared/schemas/section-shape-contract.ts:3-8` restricts `body-prose` to paragraphs, `:13-18` maps `list-items` to bullets, `:73-78` maps CTA to cards, and `:103-108` maps gallery to cards despite also describing gallery framing and composition images. `.claude/skills/dev-build-astro/scripts/extract-template-family.ts:213-221,438-445` classifies the whole section and rejects any kind outside those role mappings. Its `:353-354` projects list items only from Markdown bullets. Sharing the same detector across design and build would reproduce those restrictions earlier, without settling the reported cases.

**Correction:** Add a shape-acceptance fork within M13: retain the strict writer patterns and reject/rework incompatible compositions at design time, or permit the named prose/list/table/framing/H3-row structures with explicit projections and unchanged required-field guarantees. This determines whether a compliant producer must change or the consumer contract must broaden. It cannot be left to an implementer under a generic detector-consolidation task.
