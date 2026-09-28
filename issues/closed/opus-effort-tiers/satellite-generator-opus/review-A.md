# Review A: satellite-generator-opus

Base: `661df5789552efe4c667a80e4c3f3c1f42072e3c`
Reviewed head: `e5de556b919aebed323c6f4c82eca6b0932291d6` (11 files, +645/-126)
Debate: `no` — no positions/rebuttal artifacts, expected.

## Verification evidence (rerun by A on reviewed head)

- `bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` → 42 `ok -` lines, exit 0 (C1, C2, C3, C5).
- `bun test ./.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` → 11 pass, 0 fail (C6).
- `bun run hooks:parity` → 17 pass, 0 fail. `bun run contracts:verify` → `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only).
- `bunx tsc --noEmit --strict ...` on all 6 touched TS sources → exit 0.
- Rekey: `bun scripts/llm/rekey-replay-fixtures.ts` from repo root → exit 0; sha256 `65f70443…` identical before/after rerun; `git status` clean; 14 entries, all `model_id: "replay"`, `model_version_snapshot: "fixture"`, `evidence: {source:"replay-fixture"}`; `grep fetch` on script empty (C4).
- `bun scripts/llm/e2e-generator-check.ts` → exit 0; `.temp/satellite-generator-opus/e2e.json` written; manifest shows `{source:"replay-fixture"}` (home) and full anthropic evidence (home-2) (C7).
- `grep -rn "temperature\|logit_bias" .claude/skills/write-satellite-content/scripts` → no matches (C8). Remaining hits elsewhere are expected: `native_logit_bias` capability flag names, `_weaver_temperature` in the untouched schema (documented pre-existing contradiction), `model_id: "claude-opus-4-7"` `derivePageSeed` input at test:447, and the absence-assertion key list.
- `bun run lint` repo-wide → exit 1, but `--diagnostic-level=error` at base `661df578` produces the identical 5-file error set (hooks files + untouched `content-weaver-contract.ts`); all 8 touched files lint with warnings only. Pre-existing baseline failure, no new errors (C6 read as no-new-errors).
- AREA.md check: all 17 paths named in `.claude/skills/AREA.md` exist from repo root.
- Docs: `anchor-text-probe.md` step 2 now names `claude-opus-5-5` at low effort, no temperature — matches the changed behavior. `docs/reference-index.md` makes no per-skill claims; no other doc describes the changed surface. SKILL.md frontmatter untouched per exclusion.
- No external references: `generateAnthropic`/`GenerationRequest`/`generateReplay`/`llm/provider` are referenced only inside `write-satellite-content`.

## Findings

### Nits

- N1: `design.md` prose says `GenerationModelMismatchError` carries `wall_clock_seconds`, but the design's own interface block and `plan.md` omit it; implementation matches the interface (three fields). Doc inconsistency only, no code defect.

### Fixes

None.

## Verdict

`nits` — all acceptance criteria C1–C8 verified on the reviewed head; the only finding is a design-doc wording inconsistency.

## Merge evidence (slot A, 2026-09-23)

- Rebase: `origin/main` moved `661df578` → `58f525efb` (issues-only commit); clean rebase, no conflicts. Prior reviewed head `e5de556b9`, resolved head `84efe5c80`. `AKROGON_BASE` refreshed to `58f525efb`.
- Checks on rebased head: `hooks:parity` 17/0 fail; `contracts:verify` ok (pre-existing warnings); `test_changed` (parity + contracts with AKROGON_BASE) ok; `hooks:selftest` 1546 pass, 0 fail.
- Push: `84efe5c80` → `origin/main` fast-forward (`58f525efb..84efe5c80`); `git merge-base --is-ancestor` confirmed landed.
- `akrogon phase satellite-generator-opus merged --slot A` → `moved merged` (no `issue complete`; sibling leaves remain, no broadcast).
- Reusable nit recorded: `learnings/LESSONS.md` + `learnings/history/2026-09-23-design-prose-vs-interface-block.md` in registered checkout, left for operator to commit.
