# Final-Shape Check: outcome-dir-output (slot C)

## 1. `recordOutcomes` skip change (`unit-verdict-blocks`, Criterion 6) breaks live drift voiding

`unit-verdict-blocks/brief.md` (`What`) states that `recordOutcomes` records a new attempt whenever the same `attempt_id` and `log_fingerprint` yield different artifact bytes, and `design.md` (`Leaf architecture`, `Open for the plan`) suggests adding `artifact_revision` to the skip comparison.

**Evidence & consequence:** In `unit-outcomes.ts`, `recordOutcomes` picks top-level `winner` as the latest `complete` attempt (`[...record.attempts].reverse().find(...)`), and `revisionsMatch` relies on the original `complete` attempt's `artifact_revision` staying immutable so post-completion edits void `complete`. If an already-`complete` unit's file is mutated on disk (by a sibling worker or stray edit) and the same `(attempt_id, log_fingerprint)` is later re-evaluated — for instance during Criterion 6's `recheck-completion` of a multi-unit batch where unit 1 was already `complete` and unit 2's missing file was delivered — comparing `artifact_revision` appends a new `complete` attempt carrying the drifted bytes and overwrites the stored revision. That silently blesses unverified edits and conflicts with signpost 6a (verdicts hold only for the exact bytes judged).

**Fix:** Keep an existing `complete` attempt for `(attempt_id, log_fingerprint)` idempotent (never append on byte drift); allow a new attempt under the same `(attempt_id, log_fingerprint)` only when no prior matching attempt reached `complete` (i.e. transitioning out of `unresolved`/`failed` once the missing output lands). That satisfies Criterion 6 while preserving drift voiding for proven units.

## 2. `design-log-outputs/brief.md` (`Done-criteria` 3) names a test file

Criterion 3's `Proof:` names `.claude/skills/design-satellite-homepage/test/package-log.test.ts` directly. Move the replaced-test naming out of `brief.md` (keep it in `design.md` `Owned surfaces`, matching how `unit-verdict-blocks` keeps `unit-outcomes-declared.test.ts` out of its brief).
