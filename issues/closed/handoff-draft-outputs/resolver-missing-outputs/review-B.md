# Review B: resolver-missing-outputs

Verdict: `nits`
Base: `7025ba6787cbb129d131ebc6fe745ae3f29ca93a`
Reviewed head: `6a39d4174fd750c65bfc53edeadb29ccd088b113`
Date: 2026-09-30

## Findings

No Fix findings.

N1: `.claude/hooks/tests/handoff-resolver.test.ts:1948` compares the entire `provide_output` guidance against the duplicated prose in `provideMessage` at line 1887. A wording-only edit preserving the authorized supply workflow would fail all affected parity rows. The check-issue rule rejects prose/output wording tests except executable commands, numbers, and fixed references. Check the step type, field, and required guidance meaning instead of byte equality for the full sentence. Deferred because the current implementation passes and the guidance is correct, with no current behavior or verification failure. Evidence that this assertion blocks a valid change or masks incorrect guidance would promote the concern to a Fix.

## Verification

- Read plan, design, implementation report, ponytail guidance, hook/workflow AREA pages, and the live invoke-contract Step 5, handoff-schema Outputs, handoff-drafting, and input-resolution pages. Debate is off, so missing positions-B/rebuttal-B are expected. Did not read the peer review or lessons index.
- Inspected all eight changed files against the base. No AREA.md changed. Docs implement only the planned output note and directory example correction. No additional documented behavior changed.
- Traced draft creation, existing/overlay output merge, work pass-through, output-path rejection, missing-field construction, and report precedence. The shared helper matches existing validator requirements and preserves diagnostics, including the artifact/batch double diagnostic. Required outputs append after inputs, appear once, have the required field/step shape, and add no verification action.
- Reviewed the 16 literal-expectation rows, partial existing/overlay preservation, nonexistent destinations, output-only MISSING, and mixed AMBIGUOUS tests against C1-C7. Existing path rejection and CLI failure tests are untouched. Fixture edits only supply explicit outputs and preserve prior input/fidelity/binding assertions. Validator tests are unchanged.
- Inspected implementation CLI JSON artifacts and u3-verify.log: resolver 87 pass/0 fail and replay 48 pass/0 fail. The report records validator 293 pass/0 fail, typecheck/contracts success, and hooks:verify 1995 pass/0 fail plus parity/library scans. No code changed after the reviewed evidence, so the full suite was not repeated.
- Checked the live CLI for C8 from this worktree: `bun .claude/hooks/infrastructure/handoff-resolver.ts draft cast-draft-changelog --mode direct` exited 0 and returned MISSING with both output fields and two provide_output steps. Repeated with `--overlay` pointing to the recorded cli-full-overlay-input.json: exit 0, RESOLVED, supplied outputs preserved, empty missing fields and next steps.
- Checksum diff changes only the five touched hook entries. No unrelated file changes or temporary review helpers remain. Worktree status is clean.

C1-C10 are supported by the diff, recorded checks, and live CLI evidence. Whitespace-only presence remains the design's explicit excluded validator change. No operator action or reusable lesson artifact is needed.

## Merge verification, 2026-09-30

Rebase target and refreshed AKROGON_BASE: `73a9111abcc9bb23309232d33373bb1632b6281f`. Prior reviewed head: `6a39d4174fd750c65bfc53edeadb29ccd088b113`. Rebased head: `ccdc0dbe9603ac4feb86a6b5e1362e21a38839f9`. Rebase completed without conflicts. `git range-diff 7025ba6787cbb129d131ebc6fe745ae3f29ca93a..6a39d4174fd750c65bfc53edeadb29ccd088b113 origin/main..HEAD` marks all four patches unchanged (`=`).

Every configured check passed after rebase: parity, contracts, test, test_changed, selftest, all exit 0. Commands and full output are recorded in implementation/merge-checks.log. Advisory list is empty. Worktree is clean.

N1 remains nonblocking. Recorded its reusable mechanism in the registered checkout learnings/LESSONS.md and history/2026-09-30-resolver-guidance-prose-tests.md, left uncommitted for the operator as required by merge-issue. These files are outside the leaf code worktree.

Push confirmed: `git push origin HEAD:main` exited 0, advancing origin/main from `73a9111ab` to `ccdc0dbe9`. Completion owner context gathered before folder movement: handoff-draft-outputs/ISSUE.md names this sole leaf, and its brief records missing destination reporting, shared output requirements, preserved authorized destinations, unchanged path restrictions, and drafting guidance.
