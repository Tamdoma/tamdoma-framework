# Round 4 · B independent research

2026-09-18. Read-only inspection. No skills generated, sessions launched, or repo files edited. Operator has taken per-worker SubagentStop completion (2a).

## Findings and smallest design

**F1 · Yes, temporary names are feasible. They still require temporary skill files.** Generate only SKILL.md documents, not copies of entire skill directories. Give each dispatch a unique real directory/command name, such as `dev-assemble-batch-run-<nonce>-<slot>`, and matching frontmatter name. Place these directly under project `.claude/skills/`, with a narrowly reserved gitignore pattern. Do not place them under a nested `_generated/` directory or in global personal skills. Use a unique run nonce across sessions and rounds. Never rename the canonical skill while another worker may use it.

**F2 · Smallest implementation: materialize the canonical worker document with its dispatch name changed.** Preserve its body, model, effort, agent, background setting and tool declarations. Preserve the original skill name in its injector command. All ten inspected batch skills call the root-relative shared injector with an explicit original skill name, for example `.claude/skills/dev-assemble-batch/SKILL.md:36-40`. This keeps context lookup rooted in the original implementation. Copy no support directories. Runtime documents are disposable derivatives, not ten independently maintained implementations.

This temporary body duplication is simpler than adding a renderer for thin wrappers. Existing injection alone omits worker instructions: `inject-context.ts:155-187` emits context/subroutines, while `dev-assemble-batch/SKILL.md:43-65` supplies execution and log behavior. If even temporary body duplication is unacceptable, thin generated stubs need a shared renderer that emits the full body and resolves its existing injections. Do not assume commands printed by an injection are recursively executed.

**F3 · Integrate at the common batch preparation boundary.** `make-batch-handoffs.sh:79-111` already selects nonempty batches and emits their handoffs. After selection, materialize one unique skill per batch to dispatch, atomically publishing each finished SKILL.md. Record generated name, original worker, handoff, session and run ownership in existing runtime state. Return the dispatch name alongside its handoff. The orchestrator uses that mapping for its single dispatch message. `.claude/workflow/orchestrator/parallel.md:103-107` is the common preparation/finalize path. Remove the independent hardcoded `work.parallel_max: 2` at script :109 as part of the settled width contract, not by inventing a second cap.

**F4 · Name changes require one explicit identity resolution boundary.** The current handoff check demands `handoff.skill == invokedSkill` (`validate-handoff-schema.ts:1255-1258`), and phase resolution demands the blueprint's skill name (`validate-phase-sequence.ts:259-264`). Keep handoffs and blueprint contracts on the original worker identity. Before framework enforcement, resolve only an owned generated dispatch through the run mapping to that original identity. Retain its actual dispatch name for Claude's scheduler and lifecycle correlation. This is not a host alias and must not rewrite the Skill call back to the original name. Unmapped or expired generated names must fail admission. Do not scatter prefix stripping through validators or rewrite all blueprints per run.

Research for F1–F4: **operator** preference in round4-brief.md; **better-than-training**, cited repo code and installed scheduler inspected in round 3, reviewed 2026-09-18. Design is a deduction, not a completed implementation.

## Discovery and readiness

**F5 · There is a positive model-visible signal, but no discovered public shell barrier.** The installed Claude 2.1.276 bundle generates a `skill_listing` attachment from its loaded command catalog, including newly available names, and renders it as the Skill-tool availability reminder. Wait until the orchestrator has received every expected unique name in that host-generated listing, then dispatch. Prep output listing filenames is not that signal. A successful framework registry scan is not that signal either.

Installed executable: `/home/ivan/.local/share/mise/installs/claude/2.1.276/claude`, SHA-256 `8a56c8a14bd3cb246e2bdb7e60aefe0f609bff78c8bbcc5ea6b1817c111c6145`. Zero-based byte references:

- **E1** `200157892`: `lmn` reads the host catalog and emits newly listed skill names. `200719904`: the attachment becomes the model-visible availability reminder.
- **E2** `200069489`: listing-budget reduction removes descriptions but retains names in this implementation.
- **E3** `205490000–205495500` approximately: watcher uses polling, normally 2 seconds, 30 seconds while idle after 60 seconds inactivity, plus write stabilization and debounce. Its ignore predicate excludes `.git` and non-Markdown files, not gitignored skill folders.
- **E4** `205493600–205495000`: ConfigChange is consulted **before** catalog invalidation/reload. A hook can block reload. Its observation is not proof that the new skill is loaded.

The orchestrator can yield through short bounded Bash waits and check subsequent host reminders. A deadline ends in an explicit discovery failure, never a blind dispatch after a fixed sleep. This is a model-mediated readiness check using current primitives, not an externally callable catalog API. Prove that the reminder arrives between tool turns in the supported running mode before making it the production barrier. Do not probe by launching a real worker early: that defeats the all-ready dispatch and introduces partial execution.

Primary docs confirm live changes, except bare mode, but provide no latency guarantee. The top-level skills directory must already be watched. [Skills: live editing](https://code.claude.com/docs/en/skills#edit-a-skill-during-a-session). `reloadSkills` is a SessionStart output, not a PostToolUse reload command. [Hooks: SessionStart](https://code.claude.com/docs/en/hooks#sessionstart). `/skills` is useful for human inspection. I found no documented general `/reload` or readiness file for the active session. `/reload-plugins` is not a justified barrier for project-generated skills. Restarting or resuming solely to reload would defeat the requested mid-run flow.

Research: **better-than-training**, primary docs and installed source, inspected 2026-09-18. A's 20–60 second delay is supplied experimental evidence from the brief, not independently reproduced. Searches: primary skills/hooks pages for live editing and reloadSkills; installed bundle for skill_listing, dynamicSkillsLoaded, skillsChanged, watcher and Unknown skill paths. No claim of an exhaustive absence across undocumented APIs.

## Cleanup, registry and checks

**F6 · Finalize is necessary but insufficient cleanup.** After all correlated workers have stopped and their completion processing has settled, finalize deletes only the exact generated directories owned by that run. Failed/cancelled rounds need the same cleanup path. Keep ownership and completion records outside the disposable directories. A killed process cannot guarantee immediate deletion. On next prep or session recovery, remove owned terminal/abandoned runs only after establishing they have no active workers. Do not delete every matching prefix at SessionStart: another session can still be running. PID alone is inadequate because a fork is not necessarily its own OS process. TTL revokes authority but does not prove a worker has stopped. Unknown liveness stays visible for recovery instead of being silently deleted.

**F7 · Gitignore does not hide generated files from either scanner.** Framework `skill-registry.ts:64,86-102` recursively discovers directories with recognized prefixes, with no gitignore filtering. `batch-slot-*` currently misses its name pattern. Original-prefix generated names fit it. Keep generated dispatch lookup through the explicit run mapping, while excluding owned ephemeral entries from the general canonical skill catalog. Otherwise dead slots remain catalog entries and duplicate contracts leak into registry consumers. Its 5-second cache (:76-80) is separate from Claude's discovery cache. Symlinks are not a substitute: this registry skips non-directory Dirents, and host realpath deduplication can collapse aliases.

**F8 · checksums.json is not a skill registry checksum.** `.claude/hooks/scripts/generate-checksums.ts:10-11,22-35` hashes hook TypeScript files, not SKILL.md files. Creating/deleting temporary skills must not regenerate committed hook checksums. Implementing changes to tracked hook code may require normal checksum maintenance once.

**F9 · Parity sees the live source tree through a symlink.** `.claude/hooks/tests/enforcement-parity.test.ts:15-22` links the source `.claude` into its temporary project. Its tests are fixture-driven (:49-79), not an exact skill-folder count. Generated folders can therefore influence hook discovery without automatically causing a parity failure. Add meaningful coverage for generated-to-canonical identity and stale admission, and verify parity both with and without owned generated fixtures. Do not let a test cleanup sweep delete another session's generated skills. No tests were run in this read-only research pass.

Research for F6–F9: **better-than-training**, cited repository code, inspected 2026-09-18. Crash policy is an engineering deduction constrained by concurrent sessions and the accepted completion mechanism.

## Operator fork

**Q1 · Accept temporary generated skill documents with a host-listing readiness check?**

- **A — Recommended for the stated preference:** Generate only this round's required documents from canonical workers, wait for all host-announced names, dispatch, and remove them after terminal completion. No committed duplicate worker implementations. Adds publication, readiness and crash recovery, plus the identity mapping both choices require. Recommendation is conditional on a real integration test of the listing barrier.
- **B — N committed static stubs sharing worker bodies:** Less runtime machinery and no per-round discovery/deletion race. A maintainer sees a fixed pool and one shared implementation, not N copies of worker logic. Still needs dispatch-to-contract mapping and full-body loading. Width cannot exceed the provisioned free slots without adding more, and simultaneous sessions need slot ownership. This is operationally simpler but conflicts with the operator's preference against persistent slot folders.

**R1 · Readiness test:** In an isolated consumer, generate five gitignored names during an active session, observe all five in the host reminder before dispatch, and measure an interval with five workers alive. Repeat after idle polling, with a blocked reload, and in the actual interactive/noninteractive mode used. This research establishes a candidate barrier, not that acceptance result.

**R2 · Lifecycle test:** Cover rapid completion, launch failure, cancellation, killed orchestrator, resumed run and two sessions. Deleting files is cleanup, not cancellation, and must not replace SubagentStop completion.

**R3 · Maintenance constraint:** Keep generation centralized for every batch phase. Canonical worker files remain the source of truth. Do not turn temporary-name support into a general plugin manager, background service or copied skill tree.
