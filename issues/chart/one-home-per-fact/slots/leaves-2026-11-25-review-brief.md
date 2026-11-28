# Brief: leaf review of the re-audited drafts, 2026-11-25

You are a consultant slot on the chart `one-home-per-fact` in the Tamdoma framework repo (`/home/ivan/Work/infra/tamdoma/framework`). Work alone; do not edit any file except your return file.

## Task

Two leaf drafts written on 2026-11-22 were parked until their blocker landed. The door (slot A) re-audited them against current main (HEAD bc8ea67550) and corrected them. Review each corrected draft as the implementer who will build it, and in the same pass check A's 2026-11-25 corrections (the sections headed "2026-11-25 correction after the re-audit against main" in each design).

Drafts (read these, they are the current versions):

- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/09dce896-eec7-4b49-8679-f8e6fda59e98/scratchpad/leaves/h1-from-seo-plan/{brief.md,design.md,readiness.yaml,state.draft.yaml}`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/09dce896-eec7-4b49-8679-f8e6fda59e98/scratchpad/leaves/specs-hold-no-copies/{brief.md,design.md,readiness.yaml,state.draft.yaml}`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/09dce896-eec7-4b49-8679-f8e6fda59e98/scratchpad/leaves/ISSUE-one-home-copies.md`

Permitted context: the intake `/home/ivan/Work/infra/tamdoma/framework/issues/chart/one-home-per-fact/INTAKE.md`; the fork files under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/one-home-per-fact/forks/` (seed decisions #819 and #832 are locks: operator decisions, not open to change); this session's signposts `/home/ivan/Work/infra/tamdoma/framework/issues/chart/report-owner-sweep/forks/signposts.md`; the repo's code on main. The operator's words this session: "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."

Check for each draft:

1. Does every surface it names exist on main as described (file, function, flag, key)? Cite path and the function or section.
2. Can each done-criterion be met inside the leaf's ownership and its `blocked-by`, with the existing test harness and no new machinery?
3. Does any criterion rest on a count, keyword or text match standing in for a model's choice, name a test file or test count, or claim repo health outside the leaf?
4. Is there a simpler design that removes more and adds less, while keeping every result the seed decisions and the forks' Taken lock?
5. For specs-hold-no-copies: is the paid re-record scoped right (which captures, side by side vs one after another), and is any changed model-facing input missed?

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the drafts and the code they name are). Reads name sections, never line ranges. You choose your own evidence.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/one-home-per-fact/slots/leaves-2026-11-25-review-<your slot letter>.md`: disagreements only, each with a short code (your slot letter plus a number), the draft and line or section it is against, the evidence (path and function or section), the concrete consequence if built as written, and the change you propose. Say "no disagreement" for a draft you accept. Keep it short.

Then run: `hc send t1xr "done <your slot letter>: <return path>"`
