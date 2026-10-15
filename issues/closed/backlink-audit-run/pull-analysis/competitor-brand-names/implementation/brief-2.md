# Sub-brief 2 (unit W1b): brand-share denominator + findings schema_version 2 + diff disclosure

## 1. Goal

Implement plan decisions D6, D7, D8 for leaf `competitor-brand-names`: brand share is branded refdomains over all refdomains and the same value in the benchmark, the branded-share finding and the diff; findings carry `schema_version: 2`; the diff accepts a version-1 prior pack and discloses the counting change without calling it links gained or lost.

## 2. Numbered acceptance criteria

1. `patent-branded-share.md` metric contract: `branded_share` for the target scope is read from `analysis/shares.json` (`brand_share`); competitor scopes compute branded-refdomain sum / all-refdomain sum from that pull's classified anchors. `total_legitimate` may remain as a metric but never feeds `branded_share`. Update the Metrics row, procedure steps, and verification list.
2. `competitor-benchmark.md`: the `branded_share_vs_competitor_median` observation's target side reads `analysis/shares.json`; document it.
3. `findings-consolidate.md`: `BacklinkAuditFindings.schema_version` becomes `2` (interface literal + build step); doc lines that say `schema_version: 1` change.
4. `scripts/lib/run-diff.ts`: accept prior `findings.json` `schema_version` 1 or 2 (`PRIOR_SCHEMA_VERSION` still refuses 0/absent and other values, message updated to "expected 1 or 2"). When the prior reports version 1, `RunDiff.brand_share` gains `counting_changed: true` and `counting_note` (short factual note: counting rules changed; never contains "gained"/"lost" wording). Baseline/migration paths carry no disclosure fields.
5. `libraries/run-diff-contract.md`: document the accepted prior versions, the `counting_changed`/`counting_note` fields and their absence on baseline.
6. `subroutines/analysis/diff-vs-prior-run.md`: one-line doc update naming the disclosure.
7. `subroutines/report/render-team-report.md` and `render-client-report.md`: add one instruction each — when `run_diff.brand_share.counting_changed` is present, render the counting-changed notice with both numbers and never describe it as links gained or lost.

No `.ts` logic exists for findings-consolidate or the finding itself (agent-computed per subroutine docs) — the only executable change is `run-diff.ts`; the rest are contract docs.

The planned spine tests currently red for this unit (`.claude/hooks/tests/backlink-audit-spine.test.ts`): "a version-1 prior pack discloses the counting change rather than refusing" — must go green on the *old* recordings once run-diff accepts v1 (that test flips recorded prior `schema_version` to 1 in-place). The `schema_version: 2` expectations and "branded-share finding … hold one value" stay red until wave 2 re-captures recordings — expected; do not chase them.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `scripts/lib/run-diff.ts` — `readPriorPack`, `EXPECTED_PRIOR_SCHEMA_VERSION`, `RunDiff`, `baselineDiff`, `runDiff`.
- `libraries/run-diff-contract.md` — brand_share semantics + refusal list + schema-version section.
- `subroutines/analysis/patent-branded-share.md`, `competitor-benchmark.md`, `findings-consolidate.md`, `diff-vs-prior-run.md`.
- `subroutines/report/render-team-report.md`, `render-client-report.md` — the Diff vs Prior Run step lines.
- `.claude/hooks/tests/backlink-audit-spine.test.ts` lines ~1000-1040 — the planned assertions; do not edit the test.

## 4. Change list and needed interfaces

Files this unit owns:

- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/run-diff.ts`
- `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-branded-share.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md`

Interface:

```typescript
brand_share: { current: number; prior: number; delta: number; counting_changed?: true; counting_note?: string }
```

`readPriorPack` carries the reported prior version into `PriorInputs` (or returns it alongside) so `runDiff` can emit the disclosure; `baselineDiff`/`migration` never emit it.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file or recording under `.claude/hooks/tests/`; a red planned test after correct code is a mismatch returned to A.
- Do NOT touch `pull-rebuild.ts`, vocabulary, target-resolution, whole-skill docs, slices or the python verifier — unit W1a.
- Do NOT add fields named `links_gained`/`links_lost` anywhere.
- Do NOT change the `shares.json` writer or its `schema_version: 1` — the brief versions findings only.
- `PRIOR_SCHEMA_VERSION` stays a refusal for versions other than 1 or 2; do not silently accept ≥3 or absent.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. `run-diff.ts`: version acceptance + `counting_changed`/`counting_note` emission. Criterion 4.
2. `run-diff-contract.md`, `diff-vs-prior-run.md` contract updates. Criterion 4.
3. `findings-consolidate.md` → `schema_version: 2`. Criterion 4.
4. `patent-branded-share.md` + `competitor-benchmark.md` denominator/`shares.json` wording. Criterion 3.
5. Both report renderers: counting-changed rendering rule. Criterion 4.
6. Run the targeted commands; "a version-1 prior pack discloses…" must be green.

Advisory size: ~8 files, under 40 turns.

## 7. Commands

- `cd <worktree> && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` once before tests.
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts -t "a version-1 prior pack discloses"` — must end green.
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts -t "schema_version mismatch refuses"` — must stay green (v0 refusal).
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

The v1-disclosure spine test green on old recordings; v0 refusal still green; docs updated; committed on the worker branch. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
