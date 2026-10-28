# Sub-brief U2 — measurement identity (capture manifest + prep fingerprint)

Worktree: `/home/ivan/.akrogon/worktrees/framework/package-chrome-measure-u2` (detached at the leaf HEAD; run `bun install --frozen-lockfile --backend=copyfile` there first).

## 1. Goal

Replace `CAPTURE_CONTRACT_VERSION` with a content hash over the three measurement sources so a measure-source-only change recaptures every site. Implements plan decisions D2 and D3, and the `rendered-review-prep.md` doc clause of D7. Brief criterion 5.

Design lock (verbatim, binding): one hash over `page-measure.mjs` + `satellite-site-capture.ts` + `prepare-rendered-review.ts` replaces `CAPTURE_CONTRACT_VERSION` in each capture manifest, the request fingerprint and `peerCaptureCurrent`.

## 2. Numbered acceptance criteria

5. Mutating only a measurement source (build/dist/package bytes unchanged) recaptures planned and peer sites; an unchanged rerun resumes. Concretely, the committed `run-fixtures.ts` case `prep recaptures planned and peer captures when only the measurement source changes, then resumes unchanged` passes: prep #1 → append a comment byte to the real `page-measure.mjs` → prep #2 → all four manifests differ byte-wise and `request.json` fingerprint differs → prep #3 unchanged → byte-identical manifests/request.

Also from the committed `satellite-site-capture.test.ts` case: the written manifest carries `measurement_hash` (required, `^[0-9a-f]{64}$`) equal to `await measurementIdentity()`, and a manual LF-normalized recompute over the three files agrees.

These tests are already red-first committed; you write no test and edit no test. A test that stays red once your code is correct is a mismatch, return it.

## 3. Read-first

- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `captureSite` (:531-583), `sha256Bytes`/`sha256File` (:79-85), manifest schema (:564-581).
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `CAPTURE_CONTRACT_VERSION` (:218), `requirementsFingerprint` (:226-267), `peerCaptureCurrent` (:275-299), imports (:52-55).
- `.claude/skills/_shared/libraries/satellite-site-capture.test.ts` — the `measurement_hash` case (exact expected export name and recompute).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the `measurement source` case (~:5520-5600).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` — the "(capture contract 6)" clause (:51).
- `.claude/hooks/infrastructure/hash-canonical.ts` — `sha256`, `stableJsonForHash`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit only these):
- `.claude/skills/_shared/libraries/satellite-site-capture.ts`
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`

Changes:

1. `satellite-site-capture.ts`: new `export const measurementIdentity = async (): Promise<string>` — sha256 hex over the concatenated normalized text (all `\r\n?` → `\n`) of three files resolved via `import.meta.url` relative paths: `./page-measure.mjs`, `./satellite-site-capture.ts`, `../test-audit-satellite-network/scripts/prepare-rendered-review.ts` (the test recomputes exactly this; match its file order and normalization). Content only — no path strings enter the hash. Reuse the `sha256Bytes`/`createHash` shape already in the file; `hashFileBytes` is NOT reusable verbatim (it hashes raw bytes).
2. `captureSite` manifest: add `measurement_hash: await measurementIdentity()` beside `dist_tree_hash`; add `"measurement_hash"` to the schema `required` array and `measurement_hash: { type: "string", pattern: "^[0-9a-f]{64}$" }` to `properties`. Stub captures unchanged — the field is source-bound, not browser-bound.
3. `prepare-rendered-review.ts`: delete `CAPTURE_CONTRACT_VERSION` and its comment block if now orphaned; `requirementsFingerprint` replaces `capture_contract: CAPTURE_CONTRACT_VERSION` with `measurement_identity: await measurementIdentity()`; `peerCaptureCurrent` adds a `manifest.measurement_hash === (await measurementIdentity())` leg inside `capturedInputsCurrent` (or adjacent — old manifests without the field must read stale so they recapture once). Import `measurementIdentity` from `../../_shared/libraries/satellite-site-capture` (extend the existing import block).
4. `rendered-review-prep.md` :51 — replace the "(capture contract 6)" phrasing with the measurement-hash equivalent: the fingerprint covers every config site's hashes plus the measurement-source hash, so a measure-source change recaptures.

Interfaces: `measurementIdentity(): Promise<string>` (new export); manifest gains `measurement_hash: string` (required); `requirements_fingerprint` payload swaps `capture_contract` for `measurement_identity`. `request.json` field name `requirements_fingerprint` unchanged.

Prerequisites: none (wave 1, independent of U1 — `measurementIdentity` hashes file contents at runtime; whatever `page-measure.mjs` bytes exist are hashed). Shared test resource: none; the C5 fixture case mutates `page-measure.mjs` only inside its own worktree and restores it in `finally`.

## 5. Do-not, reasons and exceptions

- Do NOT keep `CAPTURE_CONTRACT_VERSION` alongside the hash — the lock says replaces; the `no-contract-version` grep check must pass; no exception.
- Do NOT hash raw bytes without LF normalization — checkout line-ending differences must not churn captures; no exception.
- Do NOT include path strings or network/site ids in the measurement hash — it is content-bound so identical sources hash identically across checkouts; no exception.
- Do NOT make `measurement_hash` optional in the schema — it is required so old manifests read stale and recapture once (intended); no exception.
- Do NOT edit `satellite-site-capture.test.ts`, `run-fixtures.ts`, or any test — frozen and red-first committed; a wrong or still-red test is a mismatch with evidence, exception is a revised brief from A.
- Do NOT touch `page-measure.mjs`, `page-measure.d.mts`, or the impeccable-design rubric — other unit's scope; mismatch instead.
- Stop no process by command-line pattern; a run needing a stop uses `akrogon stop-run <run-id>`.

Each exclusion above stands: scope or interface pressure returns a mismatch with evidence; the only exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the two committed test cases to pin the expected export name, file order and normalization; implement `measurementIdentity` + manifest field (criterion 5 manifest leg).
3. Implement the fingerprint/`peerCaptureCurrent` changes and delete `CAPTURE_CONTRACT_VERSION` (criterion 5 recapture leg).
4. Edit the prep subroutine doc clause.
5. Run the section-7 commands; greens.
6. Commit only your three owned files in one commit (`feat(package-chrome-measure): ...`), no test files.

Advisory size: about 3 files, under ~25 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` from the worktree root (your worktree name resolves to the leaf's `implementation/` holder automatically):

- `akrogon run-check --name u2-measurement-hash -- bun test --timeout 240000 -t 'measurement_hash' ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts`
- `akrogon run-check --name u2-site-capture -- bun test --timeout 240000 ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` (whole file — existing cases must stay green with the new required field)
- `akrogon run-check --name u2-measurement-source -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'measurement source'` (the C5 recapture case)
- `akrogon run-check --name u2-no-contract-version -- sh -c 'grep -rn "CAPTURE_CONTRACT_VERSION" .claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts && exit 1 || exit 0'`
- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

All section-2 outcomes observed green on your head via the section-7 commands; one commit holding only your three owned files. Report the commit id, each `check <label>: <exit> <path>` line, and fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
