# 2026-10-17 — bun test multi-file CLAUDE_PROJECT_DIR race

Case: denied-dispatch leaf review. Ad-hoc
`bun test <file1> <file2> <file3>` (no `--isolate`) on the hook test files
fails deterministically when a file whose tests override the repo root runs
after a file that sets `process.env.CLAUDE_PROJECT_DIR` at module top:
`decide refuses a close when no current phase is recorded` fails with
"no active blueprint phase sequence (unreadable-blueprint)", and a separate
ordering produced transient `dispatch-outcome` failures.

Evidence: identical failure reproduced on the tests-only head
(`d9e659acd`, zero product diff) and absent on base with the pre-change
file set; every file passes solo; all files pass under `--isolate` and
inside `framework:verify:cheap` (`hooks:selftest`). Reordering the same
three file arguments flips the result (advance-last fails, advance-first
passes), pointing at module-load order deciding which
`CLAUDE_PROJECT_DIR` value live code reads.

Learning: an ad-hoc multi-file `bun test` failure with no cause in the
diff is environmental ordering, not a product defect — retry the file
solo or under `--isolate` before chasing it, and never treat such a red
as leaf evidence. A shared-env root override makes every unpinned root
lookup read whichever test file loaded last.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/974
