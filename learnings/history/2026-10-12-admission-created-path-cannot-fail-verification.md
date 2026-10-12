# Lesson: a missing-path verification fixture must name a path the framework never creates

Case: skip-advances-phase (2026-10-12). The deliverable-failure SKIP test seeded its missing directory on `outputs.deliverable_dir`. `pretool-skill` mkdirs `outputs.deliverable_dir` at admission, so the path always existed, verification passed, and the SKIP under test succeeded instead of refusing. The test asserted the refusal message and failed the run for the wrong reason shape: the mechanism under test (deliverable refusal before gate resolution) never executed.

Evidence: worker sa-1's returned mismatch; fix commit `4317748b3` moved the seeded failure to the handoff's top-level `deliverable_dir` (verification check 2), which pretool never creates, and the test went red-for-the-right-reason then green.

Learning: when a fixture's failure is "the path is missing", grep the admission path for mkdir/ensure helpers before choosing which declared field carries it; a directory the framework creates can never be a missing-path failure.
