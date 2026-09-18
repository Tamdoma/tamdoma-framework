# Round 2 · B independent research and operator round

This round settles how to retain parallel writers and how browser-core selects its signed-in profile. All-foreground scheduling is not taken. Argument-kind inclusion, in-repo adapter plus daemon ownership, and the other choices recorded in round2-brief remain taken. Read-only research on 2026-09-18, no concurrency experiment, browser launch, login or repository edit performed.

## Verified findings

**F1 · Two is a framework default, not an established Claude ceiling.** `.claude/workflow/orchestrator/parallel.md:82-104` sets two until a probe says otherwise. `dev-build-astro/SKILL.md:314-331` also hardcodes two. No `fork-concurrency` result was found in `learnings/LESSONS.md`. The existing probe's `prepare` writes into the repo and its fixture tests Skill→Skill nesting, not Skill→Agent (`.claude/skills/_shared/scripts/probe-fork-concurrency.sh:20-55`, `_shared/test-fork-probe/SKILL.md:12-15`). It cannot supply evidence for an Agent dispatcher unchanged.

**F2 · Current primary docs permit wider nested Agent execution.** [Subagent docs](https://code.claude.com/docs/en/sub-agents#concurrent-subagent-limit) describe a default session limit of 20 running subagents for Agent spawning, adjustable by `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`. It is not a per-skill limit. Nesting defaults to three layers and requires Agent availability. Interactive parents wait for background descendants, but non-interactive parents need not. Background tools include Read/Write/Bash, the tools used by these batch workers. [Environment-variable docs](https://code.claude.com/docs/en/env-vars) separately document `CLAUDE_CODE_MAX_TOOL_USE_CONCURRENCY` (default 10), `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` (default 3), and disabling background tasks. Do not equate tool scheduling with a live-worker quota or infer a universal maximum from either number. The concurrent-limit variable appears in subagent docs but was absent from the env-vars table searched today.

**F3 · Same-skill waiting is narrower than “two concurrent calls maximum.”** [Skill docs](https://code.claude.com/docs/en/skills#run-skills-in-a-subagent) specify waiting when an earlier invocation of the same skill is running. That condition does not name distinct skills and does not state a numeric overlap ceiling. Distinct names avoid that particular documented condition, not other scheduling/resource limits. Manufacturing numbered skill aliases would add duplicated dispatch identities without proving additional capacity. The [official changelog](https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md), 2.1.275, records output-forwarding fixes for subagents spawned by forked skills, corroborating that nesting is supported. No two-per-skill maximum was established by the primary docs searched.

**F4 · Internal delegation is possible but not implemented by a metadata flip.** `invoke-contract.md:155-160` permits `parallel_mode: internal`, but :10,124-126 defines the cross-skill Skill lane. All ten batch manifests declare `background: true` at :6 and Read/Write, optionally Bash, at :9: write-batch, test-schema-batch, test-meta-tag-batch, test-check-batch, dev-extract-batch, dev-assemble-batch, arch-template-build-batch, design-variant-batch, design-shape-extraction-batch, design-compose-batch. None declares Agent there. `dev-build-astro` also omits Agent at :336. A coordinator must deliberately receive Agent capability and package the existing unit contracts for its children. It must not quietly bypass cross-skill validation by embedding unrelated skills in Agent prompts.

**F5 · The deleted Agent lane was not a complete async lifecycle.** At `bc1542c9c^`, `pretool-agent.ts:54-58` enforced dispatch and opened authority. `posttool-agent.ts:416-431` detected async launch and retained authority until TTL; :484-488 skipped completion processing on that receipt. Commit `bc1542c9c` removed Agent hooks, admission ledger, library injection and spawn controls. Restoring it wholesale restores complexity and the unfinished async completion problem, not just parallelism.

**F6 · A separate signed-in Chrome data directory is compatible with the CDP profile restriction.** This is a non-default `--user-data-dir`, not merely “Profile 2” inside Chrome's normal data directory. Signing into an account does not itself make the directory Chrome's default. Will Harris's [Chrome 136 announcement](https://developer.chrome.com/blog/remote-debugging-port) requires the non-default directory. Google's [sign-in guidance](https://support.google.com/accounts/answer/7675428?hl=en) warns automated browsers may be refused login. Therefore use an operator-created account and manual initial login in ordinary Chrome against that separate directory, close it, then reuse it through browser-core. This is a practical recommendation, not a guarantee that Google will accept every login or retain it indefinitely.

**F7 · Existing launch nearly supplies persistence, but discovery violates the new desired identity.** `cdp-core.mjs:471-478` uses `CDP_PROFILE_DIR` or `<runtime>/browser-profile`, creates it and passes `--user-data-dir`. Chrome initializes an empty directory ([Chromium profile guide](https://www.chromium.org/developers/creating-and-using-profiles/)). But discovery still scans unrelated personal profiles at :245-278 and uses a shared runtime pin at :258-259. “Always this profile” requires selecting that data directory before resolving/attaching to an endpoint, not generic attach-first. In-repo executable selection and the taken daemon ownership rule do not themselves establish profile identity.

## Q1 · May one foreground Skill own a parallel round and delegate its units to background Agent workers?

This keeps the Skill call open while children write. The coordinator owns the handoff, waits for every child, verifies outputs, writes its terminal log, then returns once. Its declared directory covers child deliverables through the existing path-scoped window (`hook-state-tracking.ts:64-82`), without giving each internal unit a separate framework lifecycle.

Research: **operator** · round2-brief requests maximum useful parallelism, not all-foreground workers. **better-than-training** · F1-F5, `pretool-skill.ts:115-118`, `posttool-skill.ts:489-513`. Current [subagent docs](https://code.claude.com/docs/en/sub-agents#nest-subagents) support a foreground fork delegating to Agents, subject to tool availability and depth. This makes a terminal coordinator a credible simpler alternative to restoring the deleted lane.

- **A (recommended):** Foreground Skill coordinator with internal background Agent fan-out, explicit join in every supported runtime mode, and one validated parent output boundary. Preserve unit/batch sizing independently of concurrency. Adopt internal execution as the selected control plane for migrated work, rather than combining it with orchestrator batching.
- **B:** Keep direct background Skill batches and implement correlated launch/completion processing for each handoff. Less change to batch topology, but requires superseding the terminal-return lock and proving completion identity, cancellation, gates and progression.
- **C:** Reintroduce direct Agent dispatch as the framework lane. Avoids the Skill same-name scheduling condition but requires a newly designed validated lifecycle. Do not revert bc1542c9c wholesale.

Pitfalls: A needs an explicit internal-Agent exception to the former removal policy, not a hidden revival of cross-skill Agent dispatch. Child files must fit the parent's root, child log handling must fit existing log contracts, and children must finish or be cancelled before parent completion. A non-interactive early parent return would reproduce #15. Neither A nor B has a measured machine-specific maximum yet.

## Q2 · Should we measure supported concurrency before choosing the dispatch limit?

Research: **operator** · request to maximize host-supported execution. **better-than-training** · F1-F3 and the existing timestamp-overlap probe. Current docs provide separate scheduling limits, not a reliable throughput setting for this machine.

- **A (recommended):** A 15-minute disposable interactive probe on installed 2.1.276: repeated same-name Skill calls, distinct-name Skill calls, then a foreground Skill with N internal Agent workers. Try N=2,4,8 and increase only while the sample completes. Record actual overlap, configured limits, denied spawns, hook ordering and permission to write before/after parent completion. Choose the highest verified useful concurrency within configured limits and available work.
- **B:** Design the chosen lane now using documented defaults and existing conservative concurrency. Keep the capacity decision open until interactive acceptance. Faster planning, but does not yet fulfill “maximum.”

Pitfalls: Artificial two-second sleeps measure overlap, not useful build throughput. Include one representative batch after the synthetic test. Count other session workers and coordinator overhead, rather than promising 20 child slots. Do not run only `claude -p`, change global limits automatically, or write probe fixtures into the live repo. This optional measurement has not been run.

## Q3 · Should authority remain valid for verified live runs beyond 60 minutes, or must rounds finish within that limit?

Research: **operator** · every parallel writer must retain authority. **better-than-training** · `hook-state-tracking.ts:20,31-34,76-79` expires all grants one hour after dispatch; writes do not renew them. A foreground coordinator alone does not remove this failure.

- **A (recommended for the smallest lifecycle):** Bound each round to the current grant lifetime, stop admitting new work before expiry, cancel/join remaining children before the deadline, and resume unfinished units in a new validated round. Reject unbounded runs rather than promising a window that will expire.
- **B:** Replace fixed live-run expiry with completion-owned authority and verified run-liveness cleanup. Allows long rounds, but requires a reliable run identity and crash/cancellation cleanup mechanism before handoff.

Pitfalls: A is valid only if the host exposes usable cancellation and the acceptance test proves no child keeps writing after closure. An instruction to “finish in time” is not enforcement. B must not refresh authority merely because any process writes beneath an authorized directory. If these mechanisms cannot be established, this fork remains unresolved.

## Q4 · When the chosen signed-in profile cannot be used, should every failure create an empty profile or should that happen only when it is missing?

Research: **operator** · wants the dedicated profile by default and an empty profile if unavailable “for any reason.” **practitioner** · Will Harris/Chrome source in F6. **better-than-training** · F7 and [Chromium user-data-directory docs](https://chromium.googlesource.com/chromium/src/+/main/docs/user_data_dir.md), which prohibit two running instances sharing one directory. This makes a missing directory different from a busy, corrupt or inaccessible existing directory.

- **A (recommended):** Use the machine's dedicated browser-core directory. If absent, create a new empty persistent directory there. If already running, attach only to its verified endpoint. On lock, permission, corruption or launch failure, report that failure and preserve the directory. This narrows the operator's “any reason” request to avoid silently losing the expected signed-in identity.
- **B:** On any unusable-profile failure, create a separate fresh empty directory and clearly report the unauthenticated session. Never overwrite the existing profile. This follows “any reason,” but authenticated tasks cannot continue automatically and fallback directories need an explicit retention policy.

Pitfalls: An email is an account identity, not a portable profile locator. Each PC needs local setup. Standard Chrome Sync lists bookmarks/passwords/settings, not a promise of portable website login sessions ([Google Sync help](https://support.google.com/chrome/answer/165139?hl=en)); do not copy cookie databases or promise login on a new machine. Special managed ChromeOS cookie-sync features are outside this desktop contract. Missing login is not the same as missing directory.

For the signed-in deployment, the operator owns account creation, credentials/MFA and manual login on each machine. Record that prerequisite complete before opening a leaf whose acceptance requires authenticated browsing. Generic empty-profile behavior does not require those credentials.

Use ordinary installed Google Chrome for this persistent-account requirement. Mathias Bynens, Chrome's first-party [Chrome for Testing explanation](https://developer.chrome.com/docs/automation-and-testing/chrome-for-testing), describes a version-pinned, non-auto-updating testing browser. That is useful for reproducible tests, not evidence of guaranteed Google login. Both Chrome sources support separate automation state; the account requirement favors maintained regular Chrome over adding a testing-binary dependency.

## Q5 · Should agents still be allowed to control explicitly requested personal tabs outside browser-core?

The dedicated automation account replaces routine authenticated framework browsing. It does not contain every tab or account in the operator's personal browser.

Research: **operator** · Q7 asks to reconsider the exception in light of the dedicated profile. **better-than-training** · `.claude/docs/browser-default.md:66-69,119-128` preserves explicit personal-tab interaction, and `browser-policy.ts:234-237` only warns for the observed MCP identity. The current exception is separate from routine framework automation.

- **A (recommended for the stated single-browser workflow):** Remove the framework's personal-browser exception. Framework agents use only the selected dedicated profile or the explicitly chosen empty-profile behavior. The operator can still browse personal tabs manually.
- **B:** Keep the exception solely for explicit requests to act on a personal tab. It retains a real capability, but also a second browser-control path and the current bounded enforcement limitation.

Pitfalls: Removing a documented carve-out must update skill allowances and the observed MCP rule together, not merely change WARN wording. Do not imply hooks can identify every external browser tool. Q5-A deliberately gives up agent access to personal-only tabs; the dedicated profile does not make that capability redundant.

## Challenge check

The hardest unresolved point is cancellation/lifetime, not the maximum worker count. A foreground coordinator is the recommended topology, but its join, failure behavior and expiry contract must be proven before calling it a complete #15 fix. Background tool restrictions do not disqualify the ten current Read/Write(/Bash) workers. Profile login is feasible but operator setup and service acceptance remain distinct from CDP attachment.

Research tiers: operator material read first. Primary Anthropic, Google and Chromium sources inspected above on 2026-09-18; named Chrome practitioners supply the profile/testing tradeoffs. Searches included Google automated-login restrictions, Chromium concurrent profile use, Chrome for Testing sign-in and Chrome Sync cookies. No model-knowledge-only assertions replace missing evidence. Markdown Claude docs returned unsupported content type through the browser tool, so corresponding official HTML pages were inspected. No higher-quality independent Claude concurrency measurement was found or invented.

Reply `1-A 2-A 3-A 4-A 5-A`, or give numbered corrections. Each choice remains open until answered.
