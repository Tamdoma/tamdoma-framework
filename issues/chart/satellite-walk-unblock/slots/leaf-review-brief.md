# Leaf review brief (implementer view)

The handoff is approved. A drafted every leaf contract under /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4fbf5fdd-7958-4fcc-b3ec-52fc2bf9ef80/scratchpad/drafts/satellite-walk-unblock/ (EPIC.md, six ISSUE.md files, and for each of eight leaves brief.md, design.md, readiness.yaml and state.yaml). Review each draft as the implementer who will receive it. Edit nothing. Write only your return file.

Check each leaf for:
- a done-criterion that cannot be fulfilled inside the leaf's ownership, or that names a test file, assertion or test count;
- a claim about code at HEAD that is wrong (cite path:line);
- a material question the implementer would have to guess, not marked "Open for the plan";
- a consumer of a changed state or precondition that the design misses;
- a binding decision missing from the design, or a cross-leaf promise with no owner;
- a change that would break a working path, including recorded fixtures under .claude/workspaces/seo/satellite-network/test/fixture-network/.

Two picks changed after your final-shape check and get their check here: live-redeploy (now an edit-only update cycle, see issues/chart/satellite-walk-unblock/forks/live-redeploy.md) and lighthouse-repeat (now satellite-only). site-identity moved to its own chart and is not in these drafts.

Return disagreements only, one line each, labelled by leaf slug, each with evidence. Write "no defect" for each leaf you checked and found sound.

Return paths:
- Seat B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-unblock/slots/leaf-review-B.md
- Seat C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-unblock/slots/leaf-review-C.md

Reading rule: read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. Source code under study and the drafts under review may be read in full.
