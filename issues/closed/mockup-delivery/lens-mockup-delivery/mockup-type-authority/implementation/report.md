# Implementation report: mockup-type-authority

## Status

PASS. All seven done-criteria proven on 2026-10-08.

## Base and head

- Base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e` (AKROGON_BASE)
- Head: `4fd1a6b521566655d9272792676bc0a195aa3dc6`
- Commits: `2de78a2` U1 (copy, pre-validation, release check), `cb76004` U2
  (serving maps, review admission, prose), `f94d40e` U3 (support gate),
  `4fd1a6b` one-line import-style repair by A.

## Delegation note

Config says `subagents`, but delegation was physically unavailable: two worker
spawns for U1 returned instantly with zero tool calls claiming no
filesystem/shell access (transcripts
`.../2026-10-08T15-15-40-020Z_01a11c15-9974-7683-9d83-333ff22c896d.jsonl` and
`.../2026-10-08T15-19-10-619Z_01a11a42-dff4-7798-9f00-8efd2011cb18.jsonl`
under the u1 session dir). A implemented all three units directly on the lane in
plan wave order (U1, then U2, then U3). Sub-briefs `brief-1/2/3.md` stand as the
written record. The U1 worker worktree was created and removed unused; no other
worker worktree was created.

Two wave-boundary integrations landed in the U3 commit outside its planned paths,
both required by the U3 gate and recorded here: `lens.test.ts` mock/assertion
updates (supporting-schema helper, mirror request order) and the README
support-step paragraph. No locked decision changed.

## Changed files and reasons

- `integrations/lens/mockup-types.ts` (new, D1): the one copy — 18 pairs in Lens
  order, `LENS_MOCKUP_TYPES_SOURCE_REVISION` stamped from Lens `9b5f6a4` via a
  `git rev-parse` run process (value never printed), limit 26214400.
- `integrations/lens/shared.ts` (D2): imports the copy, deletes
  `LENS_MOCKUP_EXTENSIONS`, key-lookup admission and copy-limit size check with
  shared-rule refusal reasons, re-exports the limit.
- `integrations/lens/scripts/check-mockup-types.ts` (new, D6): exact-rev `gh api`
  fetch, scoped map parse, set compare, `--rev`/`--recorded`/`--self-test`.
- `integrations/tests/fixtures/lens-mockup-types/recorded.ts` (new, D6): one real
  fetch body with source/date/command header.
- `integrations/tests/lens.test.ts` (D8, U1+U3): copy-keys admission, `.exe`
  shared-rule message, 26214400/26214401 boundaries, oversize and mixed-set
  zero-network cases; supporting-schema mocks and mirror order for the U3 gate.
- `package.json` (D6): `test:mockup-types-release` script; absent from
  `framework:verify:core`.
- `.claude/skills/_shared/libraries/static-http.mjs` + `.test.ts` (D3): MIME map
  replaced by the copy import; four MIME cases added.
- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` (D3):
  MIME map replaced by the copy import; `--check-mime` flag for offline proof.
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`
  (D4): deny list replaced by generic copy admission; `ttf-allowed` and
  `exe-refused` fixtures plus self-test cases.
- `kit/contracts.md`, `variant-planner.md`, `variant-builder.md`,
  `integrations/lens/README.md` (D5, U3 gate doc): prose points at the copy with
  the 25 MiB bound; README documents the support step and fail-closed gate.
- `integrations/lens/mockup-support.ts` (new, D7): `fetchLensSchema` with
  URL/status/snippet discovery errors, `checkMockupSupport` with
  deploy-Lens-first gaps, extra-compatible.
- `integrations/lens/commands/doctor.ts`, `upload.ts` (D7): `support` step and
  pre-read upload gate, both fail closed.
- `integrations/tests/lens-mockup-support.test.ts` +
  `fixtures/lens-schema/live.json` (new, D8): 12-case mocked matrix plus the one
  recorded live schema.

## Commands run (final head, unless noted)

- `bun test ./integrations/` — 292 pass, 0 fail. Seconds.
- `bun test ./integrations/tests/lens.test.ts ./integrations/tests/lens-mockup-support.test.ts` — 98 pass. Seconds.
- `bun test ./.claude/skills/_shared/libraries/static-http.test.ts` — 6 pass. Seconds.
- `bun verify-variant-parity.ts --check-mime .vtt .mp4 .ttf .exe` —
  `text/vtt`, `video/mp4`, `font/ttf`, `application/octet-stream`. Seconds.
- `bun integrations/lens/scripts/check-mockup-types.ts --self-test` —
  recorded-pass, mime-changed-names-extension, reorder-passes. Seconds.
- `bun integrations/lens/scripts/check-mockup-types.ts --rev 84f6433a3…` —
  fails `missing in Lens: .vtt`, exit 1 (exact-rev proof). Seconds.
- `bun run test:mockup-types-release` (live) — `mockup types match: 18 pairs`.
  Seconds.
- `bun run integration lens doctor` (live) — ok true, all five steps pass
  including `support: Lens supports all 18 copy types and the 26214400-byte
  limit`. Seconds.
- `bun run hooks:parity` — 23 pass. Seconds. `bun run contracts:verify` — ok
  (only pre-existing backlink warns). Seconds.
- `bun review-variants.mjs --self-test` — 18/18 pass incl. `ttf-allowed`,
  `exe-refused` (at U2 head; files unchanged since). Minutes (~3).
  Artifacts: worktree `.temp/homepage-variant-process/rendered-variant-review/`.
- `bun run test:variant-parity` — all fixtures pass (after U2 files). Minutes (~4).
- `bun test satellite-site-capture.test.ts` — 4 pass. 161 s.
- `bun test page-measure.test.ts page-measure-lifecycle.test.ts` — 7 pass. 161 s.
- `bun run test:lens-connector` — 7 pass. 33 s.
- Stale-list greps (`LENS_MOCKUP_EXTENSIONS`, `DISALLOWED_ASSET_EXT`,
  `const MIME`, old `10 MiB` prose) — no matches in owned consumers. Seconds.
- `tsc --noEmit` over touched TS files — clean except pre-existing TS2698 in
  untouched parity code and the repo-standard fetch-mock casts (no gate covers
  these files). Seconds.

## Done-criteria status

1. PASS: live release check matches 18 pairs at the stamped revision; copy-keys
   test pins `.mp4`/`.webm`/`.vtt`.
2. PASS: per-consumer tests admit `.vtt`/`.mp4`/`.ttf` and refuse `.exe` (shared
   rule named where the consumer emits messages); stale-list greps clean.
3. PASS: boundary tests accept 26214400 and refuse 26214401; oversize upload
   makes zero network calls.
4. PASS: self-test replay covers pass/fail-name/reorder; live run passes at the
   recorded rev and names `.vtt` at the pre-vtt rev; script contains no
   checkout read.
5. PASS: live doctor exits 0 with `support` ok (this run, final head).
6. PASS: 12-case support matrix covers missing-type stop, 403/malformed
   unknown, and extra-compatible pass for both doctor and upload paths, with
   zero POST/DELETE on every stop.
7. PASS: mixed-set upload test rejects with zero `fetch` calls and no artifact.

## Known limitations

- Release fetch proves the operator gh identity only; CI needs its own
  `contents:read` token for `Tamdoma/tamdoma-lens` (from plan).
- Unknown schema support fails closed: unreachable `/v1/schema` blocks upload
  even when Lens would accept (from plan).
- `.js` serves as `application/javascript` per Lens; no strict
  `text/javascript`-only client found in-repo (from plan).

## Unverified criteria

None.
