# Slot B final check

Read ISSUE.md and all four briefs/designs once. File references below are relative to the revised draft directory.

- B1: resolved.
- B2: not resolved.
- B3: not resolved.
- B4: not resolved.
- B5: resolved.
- B6: resolved.
- B7: resolved.

Remaining disagreements:

**B2 — `log-tail/brief.md:9`; `log-tail/design.md:43`.** A pending output block takes precedence over every non-zero exit, hiding a failure in a batch. The previously inspected Codex log's line 460 contains both exit 1 and pending sessions. Also, unmatched/non-JSON outputs have no explicit uncertainty outcome and can fall through to `ok`. Preserve failures alongside pending state, and report unassociated or unsupported results as evidence gaps rather than success. Test mixed failure/pending and unsupported outputs.

**B3 — `log-tail/brief.md:6,8`; `busy-rule-log/brief.md:6`.** Nonliteral commands become `<expr>`, then receive a hash of that placeholder. Different commands therefore share an identity that the Busy rule explicitly uses to decide “same command.” Hash recoverable complete command values, and mark unresolved commands as having no usable command identity. Explicitly exclude those placeholders from same-command evidence and test two different unresolved commands.

**B4 — `log-tail/brief.md:11`; `log-tail/design.md:42`; `busy-rule-log/brief.md:7`.** A corrupt completed record prints a marker but does not require a non-zero exit. The watch's evidence-gap handling runs only on non-zero exit, so corruption can leave broken history presented as successful evidence. Make completed corruption exit non-zero with path and line, using the existing per-seat gap handling. Retain skipping an incomplete final fragment.

ISSUE.md, watch-scripts-check, and other revised parts: no disagreement.
