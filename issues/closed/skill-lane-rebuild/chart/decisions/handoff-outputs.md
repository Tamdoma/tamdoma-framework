# Do deliverable path fields survive on the handoff, and how is output parity judged?

## Question
Seed D10: is `outputs.deliverable_path` / `deliverable_dir` needed when the selected subroutine already declares `outputs_written` against inputs? A30: parity derives file-vs-dir from the subroutine's `outputs` type, not a trailing slash. A31: the dispatch hook creates declared output directories. A14: output posture comes from the skill's `output-type`, never per-subroutine `handoff_output_mode`.

### Carries
- validate-handoff-schema.ts:343 already lets deliverable_dir satisfy file candidates inside it (A38 landed).

## Findings
- (A, F16 item 3, F18) A subroutine writing two files could not be described by either field until three blocks later. Trailing-slash classification is an accident of template text.
- (A, F16 item 4) Every phase starts with a `mkdir` because a required path that the skill is about to produce is treated as an input.
- (A, F6) Log-only skills were forced to carry a deliverable dir.

## Resolution
Operator 2026-09-12: "15a | 16a". Keep `outputs.deliverable_dir` and `log_path` only; parity checks each declared file resolves inside the dir; the dispatch hook creates the dir. Output posture comes from the skill's `output-type`; delete `handoff_output_mode` and the per-subroutine mode walk. Foreclosed: dropping deliverable fields; keeping per-subroutine mode.
