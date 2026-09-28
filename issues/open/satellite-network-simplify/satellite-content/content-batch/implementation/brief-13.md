# Brief 13: integration fixes (manifest style, refusals pipeline, QA flag)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root.

## 1. Goal

Fix three between-unit integration defects found after units 4-6: prep's manifest style defeats `batch-lane.ts sync`, the refusal path has no evidence carrier, and `qa_client_cta` is dropped (plan D3, D4, D5, D6; AC2, AC3, AC5).

## 2. Numbered acceptance criteria

- F1.1 Prep writes `_content-manifest.yaml` in the canonical batch-lane style: column-0 `- unit_id:` items, 2-space keys, `status:` lines preserved (the style `batch-lane-fixtures.test.ts` uses and `sync` parses). A test runs real prep, then real `sync` with page files absent (all `pending`), creates the pages, reruns `sync` (all `complete`), and asserts the counts output.
- F1.2 Manifest determinism is preserved: rerun with unchanged input rewrites byte-identical assignments and updates only `updated:` plus statuses. All existing prep tests pass.
- F2.1 `data/page-evidence.schema.json` gains an optional `refusals` array of `Refusal`-shaped entries (`page_slug`, `planned_anchor`, `planned_position`, `planned_target_url`, `reason`, `candidate_section_excerpt`, `probe_response`, `weaver_recommended_action`); ajv test with valid and invalid samples.
- F2.2 Assembly appends an `anchor_text_mismatch` refusal per NO-verdict judgment to the final evidence and the page completes; test.
- F2.3 Assembly accepts a page whose evidence draft carries a refusal whose `planned_target_url` equals the brief's client-link URL: it skips the body-host requirement, omits the client link, and carries the refusals into the final evidence. Without a matching refusal the missing host stays a blocking `links` finding. One test per case.
- F2.4 Finalize renders carried refusals into `refusals.json` and `refusals-explained.md`; extend the finalize test to prove it from refusals-bearing evidence.
- F3.1 The brief schema client-link slot gains optional `qa_client_cta`; prep forwards it from the link-plan entry; assembly passes it to `injectClientLink`. A `question_detail` body-link page with the flag true completes; without the flag it refuses exactly as today. One test per case.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D3, D4, D5, D6 and `design.md` "Anchor judgments" ("A NO verdict records the refusal reason `anchor_text_mismatch`") plus "One path for every writer" ("reruns assembly until clean or until it records a refusal")
- `.claude/skills/_shared/scripts/batch-lane.ts` (sync regexes) and `.claude/hooks/tests/batch-lane-fixtures.test.ts` (canonical manifest style)
- `scripts/prepare-briefs.ts` (manifest writer), `scripts/assemble-page.ts` (finding emission, injection calls), `scripts/finalize-network.ts` (refusal passthrough), `scripts/content-weaver-contract.ts` (`Refusal`, `injectClientLink`, `probeRefusalFromResponse`)
- Pattern to copy: `yaml.dump` for assignments (unchanged, parsed by `yaml.load` only); manifest gets a small custom renderer since `yaml.dump` cannot emit column-0 sequences (render scalars with `JSON.stringify`, which is valid YAML).

## 4. Change list and needed interfaces

- `scripts/prepare-briefs.ts`: replace the manifest `yaml.dump` with the canonical-style renderer (same fields plus `updated:`); keep assignments as-is.
- `data/page-evidence.schema.json`: optional `refusals` array. `data/page-brief.schema.json`: optional `qa_client_cta` on the client-link slot.
- `scripts/assemble-page.ts`: F2.2 auto-record, F2.3 matching-refusal acceptance, F3.1 flag pass-through.
- Tests: extend `test/prepare-briefs.test.ts` (F1.1, F1.2), `test/content-batch-schemas.test.ts` (F2.1), `test/assemble-page.test.ts` (F2.2, F2.3, F3.1), `test/finalize-network.test.ts` (F2.4).

## 5. Do-not, reasons and exceptions

- Do not edit `batch-lane.ts`; another leaf owns it and its regexes define the contract. Exception: none.
- Do not change the assignments format or any create/repair behavior; only the manifest rendering changes. Exception: none.
- Do not let refusals skip non-link checks; banned tokens, nouns, numbers, methodology, and judgment coverage still block. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: lane ownership, format scope, and check integrity stay intact unless B revises this brief.

## 6. Ordered steps

1. Extend the four test files for F1-F3; run red.
2. Implement F1, then F2, then F3; run green per fix.
3. Run the full skill test dir plus the section 7 command.

Advisory size: about 8 files and under 24 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when F1.1-F3.1 hold with pasted red/green output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
