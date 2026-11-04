# Focused recheck after leaf-review corrections

A corrected three drafts from your leaf review. Changed lines carry tags such as (A,B,C). Read only:
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4fbf5fdd-7958-4fcc-b3ec-52fc2bf9ef80/scratchpad/drafts/satellite-walk-unblock/live-redeploy/republish-update-cycle/brief.md and design.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4fbf5fdd-7958-4fcc-b3ec-52fc2bf9ef80/scratchpad/drafts/satellite-walk-unblock/gate-owner/gate-approval-skill/brief.md and design.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4fbf5fdd-7958-4fcc-b3ec-52fc2bf9ef80/scratchpad/drafts/satellite-walk-unblock/lighthouse-repeat/satellite-lighthouse-repeat/brief.md and design.md

Check only the corrected lines: is each correct against code at HEAD, and does any of them break a working path or leave a guess? Return concrete defects with path:line, one line each, or "no defect" per leaf. Edit nothing else.

Return paths:
- Seat B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-unblock/slots/leaf-recheck-B.md
- Seat C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-unblock/slots/leaf-recheck-C.md

Reading rule: read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. Source code under study and the drafts under review may be read in full.
