# Design: secondary-census-audit

## Binding decisions, verbatim

### Template images (issues/chart/template-image-slots/forks/template-images.md, `## Taken`; A's autopilot pick, not operator words)

**Q1 → 1a.** The composition validator (finalize Gate 0) always writes the SECONDARY list at `<compositions_dir>/_secondary-units.txt`, empty when none. The composition slot audit resolves it from `compositions_dir` (like `manifest.yaml`) and passes it with `<content_path>/manifest.yaml` to `assign`; the `inputs.secondary_path` row is removed. In `assign`, when any template composition exists, a missing writer manifest or SECONDARY file, an unreadable one, or any resolver error exits 1 before any composition write or manifest write, printing the resolver error list `{error, unit, producer, detail}`; the try/catch and the ignored `ok: false` are deleted. The audit halts `VALIDATION_BLOCKED` naming that output, never image gaps. Custom-only directories still assign without census inputs. Reason: the file already exists; no new setting; removes success-shaped error handling. Rejected: 1b optional `secondary_path` binding in 4 blueprints (same omission can recur); inferring SECONDARY from a missing composition (hides unassigned pages); persisting finalize's resolver output (stale after writer changes).

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q2, Q3 (owned by template-member-images), Q4 (owned by reviewed-brand-publish).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: criteria 1-4 are proven at the CLI boundary of `image-slot-assignment.ts assign` in `.claude/hooks/tests/image-slot-assignment.test.ts` with temporary directories, criterion 2 red-first (today it exits 0 with gaps). The existing test that expects an unresolvable membership to become gaps encodes the removed behavior and is deleted with that reason. Criterion 5 is contract text, checked by reading. Criterion 6 extends stage 3 of the existing spine `.claude/hooks/tests/media-intake-spine.test.ts`, replacing any stand-in it supersedes. No live run, no new machinery. (A,B)

Recorded audit stage (B leaf review F2, adopted in part): the audit subroutine text changes, and it is model-facing. Investigated effect: stage 3a replays the recorded audit findings through the real `check`, which takes no census input, so the recorded findings stay valid for the property the replay asserts. No fresh model capture is made, and no grant is needed. What stays unproven: a live audit worker following the new Step 0 text. (A)
Held disagreement (B leaf review F2): B asks for a fresh recorded audit capture under a covering grant. A declined under autopilot. The replayed property is unaffected, a paid model launch needs an operator grant the chart would wait on, and earlier charts in this run used the same rule.

## Leaf architecture

Owned:

- `.claude/skills/_shared/scripts/image-slot-assignment.ts` `assignImageSlots` membership block and the `assign` CLI usage text.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md`: Inputs table `secondary_path` row, Step 0 assign call and its "call assign without them" sentence, HALT list.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` Gate 0 `--secondary` bullet: fixed name, always written.
- `.claude/hooks/tests/image-slot-assignment.test.ts` cases for this behavior, and stage 3 of `.claude/hooks/tests/media-intake-spine.test.ts`.
- `.claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts` `seedPack` and `captureAudit`: stage the SECONDARY list at `<compositions_dir>/_secondary-units.txt` and drop `phaseHandoff.inputs.secondary_path`, so a later recapture follows the new contract. The script is not run in this leaf, and recorded outputs are not hand-patched. (A,B)

Consumers of the changed precondition (templates now require census inputs):

- `composition-slot-audit.md` Step 0 is the only `assign` caller in skills (grep for `image-slot-assignment.ts assign`); it is updated here.
- `.claude/hooks/tests/media-intake-spine.test.ts` and the recorded audit fixture `hooks/tests/fixtures/image-slot-assignment/recordings/audit/inputs/phase-handoff.json` (carries `secondary_path`) call or describe `assign`. Open for the plan: whether these still pass unchanged (they already pass `--secondary`) or need the fixed file name. Recorded outputs are never hand-patched.
- `family-membership.ts` `resolveFamilies`, `loadSecondary`, `loadWriterManifest` are reused unchanged; their error shape `{error, unit, producer, detail}` is printed as-is.
- Landing blueprint (`advertising-landing-page`): no templates, so `assign` keeps running without census inputs; nothing changes there.

Exclusions: template `by_page` fills and `shared_identity` (template-member-images); publisher (reviewed-brand-publish). Both other leaves edit `image-slot-assignment.ts` in other functions; file overlap is not a dependency.
