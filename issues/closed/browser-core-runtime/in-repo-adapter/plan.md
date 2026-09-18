# Plan: in-repo-adapter

Debate off (`debate: "no"`); synthesized directly from brief + locked design.

## Decisions

- **D1 — Delete the install story.** Remove `.claude/browser-core/scripts/{install,uninstall,verify-install}.mjs`; drop `browser-core:install|uninstall|install-verify` from root `package.json:18-20` and `install-skill|uninstall-skill|verify-install` from `.claude/browser-core/package.json` (fix its `description`, which narrates the copy-to-globals story). Delete `.claude/hooks/tests/browser-core-install.test.ts` — it asserts the removed global-install model and runs under `hooks:selftest`. Regenerate `.claude/hooks/checksums.json` via `.claude/hooks/scripts/generate-checksums.ts` as the last write to the hook tree (lesson 2026-09-13: checksum regeneration must be the final write).
- **D2 — Invocation contract.** The connector states the checkout requirement and the invocation `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" <op>`. No policy change: `browser-policy.ts` `BROWSER_CORE_ENTRY` already allows any path ending `browser-core/scripts/browser-core.mjs`, including the quoted command-substitution form. Texts updated:
  - `_shared/subroutines/connectors/browser-automation.md` — frontmatter description (drop "Shipped payload lives at ~/.claude|~/.codex"), Runtime shape (entrypoint = checkout path, Discovery = checkout requirement), "Resolve the entrypoint" (single `git rev-parse` form, delete per-runtime global paths and the `bun run browser-core:install` recovery paragraph), Notes (drop "only the install root differs"), error table gains `daemon_foreign`.
  - `dev-cf-workers-setup/subroutines/connectors/browser-automation.md` — owned surface; add one line that the shared connector requires running from a repo checkout.
  - `write-network-link-plan/kit/quickref.md:26-34`, `kit/handoff-fieldmap.md:21`, `subroutines/validation/preflight.md:9` — global adapter paths become the checkout invocation; preflight's "Resolve the adapter path" step resolves via `git rev-parse`.
  - `_shared/subroutines/connectors/_principles.md:145,162,164` and `_shared/subroutines/README.md:36` — "global skill" wording becomes checkout adapter; :164 spawn path becomes the checkout form.
  - `.claude/README.md:39`, `.claude/docs/browser-packs.md:89-92` — drop "global skill is installed at ~/.claude|~/.codex" verification item and the `browser-core:install-verify` readiness line.
  - `.claude/docs/browser-default.md:148`, `.claude/docs/architecture.md:157`, `.claude/docs/getting-started.md:84` — remove the `browser-core:install-verify` lane references.
  - Five identical fallback lines ("the global `browser-core` install is unavailable") in `_shared/subroutines/validation/{build-check,page-speed,form-integration}.md` and `design-create-mockup/subroutines/validation/{above-the-fold,mobile-first}.md` — become "the `browser-core` adapter is unavailable".
  - `dev-build-astro/scripts/verify-script-execution.js:57-59` — adapter resolution ladder drops the two `~/.claude|~/.codex/skills` candidates; the repo-checkout candidate stays first.
- **D3 — Daemon owner record.** `runDaemon` (`cdp-core.mjs:1894`) writes `RUNTIME_DIR/browser-core-<targetId>.owner.json` (mode `0o600`) containing `{adapter_path, pid, started_at}` before `server.listen(sp)`, so a client can never connect before the record exists. `adapter_path` is `fileURLToPath(import.meta.url)` — the module's own path, stable regardless of which wrapper (`browser-core.mjs`, test runner) spawned the process, and the same naming the sibling leaf's pin record uses. The daemon deletes the file on shutdown; `stopDaemons` deletes it after a successful `stop`.
- **D4 — Ownership gate.** New helper `daemonOwnership(targetId)` returns `'owned' | 'foreign' | 'unowned'` by comparing the record's `adapter_path` to this module's path; missing, unreadable, or malformed record is `unowned`. `getOrStartTabDaemon` (`cdp-core.mjs:2209`): on socket connect, gate — `owned` returns the connection; `foreign`/`unowned` destroys it and throws `BrowserCoreError` `code: 'daemon_foreign'`, `retryable: false`, `context: {targetId, owner}` (`owner` is the recorded path or `null`). The daemon is never sent a command and never killed. On connect failure the socket and owner file are both unlinked before respawn, so a stale record cannot block a fresh daemon. `stopDaemons` (`cdp-core.mjs:2286`) applies the same gate before sending `stop`: foreign/unowned records an error for that target and leaves the daemon running; a dead socket unlinks socket + owner file. Export `getOrStartTabDaemon`, `stopDaemons`, `daemonOwnership` for tests.
- **D5 — `getWsUrl` returns the live URL** (`cdp-core.mjs:326-353`). After `probeCdpVersion` succeeds, read `webSocketDebuggerUrl` from the response body, require a non-empty string that `new URL` parses with a `ws:`/`wss:` protocol, and return it verbatim. Missing or malformed pushes `{path, port, reason: 'missing_ws_url'}` to `dead` and continues. Port-file line 2 is never returned — this removes the stale-UUID return at :348.
- **D6 — Tests** (node:test, existing `loadCore` cache-bust + `startStub` patterns):
  - New `tests/unit/daemon-ownership.test.mjs`: fake `net` server listening at `sockPath(targetId)` under a temp `BROWSER_CORE_RUNTIME_DIR`. Legacy unowned (socket live, no record) → `daemon_foreign`, server still accepting after. Foreign record (`adapter_path` = some other checkout path) → `daemon_foreign` with `context.owner`, server still alive. Owned record (`adapter_path` = module path) → connect succeeds. `stopDaemons` with foreign/unowned records → error reported, fake server never receives `stop`, still alive.
  - `tests/unit/discovery.test.mjs`: stale-UUID case — port file line 2 `/devtools/browser/STALE-UUID`, stub `/json/version` answers `webSocketDebuggerUrl: ws://…/devtools/browser/LIVE-UUID` → returned URL contains `LIVE-UUID`, never `STALE-UUID`. Missing `webSocketDebuggerUrl` in the stub response → `ChromeNotFoundError` with `missing_ws_url` in `dead_candidates`.
- **D7 — Docs inside browser-core.** `SKILL.md`: line 8 drops "parallel installed copies" for the checkout story; layout block drops the three deleted scripts; CLI usage paths become the checkout invocation; Install/Uninstall sections (:120-143) deleted; Dev-home section rewritten to "runs from the checkout, no install step". `README.md`: intro drops the shipped-form claim; the shipped table drops the three script rows and the installer paragraph; dev workflow drops install/verify commands. `cdp-core.mjs:6` header comment "at install-site" → neutral wording.
- **D8 — Fixtures.** `classifier-cases.json`: remove the `browser-core:install|uninstall|install-verify` entries; keep `browser-core:test`, `test-render`, and the global-path `browser-core-adapter` entries (the allowance regex is path-agnostic and stays — narrowing it is policy-segments scope). `hook-cases.json` `allowedBash`: same three removals. `scanner-negative/` and `bypass-case.md` keep their global-path strings — they exist to exercise blocking, not to teach the install story.
- **D9 — Sibling conflict note for review.** `dedicated-profile` (planned, unmerged) rewrites `getWsUrl` into attach-or-launch and introduces `adapter_path` in `browser-pin.json`. D5 touches the same function; whichever merges second rebases over the other. Naming (`adapter_path`, module-path identity) is aligned to shrink the conflict. Also noted: `dev-cf-domain-purchase`'s `needs_browser_core_install` status enum stays — it is a contract identifier, not prose, and renaming is outside this leaf.
- **D10 — Open limitation.** A daemon started before this change has no owner record and is refused everywhere, including `stop`; it expires on its own 20-minute idle timer or by manual kill, and its stale socket is cleared on the next failed connect. There is no CLI path to adopt a legacy daemon — that is the refusal the criterion asks for.

## Implementation notes

- 2026-09-18 (review F1): the owner record must be written by the bound daemon only — inside the `server.listen` callback — never before `listen`. A pre-listen write lets a losing daemon in a concurrent cross-checkout spawn leave a record naming a process that never started, after which every checkout refuses the live daemon. Refines D3; the record content and timing guarantee (record exists before any client can meaningfully connect, since the first client poll is ≥300ms after spawn) are unchanged.
- 2026-09-18 (review A N1): the `stopDaemons` refusal message should include the recorded owner path when known, matching the connect refusal's `context.owner` — criterion 3's "owning path reported when known" applies at both surfaces.

## Read-first

- `.claude/browser-core/scripts/cdp-core.mjs` — :64-72 runtime dir/`PAGES_CACHE`, :94-98 `sockPath`, :292-324 `probeCdpVersion`, :326-353 `getWsUrl`, :364-397 `applyPortOverride` (wsUrl validation to mirror), :1894-1990 `runDaemon`, :2209-2232 `getOrStartTabDaemon`, :2286-2310 `stopDaemons`, :2556-2558 direct-invocation check
- `.claude/browser-core/scripts/browser-core.mjs` — :301-320 `runEngine` spawn form
- `.claude/browser-core/{SKILL.md,README.md,package.json}`, root `package.json:18-22`
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` (whole file; :25 is the criterion-2 line)
- `.claude/skills/dev-cf-workers-setup/subroutines/connectors/browser-automation.md`
- `.claude/skills/write-network-link-plan/{kit/quickref.md,kit/handoff-fieldmap.md,subroutines/validation/preflight.md}`
- `.claude/skills/_shared/subroutines/connectors/_principles.md`, `_shared/subroutines/README.md`
- `.claude/docs/{browser-packs.md,browser-default.md,architecture.md,getting-started.md}`, `.claude/README.md`
- `.claude/hooks/tests/fixtures/browser-policy/{classifier-cases.json,hook-cases.json}`, `.claude/hooks/tests/browser-core-install.test.ts`, `.claude/hooks/scripts/generate-checksums.ts`
- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js:51-68`
- `.claude/browser-core/tests/unit/{discovery.test.mjs,runtime-dir.test.mjs}` — test patterns to reuse
- `learnings/LESSONS.md` — leaf artifacts live in the authoritative checkout's `issues/` tree; checksums regenerate last

## Interfaces

- Invocation: `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" <op>`.
- Owner record: `RUNTIME_DIR/browser-core-<targetId>.owner.json`, `{adapter_path: string, pid: number, started_at: string}`, mode `0o600`.
- `daemonOwnership(targetId): 'owned' | 'foreign' | 'unowned'`; refusal throws `BrowserCoreError` `{code: 'daemon_foreign', retryable: false, context: {targetId, owner: string | null}}`.
- `getWsUrl()` returns the probed `webSocketDebuggerUrl` verbatim; new `dead_candidates` reason `missing_ws_url`.

## Ordered checklist

1. Delete `scripts/{install,uninstall,verify-install}.mjs`, edit both `package.json` files, delete `browser-core-install.test.ts` → criterion 1
2. `cdp-core.mjs` — owner record write/delete in `runDaemon`, `daemonOwnership`, gates in `getOrStartTabDaemon`/`stopDaemons`, exports → criterion 3
3. `cdp-core.mjs` — `getWsUrl` live-URL return → criterion 4
4. Connector + all skill/doc texts per D2, browser-core SKILL.md/README per D7 → criteria 1, 2
5. Fixture edits per D8, then regenerate `checksums.json` (last hook-tree write) → criterion 1
6. Unit tests per D6 → criteria 3, 4
7. `bun run browser-core:test` and `bun run hooks:parity` → criterion 5
8. Scratch consumer: from the checkout, `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" --self-check` through the connector invocation form → criterion 5

## Verification

- `bun run browser-core:test` green (unit lane includes the new ownership and stale-UUID tests).
- `bun run hooks:parity` green; `bun run hooks:selftest` green without the deleted install test.
- Negative tests mandatory: foreign-owner and legacy-unowned daemons refused and left running; stale port-file UUID never returned.
- One live connector-path operation from the checkout (`--self-check` needs no browser; `list_tabs` if Chrome is up).
- `git status` clean of `issues/` artifacts in the worktree; `plan.md`/`implementation/` live in the authoritative checkout only.
