# Harness and version scope — B

Deliver #122 for Claude Code. Record Codex/Pi exclusions explicitly. Existing cross-harness lifecycle and browser skills do not establish that the framework's blueprint skill workers run there. Use a tested Claude Code baseline, not an invented “first supported version.”

## 1. Q18 — Which harnesses run these skills?

Research: better-than-training, inspected framework and local consumer/config surfaces. Primary sources: official OpenAI documentation and Pi source/docs. No model-knowledge fallback.

**Finding:** I found no supported Codex/Pi adapter for framework handoff injection, slot rendering, route admission or completion. This is a bounded negative result, not proof that nobody has manually read a framework skill in either harness.

- Framework injection is explicitly a SKILL.md shell placeholder, with Claude-style argument substitution and slot rendering (`.claude/skills/_shared/scripts/inject-context.ts:1-7,240-260`). Hooks register Skill and SubagentStop behavior in `.claude/settings.json`; the Skill failure cleanup is at `:185-193`.
- The updater copies owned release paths, not cross-harness skill registrations (`.claude/skills/admin-factory-update/scripts/run-factory-update.ts:266-282`). Its protected paths are `.spec`, `issues`, the install marker and explicit exclusions (`:237-244`). Nothing in that mechanism translates a Claude skill into a Codex/Pi worker.
- There is no root AGENTS.md on this checkout. A filesystem scan under ~/Work, excluding dependency/build/Git/issue directories, found nine AGENTS.md or alternative skill-root entries. The consumer Dnd Energy AGENTS.md is empty. The nonempty alternative roots found were Herdr and Pi development repositories, not framework consumer adapters.
- Local symlinks in ~/.codex/skills, ~/.agents/skills and ~/.pi/agent/skills point lifecycle skills to `/home/ivan/Work/infra/akrogon/skills` and blepsis to `/home/ivan/Work/infra/blepsis`. These are separate skill packages. None of the inspected symlinks targets this framework's `.claude/skills`. This chart's Codex consulting seat is not evidence that a framework blueprint worker ran under Codex.
- Searches for codex, .codex, .agents, .pi, AGENTS and skill-loader integrations in the framework's live scripts/docs found references to vendors and review authors, but no execution adapter. Historical component logs inspected in the preceding round describe framework steps but do not identify a Codex/Pi runtime. No Codex/Pi framework-worker run was established from them.

[Official Codex skill documentation](https://learn.chatgpt.com/docs/build-skills) describes skills as instructions and supporting resources loaded for a task. It does not promise execution of Claude's `!` shell placeholders or its fork frontmatter. Do not infer that mechanism from the shared SKILL.md format.

Pi's explicit skill expansion reads and strips frontmatter, wraps the body, and appends the argument string (`/home/ivan/Work/infra/earendil-works/pi/packages/coding-agent/src/core/agent-session.ts:1289-1303`). There is no shell-placeholder execution in that function. Its default project skill directory is its own configured directory (`src/core/skills.ts:432-436`). [Pi skill documentation](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md) describes discovery and explicit skill expansion. Manually adding framework skills there would deliver the body, not automatically produce the framework route payload.

Thus the exact #122 failure, Claude shell output becoming a persisted-file preview during skill injection, is established only for Claude Code. A Codex/Pi port would have a different problem first: missing route materialization and lifecycle enforcement. Manually running the CLI in a shell does not prove automatic complete context delivery.

**1a — Recommended:** Scope this delivery leaf to Claude Code. Record Codex/Pi as unsupported for framework blueprint/fork workers. Leave standalone akrogon/blepsis skills outside that exclusion. Do not advertise complete framework context delivery there.

**1b:** Add Codex/Pi adapters now. This needs independent contracts and real proofs for discovery, handoff/route materialization, tool authority, worker launch, complete delivery, overflow and completion. It materially expands this chart beyond the observed failure.

## 2. Q19 — What Claude Code baseline is justified?

Research: operator-placed map/live probes, inspected effort guard, sampled local transcripts, current primary skills/hooks docs and [official changelog](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md). The changelog was searched for shell commands, inline shell, dynamic context, injection, ordering, fork, non-zero exit, PostToolUseFailure and output ceilings. Missing introduction entries are recorded below rather than assigned guessed versions.

| Required behavior | First version established by changelog | Stronger available evidence / limit |
|---|---|---|
| A skill can run as a fork | 2.1.0 adds context: fork | This dates fork support, not ordered paged injection. |
| Each shell placeholder has its own inline ceiling | Exact introduction unknown | Current skills docs say injected commands use shell-tool output limits. Map M3 measured separate outputs inline. The 2.1.0 background-output truncation entry is not proof of this specific boundary. |
| Ten placeholders appear in file order in the fork prompt | Exact introduction unknown | Delivery's live 2.1.289 probe placed eight large outputs in order. No changelog entry located dates this guarantee. Do not equate placement order with sequential process execution. |
| Nonzero injector exit cancels the whole skill before a fork starts | Exact introduction unknown | Current skills docs document cancellation. The overflow merge records 2.1.289 live probes, including failure after an earlier successful line. |
| That cancellation emits Skill PostToolUseFailure | Exact introduction unknown | Overflow probes observed this event and no SubagentStop. A 2.1.119 entry adds duration_ms to an already existing failure event, not the event itself or this particular abort path. |
| Optional bashOutputMaxChars setting | 2.1.261 | Explicit addition in the changelog. Paged delivery does not require raising it. |
| Inline-command permission handling relevant to launch | 2.1.271 changes auto-mode handling | This is a behavior change, not the first inline execution support. Current permission settings still require a real framework-mode probe. |

Primary references: [injected command execution/failure](https://code.claude.com/docs/en/skills#how-injected-commands-run), [PostToolUseFailure](https://code.claude.com/docs/en/hooks#posttoolusefailure). These describe current behavior, not earliest release dates. Their documentation cannot fill the unknown historical cells.

**An existing minimum does exist.** `.claude/hooks/infrastructure/effort-guard.ts:10` declares `HOST_VERSION_FLOOR = '2.1.280'`. Effort evidence is verified only when each observed host version meets it (`:148-152`). `.claude/hooks/scripts/effort-preflight.ts:18-25,42-48` calls `claude --version` and reports installed version/floor. The script always exits 0 (`:53`), so that report is not itself a startup refusal. This is an effort-evidence baseline, not proof that paged injection was tested on 2.1.280.

Local sampled transcript metadata confirms 2.1.280 at `/home/ivan/.claude/projects/-home-ivan-Work/cfd42b04-5124-4377-b1bf-8b351f671ae9.jsonl:4` and `4b3cea28-4b05-45d7-87fa-f6a4a9f1fd33.jsonl:5`. These samples prove recorded versions only. They are not paged-delivery acceptance transcripts. The chart's 2.1.289 live probes are the relevant paged/abort evidence.

**2a — Recommended:** Set the delivery support baseline to **2.1.289**, the measured host. Reuse one authoritative host-floor mechanism rather than creating conflicting floors. Add an installed-host preflight refusal before skill admission for older or unknown versions. Document it as a tested minimum, not the release that first introduced every required behavior. Require the already planned installed-host proofs for ordered heavy pages and abort/slot cleanup with actual framework permissions. Retain live checks on newer versions because a minimum does not guarantee future behavior.

**2b:** Keep the existing 2.1.280 floor and prove all required delivery/cleanup behavior on that version before claiming support. This preserves older consumers, but current evidence does not supply that proof. It is acceptable if the operator chooses and completes those runs.

**2c:** Infer support from 2.1.0 fork support or 2.1.261 output settings alone. Reject it. Neither establishes ordered page delivery or abort cleanup.

## Pitfalls and missing material

- **R1:** The standard skill folder format is not a portable runtime. A future adapter must define framework behavior, not merely symlink folders.
- **R2:** A version floor does not override managed permission policy, disabled skill shell execution or a lower effective output ceiling. Admission and live delivery checks remain necessary.
- **R3:** Existing post-completion version evidence can reject results after work occurred. Delivery support requires refusal before a worker starts.
- **R4:** Earliest introduction remains unknown for four key behaviors. A historical changelog omission is not a reason to manufacture a version. Older-version support requires actual probes.
- **R5:** Preserve the taken routing, overflow and component-split decisions. No new snapshot, raised Bash output setting or content rewrite is proposed.

Challenge check: A supported Claude host must deliver a heavy route and slot in order, cancel on a failing later page without launching a worker, and release any preclaimed slot. An older/unknown host must be refused before launch. Reading a framework SKILL.md in Codex/Pi must not be reported as equivalent support. The operator selects scope and baseline; these findings do not create adapters or change the existing floor.
