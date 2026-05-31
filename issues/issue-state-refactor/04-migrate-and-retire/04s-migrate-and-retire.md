# Series Leaf Seed

Parent seed: `issues/P-draft-refactor-issues.md`
Series: `issues/issue-state-refactor/`
Phase: `04-migrate-and-retire`

## User Intent Snapshot

Perform the single sanctioned one-time prefix-strip rename of every existing issue root and series leaf to slug-only paths, then delete the now-dead rename-coping defenses and the dual-maintenance bridge.

## Observed Symptom

Existing folders still carry prefixes and the framework still carries defenses that only exist to cope with path-as-state.

## Expected Behavior

Every issue path is slug-only and invariant; no defense or bridge for path-as-state remains anywhere in either tree or the framework scripts.

## Scope Of The Leaf

bulk rename <PREFIX>-<slug>/ to <slug>/ for standalone issues and the pr-blueprint-phasing series leaves; remove the dual-write bridge from leaf 02; delete merge-issue NORMALIZE stash/restore, D3 and D7, and the consult-issue duplicate-state guard, issue-state-sync rule, and active-worktree name-sync rule; correct the now-stale lifecycle-prefix documentation by retiring the prefix term overload in naming-convention.md and the phase term overload in phase-lifecycle.md, since the prefixes are physically gone after this leaf. Add the D3 fail-loud guard so a standalone `D-merge-<slug>/` root lacking `state.yaml` errors as a migration input (deferred from the leaf-02 read-cutover check as F6) instead of being silently skipped by `classify-merged-issue-roots.ts`'s `collectIssueRootSignals`.

## Recommended Direction

Run the one sanctioned bulk rename, then strip the bridge and the defenses in the same pass.

## Acceptance Criteria

No <PREFIX>-<slug>/ path remains; no NORMALIZE, D3, D7, duplicate-state-guard, state-sync, or name-sync logic remains; a merge of one issue never inspects another issue's state; a standalone `D-merge-<slug>/` root without `state.yaml` fails loud as a migration input instead of being silently ignored by the classifier.

## Constraints And Exclusions

This is the sole sanctioned prefix-strip rename and is not a reintroduction of rename-as-transition; worktree relocation and the init-issues skill are out of scope here; the status board remains deferred to a separate later issue.
