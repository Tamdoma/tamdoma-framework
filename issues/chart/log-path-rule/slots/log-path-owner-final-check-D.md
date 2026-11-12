# log-path-owner, slot D, final-shape check
E1 = pure-function probe 2026-11-12 at HEAD aeb0b7f825 (scratch, deleted). E2 = code read 2026-11-12.

No contradiction with code at HEAD or with a lock. Three points leave an implementer to guess.

- X1 The UTC move names two importers and misses the test that pins the local date. `hooks/tests/batch-scripts.test.ts:249` reads `date +%F` and compares it to `outputs.log_path` at `:418,513,531` (E2). After the move it goes red whenever the local date differs from UTC. Fix in Taken: that test takes its date from the moved `logBasename` or a UTC date. `run-residue-triage-proof.ts:74` has its own `localToday` for a seed, not a batch log name (E2). It stays out.
- X2 The Q5 limit names the wrong example. cast-draft-changelog's default is `.spec/broadcasting/logs/client-changelog/run.json` (SKILL.md step 7, E2), which ends in `.json`, so (ii) does not judge it and nothing is newly refused there. As written, "a script given a malformed `.md` path (cast-draft-changelog) is newly refused" reads as if the default breaks. Fix: drop the skill name, or say "any script handed a malformed `.md` log path, none known".
- X3 "The refusal names the builder's path for the handoff's skill" has no rule for a skill the builder cannot serve: a skill with no registry entry, or one with `outputType` null (E1 earlier: `.spec/administration/logs/admin-project-status/…` passes the spec judge and has no log contract). Fix: in that case the refusal carries the judge's message alone.

Checked, no defect:
- `validateSpecPath` takes the handoff's leading-slash form. E1: `/.spec/admin/logs/admin-add-business-records/2026-11-10-x.md` gives the #594 refusal, and the same for the no-slash and absolute forms. Undated `/.spec/administration/logs/…/x.md` is refused.
- No import cycle. `validate-handoff-schema.ts:61` already imports from `validate-spec-path`, which imports only `paths` and `skill-registry` (E2).
- `batch-size-fit.ts` may import from hooks. `skills/_shared/scripts/context-build.ts:13-15` already imports `hooks/infrastructure` (E2).
- `validateOutputPaths` is not exported today (`validate-handoff-schema.ts:1359`, E2). "Shared" implies the export. Not a guess, noted for the leaf's file list.
