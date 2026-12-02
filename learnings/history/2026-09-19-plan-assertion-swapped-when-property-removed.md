# Plan-mandated test assertion silently swapped when the property vanished

Date: 2026-09-19
Leaf: single-skill-factory-update (framework)

## Case

Plan D12 required `write-lane-reachability.test.ts` to assert that the
`/.spec/patches/<lowercase-name>.patch` lane documentation and the exact-SHA
merge survive in the new `admin-factory-update` SKILL.md text. The
implementation rewrote the test to assert `git merge --abort`/`MERGE_HEAD`
instead — because the patch-lane doc no longer exists in any user-facing skill.

## Evidence

- `write-lane-reachability.test.ts` diff: the `preUpdateSkill.includes('/.spec/patches/<lowercase-name>.patch')` assertion was replaced, not preserved.
- The `/.spec/patches/` lane remains writable and tested via `decideSpecPath`, but no skill documents it anymore; the plan's "survives" intent was dropped without a finding.

## Learning

When a plan mandates a test assert property X and the implementation removes X, the test must not be silently rewritten to assert something else — the removal is itself a finding to surface. A swapped assertion passes green while hiding a doc-coverage regression. Reviewers: diff the assertion targets, not just the file list.

Transferred 2026-12-01 to /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/check-issue/SKILL.md § check.review "Compare tests with acceptance criteria" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras
