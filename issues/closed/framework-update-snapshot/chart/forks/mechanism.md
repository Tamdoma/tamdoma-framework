# Mechanism

## Question
Q1 Does the update merge two histories, overlay owned paths from a pinned release, or move to a plugin or package channel?

## Findings
(both) `git checkout --no-overlay <sha> -- <owned paths>` makes the owned paths identical to the release tree, including deletions (git-checkout docs 2.51, read 2026-09-21). Consumer ancestry is arbitrary (hand merges of tamdomasource/main in July 2026), so nothing may rely on shared history. Plugin channel (primary docs, code.claude.com plugins, plugins-reference, plugin-marketplaces, read 2026-09-21): skills namespaced `/plugin:skill`, plugin settings carry only `agent` and `subagentStatusLine`, plugin CLAUDE.md not loaded, hooks via CLAUDE_PLUGIN_ROOT. Framework: 12 hook commands already use $CLAUDE_PROJECT_DIR, 48 skill scripts and 36 hook files address `.claude/`, `integrations/`, `shared/` from the project root, skill discovery scans `.claude/skills`. B research ranks C10 snapshot first, C7a package transport second, C1 plugin third after a parity prototype (slots/research-B.md).

## Taken
Q1: "1a" (2026-09-21). Snapshot at current paths. Operator condition recorded verbatim: "Plugin only comes into play as an option ONLY if the functionality stays." Foreclosed: merge with protected paths, plugin, package transport for this issue.
