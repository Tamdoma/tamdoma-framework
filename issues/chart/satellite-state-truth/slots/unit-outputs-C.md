# Slot C notes — `satellite-state-truth / unit-outputs`

Date: `2026-11-23` | HEAD: `cd021adb3d`

## System view: stocks, flows, and tool visibility

1. **Satellite evidence stock (`#800`, Q1+Q2):** `assemble-page.ts:677-693` is the sole valid producer of `evidence/<slug>.json`, stamping `generation: { source: "session", body_sha256 }` and `anchor_judgments_body_sha256` from `pages/<slug>.md`. Two consumers read that stock: `unit-outcomes.ts` (marks `complete` at attempt end and `batch-lane.ts sync`) and `finalize-network.ts` (`EVIDENCE_UNSTAMPED`, commit `6408376809`). Today `unit-outcomes.ts` never validates `evidence/<slug>.json` and omits `manifestUnit.evidence_path` from `artifactPaths`, while forked workers have unconstrained `Write`/`Edit` outside `.spec/` and unconstrained `Bash`. Worker `b9`'s Bash loop overwrote `b10`'s 6 evidence files with 121-byte placeholders (`"anchor_judgments_body_sha256": "0"`, no `generation`) before `b10` ended; `b10` hashed the placeholders as `complete`, and `sync` preserved them until `finalize-network.ts` halted.
2. **External read stock (`#856`, Q3):** Client repos sit under a shared parent dir and transcripts sit in `~/.claude/projects/`. No hook or sandbox stops a worker from reading sibling repos via `Read`, `Grep`, `Glob`, or `Bash`, so `arch-discover-providers` workers copied live HTTP-200 URLs from another client.

### Hook & tool visibility at HEAD

| Tool | Wired hook (`.claude/settings.json`) | Actual enforcement |
|---|---|---|
| `Write`, `Edit` | `hooks/index.ts` → `validate-orchestrator-work.ts`, `validate-fork-scratch.ts`, `business-write-gate.ts` | Gates `.spec/.../(deliverables\|qa\|logs\|browser-automation)/` against *any* open declared-output window (`:225-282`). **Blind to** `seo/satellite-network/...` (outside `.spec/`), other-dispatch writes, and outside-repo paths (except scratchpad). |
| `Bash` | `pretool/pretool-bash-lease.ts` | Checks **only** `/(select-mockup\|approve-checkpoint)\.ts/` (`:40`). No path/command limits; no `sandbox` in `settings.json`. |
| `Read` | `pretool/pretool-read.ts` | Checks **only** in-repo `business` paths (`:72-92`); silently allows all paths outside `repoRoot()`. |
| `Grep`, `Glob` | **None** | `pretool-grep.ts` is an unwired no-op stub (`hook-runtime-overhead.test.ts:101` asserts `!settings.includes('pretool-grep.ts')`). |

**Forked skills vs `Agent` subagents (`agent_id`):** Both receive `agent_id` on `PreToolUse` (`hook-logger.ts:162`, `validate-fork-scratch.ts:51`). However, `.hook-state.json` `skill_dispatches[k].agent_id` is unbound at `PreToolUse(Skill)` and `SubagentStart` (harness sends only `{ session_id, agent_id, agent_type }`, no handoff or `tool_use_id`, `subagentstart-lifecycle.ts:17-30`). It binds only at `PostToolUse(Skill)` (`posttool-skill.ts:108-159`), which arrives **after completion** for foreground and `claude -p` forks (`pretool-agent.ts:9-12`, `LESSONS.md:90`) and races in parallel background forks. Worker transcript line 1 at `deriveAgentTranscriptPath(transcript_path, session_id, agent_id)` (`hook-state-tracking.ts:90-93`) carries `Handoff path: <path>` (verified in `unit-outcome/satellite-update/agent-a966d53d48aa007a4.jsonl:1`).

---

## Q1 (#800, status): Shared page-evidence validator in `unit-outcomes.ts` and `finalize-network.ts`

### 1. Pick, reason, cost, leaf, dependencies, fixtures
- **Pick:** Add one shared pure validator (`validateAssembledPageUnit(pagePath, evidencePath)` beside `page-evidence.schema.json` / `content-weaver-contract.ts`) and call it from **both** `unit-outcomes.ts` and `finalize-network.ts` (Signposts 1a, 3a).
  - Checks: (a) `pages/<slug>.md` parses (`parseMarkdownDocument`), computing `bodyHash = sha256(doc.body)`; (b) `evidence/<slug>.json` parses and passes `page-evidence.schema.json` (which already enforces `^[0-9a-f]{64}$` on `anchor_judgments_body_sha256`, rejecting `"0"`); (c) `generation?.source === 'session'`, `generation?.body_sha256 === bodyHash`, and `anchor_judgments_body_sha256 === bodyHash`.
  - In `unit-outcomes.ts`:
    - Trigger when `manifestUnit.evidence_path` matches `/04-content/evidence/<slug>.json` and `unit_type !== 'dilutor_choice'` (excludes `dilutor_choice`, `chrome`, `display`, and synthetic tests lacking `evidence_path`). Keep `UnitKind` values (`'ordinary'`/`'satellite-update'`) unchanged.
    - Always append `manifestUnit.evidence_path` to `artifactPaths` (`:520`) so workers cannot omit it from log `outputs[]`.
    - Run `validateAssembledPageUnit` in **both** `domainCheck` (`:356-387`) and `revisionsMatch` (`:649-664`, mirroring `parseReviewArtifact`/`parseVarietyArtifact`), so pre-existing placeholder records cannot sync `complete`.
  - **`finalize-network.ts` `EVIDENCE_UNSTAMPED` (`:395-477`):** Keep it, simplified to call `validateAssembledPageUnit` instead of ad-hoc `doc.generation !== undefined` (`:414`). `finalize-network.ts` guards the full `keepSet`, including retained prior-cycle pages outside `_content-manifest.yaml` (`assembleCommands`, `missingDrafts`, `:419-429`) and post-batch edits.
- **Reason:** Closes the status-computation gap where completion is decided while collapsing two evidence checks into one rule.
- **Cost:** Small (~80 lines + unit tests).
- **Leaf:** `unit-evidence-truth`. **Dependencies:** None.
- **Recorded fixtures:** **Zero stale, zero paid re-records.** Live probe on `.claude/hooks/tests/fixtures/unit-outcome/satellite-update` (`u7-update/drain-service`) confirmed `evidence/drain-service.json` passes `page-evidence.schema.json`, has `generation.source === 'session'` and `generation.body_sha256 === anchor_judgments_body_sha256 === sha256(page.body)` (`f03fd30c...`), and is already in `artifact_revision`.

### 2. Rejected options
- **Remove `finalize-network.ts`'s halt:** Misses retained non-manifest pages and manual edits outside `batch-lane.ts`.
- **Check only `generation !== undefined` in `unit-outcomes.ts`:** Lets stale `body_sha256` or `"0"` `anchor_judgments_body_sha256` pass `complete`.
- **Validate only in `domainCheck` (not `revisionsMatch`):** Pre-existing corrupted `unit-outcomes.json` records stay `complete` on `sync`.

### 3. Evidence
- `practitioner` | `.claude/skills/_shared/scripts/unit-outcomes.ts:337-387,520,649-664` | `2026-11-23` — no evidence check; `manifestUnit.evidence_path` omitted from `artifactPaths`; `revisionsMatch` already validates review/variety content.
- `practitioner` | `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:325-336`, `assemble-page.ts:677-693`, `data/page-evidence.schema.json:18-45` | `2026-11-23` — page units carry `evidence_path`; schema enforces 64-hex hashes.
- `practitioner` | `.claude/skills/write-satellite-content/scripts/finalize-network.ts:395-477` (`6408376809`) | `2026-11-23` — checks full `keepSet` with weaker `doc.generation !== undefined`.
- `practitioner` | `.claude/hooks/tests/unit-outcomes.test.ts:171`, `unit-outcome-spine.test.ts:254`, `fixtures/unit-outcome/satellite-update` | `2026-11-23` — synthetic test lacks `evidence_path`; recorded fixture passes full validator.

### 4. Pitfalls and removers
- **Synthetic tests lacking `evidence_path`:** *Part of option* — gate validator on `manifestUnit.evidence_path` matching `/04-content/evidence/<slug>.json`.
- **Worker omitting evidence from log `outputs[]`:** *Part of option* — force-include `manifestUnit.evidence_path` in `artifactPaths`.
- **Rule drift:** *Leaf done-criterion* — both `unit-outcomes.ts` and `finalize-network.ts` import `validateAssembledPageUnit`; zero ad-hoc `doc.generation !== undefined` checks left.

### 5. Unasked questions
- Should `unit-outcomes.ts` normalize leading-`/` vs relative paths in `artifact_revision` (the `satellite-update` fixture stores duplicate keys `/seo/...` and `seo/...`)?
- Are `dilutor_choice`/`chrome`/`display` units out of scope for `domainCheck` content validation?

---

## Q2 (#800, writes): Per-dispatch unit write scope on `Write`/`Edit` + `assemble-page.ts` allowlist on `Bash`

### 1. Pick, reason, cost, leaf, dependencies, fixtures
- **Pick (Signpost 4a hard safety + removal before addition):**
  1. **`Write`/`Edit` per-dispatch unit scope:** Extend `buildDeclaredOutputAuthority` (`hook-state-tracking.ts:191-218`) so any unit handoff (`isUnitDispatch(handoff)`) records exact per-unit write paths from `work.items` (`path`, `output_path`, `evidence_path`, plus derived `bodies/<slug>.body.md` for page units) alongside `outputs.log_path`, replacing network-root `deliverable_dir` (`/seo/satellite-network/<id>/`, `batch-size-fit.ts:80`) for write admission. In `validate-orchestrator-work.ts`, resolve the caller's **own** dispatch (`skill_dispatches[k].agent_id` → worker transcript line 1 `Handoff path:` via `deriveAgentTranscriptPath` → sole open dispatch; deny as ambiguous if multiple unbound unit dispatches exist, matching `pretool-agent.ts:51-54`). For any unit-dispatch worker, block `Write`/`Edit` to **any** repo path outside its own dispatch's unit write paths (covering `seo/satellite-network/` as well as `.spec/`).
  2. **Remove inline Bash snippets + allowlist `assemble-page.ts` on `Bash`:** Move the two inline `bun -e` hashing snippets in `write-satellite-batch/SKILL.md:77,83` into `--hash` / `--hash-swap` flags on `assemble-page.ts` (removal from prose). In `pretool-bash-lease.ts`, when the caller resolves to a `write-satellite-batch` unit dispatch, allow **only** single-command `bun .claude/skills/write-satellite-content/scripts/assemble-page.ts [--hash|--hash-swap] <brief> <body> [evidence]`, rejecting shell metacharacters (`;&|><`$`\n`) and verifying all path args belong to the caller's own handoff.
- **Reason:** Both `#800` and `LESSONS.md:9` (`2026-11-05`) used `Bash` loops across sibling `evidence/*.json`, and `seo/satellite-network/` sits outside `.spec/` where declared-output hooks never looked. Moving the two hash one-liners into `assemble-page.ts` turns `write-satellite-batch`'s Bash surface into one clean command allowlist with zero fragile shell parsing.
- **Cost:** Medium (`hook-state-tracking.ts`, `validate-orchestrator-work.ts`, `pretool-bash-lease.ts`, `assemble-page.ts`, `write-satellite-batch/SKILL.md`).
- **Leaf:** `worker-unit-write-scope`. **Dependencies:** None.
- **Recorded fixtures:** **Zero stale, zero paid re-records.** Unpaid unit tests (`declared-output-window.test.ts`, `validate-orchestrator-work.test.ts`) asserting any-live-window admission need updates.

### 2. Rejected options
- **Q1 alone (no write guard):** Violates Signpost 4a; a rogue worker still destroys sibling batches' completed files (forcing paid re-dispatch) and could assemble valid-looking overwrites on a sibling unit.
- **`Write`/`Edit` guard only (without `Bash` or non-`.spec/`):** Misses the actual `#800` Bash vector and `seo/satellite-network/` paths.
- **Regex/AST shell write parser on arbitrary `Bash`:** Bypassable via redirections, globs, `bun -e`, variables; allowlisting `assemble-page.ts` removes the fragile surface.

### 3. Evidence
- `practitioner` | `.claude/hooks/validation/validate-orchestrator-work.ts:225-282,374`, `hook-state-tracking.ts:90-93,191-218`, `batch-size-fit.ts:80` | `2026-11-23` — gates `.spec/` only; admits any live window; records network-root `deliverable_dir`, not `work.items`.
- `practitioner` | `.claude/hooks/pretool/pretool-agent.ts:9-12,51-54`, `posttool/subagentstart-lifecycle.ts:17-30`, `posttool/posttool-skill.ts:108-159`, `learnings/LESSONS.md:9,90` | `2026-11-23` — `agent_id` unbound until completion in foreground/`claude -p` forks; prior `sed -i` sibling overwrite.
- `practitioner` | `.claude/hooks/tests/fixtures/unit-outcome/satellite-update/agent-a966d53d48aa007a4.jsonl:1` | `2026-11-23` — transcript line 1 starts with `Handoff path:`.
- `practitioner` | `.claude/skills/write-satellite-batch/SKILL.md:76-90,102`, `.claude/hooks/pretool/pretool-bash-lease.ts:40` | `2026-11-23` — Bash used only for two `bun -e` hashes + `assemble-page.ts`.

### 4. Pitfalls and removers
- **Harness dependency — transcript line-1 flush timing:** Attributing an unbound forked worker before `PostToolUse(Skill)` relies on Claude Code flushing `agent-<agent_id>.jsonl` line 1 before the worker's first `PreToolUse`. *Charting probe:* run two parallel `background: true` forks and one `claude -p` fork and verify `deriveAgentTranscriptPath` contains `Handoff path:` on the first `PreToolUse`. Fallback: bind per-slot identity via `SubagentStart` `agent_type` (`meta-batch-slot-N` maps 1:1 to slot N's single open dispatch!).
- **Blocking scratchpad or repair units (`chrome`/`display`/`dilutor_choice`):** *Part of option + leaf done-criterion* — preserve `<scratchpad_dir>/<agent_id>/` exemption and test path extraction across every `prepare-briefs.ts`/`batch-lane.ts` unit type.

### 5. Unasked questions
- Should other unit-dispatched batch workers (`review-satellite-batch`, `test-rendered-satellite-batch`) automatically inherit the per-dispatch `Write`/`Edit` scope (while keeping the strict `assemble-page.ts` Bash allowlist scoped to `write-satellite-batch`)?

---

## Q3 (#856, reads): Repo-scope hook on `Read`/`Grep`/`Glob` (+ `Write`/`Edit`) and OS-sandboxed `Bash`; no `build-pools.ts` provenance rule

### 1. Pick, reason, cost, leaf, dependencies, fixtures
- **Pick (Signpost 4a hard safety):**
  1. **Native tools (`Read`, `Grep`, `Glob`, `Write`, `Edit`):** Add one shared canonical repo-scope guard (`assertInsideRepoScope`: `path.resolve(cwd, target)` + `fs.realpathSync` nearest-ancestor canonicalization, matching `validate-fork-scratch.ts:24-44`) enforced whenever `agentId !== null`:
     - Wire `pretool/pretool-read.ts` to `matcher: "Read|Grep|Glob"` in `.claude/settings.json` and **delete the dead `pretool-grep.ts` stub** (keeps `hook-runtime-overhead.test.ts:101` green). Check `file_path` (`Read`), `path` (`Grep`/`Glob`, defaulting to `cwd`), and leading-`..`/absolute `Glob` `pattern`.
     - Enforce the same outside-repo check in `hooks/index.ts` for `Write`/`Edit`.
     - Allowed outside-repo worker paths: own `<scratchpad_dir>/<agent_id>/`, `os.tmpdir()`, `rootSpecDir()` (test override), plus lexical descendants of `repoRoot()/.claude` and `repoRoot()/node_modules` (framework-test symlinks, e.g. `satellite-review-spine.test.ts:309`). Deny symlinks or `..` escaping to sibling repos or `~/.claude/projects/`.
  2. **`Bash` client isolation:** Enable Claude Code's OS-level Bash sandbox in consumer `.claude/settings.json` (`sandbox.enabled: true`, `sandbox.filesystem.denyRead: ["..", "~/.claude/projects"]`, `sandbox.filesystem.allowRead: ["."]`, where `allowRead` beats `denyRead`) so bubblewrap/Seatbelt blocks **every** Bash subprocess (`cat`, `ls`, `find`, `python3`, `bun -e`, symlinks) from sibling repos and other clients' transcripts. Add a lightweight `agentId !== null` tripwire in `pretool-bash-lease.ts` denying explicit `../` or sibling-parent absolute paths as defense-in-depth on unsandboxed hosts.
  3. **`build-pools.ts` provenance rule:** **No.** Copied sibling providers have real live HTTP-200 URLs and fresh `observed_at`; checking provenance in `build-pools.ts` would either read sibling client repos (re-introducing coupling) or scrape transcripts for `WebSearch` URLs (fragile against `blepsis` fetches/redirects and false-positives on legitimate shared authorities). Blocking cross-client reads at the hook + OS boundary fixes the root cause.
- **Reason:** Native tools bypass the Bash sandbox; Bash hooks cannot reliably parse arbitrary shells. Pairing `PreToolUse(Read|Grep|Glob)` with Claude Code's OS Bash sandbox seals all four read vectors cleanly (`excluded-providers.json` is inside `repoRoot()` at `.spec/workspaces/seo/satellite-network/excluded-providers.json`).
- **Cost:** Small-to-medium (~70 lines + `.claude/settings.json` + deleting `pretool-grep.ts`).
- **Leaf:** `worker-repo-read-scope`. **Dependencies:** None.
- **Recorded fixtures:** **Zero stale, zero paid re-records.** Only unpaid hook tests checking `settings.json` matchers or temp outside-repo reads need review.

### 2. Rejected options
- **`pretool-read.ts` on `Read` only:** Leaves `Grep`, `Glob`, and `Bash` open.
- **`PreToolUse(Bash)` regex denylist without OS sandbox:** Easily bypassed by `cd ..`, variables, `bun -e`, `python3`, or symlinks.
- **`build-pools.ts` provenance rule:** Brittle and treats a downstream symptom instead of removing cross-client access.
- **Prose ban in `arch-discover-providers/SKILL.md`:** Fails Signpost 4a.

### 3. Evidence
- `practitioner` | `.claude/settings.json:94-168`, `pretool-read.ts:72-92`, `pretool-grep.ts`, `hook-runtime-overhead.test.ts:101` | `2026-11-23` — `Read` allows outside-root; `Grep`/`Glob` unhooked; `Bash` unsandboxed.
- `practitioner` | `.claude/hooks/validation/validate-fork-scratch.ts:24-66`, `arch-discover-providers/SKILL.md:121`, `search-providers.md:12`, `build-pools.ts:1182` | `2026-11-23` — existing `realpathSync` pattern; `excluded-providers.json` is in-repo; `build-pools.ts` uses `os.tmpdir()`.
- `better-than-training` | `https://code.claude.com/docs/en/hooks`, `https://code.claude.com/docs/en/sandboxing` (Claude Code `2.1.330` local) | `2026-11-23` — `PreToolUse` supports `Read|Grep|Glob` even under bypass-permissions; `sandbox.filesystem.denyRead`/`allowRead` (`allowRead` wins) kernel-isolates all `Bash` child processes while native tools run outside the Bash sandbox.

### 4. Pitfalls and removers
- **Harness dependency — bubblewrap relative paths & `blepsis`:** *Charting probe:* test on this Linux/WSL2 host with Claude Code `2.1.330` that (a) `denyRead: ["..", "~/.claude/projects"]` + `allowRead: ["."]` blocks `ls ..`/`cat ../sibling` while allowing `.`, and (b) `bun` and `blepsis launch --headed` (Chromium/Playwright) run cleanly under the sandbox (recording required `allowRead`/`allowWrite` runtime paths; if `blepsis` needs `excludedCommands`, confirm it cannot read arbitrary local files).
- **Framework-test symlinks (`.claude`, `node_modules`):** *Part of option + leaf done-criterion* — allow lexical paths inside `repoRoot()/.claude` and `repoRoot()/node_modules`, verified with `satellite-review-spine.test.ts`.
- **Main interactive session needs:** *Part of option* — enforce hook on `agentId !== null`; apply `sandbox.filesystem.denyRead` in consumer `.claude/settings.json` only.

### 5. Unasked questions
- How does the updated `.claude/settings.json` propagate to already-scaffolded consumer repos (`admin-factory-update` or named operator sync step)?
- Can `WebFetch` or any MCP tool read `file://` URLs in Claude Code `2.1.330`? Check in the charting probe.
