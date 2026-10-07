# Sub-brief 2: selection writer + field guard + fork refusal

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/selection-active-set-u2

## 1. Goal

Implement the selection record writer (script only), the Write/Edit guard on selection fields, the forked-caller refusal, and the schema/template field declarations. Plan decisions D2, D3, D4. Import/admit internals (dependency closure, staging) are a sibling unit (U4); this unit ships the CLI skeleton, the plain `select` path for batch variants, state writes, and all hooks wiring.

## 2. Acceptance criteria

1. `select-mockup.ts select <artifact-path> --words "<verbatim>"` on a fixture workspace writes `selected_artifact_path` (repo-relative), `selected_artifact_hash` (sha256 of the artifact bytes) and appends one `selection_log` row `{words: <verbatim>, date: <ISO8601 now>, source: <planned|operator>}` to the workspace `state.md` frontmatter through `withProgression`, preserving all other frontmatter bytes. `source` defaults: `planned` when the artifact path names an entry in the declared plan (`_variant-assignments.yaml`), `operator` otherwise; accept `--source` override limited to `planned|operator`.
2. The script refuses: artifact path outside the resolved mockups directory (`--variants-dir`, defaulting to the walk's mockups dir derived from state/assignments — simplest truthful rule: require `--variants-dir` when it cannot be derived and refuse paths outside it), nonexistent artifact file, and missing `--words`. Exit 1 with a `SELECT_MOCKUP_*` code; exit 2 on usage.
3. `.claude/hooks/validation/validate-selection-fields.ts` refuses a Write or Edit to `orchestrator/state.md` (root or workspace) that changes `selected_artifact_path`, `selected_artifact_hash`, or `selection_log` compared to the on-disk file, for every caller including the orchestrator (caller identity is irrelevant). A write changing only other fields passes; a new file passes; the guard runs before the orchestrator-path allowance — verify by asserting a Write to `.spec/workspaces/<ws>/orchestrator/state.md` adding `selected_artifact_path: x` is blocked with `selection-fields` (not allowed via `isOrchestratorOwnedPath`).
4. `pretool-bash-astro-init.ts` blocks a `Bash` tool call whose command names `select-mockup.ts` when `stdinResult.data.agentId` is a non-empty string, with a block message naming the forked-caller rule; identical commands without `agent_id` pass through to later checks.
5. `.claude/schemas/state-workspace.schema.yaml` declares the three fields (string, string nullable-able, array with item fields `words`/`date`/`source`), and `.claude/workflow/templates/workspace-state-template.md` seeds `selected_artifact_path: null`, `selected_artifact_hash: null`, `selection_log: []`.
6. `bun test --isolate ./.claude/hooks/tests` stays green including a new `selection-fields.test.ts` covering: field-change Write blocked, untouched-field Write allowed, root vs workspace state.md both covered, and the pretool fork block exercised by spawning `pretool-bash-astro-init.ts` with a JSON stdin carrying `agent_id` and a `bun ... select-mockup.ts` command (assert non-zero/block JSON or exit code per the hook's real protocol — check how other tests invoke hooks, e.g. `phase-advance-replays.test.ts` uses `spawnSync`).

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-outcomes/selection-active-set/plan.md` (D2–D4, Implementation notes)
- `.claude/hooks/validation/validate-progression-tuple.ts` — the guard pattern to copy (frontmatter diff, `emit('BLOCK', ...)`, allowed-when-no-change)
- `.claude/hooks/index.ts` `preWriteValidation` (~lines 140-180) — insert the new check before `validateOrchestratorWork`; push its results entry only on block (lesson 2026-09-26)
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` — where `agentId` is parsed and where the new check belongs (after the spec-mutation classifier, before `isBlockedCommand`)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `withProgression` signature, `upsertProgressionField` behavior (~lines 478-530, 700-790)
- `.claude/workflow/scripts/enter-blueprint.ts` — CLI shape + `withLeaseLock` wrapping
- `.claude/hooks/infrastructure/paths.ts` — `specPath`, `resolveRepoPathField`, `normalizeRepoRelative`
- `.claude/hooks/tests/classify-spec-bash-mutation.test.ts` top + `phase-advance-replays.test.ts` top — how tests set up temp roots (`TAMDOMA_TEST_SPEC_ROOT`) and spawn hook CLIs
- `.claude/schemas/state-workspace.schema.yaml` — `extension_selection_log` item_fields shape
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`

## 4. Change list and needed interfaces

- New `.claude/hooks/validation/validate-selection-fields.ts`: export `validateSelectionFields(filePath: string, content: string): { allowed: boolean; reason?: string }`; diff the three frontmatter keys with the same `canonical`/`frontmatterValue` helpers as validate-progression-tuple (extract shared helpers only if both files already share them — prefer a small private copy to a new shared module).
- `.claude/hooks/index.ts`: call `validateSelectionFields` inside `preWriteValidation` before the `validateOrchestratorWork` call; on block push `{ hook: 'selection-fields', allowed: false, message }` and return.
- `.claude/hooks/pretool/pretool-bash-astro-init.ts`: after the `classifySpecBashMutation` block, add `if (stdinResult.data.agentId && /select-mockup\.ts/.test(command)) exitBlock('[tamdoma][BLOCK][selection-writer] select-mockup.ts refuses forked callers (agent_id present)')`.
- New `.claude/workflow/scripts/select-mockup.ts`: subcommands `select` and `import`. `import` may exit 1 `SELECT_MOCKUP_IMPORT_UNIMPLEMENTED` — U4 lands the real import; keep the arg parsing and `--source-root`/`--variants-dir` plumbing real. `select` resolves the artifact path (absolute or variantsDir-relative), verifies it exists under the mockups dir, hashes bytes, reads the current state via `withProgression` (`specPath('orchestrator','state.md')`), upserts the three fields (selection_log append preserves prior rows). Refuse to write when no workspace state.md exists (`SELECT_MOCKUP_NO_WORKSPACE`).
- `.claude/schemas/state-workspace.schema.yaml`: `selected_artifact_path` (string, nullable), `selected_artifact_hash` (string, nullable), `selection_log` (array, nullable, item_fields `words` string, `date` datetime ISO8601, `source` enum `planned|operator|imported`).
- `.claude/workflow/templates/workspace-state-template.md`: seed the three fields.
- `.claude/hooks/tests/selection-fields.test.ts`: new selftest file (see criterion 6).

Chunks that must land first: none (wave 1). Shared test resource: none. Owned paths: the files listed above only; do not touch `active-set.ts`, `pairing.ts`, `review-variants.mjs`, `check-review-summary.ts`, `verify-variant-plan.ts`, `hook-state-checkpoint.ts` managedFields (U7), `handoff-resolver.ts`, or `dev-lens-connector`.

## 5. Do-not, reasons and exceptions

- Do not implement the import dependency closure — U4 owns it; the `import` subcommand skeleton with the real arg parsing and an `UNIMPLEMENTED` exit is the boundary.
- Do not add the selection keys to `PROGRESSION_TUPLE_KEYS` in validate-progression-tuple.ts — the tuple guard's message names advance-phase/enter-blueprint; a separate validator keeps ownership messages truthful.
- Do not allow `select-mockup.ts` writes via the Write/Edit guard — the guard's contract is Write/Edit refusal for every caller; the script writes through Bash and is exempt by design (same boundary as the tuple guard).
- Do not widen the fork block to other scripts or to `Skill`-tool calls; the leaf contract names `agent_id` on the Bash lane.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

Advisory size: ~7 files, under 50 turns.

1. Read the guard, hook wiring, pretool, `withProgression`, schema and template files; run `bun test --isolate ./.claude/hooks/tests` on one file to confirm baseline tooling works.
2. Write `selection-fields.test.ts` first (criterion 3 + 4 cases); watch it fail.
3. Implement `validate-selection-fields.ts`, wire `index.ts`, wire `pretool-bash-astro-init.ts`; watch tests pass.
4. Implement `select-mockup.ts` `select` path with `withProgression` writes; exercise it once against a `.temp` fixture workspace (set `TAMDOMA_TEST_SPEC_ROOT` or `CLAUDE_PROJECT_DIR` as needed — see how `paths.ts` resolves test roots).
5. Update schema + template.
6. Run `test_changed` (section 7); fix fallout within owned paths only.
7. One commit; `Test-Change:` trailer for `selection-fields.test.ts` is not needed (new file), but any modified existing test file needs it.

## 7. Commands

```bash
export AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062
bun run hooks:parity && bun run contracts:verify
```

Plus targeted: `bun test ./.claude/hooks/tests/selection-fields.test.ts` and `bun test --isolate ./.claude/hooks/tests` when done.

## 8. Done-when, evidence and report

All acceptance criteria pass, `test_changed` green, one commit. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
