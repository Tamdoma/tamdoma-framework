This round settles the framework's link to the merged standalone blepsis tool: its command, explicit policy allowance, compatibility check, and removal through consumer updates. Research was read on 2026-10-03 against framework HEAD `14cd7b66785a20b544edcb165ea3a39759c2f8e1` and blepsis HEAD `90e325ed271eb88aa238e837e4184134a41ebdcf`. Framework paths below are relative to `/home/ivan/Work/infra/tamdoma/framework`; `blepsis/` paths are relative to `/home/ivan/Work/infra/blepsis`. The operator's pending install and old-skill removal remain prerequisites. Adapter-source and standalone are locks. Profile-rules and indirection remain later forks.

### 1 · Should the framework call `blepsis` on PATH or pin its installed path?

Today the connector calls `node <checkout>/.claude/browser-core/scripts/browser-core.mjs`. Blepsis already supplies a symlink-safe executable and installs its command into `~/.local/bin`. The choice changes both agent instructions and executable subprocess callers, not just the connector's examples.

Research: operator · `issues/chart/blepsis-repo/forks/install-contract.md:26-33`, read 2026-10-03 · the settled install contract exposes one CLI, supports package-bin installs, and reports a missing PATH entry · favors the public command without reopening installation. Better-than-training · `blepsis/SKILL.md:17-26`, `.claude/skills/_shared/subroutines/connectors/browser-automation.md:20-23`, `.claude/skills/_shared/libraries/page-measure.mjs:16,255`, `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:256,705,713`, read 2026-10-03 · existing callers assume a Node script rather than an executable · requires converting real subprocess calls alongside prose.

- **1a (recommended)** Call `blepsis <operation> <arguments>` on PATH from framework code and instructions. The framework depends on the installed tool's public CLI rather than a user's clone location or agent skill directory.
- **1b** Call the fixed installed executable `~/.local/bin/blepsis`. This avoids PATH selection but binds consumers to this installer layout and excludes another valid package-bin location.

Pitfalls: Do not call `node blepsis` or retain `ENTRY` shell tricks around the old script. PATH shadowing is possible, so the compatibility check must execute the same command used for operations. Install only reports a missing PATH entry and does not edit shell profiles (`blepsis/scripts/install.mjs:223-226`).

### 2 · Should the hook explicitly approve and name `blepsis` as the framework browser command?

The current hook explicitly allows only the checkout Node script, and its replacement message names `connectors/browser-automation or browser_packs:`. A bare `blepsis` command currently falls through as unrelated, so merely changing examples would leave policy unaware of the sanctioned tool. This question settles the public command contract, leaving general shell indirection to its own fork.

Research: operator · `issues/chart/browser-core-path/INTAKE.md`, Scope and Expected behavior, read 2026-10-03 · the hook must name the allowed command and framework browser work must use the standalone capability · requires explicit recognition. Better-than-training · `.claude/hooks/infrastructure/browser-policy.ts:5,82-85,603-624,626-654,657-672,675-681,708-719`, read 2026-10-03 · command, skill, and static guidance still name browser-core, while blepsis matches neither the browser token set nor an approved command · changing the Node path equality alone cannot implement this contract.

- **2a (recommended)** Explicitly allow the chosen blepsis executable form and skill name, name `blepsis <operation>` in blocked-browser guidance, and retire the checkout adapter allowance and engine-placement advice. Keep connector and browser-pack routing as higher-level framework workflows that ultimately call blepsis.
- **2b** Update callers but let blepsis remain unrelated to policy. This is smaller, but the hook cannot tell an approved blepsis command from a command it never examined and still directs users toward stale paths.

Pitfalls: Preserve classification of other shell segments. An approved `blepsis list_tabs` must not approve a chained raw engine invocation (`browser-policy.ts:657-672`). Retiring the adapter exception must leave old direct browser-core calls blocked. Do not widen this choice into profile permissions or a general shell evaluator.

### 3 · Should compatibility use the existing self-check contract or an exact package version?

The framework has no blepsis integration in the inspected `.claude` and root package surfaces (`rg -n 'blepsis' .claude package.json` returned no matches). Blepsis exposes structured identity and operation names, but its package version and self-check engine version differ. For example, package `--version` is `0.1.0`, while self-check reports `0.4.0-phase-d`.

Research: better-than-training · `blepsis/package.json:3`, `blepsis/scripts/blepsis.mjs:367-400,429-440`, `blepsis/scripts/cdp-core.mjs:39,2704-2709`, `blepsis/scripts/render.mjs:1226-1248`, `blepsis/SKILL.md:10-23`, read 2026-10-03 · self-check reports skill, adapter, commands and engine payloads without proving a live browser session, and render can report `ok: true` with `chrome: not_found` · recommends capability validation with explicit limits rather than comparing incompatible version fields.

- **3a (recommended)** Before a framework browser workflow starts, execute the chosen command with `--self-check` and parse its JSON once. Require successful exit, `skill: blepsis`, `adapter: unified`, successful engine results, and the canonical operations that workflow actually uses. Fail with command, status and output when absent or incompatible. Allow extra commands and report versions for diagnosis.
- **3b** Require an exact package version through `blepsis --version`. This gives a simple release pin, but rejects compatible releases and does not establish that required operations or engines are available.

Pitfalls: Self-check does not prove browser attachment, runtime migration, profile permission or successful rendering. Its top-level success alone is insufficient. `chrome: not_found` is an explicit render prerequisite failure when rendering is needed. Do not add automatic installation or a checkout fallback. This recommendation introduces no new blepsis endpoint or self-check schema version.

### 4 · Should the checkout removal rely on existing updater ownership or add blanket cleanup?

A consumer with a recorded installed release can lose files deleted upstream through normal update planning. A consumer without that baseline cannot be assumed to own the same files, and local edits block normal deletion. The framework cannot honestly promise that deleting `.claude/browser-core` upstream removes every consumer's whole directory.

Research: better-than-training · `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:237-244,266-283,306-323,342-349,724,840-852`, `.claude/skills/admin-factory-update/scripts/root-files.ts:14,395-427`, read 2026-10-03 · the updater removes installed-owned tracked paths absent upstream, protects issues and .spec, stops on local edits, and merges package script keys separately · favors the established ownership mechanism instead of deleting a directory recursively.

- **4a (recommended)** Delete the framework-owned adapter files upstream and use the current updater to remove those tracked files in consumers. Keep its local-edit stop and explicit overwrite choice. Report markerless, consumer-only and untracked remnants as requiring review rather than silently deleting them.
- **4b** Add a special recursive `.claude/browser-core` cleanup to the updater. It removes more remnants automatically, but bypasses the established ownership boundary and can erase consumer additions.

Pitfalls: The owned set includes the installed baseline even when the incoming release no longer contains the path. Markerless updates do not have that deletion baseline. Shared `package.json` entries use key ownership and can also stop on consumer changes. Global skill links and `~/.tamdoma` runtime state are outside consumer updater ownership and belong to the operator cutover and blepsis migration contract.

### 5 · Should all active references switch in the same release while framework replay tests stay in the framework?

Removing the directory alone breaks framework subprocesses, route checks and root test scripts. The quoted 111 references are historical intake, not an acceptance count: the current search `rg -l 'browser-core' .claude package.json` finds 106 files, including the adapter itself. References must be judged by function rather than globally renamed.

Research: operator · current fork Carries, read 2026-10-03 · satellite replay specs are framework-owned and must not move into blepsis · constrains removal. Better-than-training · `package.json:19-22`, `.claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs:13-18`, `.claude/browser-core/tests/e2e/satellite-update-replay.spec.mjs:7-14`, `.claude/hooks/infrastructure/browser-default-chain.ts:5,32-53`, `.claude/hooks/infrastructure/default-browser-policy.ts:40`, `.claude/hooks/infrastructure/browser-policy.ts:719`, read 2026-10-03 · framework tests and validators encode the old directory and entrypoint · requires updating active integration surfaces before deletion.

- **5a (recommended)** Switch executable callers, connector instructions, current docs, route validation and policy tests to blepsis in one release. Move the two satellite replay specs to a framework test directory and update their root script paths and relative imports. Remove adapter-only test scripts with the adapter. Preserve historical issue records and intentional negative fixtures as history and rejection evidence.
- **5b** Keep a temporary checkout wrapper forwarding to blepsis while references migrate later. This reduces immediate caller changes but retains a second sanctioned path and postpones the requested removal.

Pitfalls: Do not turn every occurrence into blepsis mechanically. Negative policy fixtures must still test obsolete paths, and framework replay tests still use Playwright as tests. Retire the browser-engine exemption for the deleted directory without reopening later profile-rules decisions. Verify consumer package-key migration as well as source-tree references.

Reply `1a 2a 3a 4a 5a`, or a numbered free-text answer.

Challenge check

An experienced maintainer could challenge PATH selection because a different executable can shadow the installed link. That is a real limitation: identity and capability checks establish interface compatibility, not executable authenticity. Choose 1b if pinning the installer location matters more than supporting other CLI installations. Exact release compatibility beyond the inspected command surface is not yet a versioned blepsis contract, so 3a cannot claim semantic compatibility for arbitrary future changes. Validate the framework's required operations against this inspected HEAD during implementation.

No independent practitioner research was needed for these repository-specific mechanisms. The operator's settled install contract was read first, and primary CLI docs and implementation supply the remaining evidence. No model-knowledge-only claims are used. The initially searched `/home/ivan/Work/infra/blepsis/issues/chart/blepsis-repo/forks/install-contract.md` was absent. Its correct source is this framework's `issues/chart/blepsis-repo/forks/install-contract.md`, inspected above. No slot A material was read and no peer agreement is claimed. No install, migration, browser operation or source edit was run. The pending operator cutover must be completed and proven before claiming end-to-end consumer readiness.
