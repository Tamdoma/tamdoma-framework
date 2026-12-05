# Final shape 3: bash-route Q1, A's pick 1a (round 3)

A's pick under Full autopilot, 2026-12-03, after final-check2-B.md and final-check2-C.md. It is shape 2 (bash-route-final-shape-2.md) with these corrections, marked [r3]. Everything not listed stands as written in shape 2.

- [r3] Proof: the subagent Monitor payload carries `agent_id`, `agent_type` and `tool_input.command` (run 0fe98396, custom agent with `tools: [Monitor, ToolSearch]`, Claude Code 2.1.334). B D6's residue is closed.
- [r3] Item 2: the refused set outside quotes adds `{`, `}` and a word-leading `#` (B D1). The cwd is compared canonically: `canonicalTail(cwd) === canonicalTail(repoRoot())` (C 5).
- [r3] Item 3: option (a). `resolveRepoPathArg` refuses outside paths for every caller (6a, cut over). `provider-paths-cwd.test.ts`'s pass-through tests ("absolute paths outside the repo pass through unchanged", "an absolute path passes through unchanged even when its first segment exists under the project root", "absolute marker-prefixed paths pass through unchanged") flip to refusals. The seven `tmpdir` test files run their fixtures under a temp project root the scripts honor. How the root is set is open for the plan (B D2, C 2). The input-file path field is `build-pools.ts` `scratchGate` `site_id`. `build-providers.ts` reads no path from its config (C 3).
- [r3] Item 4: the write rule also allows an exact canonical match of the dispatch's `outputs.log_path` (`SkillDispatch.log_path`) (B D4, C 1).
- [r3] Item 7: the ranking file goes under `output_path` only (B D3, C 2).
- [r3] Done-criteria: bullet 1 reads "allowed on main and refused after" (B D5, C 4). Add `blepsis navigate {t,file:///<abs>} https://ok` to the refused Bash cases. Script refusals use `build-pools.ts --network-config <config with site_id ../../<sibling>>` in place of the build-providers case, and add `topic-facts.ts --capture --url file:/<abs>` (C 3, 4). Add a passing Write to `log_path`.
