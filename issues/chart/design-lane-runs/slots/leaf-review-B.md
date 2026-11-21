# Leaf review: slot B

Paths are under `.claude/` unless noted.

## one-mockup-layout

1. Halt condition is stated two ways. Done-criterion 1 limits it to the flat `deliverables/design/mockups/` directory. The brief's What and the copied decision say "a variants dir with no plan halts". The broad form changes every plan-less project directory: `dev-lens-connector/scripts/stage-publish-set.ts:105` and `check-review-evidence.ts:141` call `readActiveSet` with no plan path and today get an empty set, which page-mode mockups (`_page-assignments.yaml`, no variant plan) rely on. Fix: state one rule in What and Interfaces. The halt fires only when the directory fails the `mockups/<project>` match at `skills/_shared/scripts/active-set.ts:64-65` and holds no in-directory plan.
2. "Open for the plan: which of those consumers catches an empty set today" must be a decision.
3. Done-criterion 3 needs `dev-lens-connector/scripts/` and its test folder, which are not in the owned surfaces. Add them or state that only a test is added there.
4. Done-criteria 2 and 3 rest on no charting proof. P3's limits exclude coverage-core and the Lens halt. Criterion 3's "where the reported flat layout found none" is unobserved, and main gives `REVIEW_EVIDENCE_STALE`, not the reported code. Fix: observe both on a fixture before handoff, or narrow criterion 3 to the typed halt surfacing at staging.

## resolver-keeps-output-path

5. Missed consumers. `path_class: write-destination` is already declared in `skills/write-draft-pitch-copy/SKILL.md` and five subroutines: `dev-build-redirects/subroutines/phases/{propose-map,review-and-freeze,emit-map}.md`, `test-audit-technical-seo/subroutines/prep/redirect-inventory.md`, `test-verify/subroutines/verify/redirect-continuity.md`. `requiresVerification` returning false changes their drafts too. Fix: list them under State changes and say the change is intended for them.
6. Scope is open-ended: "any other path input the plan finds" and "each other declared producer" in done-criterion 1. Fix: bind the criterion to the three named skills. Decide `design_system_path` now.

## fable-design-pins

7. Done-criterion 1 cites `bun run hooks:verify`. `issues/config.yaml:8-11` has `checks: bun run framework:verify:cheap` and `merge_checks: bun run framework:verify`. `hooks:verify` is in neither by name, and it runs inside the merge check. The audit refuses that form, and the lock's clause cannot be cut. Fix: A states which blocking command covers it, or records the conflict for the handoff review.
8. The same criterion rests on P6, whose limits say the clean run was `framework:verify`, "not hooks:verify by name", and the only `hooks:verify` run exited 1. Fix: one clean-worktree `bun run hooks:verify` at charting.

## impeccable-html-captures

9. The implementer cannot produce "the consumer's hunks verbatim". The lock gives two sentence fragments, not the diff. Its "line 118" is, on main, a connector-routing line with no 1440/390 wording (`skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md:118`). Done-criterion 1's proof depends on the lines equalling the recorded run's input. Fix: quote the four consumer hunks in design.md.

## motion-document-alias

10. Done-criterion 1 says the mockup's "observer contract is extracted the same as the literal form". `extractObserverContract` is not on the mockup path. Its only callers read a separate observer file: `skills/dev-build-astro/scripts/verify-motion-coverage.js:24`, `skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js:24`. P2's limits also exclude it. Fix: split the clause into its own case on an observer source with a `const` alias, and observe it once at charting.

## Cross-leaf

No blocked-by needed. fable-design-pins and resolver-keeps-output-path both edit `design-create-design-system/SKILL.md` frontmatter. File overlap only.
