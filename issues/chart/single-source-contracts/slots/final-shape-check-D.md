# Final-shape check D: single-source-contracts

Slot D, 2026-11-18, head `d96cde15e4`. Four defects and one scope guard. P1, P2, P3, P8, P9, P10 and P11: no defects. Paths are relative to the framework root.

## D1. P6 names a removed field the three files do not teach

P6 says to remove teaching of `outputs.deliverable_path` and `subroutines` from the three files. Only the first is there.

- `deliverable_path` is taught at `_template/SKILL.md:258`, `meta-create-skill/kit/partitioned-skill-template.md:171` and `meta-create-skill/subroutines/phases/whole-skill-default.md:185`. The validator rejects it at `validate-handoff-schema.ts:1078-1079`.
- `grep -n "handoff\.subroutines\|inputs\.subroutines\|\"subroutines\":"` over `_template/SKILL.md`, `meta-create-skill/kit/*.md` and `whole-skill-default.md` returns nothing.
- The only `subroutines:` lines in those files are the live front matter key `context_loading.targets.subroutines` (`_template/SKILL.md:59`, `partitioned-skill-template.md:33`, `whole-skill-default.md:372`).

As written, an implementer must guess what to remove and may delete a live key. Fix: P6 names `outputs.deliverable_path` at those three lines only, or cites the exact line that teaches a handoff `subroutines` field.

## D2. P5 deletes a test that is half behaviour check, and names a catcher that does not fire

- The test "resolver documented command surfaces expose project interpolation flag" (`handoff-resolver.test.ts:1093-1114`) has two parts. The loop over three runbooks is the doc pin. The second part spawns the resolver with no arguments and asserts non-zero exit, empty stdout and usage on stderr. Deleting the whole test removes the only assertion cited here that the usage line prints. Fix: P5 says delete the doc loop and keep the spawn part.
- "What still catches a wrong call: the resolver's own ENOENT and its usage line." The usage line is thrown only when `draft` or the skill name is missing (`handoff-resolver.ts:1243-1244`). An inline-JSON call gets ENOENT without usage. Fix: name ENOENT alone as the catcher.

## D3. P4 records `template-composition.md:134` wrongly

P4 calls it "a deliberate subset, not a copy". It is a stale hand copy of a different code-owned list.

- The line reads "using the canonical role vocabulary:" and lists 10 roles.
- `dev-build-astro/scripts/lib/composition/template-atoms.js:4-16` `CANONICAL_ATOM_ROLES` holds the same 10 in the same order plus `'hero'`.

So the prose is missing `hero`, the same drift as #642, against `template-atoms.js` and not against the shape contract. It stays out of this chart, but the recorded-only line should say "stale copy of `CANONICAL_ATOM_ROLES`, missing `hero`" so a later seed is filed correctly.

## D4. P7 does not say what happens to the front matter `name` assertion

The current test also asserts `frontmatter.name !== name` per skill (`test-satellite-network-blueprint.ts:438-450`). P7 lists only "existence assertions that become tautological" for deletion. The `user-invocable` half becomes tautological once the set is defined by it. The `name` half does not, and the registry only requires a non-empty `name` (`skill-registry.ts:301`). Fix: P7 says keep the `name` equals folder assertion over the derived set, or names the check that owns it.

## G1. Scope guard for P4 (not a defect in the pick)

`hooks/tests/fixtures/internal-gate-function/recordings/fidelity/meta.json` pins `gate_text_sha256` of `dev-build-astro/subroutines/phases/fidelity-gate.md`, and `internal-gate-function.test.ts:383-392` fails on any change to that file with a re-record instruction. The recording is a model session (`"model": "claude-sonnet-5-5"`). P4 as written edits only the script and the scanner, so it is safe. The leaf brief should say: do not edit `fidelity-gate.md`. An edit there needs a paid re-record and signposts N2 foresees none.

## Checked and found sound

- P8, Lens cut has a catcher. D compared each of the 9 `target` variants' `required` keys with the named subroutine's own front matter `inputs.required`. Every key is present in all 9 (`connectors/resolve` additionally requires `annotations_path`). The repointed Startup step 4 loses nothing.
- P6, pointer targets are checked. `unit-execution-lanes.test.ts` substitutes `[output_path]` (`substitutePlaceholders`), so `design-create-mockup`'s output-local pair is covered.
- P9, producer list is complete. `grep -rli "key inputs"` outside SKILL.md files returns exactly `common-boilerplate.md`, `kit/skill-template.md`, `kit/partitioned-skill-template.md`, `whole-skill-default.md`, `skill-table.md` and `workflow/skill-shape-contract.md`. No `.ts`, `.js`, `.json` or `.yaml` file carries the string.
- P2, the shared constant has one consumer besides the new ones: `verify-secret-env-index.ts:179` takes `Object.values`, so a third key enters the index with no other change.
