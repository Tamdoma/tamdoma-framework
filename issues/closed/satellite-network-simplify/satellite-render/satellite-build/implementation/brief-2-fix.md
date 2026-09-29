# Brief-2-fix: remove fake summary + schema rewrite from renderer

## 1. Goal

Repair two worker-2 deviations that contradict locked design. Design Q2/B D6: the renderer evidence contract moves with "no fake summary". Plan D4: renderer readers never touch the anonymizer summary.

## 2. Numbered acceptance criteria

1. `site-render.ts` (and the whole production path) no longer writes `anonymizer-summary.json`. Evidence: `grep -rn "anonymizer-summary" .claude/skills/dev-render-satellite/scripts/ .claude/skills/dev-render-satellite/templates/` returns nothing. The pipeline's `runPerSite` call still passes because the TEST HARNESS (`test/render-fixture-run.ts` or equivalent) stages a fixture summary, marked with a `TODO(brief-4): remove when renderer required inputs land` comment. Production output never contains the file: assert in one e2e test that `07-build/dist`-sibling `07-build/anonymizer-summary.json` is absent after a production-path render (harness staging happens outside the production write path or is cleaned before assertion; simplest: harness stages it only into the audit-input view, e.g. write it after render and delete/ignore in the absence assertion — pick the honest split and document it in one comment).
2. `render-page.ts` no longer rewrites the `02-schema` JSON-LD author (no Organization-to-Person mutation). The JSON-LD is embedded exactly as read from `schema_payload_path`. The fixture `02-schema` payload for `local_qa` is fixed at the input to carry a `Person` author so the real `runPerSite` still passes. Evidence: e2e green + grep shows no author rewrite in renderer source.
3. All brief-2 tests still pass (`bun test` on the skill test dir), plus section 7 command green.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/site-render.ts` and `render-page.ts` (the two files to fix)
- The skill `test/` harness (where fixture staging belongs)
- Plan D4, design Q2 "no fake summary" line
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit `site-render.ts`: delete summary emission. Edit test harness: stage summary for audit only + TODO comment + absence assertion on production output.
- Edit `render-page.ts`: delete author rewrite. Edit fixture `02-schema` local_qa payload: Person author.
- No interface changes; `renderSites` signature and receipts untouched.

## 5. Do-not, reasons and exceptions

- Do not keep any production write of the summary under another name: the design forbids fake summaries entirely. Exception: none.
- Do not weaken the e2e to skip `runPerSite`: it must still call the real audit. Exception: none.
- Do not touch frozen/brief-3, audit/brief-4, or deploy/brief-5 scope. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: no production summary; real audit still called; other briefs untouched; mismatch over silent scope change.

## 6. Ordered steps

1. Remove summary emission + harness staging + absence test (criterion 1), red/green.
2. Remove author rewrite + fix fixture input (criterion 2), red/green.
3. Full skill tests + section 7 (criterion 3).

Advisory size: about 4 files and under 16 turns; beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted grep + test output and section 7 green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
