# Intake: blepsis-repo

## Scope
The browser tool leaves the framework as the standalone open-source repo `Tamdoma/blepsis`, linked from one checkout into Claude, Codex, Pi and `~/.agents` skills folders. First version is agent-built from the current framework copy. Producer for chart browser-core-path, which keeps #110.

## Provenance
- Operator: 2026-10-01, chart browser-core-path, forks adapter-source and standalone.
- No GitHub identity. #110 (Tamdoma/tamdoma-framework#110) stays owned by browser-core-path.

## Source: operator 2026-10-01
"1 - The thing is I want to make browser core, which by the way we have to rename, so you have to give me a better name, and we can do it here in this chart. I want to make it universally accessible because I will be rebuilding it as its own standalone repo, which I will open source. I want to build the best possible browser for agents. That's why I don't want it to be a part of the framework itself. And we can always do the simlinks in all folders so that all of the agents like Pi, Claude, and Codex use the same source."

Answers: "2b" (Tamdoma org), "4a" (fresh history), "5a" (MIT), "3a" (agents build the first version), "blepsis is great, let's do it."

## Agent findings
See chart/browser-core-path/forks/standalone.md Findings and slots/standalone-*, name-*, name2-*.
- The framework copy is newer than the global copy (global cdp-core.mjs = framework 88ffd25fe, 2026-09-09, 9 later commits).
- Framework coupling: runtime dir `~/.tamdoma/browser-core/runtime` (`.claude/browser-core/scripts/cdp-core.mjs:70`), adapter-path daemon pin (`:362`), two satellite replay specs that stay in the framework.
- Link precedent: akrogon `install` (/home/ivan/Work/infra/akrogon/README.md:59-86).
