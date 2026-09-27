# Implementation report: content-batch

Base: `a96cd9eaf` ("plan-script merge", worktree HEAD; no sibling commits on
this branch). Committed head: `85d9c8f17`.
Mode: delegated units 1-10 and 13 via subagents; units 11-12 inline by B
after the spawn gate stuck on a retired child (see harness note).

## Changed files and reasons

New lane scripts (`write-satellite-content/scripts/`):

- `prepare-briefs.ts`: prep route. Smell gate, brief writing, cumulative
  `_content-manifest.yaml` in canonical batch-lane style, deterministic
  `_batch-assignments.yaml`, batch-lane create, update-idea resolution.
- `assemble-page.ts`: session body to final page. Link injection, front
  matter, evidence finalization, paragraph diagnostics, `SOURCE_CHANGED`
  guard, swap-repair mode, NO-verdict refusal recording.
- `finalize-network.ts`: batch-lane sync, per-site manifest/refusals from
  evidence, dilutor swap application, idea outcomes via `updateNetworkLedger`.
- `verify-network.ts`: re-checks finalized pages, writes repair briefs,
  shells to `gate-repairs.ts emit` with route `content-verify`.
- `update-units.ts`: shared choice-validity check and update-block builder.

New schemas (`write-satellite-content/data/`): `page-brief.schema.json`,
`page-evidence.schema.json`; `weave-manifest.schema.json` rewritten to the
page/manifest contract. `content-weaver-contract.ts` gained `pageBodySha256`,
`bodyLinks`, `validateAnchorJudgments`, and exported `runReviewPageChecks`;
`per-site-dispatch.ts` used the extraction until its deletion.

New skill `write-satellite-batch/SKILL.md` (batch worker, pins
`claude-opus-5-5`/`medium`, 14 kind units plus `dilutor_choice`,
`paragraphs`/`links`/`review` repairs, per-mode reads). Parent SKILL.md:
required `mode`, route variants, prep/finalize/verify routes, 31-row catalog.
New subroutines: `phases/prep.md`, `phases/finalize.md`, `phases/verify.md`,
`targeted/repair-*.md` (3), `units/dilutor-choice.md`. Rewritten:
`anchor-text-probe.md`, `banned-word-paragraph-scan.md`, `per-site.md`,
`link-plan-injection.md`; `llm_provider` dropped from all six inputs blocks;
`kit/quickref.md` refreshed.

Deleted: `scripts/llm/` (5 files), `test/fixtures/llm/replay-cache.json`,
`scripts/per-site-dispatch.ts`.

Point fixes: `_shared/scripts/pool-smell.ts` (new) plus acceptance wiring
(path-C exact-set assertion, see mismatches); `audit-core.ts` shingles only
manifest-listed pages with `WEAVE_MANIFEST_MISSING` halt; audit fixtures
updated. `gate-repairs.ts` gained the additive `content-verify` route row.
`check-batch-reads.ts` resolves the repo root via `git rev-parse` like
batch-lane (root-cause fix: the script-relative root disagreed with
batch-lane inside one run; required for prep's tmp-repo handoffs).

Tests: 9 new `bun:test` files under `write-satellite-content/test/`
(contract, schemas, update-units, prep, assembly, finalize, verify,
admission, negative, phase-close), `pool-smell.test.ts`, recorded bodies
under `test/fixtures/bodies/`; the two replay-importing tests migrated to
recorded bodies and assembly runs. Snapshot updates owned by this leaf:
`skill-effort-pins.test.ts` (85 skills, 69 medium),
`validate-handoff-schema.test.ts` (artifact-root bindings for the new
variants and phase subroutines), `context-loading-coverage.md` (new-skill
row), `verify-satellite-vocabulary-enums.ts` (two mapping rows for the
evidence refusal enums). Fixture fallout: legacy-scoped-style audit site
now writes `weave-manifest.json` (the manifest-filtered audit requires
it).

## Commands run with results

Per-unit changed tests (each worker): `bun run hooks:parity` 17/17 and
`bun run contracts:verify` (`contracts: ok`, pre-existing backlink warnings
only), plus the unit's own red/green runs. Full per-unit logs were
ephemeral; the end-state runs below supersede them.

End-state verification by B:

- `bun test ./.claude/skills/write-satellite-content/test/`: 112 pass,
  0 fail, 14 files.
- `bun ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`:
  all `ok` (script-style runner).
- `bun test ./.claude/skills/_shared/scripts/pool-smell.test.ts`: 7 pass.
- `git grep -n -i -E "anthropic|llm_provider|LLM_CAPTURE|LLM_PROVIDER" --
  .claude/skills/write-satellite-content`: no match.
- `git grep -rn "scripts/llm|per-site-dispatch"`: no match under the skill;
  repo-wide importer scan empty.
- `bun run hooks:typecheck`: clean. `bun run hooks:verify`: PASS (after the
  two snapshot updates; 2 failures before them, both owned registration
  updates, fixed by B directly).
- `bun run skills:scan`: COMPLIANT. `bun run sections:scan`: 0 violations.
- `bun run framework:verify:core`: red ONLY on the pre-existing `lint`
  step (10 error-level diagnostics, all at base; proven by `git stash`
  reproduction: `bun run lint` exits 1 on clean HEAD, and none of the 10
  lines is touched by this diff's hunks). Every other step passes; the
  remaining 60+ steps after the lint gate were run separately and are all
  green (logs `/tmp/cb-core-rest.log`, `/tmp/cb-core-rest2.log`), including
  three B-fixed items: `test:satellite-vocabulary-enums` (two mapping rows
  added, now `ENUM_CHECK PASS files=19 enums=72`),
  `test:legacy-scoped-style` (fixture writes the manifest the filtered
  audit requires, 10/10 pass after `bun install` supplied the missing
  astro binary), and a `test:factory-update` tmp-git-clone flake (rerun
  green, 46/46). Per the red-baseline rule, AC16 reads as
  no-new-failures: satisfied.
- Live lane (AC13): prep 17 briefs and 3 handoffs (8+8+1); worker wrote 17
  real prose bodies plus evidence drafts; assembly 16/17 first pass with 1
  in-session paragraph fix; finalize 17 pages; seeded banned-token fault in
  1 page yielded a 1-entry `paragraphs` repairs file naming only that page;
  batch-lane repair emitted a 1-unit handoff; repair plus finalize plus
  verify rerun returned `repairs: []`. Report with commands and tmp artifact
  paths: `implementation/live-run-AC13.md`. Checked-in tree untouched.

## Mismatches recorded for review

- M1 (plan AC12 vs base data): "the shipped hvac pools pass" is false at
  base; six numbered-stub pools correctly fail the mandated key. Pool
  content is research-pools' scope, so acceptance asserts the exact known
  stub set (sensitive both ways) and unit proofs run on fixtures. Brief-3
  revised with B authority; no criterion weakened beyond the false premise.
- M2 (brief criterion 1 vs framework machinery): a batch worker cannot pin
  `low`; contracts:verify and the pretool effort guard mandate equality
  with the slot pins (`medium`), and AC16 requires contracts:verify. Worker
  ships `medium`, parent keeps `low`. Plan D1/AC1 and brief-8 revised.
- M3 (brief-11 note): `bun ./<path>` does not execute `test()` calls on
  this Bun version; suite runs use `bun test ./<path>`. Plan note revised.

## Other review notes

- Between-unit fixes (brief-13, one worker): prep manifest canonical style
  for sync; evidence `refusals` carrier with assembly NO-verdict recording
  and matching-refusal acceptance; `qa_client_cta` forwarding. Verify writes
  per-repair briefs (brief-7 amendment) so assembly sees applied outcomes.
- Unit-10 recorded bodies are synthetic per-kind fixtures, not subscription
  recordings; real subscription prose is exercised in the AC13 live run.
- Harness: `subagent_spawn` refused new children after unit 10 ("admission
  blocked by rejected retirement child=sa-11"); retries over 15+ minutes
  failed. Units 11-12 were implemented inline by B following their briefs
  with red/green evidence. No lifecycle counters were affected.
- Observed side effect: an untracked `README.md` under
  `fixture-network/00-network/` present at plan time is absent after unit 3;
  no worker transcript references it and its content is unrecoverable (never
  tracked). Flagged, not attributed.
- `bun run lint` is red at base (10 pre-existing errors); this diff adds
  none. `lint` runs under `--no-exit-on-error` in the suite but still gates
  the `&&` chain; that repo behavior is out of this leaf's scope.

## Known limitations

- Repair units carry no `evidence_path` key; worker and assembly derive
  `evidence/<slug>.json` from the `04-content` ancestor by convention.
- A `links` repair on a `dilutor_choice` unit injects `targeted/repair-links`,
  which names the choice re-judgment inline (no separate repair mapping).
- `check-batch-reads.ts` now requires a git checkout (same as batch-lane).
- Draft evidence validates in code, not against the evidence schema (the
  schema validates final form with complete-when-present `generation`).

## Unverified criteria

None. AC1-AC16 are each covered by the unit proofs above; AC16 modulo the
pre-existing lint red per the red-baseline rule.

## Repair round 1 (check.fix, 2026-09-27)

- Before: `85d9c8f17`. After: `307f9b410`.
- Repaired all review findings via four sequential worker briefs
  (`implementation/repair-1.md` through `repair-4.md`): review-B F1-F6,
  review-A F1-F2, and every nit from both reviews except the two accepted
  deviations (M1/M2, recorded as N1/N2 and unchanged by design).
- Verification after repair: skill dir 124 pass / 0 fail (14 files);
  batch hooks tests 21 pass; blueprint, enum (`files=19 enums=72`),
  parity (17), contracts (ok), typecheck, skills:scan, sections:scan all
  green; `hooks:verify` PASS end to end; both review repro scripts rerun
  green (refused page verifies clean with no manifest client entry;
  two-swap partial repair refuses naming the residual).
- Judgment calls for A's re-check: (1) the finalize omission rule keys on
  any matching client refusal, so a NO-judged placed client link is also
  omitted from manifest `links[]` while its bytes remain; no check,
  criterion, or consumer distinguishes the cases, and the audit's
  placed-or-refused proof still holds via `refusals.json` — accepted as
  filed. (2) Empty `refusals-explained.md` now renders `""` via the
  contract helper while fixture-network's `record-model-artifacts.ts`
  still emits the old `# Refusals / None` text; different producer,
  different leaf, deliberately untouched. (3) One worker noted combined
  skill-plus-hooks `bun test` runs contaminate each other via
  `TAMDOMA_TEST_SPEC_ROOT`, claimed confirmed pre-existing on base;
  suites here always run separately, out of scope either way.
