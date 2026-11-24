# Brief: worker-file-read-scope

## What

`pretool-read.ts` is registered for `Read|Grep|Glob`. For a forked worker under a running skill dispatch (`agent_id` and `session_id` present, at least one running dispatch) it refuses (B) a target outside: `repoRoot()` and `rootSpecDir()` after the leading-`/.spec/` mapping the hooks already use; lexical descendants of `<root>/.claude` and `<root>/node_modules`, even when symlinked; and the caller's own session folders, `<dirname(transcript_path)>/<session_id>/` and the session folder holding `scratchpad_dir` (its parent only when its basename is `scratchpad`, else `scratchpad_dir` itself) (C). A leading `~/` is expanded before the check (C). Other in-root paths are canonicalized (`realpath` of the nearest existing ancestor) and refused when they resolve outside. It checks Read `file_path`, Grep and Glob `path` (cwd when absent), and a Glob `pattern` that is absolute, `~`-leading or has any `..` segment (C). `runningDispatches` moves from `pretool-agent.ts` to a shared home both hooks import. The dead `pretool-grep.ts` is deleted.

## Why

#856: a network-research worker read another client's repo in a sibling folder and built its pools from that client's research; every check passed. File tools have no repo boundary today: `pretool-read.ts` handles Read only and allows any path outside the repo, and Grep and Glob have no hook. This leaf closes the file-tool route. The Bash route stays open and is recorded in the chart Off route, so #856 stays open.

## Done-criteria

1. A bound worker's Read, Grep and Glob of a sibling repo path, of another session's folder under `~/.claude/projects/`, through an in-root symlink to a sibling, and with a Glob pattern `seo/../../<sibling>/**` are refused, naming the path. Proof: own tests, failing before the change.
2. A bound worker's reads of the project root, a `/.spec/...` handoff path (also with `TAMDOMA_TEST_SPEC_ROOT` outside the root), symlinked `.claude` and `node_modules`, its own `tool-results/` file and its own scratch are allowed. Proof: own tests.
3. A caller with no `agent_id`, no `session_id` or no running skill dispatch reads as before, including the main session while a dispatch is running, and unparseable hook input still allows. Proof: own tests. (B)
