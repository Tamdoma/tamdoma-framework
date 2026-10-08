# Worker brief 6 — check.fix F1: Sonnet-child proof surfaces

## Task

Review F1 (review-B.md): criterion 3 requires a child model that writes effort `claude-sonnet-5-5`/`high` in BOTH contexts. The current proof produced opus/medium children because `arch-create-analytics-config` pins opus/medium and `dev-assemble-batch` (opus/medium) forced slot `meta-batch-slot-1`. Repair the proof surfaces so both child contexts are sonnet/high, retaining slot/worker pin enforcement.

## Boundaries

Worktree: detached worktree branched from lane HEAD (branch lookup-tools-webfetch @ 5159ac9a9). Edit ONLY these files:

1. `.claude/skills/arch-create-analytics-config/SKILL.md`
2. `.claude/skills/test-meta-tag-batch/SKILL.md`
3. `.claude/workflow/scripts/run-lookup-tools-proof.ts`

No other edits. No plan/design/review edits. Do not run the live proof (A owns it). Do not commit to the lane branch — commit on the detached HEAD.

## Read first

- Leaf `review-B.md` F1 and `check.repair` entry (`/home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-setup/lookup-tools-webfetch/review-B.md`)
- `.claude/hooks/pretool/pretool-skill.ts` buildGuardContext/evaluateDispatch (pin enforcement: slotPin checked only when dispatcher is `meta-batch-slot-N` and handoff.skill names a worker)
- `.claude/skills/_shared/constants/batch-slot-pool.json` (sonnet group = slots 6-10, claude-sonnet-5-5/high)
- `.claude/hooks/validation/validate-log-route.ts` (log requires `## Summary` ending with one `Coverage:` line)
- `.claude/skills/test-meta-tag-batch/SKILL.md` and `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md`
- `.claude/skills/dev-assemble-batch/SKILL.md` `## Work` and log-format sections (mirror its lookup-rounds and Summary/Coverage shape, minus Bash/Context7 — test-meta-tag-batch has no Bash)
- `.claude/workflow/scripts/run-lookup-tools-proof.ts` (current driver) and `.claude/workflow/scripts/lib/session-trace.ts` (`checkChildTier`, `TranscriptEntry`)
- `.claude/workflow/scripts/check-batch-lane-trace.ts` `parseJsonl` helper (copy that pattern; it is not exported)

## Changes

### 1. arch-create-analytics-config/SKILL.md

- `model: claude-opus-5-5` → `model: claude-sonnet-5-5`; `effort: medium` → `effort: high`. This is B's "provide an arch context with the required child pin" — the arch half's child IS the dispatched skill, so its frontmatter pin must be sonnet/high.
- First grep the repo for any doc/test asserting this skill's pin (e.g. `grep -rn "arch-create-analytics-config" .claude/ | grep -i "opus\|pin\|model"`). If a doc or test pins opus/medium for it, report that in Known limitations — do not edit those files.
- Run `bun run contracts:verify` after to catch pin-consistency rules.

### 2. test-meta-tag-batch/SKILL.md

- `allowed-tools: [Read, Write]` → `allowed-tools: [Read, Write, WebSearch, WebFetch]` (it is the sonnet-pinned proof worker; needs the lookup tools).
- `## Work`: replace the "exactly two turns" contract with the dev-assemble-batch shape, adapted: "one read stage, zero or more lookup rounds, one write stage. Lookup rounds: when a boundary question arises from the read stage that injected context cannot answer, run one lookup round per open question (WebSearch or WebFetch) between read and write stages." Keep the existing restrictions (never read/write manifest etc.; "Never use Bash" stays — it has no Bash).
- Log format: add the `## Summary` + `Coverage: complete | residue:` block after the counter block (validate-log-route requires it; dev-assemble-batch needed the same fix). Update `Turns:` description to "2 plus the number of lookup rounds".
- Reply block: add `Coverage:` final line and allow `DONE | PARTIAL | FAILED`, matching dev-assemble-batch.

### 3. run-lookup-tools-proof.ts

- `WORKER` → `'test-meta-tag-batch'`; `SLOT` → `'meta-batch-slot-6'`. Fix the stale header comment to match (it already claims slot-6; the code drifted). Delete the opus-group justification comment and the batch-half note about opus/medium.
- `stageBatchInputs`: reshape the staged unit to the meta-tag worker: `unit_type: meta-tags` (its declared `batch.units` key), spec file `unit-specs/ga4-meta.yaml`, unit `path`/`title` for a meta-tag artifact (e.g. path `ga4-meta.md`). Keep the embedded lookup task text (the WebSearch+WebFetch boundary question) — that mechanism stays. Keep `subject_identity` in the manifest.
- Log dir arg to `batch-lane create`: `/.spec/workspaces/website/logs/testing/test-meta-tag-batch`.
- Add child-tier evidence per half: parse the child transcript JSONL (same parseJsonl pattern as check-batch-lane-trace.ts:69), call `checkChildTier(dispatch, {path, entries}, {model: 'claude-sonnet-5-5', effort: 'high'})`, store the TierCheck on HalfResult (`tier`), and require `tier.pass` in `half.pass`. Report line per half: `- child_tier: pass | failure=<failure>` plus the observed model/effort counts (count distinct `message.model`/`effort` on assistant entries).
- Keep everything else: PIN constant, consumer, seeds, Turns-line check (test-meta-tag-batch logs `Turns:` too — keep `expectedTurns` logic), evidence copying, report shape.
- The objective text still says the SKILL.md log shape lacks Summary/Coverage — update it: tell the worker to follow its log contract which now includes them; drop the "does not name them" caveat.

## Tests

- `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity`
- `bun run contracts:verify`
- `bun run hooks:typecheck` (driver is TS)
- `bun test ./.claude/hooks/tests/contracts-verify.test.ts ./.claude/hooks/tests/scan-skill-shape.test.ts` if those suites exist and cover frontmatter pins; at minimum run any test file that asserts on these two skills' frontmatter.
- Sanity: `grep -n "model:\|effort:\|allowed-tools" .claude/skills/test-meta-tag-batch/SKILL.md .claude/skills/arch-create-analytics-config/SKILL.md`

## Do not

- Do not change `dev-assemble-batch` pins or meta-batch-slot pins.
- Do not weaken pin enforcement or skip the guard.
- Do not run the proof driver against the live consumer (A runs it after landing).
- Do not edit checksums.json (no .claude/hooks file changes; if a hook-area file changes unexpectedly, stop and report).
- No commits beyond the repair commit(s).

## Report

Return: changed files+reasons, exact test commands with pass/fail counts, any doc/test asserting the arch pin found (path+line), known limitations, unverified criteria.
