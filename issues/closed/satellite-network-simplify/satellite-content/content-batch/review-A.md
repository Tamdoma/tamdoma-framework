# Review A — content-batch

Base: `a96cd9eaf48495ec5b1bf7285256752d650adfed`
Reviewed head: `85d9c8f17` ("content-batch: batch content lane with zero-API writer path")
Diff: 82 files, +8941/-1671. `debate: no` — no positions/rebuttals exist, as expected.

## Verdict: fix

## Fix findings

### F1 — legacy blueprint handoff never gains `mode: per-site` (D8, AC8)

`write-satellite-content/SKILL.md` moved `mode` from optional to `inputs.required`.
Design D8 and AC8 pair that with "The legacy blueprint handoff gains
`mode: per-site`." No file in the diff adds it:

- `.claude/workspaces/seo/blueprints/satellite-network.md` phase
  `per-site-content-weave` still declares no `inputs:` block, so the
  blueprint-phase-to-`handoff.inputs` copy mechanism
  (`.claude/workflow/orchestrator/input-manifest.md:16`) has nothing to copy.
- `buildContentWeaveHandoffInputs`
  (`.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`)
  still emits only `banned_token_path`, `universal_voice_bans_path`,
  `providers_path` — no `mode`.

Result: a real legacy `per-site-content-weave` dispatch (mode `blueprint`,
phase `per-site-content-weave`, no `inputs.mode`) is rejected by
`validate-handoff-schema.ts` with `Missing required input: mode` —
`manifestInputsToValidate` checks `manifest.required` unconditionally, and
`variantConditionMatches` reads `inputs.mode` (top-level `handoff.mode` is
`blueprint`, not `per-site`, so no variant fires either way). The admission
test only proves a hand-authored `mode: per-site` handoff passes; the
producer half of AC8 ("accepts legacy mode: per-site") is unimplemented.
This leaf owns making the old contract keep working ("One path for every
writer" — legacy route rewritten onto the zero-API loop); the phase needs
`inputs: {mode: per-site}` or the producer needs to emit `mode`.

### F2 — `dilutor_choice_stale` repair is undispatchable when the choice file is missing (AC6/AC15)

`verify-network.ts` `updateFindings` emits a `dilutor_choice_stale` links
repair entry when `choiceFor` returns null — i.e., the choice file does not
exist on disk. That entry's `path` is
`<site>/04-content/update-choices/<cycle>/<idea>.json`, which by construction
is absent.

The repair round then dead-ends: `batch-lane.ts repair` → `emitHandoffs` →
`validateBatchReads` (check-batch-reads.ts) requires every `repair`-mode
`batch.reads` key to name an existing file (`repair: [path, spec_path]` in
write-satellite-batch/SKILL.md), and throws
`check-batch-reads: unit ... mode repair key path path not found`. The exact
case the repair exists for — a choice unit that crashed or never wrote —
produces a repair entry that can never be dispatched. AC15's stale-choice
re-judgment path is broken for the missing-file variant, and the batch
fails as a whole so sibling repairs in the same batch are blocked too.

Needs either a `path` that exists (the repair brief), a `batch.reads` repair
rule that tolerates a missing `path` for choice units, or a different
unit shape — resolver's call, but the emitted entry must be runnable.

## Nit findings

- N1 `docs/reference-index.md` line 5 still says "82 skills"; live count is
  85 (`find .claude/skills -maxdepth 2 -name SKILL.md`). Stale at base
  (claimed 82 vs actual 84); the new skill widened the drift. Report-level
  doc accuracy only.
- N2 AC9's verification grep now returns two hits inside the skill's own
  negative test (`content-batch-negative.test.ts` names `ANTHROPIC_API_KEY`,
  `LLM_PROVIDER`, `LLM_CAPTURE` in a source-scan assertion), so the plan's
  "grep returns no match" check fails on itself. The guard is right; the
  criterion wording is what collides. Non-blocking.
- N3 `assemble-page.ts` calls `validateAnchorJudgments` in a try/catch that
  discards the error after the manual multiset loop already emitted
  findings — a dead call. Delete it or let it throw.
- N4 `assemble-page.ts` `swapContext` returns on the first applied
  `dilutor_refresh` idea only; a second applied swap idea on the same page
  is not re-verified by assembly (verify's later pass still catches it).
  One-line ceiling, worth a `ponytail:` comment if intentional.
- N5 `resolveSiteIdeas` in `prepare-briefs.ts`: the `satisfied` skip is
  unreachable — `pendingForSlug` excludes evidenced ideas, so the
  `[...covered].every(id => applied.has(id))` condition can never hold.
  Dead code; remove or comment.
- N6 `prepare-briefs.ts` overrides `poolPaths.name_pool_dir` with
  `PERSONA_NAME_POOL_DIR`, which resolves to the identical path
  `networkPoolPaths` already returns. Harmless redundancy; drop it or keep
  only if it guards a future divergence.

## Verification evidence (run by reviewer on `85d9c8f17`)

- `bun run hooks:typecheck` — clean.
- `bun run hooks:parity` — 17/17 pass.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `bun run skills:scan` — COMPLIANT (84 skills; `write-satellite-batch`
  compliant).
- `bun run sections:scan` — 0 violations.
- `bun test ./.claude/skills/write-satellite-content/test/` — 112 pass,
  0 fail, 14 files.
- `bun test ./.claude/skills/_shared/scripts/pool-smell.test.ts` — 7 pass.
- `bun run hooks:verify` — PASS end to end.
- `bun run test:satellite-network-blueprint`,
  `test:satellite-network-paths`, `test:satellite-vocabulary-enums`,
  `test:satellite-fixture-network`, `test:legacy-scoped-style` — all exit 0.
- `bun run lint` — red, but every error file is untouched by this diff
  (confirmed per-file against `git diff a96cd9eaf..HEAD`); matches the
  report's pre-existing-failure claim. AC16 reads no-new-failures: holds.
- `git grep -n -i -E "anthropic|llm_provider|LLM_CAPTURE|LLM_PROVIDER" --
  .claude/skills/write-satellite-content` — two matches, both inside
  `test/content-batch-negative.test.ts` (see N2). `scripts/llm` and
  `per-site-dispatch` fully gone, no importers anywhere in `.claude/`.

## What holds

- AC1/D1: worker skill shape, 14 kind units + `dilutor_choice`, three repair
  kinds, per-mode reads, `claude-opus-5-5`/`medium` pin (the `low`
  impossibility is correctly recorded as M2; framework mandates the slot
  pin).
- Hash convention verified end to end: `pageBodySha256` hashes the parsed
  body; `assemble-page.ts`'s `finalBody` equals both the worker's hashing
  command output and the written file's parsed body (tested footer +
  dilutor case, all three hashes equal).
- `SOURCE_CHANGED` guard, evidence-deduplicated `anchor_judgments` checks,
  NO-verdict `anchor_text_mismatch` refusal recording, swap-repair count
  checks, `gate-repairs` `content-verify` route row, audit-core
  manifest-filtered shingles with `WEAVE_MANIFEST_MISSING` halt, pool-smell
  keying (first five non-numeric tokens, copy fields only) all match design.
- AC13 live-run report is concrete (commands, tmp artifact paths, one-page
  repair, `repairs: []` rerun). Report's M1–M3 mismatches are legitimate
  recordings, not hidden drift.
- Ledger writes go only through `updateNetworkLedger`; prep/finalize writes
  are temp-file plus rename.
- Doc pages describing changed behavior (SKILL.md catalog + routes,
  quickref, per-site, the three repair subroutines, `dilutor-choice`,
  preflight/post-weave, the two finalize subroutines) are consistent with
  the shipped scripts. AREA.md files: none touched by the diff and none
  needed — `.claude/skills/AREA.md` does not enumerate skills.

---

# Re-check after check.fix round 1 (head `307f9b410`)

Repaired diff `85d9c8f17..307f9b410`: 18 files, +835/-51.

## Fix findings — resolved

- F1 resolved: `satellite-network.md` `per-site-content-weave` phase now
  declares `inputs: {mode: per-site}`, matching the `per-site-deploy`
  `deploy_mode: satellite` precedent, so the blueprint-inputs copy produces
  `handoff.inputs.mode` before manifest variants run.
  `test-satellite-network-blueprint.ts` was extended to assert the declared
  `inputs` blocks, so the manifest can't silently drop the key again.
- F2 resolved: repair entries now carry `unit_type` and `evidence_path`,
  and `check-batch-reads.ts` exempts `path` existence only for
  repair-mode `dilutor_choice` units (the stale-choice output file is absent
  by construction; key presence is still required). New
  `batch-lane-fixtures.test.ts` cases prove both directions: a missing
  choice file dispatches and injects `units/dilutor-choice` +
  `targeted/repair-links`, while a missing page `path` still fails
  preflight.

## Repair also fixed every nit

- N1: `docs/reference-index.md` now says 85 (matches live count).
- N2: the negative test builds the banned literals by concatenation; the
  AC9 grep now returns no match under the skill (verified).
- N3: the dead `validateAnchorJudgments` call is removed.
- N4: `swapContexts` returns all applied dilutor_refresh ideas and assembly
  re-checks each — stronger than the single-idea ceiling noted.
- N5: the unreachable `satisfied` skip in `resolveSiteIdeas` is removed.
- N6: the redundant `name_pool_dir` override is removed; a new test pins
  `networkPoolPaths` `name_pool_dir` to the shared persona dir.

## Repair-introduced changes reviewed

- `finalize-network.ts`: manifest `links[]` now omits a client link whose
  draft refusal named its URL (mirrors assembly's skip), and
  `refusals-explained.md` writes `renderRefusals(refusals)` — byte-identical
  to the deleted `per-site-dispatch.ts` writer. Covered by R1.1 tests.
- `verify-network.ts`: a `NO` judgment no longer re-flags when the evidence
  records a matching `anchor_text_mismatch` refusal — consistent with
  assembly treating a recorded NO as terminal; bare NO still flags.
  Covered by R1.2 tests (both directions).
- `write-satellite-batch/SKILL.md`: documents the no-injection hashing
  variant for swap repairs; consistent with assemble-page's swap branch.

## No new defects

Repair scope stayed inside the leaf; ledger writes still only via
`updateNetworkLedger`; no new imports or dependencies.

## Re-check verification (run by reviewer on `307f9b410`)

- `bun run hooks:typecheck` — clean; `hooks:parity` — 17/17;
  `contracts:verify` — ok; `skills:scan` / `sections:scan` — clean;
  `hooks:verify` — PASS.
- `bun test ./.claude/skills/write-satellite-content/test/` — 124 pass,
  0 fail.
- `bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts` — 8 pass.
- `bun test ./.claude/skills/_shared/scripts/pool-smell.test.ts` — 7 pass.
- `bun run test:satellite-network-blueprint` — 0.
- AC9 grep — no matches under `.claude/skills/write-satellite-content`.

## Verdict: ready

---

# Merge record (2026-09-27)

Rebase: `origin/main` was `a96cd9eaf` at review time; `satellite-build`
merged meanwhile, so the rebase target was `17cfef2aa`, prior reviewed head
`307f9b410`, resolved head `d0e9191a4`.
`git range-diff a96cd9eaf..307f9b410 17cfef2aa..HEAD`: commit 1 (!) adjusted
for conflicts, commit 2 (=) unchanged, plus merge fixup `d0e9191a4`.

Conflicts kept both true sides:
- `audit-core.ts`: satellite-build's async `buildPayload(..., contract)`
  signature and schema 3.0.0/2.0.0 branches kept; content-batch's
  `weaveManifestSlugs` helper and manifest-filtered shingle selection
  applied on top.
- `run-fixtures.ts`: satellite-build's conditional `renderer` artifacts and
  `writeContrastTokens(siteRoot, siteId, options)` kept; content-batch's
  `weave-manifest.json` fixture write added before them.

Post-rebase red check fixed forward: `skill-effort-pins` table was already
bumped to 85 by satellite-build (`dev-render-satellite`); updated to 86 /
medium 70 for `write-satellite-batch`, and `docs/reference-index.md` to
86 skills. Committed as `d0e9191a4`.

Checks on `d0e9191a4` (AKROGON_BASE=17cfef2aa): `hooks:parity` 17/17,
`contracts:verify` ok, `hooks:selftest` 1878/1878, `hooks:typecheck` clean,
`hooks:verify` PASS, skill tests 124/124, `test:satellite-network-blueprint`
0, `test:audit-satellite-network` 0 (conflict-touched suite).

Push: `17cfef2aa..d0e9191a4 HEAD -> main` fast-forward; ancestry confirmed
with `git merge-base --is-ancestor`.

Merge-seat nit lesson: `learnings/history/2026-09-27-grep-absence-check-self-match.md`
written under the registered checkout; left uncommitted for the operator
(learnings commit convention).
