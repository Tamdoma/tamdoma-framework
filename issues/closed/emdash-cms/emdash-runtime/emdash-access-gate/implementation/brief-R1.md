# Brief-R1: repair review-B F1-F4 plus review-A F1, with live re-proof

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-access-gate-uR1 (spawn cwd; commit only this chunk there).

## 1. Goal

Fix the four concrete review-B defects and the review-A test gap without weakening criteria.
Plan N11 (plus N1-N10); reviews and report at `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-runtime/emdash-access-gate/` (`review-A.md`, `review-B.md`, `implementation/report.md`).

## 2. Numbered acceptance criteria

1. Every `access-gate.json` write (openGate creates, post-prove CLI write, closeGate) is atomic via `_shared/libraries/atomic-write` `writeJsonAtomic` with a new `data/access-gate-record.schema.json` matching the N5 record shape; the committed live fixture validates against the schema. A failure test proves a failed rewrite preserves the last complete record (file still parses, `closed_at` null, IDs intact).
2. Read-back compares full authorization rules: `AccessAppReadback` carries complete include rules; `verifyReadback` matches decision plus rule values (allow email, service-token id, everyone bypass) order-insensitively, ignoring extra API fields. HTTP-seam tests (real `createCfRestClient`, stubbed fetch) prove a wrong allow email and a wrong token id each halt `ACCESS_READBACK_MISMATCH`, while the correct echo passes.
3. `listAccessApps`/`listAccessServiceTokens` enumerate all pages via the existing `listPaginated` helper; public `[{id}]` shapes unchanged. Existing exact-URL assertions on the unpaginated paths are updated. A test proves recorded IDs surfacing on page 2 (full page 1) still halt `ACCESS_DELETE_UNPROVEN`.
4. Destination comparison is field-wise (type plus `worker_id`/`uri`); a reordered-keys echo passes and a changed destination still halts, both tested.
5. Committed fetch-stub wire tests cover the five new cf-rest Access methods (HTTP method, path with encoded ids, JSON body, result mapping, N8 failure codes).
6. An intermediate-write test proves a failed second app create leaves `token_id` plus the first app id in the record file.
7. Live re-proof (bounded): fresh throwaway placeholder, worker-plan `check` green end to end (proves the stricter F2 comparison against the real API echo), then full cleanup with list read-back absence. Paste commands, results, wall time.
8. Full skill suite shows no new failure (the one pre-existing base failure stands), and `bun run skills:typecheck` exits 0.

## 3. Read-first list

- Leaf plan.md N11 plus N1-N10, review-B.md F1-F4 (reproductions), review-A.md F1, implementation/report.md (live procedure plus scaffolding shapes)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` (writeRecord, verifyReadback, destinationMatches, closeGate lists)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (listPaginated, list methods, five Access methods)
- `.claude/skills/dev-cf-workers-deploy/scripts/run-access-gate.ts` (post-prove write)
- `.claude/skills/_shared/libraries/atomic-write/index.ts` (writeJsonAtomic: tmp-file plus rename; requires a schema object)
- `.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts` and `test/emdash-profile.test.ts` (fetch-stub plus fake-client patterns to copy)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: access-gate.ts, cf-rest.ts (Access methods plus the two list methods only), run-access-gate.ts (write call only), `data/access-gate-record.schema.json` (new), access-gate.test.ts, emdash-profile.test.ts (URL assertions plus wire tests as needed), deploy-core.test.ts (only if exact-URL assertions on the two list paths exist there). No prerequisites; single-unit wave. Consumes: B reproductions (read review-B.md), U5 live procedure (read the report).

- `writeJsonAtomic<T>(filePath, value, schema)`; schema mirrors N5 (`plan` union, `app_ids`, `token_id`, `created_at`, `proofs.prove/close`, `closed_at`). Write-only use; no read-path validation change.
- `AccessAppReadback = { id: string; destinations: AccessDestination[]; policies: AccessInlinePolicy[] }` (full rules; GET result already carries them).
- Rule match: same multiset of policies by (decision plus canonicalized include values), order-insensitive; compare only known fields so API metadata never false-halts.
- `listPaginated<T>(listPath, phase, dryRunResult)` (existing, per_page=100 until short page); keep phase `"validation/emdash-preflight"` and dry-run `[]`.
- Live: same scaffolding as the report's L1-L9 (registry plus deploy.yaml in /tmp, contents pasted in the report but never committed); worker-plan check plus cleanup only; crash rule unchanged (resume with `close`).

## 5. Do-not, reasons and exceptions

- Do not change halt codes, record shape, probe derivation, CLI flags, or any non-Access method. The repair is strictness plus atomicity plus tests; behavior beyond the findings must not move. Exception: none, return a mismatch with evidence instead.
- Do not add read-path schema validation or new error codes. B scoped F1 to write atomicity; the SyntaxError limitation stands. Exception: a revised brief from A.
- Do not open, print, or write `.env` or any secret value. Live runs only as `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env <script>`, printing statuses, counts, and booleans. Exception: none, ever.
- Do not touch the 30 existing workers, existing Access surfaces, SKILL.md, quickref, or package.json. Exception: none.
- Restated: scope stays on the four defects plus the test gap because the findings are precise, secrecy stays absolute because live credentials are in scope, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. F4 plus F2 core (AC4, AC2): field-wise destinations, full-rule read-back; extend the test fake's `getAccessApp` echo to full rules; red then green.
2. F1 atomicity (AC1): schema file, both write call sites, fixture-validates test, failure-preservation test; red then green.
3. F3 pagination (AC3): both list methods via `listPaginated`, update exact-URL assertions, page-2 test; red then green.
4. A-F1 tests (AC5, AC6): five wire tests plus intermediate-write test.
5. Targeted runs: the skill suite plus `bun run skills:typecheck` (exit 0 expected).
6. Live re-proof plus cleanup (AC7).
7. Run section 7, commit only this chunk.

Advisory size: about 7 files and under 26 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

This is the only suite. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-8 hold with pasted red then green results per fix, live commands pasted with wall time, changed tests pass, and exactly the owned paths are committed. Name limits and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
