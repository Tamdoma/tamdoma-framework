# Review B: opus-effort-pins

Base: `661df5789`. Reviewed head: `2909ae1a9`. Scope: whole initial diff (93 files, all under `.claude/`).

## Verdict: ready

## Criteria check

- C1: reran `bun run contracts:verify` on the live tree: `contracts: ok`.
- C2: read `skill-effort-pins.test.ts`; it embeds the design table independently (no oracle import), asserts per-file pins plus 6/10/67 totals over 83 files. Reran the counts: 83 `claude-opus-5-5` models, 6 high, 10 low, 67 medium. All 16 non-medium names verified individually.
- C3: T30-T42 present, each asserting exit 1 plus its named string in `skillFrontmatter`. All 13 brief cases covered.
- C4: T43 (new medium skill exits 0) and T44 (non-empty paired record exits 0) present.
- C5: regen test copies script, pool JSON, and 5 slots into a temp git repo, runs the script, asserts pins plus byte equality with committed slots. Slot diff shows only the 2 added lines per file.
- C6: artifact `.temp/opus-effort-pins/slot-scratch-run.json` verified on disk: `pass: true`, 5 assistant entries all `claude-opus-5-5`/`medium`, receipt argv shows contrasting `sonnet`/`high` session.
- C7: checker tests cover all 4 required non-zero cases plus path/model/effort mismatch extras and a passing fixture; CLI spawned with cwd in tmpdir so artifacts stay isolated.
- C8: report evidence accepted (selftest 1574/0, typecheck clean). Lint: repo-wide `bun run lint` fails at base too (confirmed via stash earlier this session); the 6 touched TS files pass `biome lint` with exit 0. No new lint errors.

## Plan, design, and contract conformance

- D1-D5, D11: oracle, frozen list, checker with oracle parameter, and `verifyContracts` overrides all present as specified; existing `model pinned without effort` rule kept.
- D2/S2: walk is top-level only, skips dirs without `SKILL.md`, template parsed line-wise. Nested `_shared` files untouched.
- D6-D8: script edited first, slots regenerated (+2 lines each), template and 3 scaffolds correct.
- D9-D10: test placement and runner/checker CLI match the plan; checker reads `--child` directly.
- Exclusions hold: no hook sources, no `issues/` paths, no `settings.json`, no `agents/_template`, `skill-dependencies.yaml` unchanged (0 matches in diff for each).
- No `AREA.md` in the diff, so no area-path audit applies.
- Docs: `skill-shape-contract.md` and `creating-skills.md` carry no model/effort default claims, and no `claude-opus-4-8` reference remains in docs, guides, or scaffolds. No documented behavior changed.
- Tests use the real `verifyContracts`, spawn the real checker CLI and generator script, and ran a real scratch session. No mocks of the unit under test.

## Findings

No fixes. No nits.

## Notes (not findings)

- A non-oracle non-medium pin emits both `effort-mismatch` and `non-medium-without-basis`; both named assertions still hold and the dual signal is reasonable.
- Frozen-list constant uses `OPERATOR_2026_09_23` since hyphens are invalid in TS identifiers, matching the design doc spelling.
