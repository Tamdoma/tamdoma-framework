# Slot C final-shape check — `satellite-state-truth / unit-outputs`

Date: `2026-11-23` | HEAD: `cd021adb3d`

Five defects against the marked `[corr]` items:

1. **Q3 (`worker-file-read-scope`, line 28) breaks leading-`/` repo-relative pseudo-paths in `business-read-guard.test.ts:88` and handoffs.**
   - *Evidence:* `business-read-guard.test.ts:88` runs `pretool-read.ts` with `agent_id: 'agent-1'` on `'/' + DECLARED` (`'/.spec/shared/business/brand/voice.md'`) and asserts exit `0`. `validate-fork-scratch.ts:32-44` (`resolveTarget`) calls `path.resolve(cwd, filePath)`, which treats `'/.spec/...'` as filesystem-root `/.spec/...` (outside `tempRoot`). By contrast, `business-write-gate.ts:47-68` (`toAbsolute`) and `pretool-read.ts:114` explicitly map leading-`/` `.spec/` paths to `rootSpecDir()`.
   - *Consequence:* Implementing line 28 as written breaks `business-read-guard.test.ts:88` and blocks legitimate worker Reads using handoff `/.spec/...` paths. Normalize `/.spec/` via `toAbsolute` / `rootSpecDir()` (and allow `rootSpecDir()` when overridden by `TAMDOMA_TEST_SPEC_ROOT`) before the outside-root check.

2. **Q3 (`worker-file-read-scope`, line 28 contradicts Done line 31 on symlinked `.claude` and `node_modules`).**
   - *Evidence:* `satellite-review-spine.test.ts:309-310` (`seeded`) symlinks `<tempRoot>/.claude` and `<tempRoot>/node_modules` to the framework repo outside `<tempRoot>`. Line 28 exempts *only* the worker's own scratch folder from canonical `realpath` inside project root, yet line 31 requires `.claude` and `node_modules` allowed.
   - *Consequence:* Any worker Read/Grep/Glob of `.claude/...` or `node_modules/...` in symlinked temp consumer roots resolves outside project root and fails. Line 28 must explicitly allow lexical descendants of `<projectRoot>/.claude/` and `<projectRoot>/node_modules/` (while still refusing symlinks pointing to sibling repos).

3. **Q3 (`worker-bash-read-sandbox`, line 34) locks down `framework` dev sessions if shipped verbatim in `framework/.claude/settings.json`.**
   - *Evidence:* `.claude/settings.json` is both `framework`'s live settings file and the file synced verbatim to consumer repos (`admin-factory-update/test/replay-consumer.ts:554`).
   - *Consequence:* Putting `sandbox.enabled: true`, `allowUnsandboxedCommands: false`, `denyRead: ["~/"]`, `allowRead: ["."]` directly in `framework/.claude/settings.json` blocks Claude Code Bash sessions inside `framework` from reading `~/.akrogon/` worktrees, `~/Work/personal/...` consumer repos, or `~/.claude/projects/` (adding those to `allowRead` would defeat consumer isolation). Either template consumer-only sandbox settings via `admin-factory-update` or scope how `settings.json` ships.

4. **Q3 (`worker-bash-read-sandbox`, line 34) cites `WebFetch(domain:*)` as a Bash sandbox egress option.**
   - *Evidence:* Claude Code docs (`code.claude.com/docs/en/sandboxing`): `permissions.allow` `WebFetch(domain:*)` governs only the built-in `WebFetch` tool outside the sandbox; sandboxed Bash egress (`probe-source.ts`, `topic-facts.ts`, `gh`) is governed exclusively by `sandbox.network.allowedDomains` (`["*"]`).
   - *Consequence:* Testing `WebFetch(domain:*)` as a Bash egress fallback leaves sandboxed shell network access blocked.

5. **Q2 (line 18) inverts what `SubagentStart` `agent_type` reports.**
   - *Evidence:* `meta-batch-slot-1/SKILL.md:5` sets `agent: general-purpose`, so `SubagentStart` `agent_type` (`subagentstart-lifecycle.ts:17-30`) is `"general-purpose"` — naming *neither* the slot nor the worker (not "names the slot, not the worker").
   - *Consequence:* Factual error in the recorded rationale (fixing it actually strengthens A's rejection of `SubagentStart` binding).
