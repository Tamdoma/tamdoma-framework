# Mockup Content Coverage

Read:
- `phase_handoff_path`
- the design-create-mockup producer handoff named by the test-verify handoff
- the writer content manifest and mockup HTML deliverables named by the producer handoff

Cross-reference:
- Run `bun run .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff [test_verify_handoff_path]`.

PASS threshold:
- PASS only if every non-skipped writer paragraph appears in every paired mockup HTML file.

FAIL threshold:
- FAIL if any non-skipped writer paragraph is missing.
- HALT if any mockup file cannot be paired or any `mockup-skip` marker is malformed.

coverage_basis: scope=census; surface=every non-skipped writer paragraph; renditions=every paired mockup HTML file
