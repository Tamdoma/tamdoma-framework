# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `03-prose-config-bridges`
Issue root: `issues/open/polish-framework-quality/03-prose-config-bridges/16p-polish-browser-bridges/`

## User Intent Snapshot

Polish repo browser-core, integrations/, and the global browser-core skill in both mirrors (~16.8k lines).

- Requested change: bring `.claude/browser-core/`, `integrations/`, and the global `~/.claude/skills/browser-core/` + `~/.codex/skills/browser-core/` mirrors up to quality-standards with all bridge behavior preserved.
- Outcome sought: identical CDP/rendering/integration behavior with cleaner adapter code and docs, and the global mirrors restored to the repo-shipped payload through the sanctioned install lane.
- Why this matters now: the operator explicitly added the global browser-core skill to the series scope; these bridge subsystems have their own npm test suites outside the bun gate chain and never had a quality pass; planning discovered the mirrors are stale builds under an unchanged version string.
- Constraints and exclusions: seed Operator-Locked Decisions bind; canonical operation surface names frozen; global edits mirrored to both copies.
- Decision trigger: operator scope expansion plus grill rounds (2026-07-01); operator mirror-lane verdict (2026-07-04).

## Observed Symptom

Bridge subsystems with their own npm test suites sit outside the bun gate chain and quality baseline, and the global mirrors have silently drifted from the repo source.

Concretely: `.claude/browser-core/` (30 code files, ~6.1k lines, `npm test` + integration render tests, install/verify .mjs scripts), `integrations/` (revamped since the consultant scans: 30 TS files + 17 docs/config files — `_internal/` now 8 files incl. relocated `ssh.ts` + `ssh.test.ts`, docs consolidated to 4 files, `integrations:verify`), and the global browser-core skill (~2k lines per mirror, byte-identical across mirrors but stale against the repo: 14 `COMMAND_MAP` operations vs the repo's 26, both stamped `0.4.0-phase-d`, global SKILL.md still describing a Playwright engine while the repo is CDP).

## Expected Behavior

Identical CDP/rendering/integration behavior in the repo with cleaner adapter code and docs; the global mirrors reinstalled to the repo-shipped payload.

Observable end state: `browser-core:test`, `browser-core:test-render`, `browser-core:install-verify`, and `integrations:verify` green (or matching recorded baseline); the canonical operation surface (all 26 `COMMAND_MAP` names) unchanged in the repo; both global mirrors byte-identical to each other AND matching the repo-shipped payload after the sanctioned reinstall.

## Scope Of The Leaf

.claude/browser-core/**, integrations/**, ~/.claude/skills/browser-core/**, ~/.codex/skills/browser-core/**.

Named surfaces: repo browser-core code + scripts + docs; integrations framework code, per-integration folders, and docs; the global skill's SKILL.md + scripts in both mirrors. `node_modules` and any recorded artifacts excluded.

## Non-Goals

- No operation-surface renames; no config.yaml key changes; the integrations capability-block contract is frozen — universal `integration`/`status` fields, optional presence-branched `profiles`/`auth`/`commands`/`cli`/`settings` blocks, unknown root fields rejected via `ROOT_FIELDS` (there is no `kind` discriminator; see Doc/Code Tensions).
- No CDP/Playwright behavior changes in repo code; no dependency upgrades (dependency set frozen unless a new dep deletes substantial code with plan approval). The operator-approved global-mirror reinstall (2026-07-04) is the single sanctioned exception on the global side: it intentionally replaces the stale installed payload (14 ops, Playwright-era docs) with the repo-shipped payload (26 ops, CDP).
- No mirror divergence: every global change lands in both copies in the same pass; the reinstall itself targets both mirrors in one install run.
- No git-initialization or version-control scaffolding under `~/.claude` or `~/.codex`.
- Concrete code findings below are implementation candidates gated by the behavior-preserving bar, not mandatory micro-edits; the deferred-findings ledger entries themselves are mandatory deliverables.

## Deliverables

- Polished bridge code and docs with parity notes per changed file; mirror-parity + payload-match diff report; the staleness report (line counts, 14-vs-26 op diff, version collision, Playwright label) recorded as a pre-existing finding; deferred-findings ledger (incl. silent-catch cluster and `browser-core.zip` disposition); index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index Integration Docs section, framework-overview integrations model, package.json browser-core/integrations scripts, global skill listing, both planning consultant files with two full rebuttal rounds (incl. an operator-requested rebuttal-of-rebuttal), operator mirror-lane verdict (2026-07-04).

## Findings

- **Mirror staleness (governing finding).** The global installs are stale builds of the repo scripts, not synchronized text: global `cdp-core.mjs` 1,072 lines vs repo 2,172; global `render.mjs` 463 vs 1,137; global `COMMAND_MAP` 14 operations vs repo 26 (missing `set_geolocation` … `render_pdf`); both stamped `0.4.0-phase-d`, so version checks cannot detect the drift; global SKILL.md still says "(Playwright, internal)" (`~/.claude/skills/browser-core/SKILL.md:58`) while the repo switched to CDP.
- **Sanctioned propagation lane.** Repo dev home → `install.mjs` → both global mirrors; shipped payload is `SKILL.md` + `scripts/` only, dev files (README, package metadata, jsconfig, tests) stay unshipped (`.claude/browser-core/README.md`, `.claude/browser-core/scripts/install.mjs:32`).
- The two global mirrors are currently byte-identical to each other — mirror parity holds; it is the repo-match half of the contract that is broken.
- The op set is frozen at the adapter map, and the instrument already exists: `adapter.test.mjs:17–43` asserts the exact 26-key `COMMAND_MAP` set — the freeze check is "keep that test green." The newer commands (`set_viewport`, `set_user_agent`, `emulate_device`, `press_key`, `scroll`, `select_option`, `wait_for_selector`, `upload_file`, `back`, `reload`) are covered.
- The npm test suites are this leaf's parity instruments; they run via `cd .claude/browser-core && npm test` — environment-dependent (integration tests `t.skip` without a live Chrome), so baseline first and record which tests actually ran; pre-existing failures are baseline facts, not leaf regressions.
- `browser-core.zip` (26,270 bytes) sits beside the Claude global folder only (absent on the Codex side) and is not part of the install verifier's required payload — investigation item, not cleanup task; no deletion without evidence.
- Implementation candidates (behavior-preserving bar applies): 15 JSDoc `@type {any}` annotations in `cdp-core.mjs` (typecheck-verified fix); `sleep` duplicated between `cdp-core.mjs:290` and `render.mjs:64` (one-line dedup); `waitForDevToolsActivePort` readability restructure (`cdp-core.mjs:306`, timing frozen); silent-catch cluster in cdp-core/render — semantics preserved, ledgered with the daemon-probe error-detail loss flagged; dead documented env var `BROWSER_CORE_PROFILE_DIR` in SKILL.md (zero code references); repo SKILL.md op table lists 16 of 26 ops — highest-value doc completion.
- **Integrations revamp (operator-flagged, re-verified live 2026-07-04).** `integrations/` was revamped after the consultant scans, and it already resolved several round-one findings: `app-api-contract.md` carries no lens-specific endpoints; `lens/config.yaml` no longer ships a placeholder URL; `hyperframes/config.yaml` documents its `settings` fields as zero-consumer inline; `ssh.ts` moved from seo-spider into `_internal/` with a dedicated `ssh.test.ts`; docs consolidated to `README.md`/`integration-contract.md`/`app-api-contract.md`/`add-integration.md`; `_internal` code carries no `any` types. The capability-block contract is unchanged (`ROOT_FIELDS` at `integrations/_internal/config.ts:13`). Implementation must baseline against this revamped state — those retired candidates are not work items, and the integrations lane is expected to be lighter-touch than round-one positions suggested.

## Recommended Direction

Part I for adapter code (npm test suites are the parity instrument); Part II for integration docs; repo polished first, then the sanctioned reinstall propagates the polished payload into both global mirrors.

Order matters: baseline all four verification lanes plus the npm-level lanes; polish repo browser-core per Part I and integrations per Part I/II; only then run `install.mjs` once into both mirrors and prove byte-identical + payload-match. The phase-sensitive truth-source rule governs docs throughout: before propagation, global docs must describe the installed 14-op build (so no repo-doc copying onto stale code); after propagation, global docs are the repo-shipped payload by construction.

## Judge Synthesis

Both consultants converged through two rebuttal rounds. Adopted from Claude: the staleness report and version-collision finding, the reinstall-vs-drift fork escalation, the truth-source rule, the concrete code-finding inventory, and the mandatory deferred-findings ledger. Adopted from Codex: the repo-dev-home source-of-truth rule, the install payload boundary, the complete adapter-map freeze with its existing test instrument, the demotion of code findings to behavior-gated candidates, the blocker escape, and the strengthened payload-match acceptance. Corrected from round one: the nonexistent `kind` taxonomy (both files' stale wording superseded by the capability-block contract). The single surviving fork — reinstall as default step vs operator gate — was put to the operator at synthesis and resolved: reinstall, operator-locked 2026-07-04.

## Decision

**Reinstall (operator-locked, 2026-07-04).** Workstream C runs the sanctioned propagation: polish the repo dev home first, run `install.mjs` into both global mirrors in one pass, then verify both mirrors are byte-identical to each other and match the repo-shipped payload (`verify-install.mjs` + recursive diff). Blocker escape: if implementation finds evidence that propagation would break an operator-owned workflow, stop, record `Status: Blocked` / `Blocked by:` / `Unblocks when:` in this brief, and do not silently switch to installed-truth documentation. The staleness report from Workstream A is the before-state evidence artifact.

## Detailed Checklist

Workstream A — baseline:
- [ ] Run `browser-core:test`, `browser-core:test-render`, `browser-core:install-verify`, `integrations:verify`, plus `npm run test:integration` and `node scripts/verify-install.mjs` in `.claude/browser-core/`; record results as the baseline, naming which environment-dependent tests actually ran vs skipped.
- [ ] Diff the two global mirrors (expect byte-identical to each other); record the staleness report vs the repo (line counts, 14-vs-26 op diff, version collision, Playwright label) as a pre-existing finding.
- [ ] Freeze the complete 26-key `COMMAND_MAP` set (instrument: `adapter.test.mjs` stays green after every edit batch — make it the inner loop).

Workstream B — repo bridge polish:
- [ ] Part I pass over browser-core code and .mjs scripts: JSDoc typing of the 15 `any`s with `npm run typecheck` green; `sleep` dedup; `waitForDevToolsActivePort` restructure with timing behavior frozen; silent-catch semantics preserved and ledgered; operation-surface names frozen; parity note per changed file.
- [ ] Repo SKILL.md op-table completion (16 → 26 ops); remove dead `BROWSER_CORE_PROFILE_DIR` doc reference with zero-reference evidence; preserve typed error serialization and NDJSON event behavior.
- [ ] Part I over the revamped integrations code — `_internal/` (incl. relocated `ssh.ts` + `ssh.test.ts`), `verify.ts`, `_runner.ts`, per-integration `commands/` and `shared.ts` (frozen strings and capability-block contract untouched; reshape the existing runner path, no parallel bridge layer); Part II over the consolidated docs set (`docs/` four files plus per-integration README/SETUP/docs), verifying every doc describes the revamped layout; config.yaml keys frozen; retired round-one candidates (app-api-contract restructure, lens placeholder, settings-tolerance doc) are not work items.

Workstream C — global mirror reinstall (operator-locked):
- [ ] After Workstream B is green, run `install.mjs` once, propagating the polished repo payload (`SKILL.md` + `scripts/`) into both mirrors; dev-only files stay unshipped.
- [ ] Verify: `verify-install.mjs` green; recursive no-index diff across `~/.claude/skills/browser-core/` and `~/.codex/skills/browser-core/` empty; installed payload matches repo-shipped payload.
- [ ] Truth-source rule observed: no repo-doc edits copied onto the stale globals before the install; after the install the mirrors carry the repo payload by construction.
- [ ] Blocker escape armed: on evidence of a broken operator-owned workflow, stop and record Blocked status in this brief instead of switching paths.

Workstream D — verification and preservation:
- [ ] All six baseline lanes match-or-beat baseline; frozen-token grep-diff empty (26 op names, config.yaml keys, env vars `BROWSER_CORE_QUIET`/`CDP_PORT_FILE`/`CDP_HOST`/`BROWSER_CORE_RUNTIME_DIR`/`CHROME_PATH`/`SEO_SPIDER_SSH_*`, NDJSON `render.start`/`render.ok`).
- [ ] Deferred-findings ledger complete: silent-catch cluster (daemon-probe error-detail loss most prominent), `browser-core.zip` disposition (compare contents vs folder and vs `install.mjs` packaging output; retain or remove only with evidence), any candidates that did not survive the behavior-preserving bar.
- [ ] Parity notes complete; mirror-parity + payload-match diff report shipped; index-row updates where purposes changed.

## Acceptance Criteria

browser-core:test, browser-core:test-render, integrations:verify green; mirror parity diff clean; parity note per changed file.

Checkable: the four bun lanes plus the two npm-level lanes match-or-beat baseline; recursive diff across the two global mirrors is empty AND the installed payload matches the repo-shipped payload post-install; `adapter.test.mjs`'s 26-key assertion green; frozen-token grep-diff empty; staleness report and deferred-findings ledger present.

## Constraints And Exclusions

Canonical operation surface names frozen; config.yaml keys frozen; global changes land in both mirrors in the same pass; capability-block contract frozen as described in Non-Goals.

Binding operator-locked decisions: 1, 2, 4, 5, 6 (bridge code is warm; measure visible wins), 7, 8, 9, 14 (mirror contract), 16, 20 (see seed); plus the mirror-lane reinstall verdict (2026-07-04, recorded in ## Decision).

## Done Means

All bridge surfaces conform or carry justifications, every verification lane matches-or-beats its baseline, and both global mirrors are byte-identical to each other and match the polished repo-shipped payload.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/docs/framework-overview.md`
- `package.json`
- `.claude/browser-core/scripts/install.mjs`
- `.claude/browser-core/scripts/browser-core.mjs`
- `integrations/_internal/config.ts`
- `integrations/verify.ts`
- `integrations/docs/integration-contract.md`
- `integrations/docs/app-api-contract.md`
- `integrations/hyperframes/config.yaml`
- `integrations/lens/config.yaml`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `browser-core.zip` exists beside the Claude global skill folder only, with unknown role and no place in the install verifier's payload; recorded for investigation during implementation.
- The original brief's Non-Goals said "no integration `kind` contract changes," but the live integrations surface has no kind discriminator: `integrations/docs/integration-contract.md` states consumers branch on capability-block presence, and `integrations/_internal/config.ts` validates universal fields plus optional blocks via `ROOT_FIELDS` (confirmed 2026-07-04). Resolved term: the frozen contract is the capability-block model; Non-Goals now carries the corrected wording.
- Both global mirrors and the repo claim version `0.4.0-phase-d` while shipping different code (14 vs 26 operations), and the global SKILL.md describes a Playwright engine the installed scripts no longer imply for the repo — the drift is invisible to version checks; resolved by the operator-locked reinstall.
- Both consultant files' integration findings partially describe a pre-revamp `integrations/` tree (22 docs, lens endpoints in `app-api-contract.md`, lens placeholder URL, ssh in seo-spider). Re-verified live 2026-07-04: the revamp resolved those items; the Findings section carries the current state, and the consultant files' stale wording does not bind implementation.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; operator scope expansion (global browser-core) plus grill rounds bound this brief (2026-07-01).
- Planning synthesis: merged both consultant positions and two rebuttal rounds (incl. operator-requested rebuttal-of-rebuttal); corrected the `kind` Non-Goal to the capability-block contract; operator resolved the mirror-lane fork as reinstall-from-repo; decision, checklist, and acceptance rewritten accordingly (2026-07-04).
- Operator confirmed the reinstall verdict and flagged the integrations revamp; live re-verification retired the resolved round-one candidates (app-api-contract, lens placeholder, hyperframes settings, ssh relocation) and the integrations lane was rebased on the revamped tree (2026-07-04).
