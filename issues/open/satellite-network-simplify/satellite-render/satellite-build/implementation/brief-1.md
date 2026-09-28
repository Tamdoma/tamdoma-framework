# Brief-1: shared foundations (hash, build record, static HTTP)

## 1. Goal

Land the three shared libraries every later unit imports. Plan D1, D2, D3, D5; brief C1, C2, C16 (library half).

## 2. Numbered acceptance criteria

1. `.claude/skills/_shared/libraries/tree-hash.ts` exports `treeHash` (relative POSIX paths, byte digests, exclusions param) with behavior identical to the current `dev-anonymize-dom` copy; the old file is gone; deploy preflight, dev-anonymize-dom, and the audit payload import the shared one. Test: same dist copied to two absolute paths gives the same hash.
2. `.claude/skills/_shared/libraries/build-record.ts` exports the design API verbatim (`BUILD_RECORD_SCHEMA_VERSION`, `RENDERER_BUILD_PHASE`, `SITE_RENDER_PHASE`, `LEGACY_BUILD_PHASE`, `BuildContract`, `ledgerBuildContract`, `BuildRecord`, `BuildInputHashes`, `buildRecordPath`, `currentBuildInputHashes`, `writeBuildRecord`, `parseBuildRecord`, `staleBuildInputs`). `parseBuildRecord` rejects a missing field and an unknown schema version with a typed halt naming the field. `ledgerBuildContract`: 0.3.0 legacy-anonymizer, 0.4.0 renderer, else halt. Renderer dist hash uses empty exclusions. Tests: missing-field halt, unknown-version halt, contract mapping.
3. `.claude/skills/_shared/libraries/static-http.mjs` exports `serveStatic(root, transform)` on 127.0.0.1:0 with exact bytes, directory URL to index.html, missing route to `404.html` with 404, outside-root to 403. `review-variants.mjs` uses it with its probe transform and its self-test still passes. Tests: bytes equal, depth-2 directory resolves, missing route returns 404 page, `../` refused.
4. `audit-io.ts` no longer defines `hashTree`/`walkFiles`; the audit payload path is async and uses shared `treeHash`.

## 3. Read-first list

- `.claude/skills/dev-anonymize-dom/libraries/tree-hash.ts` (move source, keep behavior)
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` and `audit-core.ts` payload section (~:488)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` import (:4) and `scripts/libraries/ledger.ts`
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` server (~:300-331, copy this shape)
- `implementation/../plan.md` D1-D3, D5 and `design.md` build-record + static-http sections
- This skill folder's `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)

## 4. Change list and needed interfaces

- New `_shared/libraries/tree-hash.ts` (moved code); delete `dev-anonymize-dom/libraries/tree-hash.ts`; update all importers (grep `tree-hash` and `hashTree` repo-wide).
- New `_shared/libraries/build-record.ts` (+ JSON schema beside it following the nearest existing schema pattern). `LedgerSchemaVersion` is imported from plan-script's live type in `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`. `site_url` is `https://<ledger domain name>`; `BuildInputHashes` keys: persona, sitemap, page_schema, link_plan, dilutors, content, weave_manifest, tokens, images, variant_assignment (file hashes via sha256, tree hashes via shared `treeHash`).
- New `_shared/libraries/static-http.mjs`; edit `review-variants.mjs` to call it with its `PROBE_SNIPPET` transform.
- Edit `audit-io.ts` (remove hash functions, keep `hashFile`/`sha256` if used elsewhere) and `audit-core.ts` payload call to `await treeHash(dist, [])`.
- Tests colocated as `<name>.test.ts` next to each library (bun:test), red then green.

## 5. Do-not, reasons and exceptions

- Do not change hash bytes or exclusion semantics: deploy/audit baselines depend on identical output. Exception: none.
- Do not add a sync `treeHash` duplicate: D1 mandates async conversion. Exception: none.
- Do not touch audit payload shape, required inputs, or any contract branch: brief-4 owns them. Exception: the `treeHash` call swap only.
- Do not invent a `build_contract` field or fallback between contracts: D4 forbids it. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: hash bytes stay identical; no sync duplicate; audit contract shape is brief-4's; no new fields; mismatch over silent scope change.

## 6. Ordered steps

1. tree-hash move (criterion 1): move file, delete old, update importers, write same-bytes-at-two-paths test red/green.
2. build-record.ts (criterion 2): implement API, write halt/mapping tests red/green.
3. static-http.mjs (criterion 3): extract, adopt in review-variants, run its self-test, write 4 server tests red/green.
4. audit-io/async payload (criterion 4): remove, convert, run `bun test ./` on touched audit tests for evidence.
5. Run section 7 command; repair within this brief only.

Advisory size: about 8 files and under 32 turns (4 per file); beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted test output and the section 7 command green. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
