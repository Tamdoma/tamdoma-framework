# Implementation Plan

Issue root: `issues/open/polish-framework-quality/03-prose-config-bridges/16p-polish-browser-bridges/`
Status: approved and execution-ready (I-ready, operator approval 2026-07-04).

## Inherited Intent Snapshot

Requested change: Polish repo browser-core, integrations/, and the global browser-core skill in both mirrors (~16.8k lines).
Execution outcome sought: identical CDP/rendering/integration behavior in the repo with cleaner adapter code and docs, and both global mirrors reinstalled to the polished repo-shipped payload through the sanctioned install lane.
Why this implementation matters now: planning proved the mirrors are stale builds under an unchanged version string (14 vs 26 operations, Playwright-era docs over CDP code); the operator locked the reinstall verdict (2026-07-04) and the integrations lane was rebased on the revamped tree.
Constraints and exclusions: seed Operator-Locked Decisions bind; 26 `COMMAND_MAP` operation names frozen; config.yaml keys frozen; the integrations capability-block contract frozen; global changes land in both mirrors in the same install pass; no git-initialization under `~/.claude` or `~/.codex`.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: issue reaches I-ready after operator approval of this brief.

## Implementation Scope

- `.claude/browser-core/scripts/*.mjs` (six scripts; `cdp-core.mjs` and `render.mjs` carry the code candidates), `.claude/browser-core/SKILL.md`, `.claude/browser-core/tests/**` as instruments only.
- `integrations/_internal/**` (incl. relocated `ssh.ts` + `ssh.test.ts`), `integrations/verify.ts`, `integrations/_runner.ts`, per-integration `commands/` + `shared.ts`, the four `integrations/docs/` files, per-integration README/SETUP docs.
- `~/.claude/skills/browser-core/` and `~/.codex/skills/browser-core/` — written only by `bun run browser-core:install`, never hand-edited.
- Consult artifacts and lifecycle state stay in the primary checkout; code edits run in the issue worktree.

## Non-Goals

- No operation-surface renames, no config.yaml key changes, no CDP/Playwright behavior changes in repo code, no dependency upgrades.
- The operator-locked reinstall (2026-07-04) is the single sanctioned behavior change on the global side; it runs only through `install.mjs`, only after repo work is green.
- No hand edits to either global mirror before or after the install; no repo-doc copying onto the stale mirrors pre-install (truth-source rule: pre-install mirrors describe the installed 14-op build; post-install mirrors are the repo payload by construction).
- No mirror divergence; no git scaffolding under the global roots.
- Retired round-one integration findings are preserved current state, not tasks: hyperframes extra data lives under the allowed `settings` block, lens uses the live `/v1` auth shape with configured `exchange_path`/`token_field`, and the tests already reject the deleted `kind` taxonomy.
- Code findings are behavior-gated candidates; the deferred-findings ledger entries themselves are mandatory deliverables.

## Deliverables

- Polished repo bridge code and docs with a parity note per changed file.
- Baseline record for all seven lanes with environment classification (ran / skipped / pre-existing failure).
- Staleness report as the before-state evidence artifact (mirror-to-mirror diff, 14-vs-26 op diff, version collision, Playwright label).
- Post-install mirror-parity + payload-match diff report.
- Deferred-findings ledger (silent-catch cluster with the daemon-probe detail loss flagged, `browser-core.zip` disposition, any candidates that failed the behavior-preserving bar).
- Index-row updates where file purposes changed.

## Judge Synthesis

Both consultants converged on the same spine — baseline → repo polish → single sanctioned install → parity proof — so synthesis merged granularity rather than adjudicating direction. Adopted from Claude: the two instruments planning had not named (`.claude/browser-core` `npm run typecheck` as the only gate for the JSDoc cleanup; `bun .claude/hooks/tests/test-browser-core-install.ts` inside `hooks:selftest` as the repo gate the reinstall can flip), the C-fix re-run rule for the install, and the six-step gated ordering. Adopted from Codex: `bun test integrations/tests` as an explicit baseline lane, the preserved-current-state framing of retired integration findings, and two factual corrections verified live at synthesis — `sleep` is module-local in both `cdp-core.mjs:290` and `render.mjs:64` and not exported, so the dedup expands the exported helper surface (behavior-gated candidate, not a settled one-liner); and `install.mjs:83-98` performs best-effort rollback of completed targets on a later-target failure, so the risk wording is "externally visible, outside version control, best-effort installer rollback — not transactional," not "no rollback." Fallback precedence made explicit: the default degraded path is docs-only + reinstall; deferring the reinstall itself exists only behind the blocker escape (`Status: Blocked`).

## Risks

- **Un-versioned mirror writes.** `install.mjs` overwrites both global skill homes outside version control. It attempts cross-target rollback for already-completed targets if a later target fails (`install.mjs:83-98`), but this is best-effort, not transactional, and a fully completed install cannot be reverted to the old payload. Mitigation: install runs once, last, from verified code; the Step 0 staleness artifact is the recorded before-state.
- **Worktree-vs-merge drift.** If the install runs from the issue worktree and check/fix later amends `SKILL.md` or `scripts/*.mjs`, the mirrors silently lag the merged payload. The Step 4 re-run rule closes this; final payload-match executes against the state that merges.
- **Environment-dependent lanes.** `test:integration` skips without live Chrome; `browser-core:install-verify` judges the current global state, so at baseline it reports on the *stale* mirrors — a pre-existing fact to record, not fix early. Baseline classification must precede any edit.
- **Hidden repo gate on the installed skill.** `hooks:selftest` ends with `test-browser-core-install.ts`; the reinstall can flip its result. It runs at baseline and immediately post-install; a post-install failure is a blocker-escape trigger, not a deferred finding.
- **Typecheck lane off the gate path.** The JSDoc `any` cleanup is verified only by the dev home's own `npm run typecheck`; it is named in Steps 0/1 and the regression checklist so it cannot be skipped.
- **Split-brain mirrors.** Copying repo docs onto stale global scripts pre-install would describe 26 CDP operations over a 14-op Playwright-era payload — explicitly forbidden by the truth-source rule.

## Ordered Execution Structure

Each step's gate must pass before the next starts.

**Step 0 — worktree + baseline.**
- Enter the issue worktree for code edits.
- Record all seven baseline lanes: `bun run browser-core:test`, `bun run browser-core:test-render`, `bun run browser-core:install-verify`, `bun run integrations:verify`, `cd .claude/browser-core && npm run typecheck`, `bun test integrations/tests`, `bun .claude/hooks/tests/test-browser-core-install.ts`.
- Classify every result: ran green / environment-skipped (name which integration tests `t.skip` without Chrome) / pre-existing failure.
- Capture the staleness artifact: recursive diff of the two mirrors (expect byte-identical to each other), mirror-vs-repo op-set diff (14 vs 26), version-string collision (`0.4.0-phase-d` on both), Playwright label in the global SKILL.md.

**Step 1 — browser-core code polish (Part I).** Smallest-risk-first inside `.claude/browser-core/scripts/`:
- JSDoc-type the 15 `@type {any}` sites in `cdp-core.mjs`; gate: `npm run typecheck` green.
- `sleep` dedup candidate: requires exporting `sleep` from `cdp-core.mjs:290`, adding it to render's existing import from `./cdp-core.mjs`, and deleting the local at `render.mjs:64`. Small but it widens the exported surface — apply only if both test lanes stay green; otherwise ledger it.
- `waitForDevToolsActivePort` readability restructure (`cdp-core.mjs:306`) with timing behavior frozen.
- Silent-catch sites are ledgered, never edited.
- Inner loop after every edit batch: `npm test` — `adapter.test.mjs` asserts the exact 26-key `COMMAND_MAP` set, so op-surface drift fails fast.

**Step 2 — browser-core docs (Part II, repo only).**
- Complete the repo `SKILL.md` op table (16 → 26, exact `COMMAND_MAP` names).
- Remove the dead `BROWSER_CORE_PROFILE_DIR` reference with zero-reference grep evidence in the parity note.
- Zero mirror edits in this step (truth-source rule).

**Step 3 — integrations polish (light-touch, revamped tree).**
- Part I over `_internal/` (incl. `ssh.ts`/`ssh.test.ts`), `verify.ts`, `_runner.ts`, per-integration `commands/` + `shared.ts`.
- Part II over the four `docs/` files plus per-integration README/SETUP docs, verifying each describes the revamped layout.
- Frozen and untouched: `ROOT_FIELDS` and the capability-block contract, config.yaml keys, the `bun run integration <slug> <command>` dispatch surface, write-confirmation behavior, `settings` passthrough, declared-command exact-match validation, auth exchange behavior.
- Gate: `bun run integrations:verify` and `bun test integrations/tests` match baseline.

**Step 4 — reinstall (operator-locked, once, last code step).**
- Only after Steps 1–3 are green: run `bun run browser-core:install` once (writes both mirrors in one invocation).
- Verify in order: `bun run browser-core:install-verify` green; recursive no-index diff across the two mirrors empty; installed payload matches repo `SKILL.md` + `scripts/`; `bun .claude/hooks/tests/test-browser-core-install.ts` green.
- Blocker escape armed: on evidence propagation breaks an operator-owned workflow, stop, record `Status: Blocked` / `Blocked by:` / `Unblocks when:` in this brief; do not hand-edit mirrors as a workaround.
- Re-run rule: any later C-fix change to `SKILL.md` or `scripts/*.mjs` re-triggers the install plus all four verifications, so the mirrors match the final merged payload.

**Step 5 — closeout verification.**
- All seven lanes match-or-beat baseline.
- Frozen-token grep-diff empty: 26 op names, config.yaml keys, env vars `BROWSER_CORE_QUIET`/`CDP_PORT_FILE`/`CDP_HOST`/`BROWSER_CORE_RUNTIME_DIR`/`CHROME_PATH`/`SEO_SPIDER_SSH_*`, NDJSON `render.start`/`render.ok`.
- Parity note per changed file; deferred-findings ledger complete (incl. `browser-core.zip` disposition — compare zip contents against the installed folder and the install payload; retain or remove only with evidence); mirror-parity + payload-match report shipped.

Fallback precedence: if the Step 0 baseline shows an unstable test lane, degrade Steps 1–2 to docs-only (op table, dead env var) plus the reinstall. The reinstall itself is deferred only via the blocker escape, never silently.

## Review Addendum

None yet.

## Regression Checklist

- [x] `bun run browser-core:test` matches-or-beats baseline after every step.
- [x] `bun run browser-core:test-render` matches baseline (same ran/skipped classification).
- [x] `cd .claude/browser-core && npm run typecheck` green after every code edit in Step 1. (Judged against Doc/Code Tension: 315 → 305 — beat baseline; cdp-core 9 → 0, render 62 pre-existing; full-green unattainable per recorded tension.)
- [x] `adapter.test.mjs` 26-key assertion green after every edit batch.
- [x] `bun run integrations:verify` and `bun test integrations/tests` match baseline after Step 3.
- [x] `bun .claude/hooks/tests/test-browser-core-install.ts` green at baseline and immediately post-install. (Verified via evidence.md: 5 passed / 0 failed both runs.)
- [x] `bun run browser-core:install-verify` green post-install. (Verified via evidence.md post-install parity report.)
- [x] Recursive diff `~/.claude/skills/browser-core/` vs `~/.codex/skills/browser-core/` empty post-install; installed payload matches repo `SKILL.md` + `scripts/`. (Verified via evidence.md post-install parity report.)
- [x] Frozen-token grep-diff empty (op names, config keys, env vars, NDJSON events).
- [x] Series parity gates for this leaf's scope honored (parity note per changed file; index rows updated where purposes changed).

## Rollout Notes

- The reinstall is externally visible immediately: both global skill homes gain 12 operations and CDP semantics. This is the operator-locked intent, not an accident; the staleness artifact is the recorded before-state.
- `install.mjs` rollback is best-effort across targets only; there is no path back to the stale payload after a successful install. Do not run it speculatively.
- If C-fix touches any payload file, re-run install + verifications before merge (Step 4 re-run rule); re-verification belongs in the C-ready checklist.

## Done Means

All bridge surfaces conform or carry ledgered justifications, every lane matches-or-beats its baseline, and both global mirrors are byte-identical to each other and match the polished repo-shipped payload.

## Grounding Anchors

- `package.json`
- `.claude/browser-core/package.json`
- `.claude/browser-core/scripts/install.mjs`
- `.claude/browser-core/scripts/cdp-core.mjs`
- `.claude/browser-core/scripts/render.mjs`
- `.claude/browser-core/scripts/verify-install.mjs`
- `.claude/browser-core/tests/unit/adapter.test.mjs`
- `.claude/browser-core/SKILL.md`
- `.claude/hooks/tests/test-browser-core-install.ts`
- `integrations/_internal/config.ts`
- `integrations/_runner.ts`
- `integrations/docs/integration-contract.md`

## Doc/Code Tensions

- Claude's independent position and rebuttal claimed the `sleep` dedup was "one import line plus one deletion" because render already imports from cdp-core; live check at synthesis: `cdp-core.mjs:290` declares `sleep` as a non-exported module-local const, so the dedup also requires a new export. Resolved: behavior-gated candidate in Step 1, Codex's framing adopted.
- Claude's risk wording said the mirror writes have "no rollback"; live check: `install.mjs:83-98` rolls back completed targets when a later target fails. Resolved: best-effort installer rollback, not transactional — Codex's precise wording adopted in Risks.
- Step 0 baseline (2026-07-04): the plan's Step 1 gate "`npm run typecheck` green" is unattainable — the lane fails at baseline with 315 errors (168 leak in from untyped `node_modules/pngjs` via the test harness import; 72 live in `scripts/`). Resolved: the operative Step 1 gate is match-or-beat — no new errors, touched-file counts strictly reduced. Full breakdown in `implementation/evidence.md`.
- Step 0 baseline (2026-07-04): lanes 1–2 carry three pre-existing failures on the untouched checkout (NDJSON key-order assertion in `render.launch.test.mjs`; `render.parity`/`render.pipeline` fixtures for archived issue `06-unify-render-engine` missing repo-wide). Match-or-beat baseline is the operative gate; nothing was environment-skipped (live Chrome present).
- Inherited from planning (still live): `browser-core.zip` beside the Claude mirror only, role unknown — investigation item; the version string `0.4.0-phase-d` is identical across stale mirrors and repo, so version checks cannot detect drift — resolved by the reinstall itself.

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis: merged both independent positions and both rebuttal addendums; two factual corrections verified live (`sleep` not exported, installer best-effort rollback); seven-lane baseline, truth-source rule, blocker escape, C-fix re-run rule, and fallback precedence consolidated into the six-step ordered plan (2026-07-04).
