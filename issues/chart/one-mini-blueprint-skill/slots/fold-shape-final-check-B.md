# Final-shape check (Slot B): fold-shape

One mechanism failure in `[C2]` (Q1 item 2); everything else in `slots/fold-shape-final.md` accepts cleanly.

## 1. Mechanism failure in `[C2]`: `THH-MM-SSZ` timestamp with no clock tool

- **Failure:** Q1 declares `tools: Read, Write, Glob, Grep` (no `Bash`) and no `!` shell lines, while `[C2]` requires the fork to name the plan file `<UTC YYYY-MM-DDTHH-MM-SSZ>-<slug>.md`. A Claude Code subagent without `Bash` or `!` lines has no clock tool — its system context supplies only the date (`Today's date is YYYY-MM-DD.`), not UTC hours/minutes/seconds. The fork cannot observe `HH-MM-SSZ` and will either fabricate a timestamp or stall.
- **Evidence:**
  - `slots/fold-shape-final.md` (Q1 header & item 2, 2026-11-27): `tools Read, Write, Glob, Grep`, `no ! inject lines`, filename `<UTC YYYY-MM-DDTHH-MM-SSZ>-<slug>.md`.
  - `.claude/hooks/tests/fixtures/apply-change-routes/recordings/compositions/child-transcript.jsonl` (`skill_listing` attachment, inspected 2026-11-27): child subagent context carries `"Today's date is 2026-11-25."` with no time-of-day field.
- **Fix:** Use `<YYYY-MM-DD>-<slug>.md` (the date the fork actually has in context) plus `[C2]`'s existing `Glob` + first-free `-<n>` collision suffix (e.g., `-2`, `-3`), which already guarantees unique per-walk filenames and no-overwrite without needing `HH-MM-SSZ` or adding `Bash` to the planner's tools.
