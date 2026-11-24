# Slot C rebuttal — `satellite-state-truth / unit-outputs`

Date: `2026-11-23` | HEAD: `cd021adb3d`

Addressing `## Points where slots differ` (items 1–7). Unmentioned points are agreed.

### 1. Q2: No write guard (B) fails Signpost 4a even with Q1

B argues Q1 makes sibling overwrites safe because they become `pending` reruns. Two flaws:
- **Valid-looking cross-unit overwrite passes Q1.** A worker running `assemble-page.ts` against a sibling unit's `brief`/`body` (or editing a sibling's `bodies/<slug>.body.md` and assembling it) produces schema-valid `evidence/<slug>.json` with a matching `generation.body_sha256`. Q1 marks that clobbered sibling `complete`, silently accepting the wrong worker's output.
- **Destructive parallel blast radius.** Even for placeholders (`#800`), an unguarded worker destroys 6–9 completed sibling units in parallel, turning paid finished work into a paid round-2 rerun. Preventing worker A from mutating worker B's files inside the same repo is hard safety under 4a, not soft output quality; `blockWritesOutsideWorkingDirectories` only protects other repos, not sibling batches.

### 2. Q2: Bash allowlist removes B's objection; caller identity has a `SubagentStart` path

B's objection ("Write/Edit guards miss Bash loops and `assemble-page.ts` writes through Bash") assumes arbitrary Bash. `write-satellite-batch/SKILL.md:77-102` already uses Bash for **only** two inline `bun -e` hash snippets and `assemble-page.ts`. Moving those two snippets into `--hash` / `--hash-swap` flags removes prose code and lets `pretool-bash-lease.ts` enforce a single-command allowlist (`bun ...assemble-page.ts [--hash|--hash-swap] <brief> <body> [evidence]`, no shell metacharacters, path args inside the caller's own handoff) with zero shell parsing.

On caller identity before the worker's first `PreToolUse`: if the charting probe finds transcript line 1 (`Handoff path:`) is not flushed yet, `SubagentStart` already fires *before* any tool call with `{ agent_id, agent_type }` (`subagentstart-lifecycle.ts:17-30`). Parallel batch workers run on dedicated slot skills (`meta-batch-slot-1`..`N`), each with one live dispatch at a time, so `SubagentStart` can bind `agent_id` to slot `N`'s open dispatch immediately.

### 3. Q2: B's draft move is hygiene, not a `#800` fix, and collides with Q3's scratchpad boundary

In `#800`, worker `b9` looped over `bodies/*.body.md` and wrote directly into `b10`'s `evidence/*.json`; moving drafts out of `evidence/` does not stop a Bash loop targeting `evidence/`. Worse, Claude Code's session scratchpad lives under system temp (`validate-fork-scratch.ts:9-11`), *outside* working directories — so moving drafts to scratchpad risks failing under B's `permissions.blockWritesOutsideWorkingDirectories: true` unless the charting probe proves scratchpad is exempt. Record as optional cleanup only; keep drafts in-repo if adopted.

### 4. Q3: Concede native read boundary to B's setting *if* the probe clears three traps

Under removal-before-addition, `permissions.blockReadsOutsideWorkingDirectories: true` (CLI v2.1.257) + `blockWritesOutsideWorkingDirectories: true` (v2.1.314) beat maintaining custom `Read|Grep|Glob` hook code (still delete dead `pretool-grep.ts`). Keep C's hook only as fallback if the charting probe on CLI `2.1.330` fails any of three checks:
1. Settings enforce inside forked-skill workers (`meta-batch-slot-N`).
2. Workers retain legitimate access to `<scratchpad_dir>/<agent_id>/` (`validate-fork-scratch.ts`) and framework-test `.claude`/`node_modules` symlinks (`satellite-review-spine.test.ts:309`).
3. Both `~/.claude/projects/` transcripts and symlinks inside `.` escaping to sibling repos are refused.

### 5. Q3: Keep OS Bash filesystem sandbox without network breakage via `allowedDomains: ["*"]`

We do **not** have to accept a breaking empty network allowlist or drop the OS Bash sandbox. Claude Code's `sandbox.network.allowedDomains` supports `["*"]` (wildcard egress), keeping kernel-level bubblewrap filesystem isolation (`sandbox.enabled: true`, `failIfUnavailable: true`, `allowUnsandboxedCommands: false`, `denyRead: ["..", "~/.claude/projects"]`, `allowRead: ["."]`) while letting `probe-source.ts`, `topic-facts.ts`, `gh`, and deploys reach arbitrary hosts. Both `/usr/bin/bwrap` and `/usr/bin/socat` are present on this host. Charting probe: verify `allowedDomains: ["*"]` permits arbitrary HTTPS and `blepsis launch --headed` while blocking `cat ../<sibling>/file` and `~/.claude/projects/`.

### 6. Q1: Concede `revisionsMatch` under Signpost 8a

On a new walk, once `manifestUnit.evidence_path` is always hashed in `artifactPaths`:
- Pre-completion clobbers are rejected by `domainCheck` before recording `complete`.
- Post-completion clobbers change `evidence/<slug>.json` bytes and already fail `revisionsMatch` by hash mismatch (`unit-outcomes.ts:649-664`).

So validating evidence content inside `revisionsMatch` is unnecessary for new walks (Signpost 8a); record-time `domainCheck` + forced `evidence_path` hashing suffices.

### 7. Q1: Fix `finding-records.ts:35`, but keep `finalize-network.ts`'s `rewriteUnits`

- **Strongly endorse B's R4:** `finding-records.ts:35` literally instructs repairers to hand-forge `generation` (`"add {source: 'session', ...}"`), contradicting `verify-network.ts:658-660` and `write-satellite-batch/SKILL.md:92`. Rewrite it to require rerunning `assemble-page.ts`, and wire `verify-network.ts:661-678` to the shared validator.
- **Keep `rewriteUnits` (`finalize-network.ts:417-418,443-461`):** It is not dead. `finalize-network.ts` runs its read-only check *before* `sync` (`:391`). If a manifest unit is corrupted or hand-edited after `content-writing` closes and `finalize-network.ts` is invoked directly, `rewriteUnits` still emits the exact `batch-lane.ts rewrite --units ...` recovery command. Keep it, backed by the shared validator.
