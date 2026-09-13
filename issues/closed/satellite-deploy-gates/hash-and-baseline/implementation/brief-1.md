# Brief 1: production code, halt codes, blueprint row, docs

## 1. Goal

Implement plan decisions D1–D5, D8, D9: shared `treeHash` import, ledger-baseline fail-closed freshness gate, headers-gate removal, halt-code registry update, blueprint contract row, doc sync. Leaf plan: `issues/open/satellite-deploy-gates/hash-and-baseline/plan.md` (authoritative checkout; you work in the worktree).

## 2. Acceptance criteria

1. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/dist-tree-hash.ts` is deleted; `subroutines/validation/preflight/index.ts` imports `treeHash` from `../../../dev-anonymize-dom/libraries/tree-hash` (verify the relative path resolves).
2. `assertBuildFresh(siteRoot, recordedHash: string | null)` halts `MISSING_RECORDED_HASH` when `recordedHash` is null/empty, `STALE_BUILD_DETECTED` on mismatch; the `recordedHash &&` guard is gone. `runPreflight` obtains the baseline via a new `readRecordedOutputHash(ledger, siteId)` in `scripts/libraries/ledger.ts` returning `string | null` — the `output_hash` of the latest `phase_log` entry with matching `site_id`, `phase === "per-site-dom-anonymize"`, `status === "completed"`.
3. `contracts.ts`: add `PhaseLogEntry` (`phase`, `site_id: string | null`, `started_at`, `completed_at: string | null`, `status`, `input_hash`, `output_hash`, `deliverables: string[]`, `error: string | null`, optional `event_type`) and type `Ledger.phase_log` as `PhaseLogEntry[]`.
4. `assertHeadersNoindex` and its `runPreflight` call deleted; `MISSING_HEADERS_NOINDEX_RULE` removed from `HALT_CODES` (`scripts/libraries/halt-codes.ts`), the `error_code` enum in `data/deploy-error.schema.json`, and the halt-code list in `kit/quickref.md`; `MISSING_RECORDED_HASH` added to all three. `readFile` import in preflight may become unused — drop it if so.
5. `.claude/workspaces/seo/blueprints/satellite-network.md` Blocking table gains, after the `satellite-domain-deploy-runtime-schema` row:
   `| `satellite-anonymize-deploy-hash-baseline` | per-site-dom-anonymize | per-site-deploy | .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json | .claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts | skill-gate-script | skill-gate-script | anonymize-deploy-hash-contract | PCC-SAT-027 | .claude/skills/dev-cf-pages-deploy/test/anonymize-deploy-contract.test.ts |`
   The evidence file does not exist yet (brief-2 writes it); `contracts:verify` will flag `unresolved` only if run before brief-2 lands — do not run it as your gate; your changed-test command below is the gate.
6. `subroutines/validation/preflight.md` drops the `_headers` clause and says freshness compares against the ledger `phase_log` baseline. `SKILL.md` line ~120 drops "headers" from the preflight purpose; line ~176 drops the `_headers` noindex checklist item (keep the build-hash half).

## 3. Read-first

- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` — current `assertBuildFresh`, `assertHeadersNoindex`, `runPreflight`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/dist-tree-hash.ts` — file to delete
- `.claude/skills/dev-anonymize-dom/libraries/tree-hash.ts` — surviving `treeHash(distPath, exclusions)`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts`, `contracts.ts`, `halt-codes.ts`, `../data/deploy-error.schema.json`, `../kit/quickref.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md` — Blocking table ~line 143
- `.claude/workflow/scripts/contracts-verify.ts` — `CROSS_CHECK_MATRIX` row rules
- `ponytail.md` in this skill folder

## 4. Change list and interfaces

- `contracts.ts`: add `PhaseLogEntry`, retype `Ledger.phase_log`.
- `ledger.ts`: add `readRecordedOutputHash(ledger: Ledger, siteId: string): string | null`.
- `preflight/index.ts`: new import, `assertBuildFresh(siteRoot, recordedHash)`, `runPreflight` passes `readRecordedOutputHash(ledger, run.handoff.inputs.site_id)`; delete `assertHeadersNoindex`.
- `halt-codes.ts`, `deploy-error.schema.json`, `quickref.md`: swap `MISSING_HEADERS_NOINDEX_RULE` → `MISSING_RECORDED_HASH`.
- Delete `dist-tree-hash.ts`.
- `satellite-network.md`, `preflight.md`, `SKILL.md`: row + doc sync.

Known breakage you must NOT fix: `test/_helpers/site-fixture.ts` and `test/deploy-core.test.ts` still import the deleted module — brief-2 repairs them. `bun test` on the deploy suite will be red until then; that is expected, not a mismatch.

## 5. Do-not, reasons and exceptions

- Do not edit `test/` files — brief-2 owns them; editing here collides with the delegated split.
- Do not touch `dev-cf-workers-deploy`, pitch code paths, or `verifyPitchArtifact` — out of leaf scope.
- Do not keep `MISSING_HEADERS_NOINDEX_RULE` "for compatibility" — the code is deleted; the schema-enum test requires exact parity.
- Do not add any production writer of the anonymizer `phase_log` entry — recorded open limitation in the plan.
- Return a mismatch with evidence instead of changing scope or an interface; exception: a revised brief from B.

## 6. Ordered steps

1. `contracts.ts` + `ledger.ts` types and helper (criterion 3, 2).
2. `halt-codes.ts`, `deploy-error.schema.json`, `quickref.md` (criterion 4).
3. `preflight/index.ts` rewrite of the freshness gate (criteria 1, 2, 4).
4. Delete `dist-tree-hash.ts` (criterion 1).
5. `satellite-network.md` row (criterion 5).
6. `preflight.md`, `SKILL.md` doc sync (criterion 6).

Advisory size: ~9 files, under 40 turns.

## 7. Commands

`AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run hooks:parity && bun run contracts:verify`

Note: `contracts:verify` may report `unresolved-consumer-artifact`/`unresolved-source-artifact` only if the evidence test file is absent — that is expected until brief-2; report the exact finding text if it appears. `hooks:parity` must pass clean.

## 8. Done-when, evidence and report

Criteria 1–6 verifiable by grep/diff plus the command output. Known red: deploy `bun test` until brief-2.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
