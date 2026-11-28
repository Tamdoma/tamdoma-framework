# Leaf review brief: fresh-domain-retry (slots B and C)

Reading rule: read process text by named section for the step you answer, locating the section first, batching independent reads with bounded output, and reading content you already hold at most once per session; unread sections, changed content and content lost to compaction stay readable, and the full source stays allowed when it is the subject of the work. Reads name sections, never line ranges, for process text.

Drafts (scratchpad, final location after review `issues/open/fresh-domain-retry/`):

- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fae75519-4a90-4811-b279-2c4d5bb729e4/scratchpad/fresh-domain-retry/ISSUE.md`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fae75519-4a90-4811-b279-2c4d5bb729e4/scratchpad/fresh-domain-retry/transient-5xx-retry/brief.md`
- `.../transient-5xx-retry/design.md`
- `.../transient-5xx-retry/readiness.yaml`
- `.../transient-5xx-retry/state.yaml.draft` (written as `state.yaml` at handoff)

Decision record: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fresh-domain-retry/forks/retry-shape.md` `## Taken`.

Contract rules the drafts must meet: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md` sections `## Leaf files` and `## Preflight and validation` (the implementer audit paragraph), and `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

## Task

Review each draft as the implementer who will build it from these files alone, against the live code on main (`/home/ivan/Work/infra/tamdoma/framework`). Return disagreements only, each with the file, the fact, the evidence (path and function) and the consequence if built as written: a done-criterion that cannot pass or has two right answers, a criterion naming a test file, assertion or count, a missing binding decision, a wrong path or function, a consumer the design misses, or an existing test that will break unmentioned. Say "no disagreement" if none.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fresh-domain-retry/slots/leaf-review-<your slot letter lowercase>.md`, then run `hc send t1xr "done <your slot letter>: <your return path>"`.
