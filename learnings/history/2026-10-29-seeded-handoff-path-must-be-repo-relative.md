# Seeded handoff_path must be repo-relative: absolute paths drop records silently

## Case

phase-leave-retention's seam test seeded `skill_dispatches` and `attempt_records` entries
with absolute `handoff_path` strings (the real file paths under the scratch consumer). The
checked close then refused: `advanceChecked` reported that the manifest "matches no
admitted record's inputs.manifest_path" — far from the actual cause.

## Evidence

- `resolveRepoPath` (`infrastructure/handoff.ts`) routes every `/`-prefixed path into the
  repo-join branch, so an absolute string never resolves; `parseHandoffFile` returns null.
- `blueprintPhaseRecords` drops any record whose handoff won't parse — verified
  in-process: `parseHandoffFile(abs)` → `null`, `records: 0`.
- Production records always carry the `repoRel` convention (`/seo/...` or `.spec/...`);
  the fix was seeding `repoRel(consumerRoot, abs)` instead of `abs`.

## Learning

Any test that seeds hook-state records must write `handoff_path` in the repo-relative form
the machinery writes, not the absolute path it has at hand. An absolute `handoff_path`
fails closed and silent: the record vanishes from attribution scans with no error, and the
symptom surfaces downstream as an unrelated refusal. When a scratch record is ignored, check
`parseHandoffFile(path)` first.

Applied 2026-11-18 by .claude/hooks/infrastructure/handoff.ts (resolveRepoPath): in-repo absolute paths resolve to their file
