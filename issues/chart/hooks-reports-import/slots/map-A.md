# Map A: hooks-reports-import

Live checks 2026-09-13 on main c5ecc121c. Agent lane deleted in bc1542c9c; `issues/.scripts` deletion is an open leaf (retire-issue-scripts).

## Per report
- H01 cross-project scope leak: `hooks:typecheck` exits 0 after `bun install`, but `--listFiles` still lists 163 files under `issues/`. Bridge is `classify-merge-for-docs-review.ts:5`, deleted by retire-issue-scripts. Owned there.
- H02 typecheck toolchain: root lacked `node_modules/.bin/tsc` until `bun install --frozen-lockfile`; then tsc 5.9.3 accepts `moduleResolution: node`. Fixed by install. `--moduleResolution bundler` also passes, relevant only when TypeScript 7 removes node10.
- H03 bash substitution crash: reproduced through the real hook. A command assigning the output of a piped `ls` of the spec folder inside `$(...)` and then echoing it blocks with `null is not an object (evaluating 'command.slice(offset).match(...)')`, exit 2. The same shape against `/tmp` passes, so the crash needs a spec-folder signal plus a separator inside the substitution. It blocked this chart's own map-writing command.
- H04 output-window lifetime: `pretool-agent.ts`, `posttool-agent.ts`, `spawn-gate.ts` gone. Window helpers survive: `pretool-skill.ts:115` opens on Skill dispatch, `posttool-skill.ts:428` closes on terminal return, 60-minute TTL at `hook-state-tracking.ts:19`. Reported trap moot.
- H05 versioning snapshot: `handoff-schema.md:227` removed `outputs.deliverable_path`; `deliverable_dir` is required and `matchDeclaredOutputWindow` admits every descendant of that root, so a `.bak` sibling is admitted. Moot.
- H06 async agent window: fixed on record; async branch migrated to `posttool-skill.ts:418`.
- H07 pending-log path: `validate-orchestrator-work.ts:41` imports the shared `normalizeRepoRelative`; the private normalizer is gone. Fixed including the residual.
- H08 orphaned consumers: pending-qa, routing-lock, lightweight-qa gone; 12 rule files load; `engine.test.ts:24-42` checks count and ids against RULE_PRIORITIES. Residual: `engine.ts:73-75` still catches a load failure, logs and continues, and `engine.ts:67-69` silently drops a file whose id is not allowed. At runtime a broken rule is inert until someone runs the test.
- H09 unscoped library load: `library-injection.ts`, `subagentstart-libraries.ts` gone. Loading is skill-owned now (`inject-context.ts`). Not hooks.
- H10 async agent model: `posttool-skill.ts:492-503` still has an async receipt branch (`isAsync` / `status: async_launched`) that records a pending log, keeps the window open and skips gates, progression and halt handling. `posttool-read.ts:80-90` only clears the pending entry; nothing later runs the skipped processing or closes the window (TTL does). `.claude/settings.json` registers no completion hook. Skill tool calls in Claude Code return when the skill finishes, so this branch models a receipt the Skill tool does not produce.
- H11 activate-workspace ordering: `admin-activate-workspace/SKILL.md:81` creates runtime state, `:88` sets the sentinel; `validate-spec-path.ts:75` returns no workspace pattern without an active workspace. Live. `admin-project-init/SKILL.md:58-60` says copy byte-for-byte while `classify-spec-bash-mutation.ts:944` rejects schema-bound `cp`. Live.
- H12 browser CDP launch: `browser-policy.ts` has only `chrome-debug-launch` (block); no loopback allowance. `cdp-core.mjs:274` picks the first existing port file without checking it answers. `--port N` pin exists (`browser-core.mjs:283`, `cdp-core.mjs:298` probes `/json/version`). Live on both halves.
- H13 open tab focus: `cdp-core.mjs:2293` `Target.createTarget` with `background: true` since 88ffd25fe (2026-09-09). Fixed.

## Forks
- MF1 (H10, H04 residual) async branch in posttool-skill: remove it and treat every Skill return as terminal, or build a completion path.
- MF2 (H08) rule loading: fail closed on any load failure or unexpected file, or keep catch-and-continue with the test as the only guard.
- MF3 (H11) bootstrap writes: reorder the skill (sentinel first) and spell out Read/Write for the template copies, or widen the hook to admit scaffolding for the workspace being activated.
- MF4 (H12) browser setup: admit a loopback-only debug launch plus liveness-checked discovery, or keep operator-managed launch with `--port` as the documented path.
- MF5 (H03) scope: crash repair only, or also change the nested-interpreter spec-write policy.
- MF6 grouping.

## Pitfalls
- P1 H03 test must include the spec folder and a separator inside `$(...)`; a bare substitution passes today.
- P2 H01 belongs to retire-issue-scripts; no DiffEntry relocation here.
- P3 H05 and H04 fixes must not be re-implemented against the deleted Agent contract.
- P4 H12 policy leaf and discovery leaf are independent; only the launch pattern with `--remote-debugging-address=127.0.0.1` is admitted, chained or non-loopback forms stay blocked.
