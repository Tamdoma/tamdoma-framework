# Merged map: hooks-reports-import

Tags (A), (B), (both). Live checks 2026-09-13 on main c5ecc121c.

## Verdicts per report
| Report | Verdict | Evidence |
|---|---|---|
| H01 cross-project scope leak | live, owned by open leaf retire-issue-scripts (both) | typecheck exits 0 but `--listFiles` shows 163 `issues/` files via `classify-merge-for-docs-review.ts:5` |
| H02 typecheck toolchain | fixed (both) | tsc 5.9.3 pinned, present after `bun install`; `moduleResolution: node` accepted. (A) `bundler` also passes, matters only at TypeScript 7 |
| H03 bash substitution crash | live, reproduced (both) | real hook blocks a command that assigns a piped spec-folder listing inside `$(...)` and echoes it, null deref at `classify-spec-bash-mutation.ts:885`; needs a spec-folder signal plus a separator inside the substitution (B traced: `browser-policy.ts:130` splitter ignores nesting, `:426` drops fragment, `:885` offsets). (A) It blocked this chart's own map-writing command. |
| H04 output-window lifetime | moot, Agent adapters deleted (both) | windows survive in Skill lane: open `pretool-skill.ts:115`, close `posttool-skill.ts:428`, TTL `hook-state-tracking.ts:19` |
| H05 versioning snapshot | moot (both) | `deliverable_path` removed at `handoff-schema.md:227`; `deliverable_dir` root admits sibling snapshots |
| H06 async agent window | fixed, record (both) | async branch migrated to `posttool-skill.ts:418` |
| H07 pending-log path | fixed incl. residual (both) | shared `normalizeRepoRelative` in `paths.ts:84`, used by both sides (commit 6bef3e172) |
| H08 orphaned consumers | live residual only (both) | removed rules gone, 12 load; `engine.ts:67-75` still drops unknown ids silently and catches load failures; `engine.test.ts:24-42` is the only guard |
| H09 unscoped library load | not hooks (both) | injection rule and SubagentStart hook deleted; loading is `_shared/scripts/inject-context.ts` |
| H10 async agent model | live on Skill surface (both) | `posttool-skill.ts:492` async receipt branch defers gates, progression, halt and window close; `posttool-read.ts:80` only clears the pending entry; no completion hook in `.claude/settings.json` |
| H11 activate-workspace ordering | live, reproduced (both) | SKILL.md step 3 before step 6; `validate-spec-path.ts:75`; init byte-copy vs `classify-spec-bash-mutation.ts:944` |
| H12 browser CDP launch | live, both halves (both) | no loopback allowance in `browser-policy.ts`; `cdp-core.mjs:274` picks first existing port file; `--port` pin shipped (`browser-core.mjs:283`) |
| H13 open tab focus | fixed (both) | `cdp-core.mjs:2293` `background: true` since 88ffd25fe |

## Material forks
- MF1 (both) Skill async completion (H10 plus H04 TTL residual). (A) The Skill tool returns when the skill finishes; no receipt with `isAsync` exists, so remove the branch and treat every return as terminal. (B) Ground the runtime contract first; if receipts are real, one completion path must own window close and the skipped processing.
- MF2 (both) Rule-set authority (H08). Fail closed when a rule file fails to load, an allowed id is missing, or an unexpected file appears; or keep catch-and-continue with the test as guard. Both recommend fail closed through the existing pretool blocking boundary.
- MF3 (both) Bootstrap writes (H11). Reorder the skill so the sentinel is set before runtime state, and make project-init spell out Read/Write for template contents; or widen the hook to admit scaffolding for the workspace being activated, or add a narrow schema-aware copy lane. Both recommend reorder plus Read/Write.
- MF4 (both) Browser setup (H12). Admit a standalone loopback-only debug launch in `browser-policy.ts` and make discovery skip port files that do not answer `/json/version`; or keep operator-managed launch with `--port` documented. Report favors the first. (B) Decide the two halves independently.
- MF5 (both) H03 scope: crash repair only, or also relax nested-interpreter spec-write blocking. Both recommend repair only; the blocking at `:944-976` is current policy.
- MF6 (B) H09 residual: close here, or carry a separate skills chart for loading only the always-set before planning. (A) Close here; nothing measured, skill-lane-rebuild closed.
- MF7 grouping (both): independent issues, one per live report: shell-command scan (H03), workspace bootstrap (H11, two leaves), rule-load integrity (H08), skill completion (H10), browser CDP setup (H12, two leaves). No dependencies between them.

## Pitfalls (both unless tagged)
- P1 H03 test must carry the spec folder and a separator inside `$(...)`; a null-match early return that skips a mutation is not a fix.
- P2 H01 stays with retire-issue-scripts; no DiffEntry relocation.
- P3 Do not rebuild Agent-era contracts (H04, H05, H06) on the Skill surface.
- P4 H12 admits only a standalone Chrome-family command with `--remote-debugging-port=N` and `--remote-debugging-address=127.0.0.1`; chained and non-loopback forms stay blocked.
- P5 (B) Engine count checks are not identity checks; the mandatory set is RULE_PRIORITIES.
- P6 (B) Intake formatting embeds the browser-launch source heading inside the activation report at INTAKE.md:883; provenance is complete regardless.
