# Plan: mockup-type-authority

Debate off; synthesized directly from brief.md and design.md against the live checkout.

## Decisions

- **D1 — One .ts copy, stamped revision, 25 MiB constant.** New `integrations/lens/mockup-types.ts` exports `LENS_MOCKUP_CONTENT_TYPES: Record<string, string>` (18 pairs, Lens order), `LENS_MOCKUP_TYPES_SOURCE_REVISION: string`, and `LENS_MOCKUP_MAX_FILE_BYTES = 26214400`. Content equals Lens `packages/shared/src/mockupPath.ts` at `LENS_MOCKUP_TYPES_REVISION` (Lens leaf deployed `9b5f6a4`; worker resolves the full sha with `git -C <lens-repo> rev-parse 9b5f6a4^{commit}` and stamps it as the literal, never printing `.env` values). `LENS_MOCKUP_MAX_BATCH_FILES` (200) and `LENS_MOCKUP_MAX_BATCH_BYTES` (52428800) stay in `shared.ts`.
- **D2 — Upload pre-validation reads the copy.** `shared.ts` deletes `LENS_MOCKUP_EXTENSIONS`; `validateMockupFile` checks the extension against `Object.keys(LENS_MOCKUP_CONTENT_TYPES)` and size against the copy limit. Refusal reasons name the shared rule: `unsupported extension ".exe" (not in LENS_MOCKUP_CONTENT_TYPES)` and `file is N bytes, over the 26214400-byte per-file limit (LENS_MOCKUP_MAX_FILE_BYTES)`. `shared.ts` re-exports the limit for existing importers. Zero-network behavior unchanged: `prepareUpload` runs before session exchange.
- **D3 — Serving MIME maps read the copy.** `static-http.mjs` and `verify-variant-parity.ts` replace their `MIME` literals with the imported copy (Bun resolves `.ts` from `.mjs`; both run under Bun). Effect: `.js`/`.mjs` become `application/javascript; charset=utf-8`, `.json` gains `; charset=utf-8`, `.vtt`/`.mp4`/`.webm`/`.ttf` served from the copy, `.otf` falls back to `application/octet-stream` (no entry, still served as bytes). No other map remains in either file.
- **D4 — review-variants generic admission replaces the deny list.** `review-variants.mjs` deletes `DISALLOWED_ASSET_EXT`; `disallowedFiles` returns `assets/` files whose lowercased extension is not a key of the copy. `.otf`/`.eot` stay flagged, `.ttf` becomes allowed. The `otf-asset` self-test case still passes; add a `ttf-allowed` case (a `.ttf` under `assets/` absent from `disallowed_files`) and an `exe-refused` case (a `.exe` present).
- **D5 — Prose points to the copy, never inlines it.** `contracts.md:44,75`, `variant-planner.md:207`, `variant-builder.md:84`, `README.md:141` replace enumerated extension lists and `10 MiB` with: allowed extensions are exactly the keys of `LENS_MOCKUP_CONTENT_TYPES` in `integrations/lens/mockup-types.ts` (Lens revision recorded there), each file at most 25 MiB (26,214,400 bytes). Batch bounds 200 files / 50 MiB unchanged. Font gate (`check-font-delivery.ts:35`, `variant-planner.md:209`) and photo copier (`media-asset-preparation.md:142-149`) untouched.
- **D6 — Release check fetches by exact revision, compares as a set.** New `integrations/lens/scripts/check-mockup-types.ts`, CLI: `bun integrations/lens/scripts/check-mockup-types.ts [--rev <sha>] [--recorded <file>]`. Default rev is the copy's `LENS_MOCKUP_TYPES_SOURCE_REVISION`; fetch is `gh api -H "Accept: application/vnd.github.raw" "repos/Tamdoma/tamdoma-lens/contents/packages/shared/src/mockupPath.ts?ref=<sha>"` (operator gh identity, as the 2026-10-06 door proof). Parse extracts the `MOCKUP_CONTENT_TYPES` literal pairs; compare is order- and prose-insensitive. Pass prints the pair count; fail names each missing/extra/mismatched extension and exits 1. `--recorded` replays a saved fetch body for offline tests; no filesystem fallback to a neighboring checkout ever. `package.json` gains `test:mockup-types-release` running the script; it is not added to `framework:verify:core` (release-only, needs network + gh).
- **D7 — Live support check in doctor and upload, fail closed.** New `integrations/lens/mockup-support.ts` exports `checkMockupSupport(copy, schema): { ok, missing[] }` plus a `fetchLensSchema(baseUrl, basePath)` doing unauthenticated `GET /v1/schema` (public today; same call doctor already makes). `doctor.ts` adds a `support` step after `schema`: every copy extension present with equal MIME and `limits.mockupMaxFileBytes >= 26214400`, else `ok: false` naming the missing type or short limit plus `deploy Lens first`. `upload.ts` calls the same check at the top of `executePreparedUpload`, before remote list/upload/prune. Failed (non-200), denied, or malformed discovery reports `GET <url> -> <status>: <body-snippet>; support unknown, repair access` and fails closed: doctor marks `support` failed, upload throws before any write. Extra Lens types or a larger Lens limit pass without touching the copy. Tests assert structured fields and the substrings `.vtt`/`deploy Lens first`/`support unknown`, never full sentences.
- **D8 — Cheapest sufficient tests per consumer.** `lens.test.ts`: copy keys admit `.vtt`/`.mp4`/`.ttf`, `.exe` refusal names the shared rule, boundary 26214400 passes / 26214401 fails, oversize upload makes zero network calls (existing `mockNoNetwork` pattern), mixed good+refused set uploads nothing. `static-http.test.ts`: `.vtt`/`.mp4`/`.ttf` served with copy MIME, `.exe` falls back to `application/octet-stream`. `verify-variant-parity.ts`: unit-level MIME lookup test (no browser) for the same four extensions; the Playwright self-test is not extended. `review-variants.mjs --self-test`: existing `otf-asset` plus new `ttf-allowed`/`exe-refused`. Release script test: recorded real fetch passes, one-MIME-changed fails naming the extension, reordered passes. Support test (`lens-mockup-support.test.ts`, new): one recorded live schema passes, hand-written `missing-vtt`/`forbidden-403`/`malformed`/`extra-compatible` edge inputs assert D7 behavior for both doctor and upload paths (upload asserts zero POST/DELETE via mocked fetch). Final grep proves no stale list: `LENS_MOCKUP_EXTENSIONS`, `DISALLOWED_ASSET_EXT`, and the old `10 MiB` mockup prose are gone from the owned consumers.

## Read-first paths

- `brief.md`, `design.md`, `readiness.yaml` in this leaf folder
- `integrations/lens/shared.ts:570-680` (pre-validation, batch split)
- `integrations/lens/commands/doctor.ts`, `integrations/lens/commands/upload.ts`
- `integrations/lens/index.ts`, `integrations/_runner.ts` (pre-session preparer order)
- `integrations/tests/lens.test.ts` (`mockNoNetwork`, upload mirror tests)
- `.claude/skills/_shared/libraries/static-http.mjs`, `static-http.test.ts`
- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts:35-70`
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs:40-90`
- `.claude/skills/design-create-mockup/kit/contracts.md:40-80`
- `integrations/lens/README.md:130-150`
- `docs/reference-index.md`, `.claude/skills/AREA.md`, `integrations/docs/README.md`
- `learnings/LESSONS.md` (2026-09-12 derived-list-duplication; 2026-09-30 prose-coupled tests; 2026-09-13 leaf-artifacts-authoritative-checkout)

## Interfaces added

- `integrations/lens/mockup-types.ts`: `LENS_MOCKUP_CONTENT_TYPES`, `LENS_MOCKUP_TYPES_SOURCE_REVISION`, `LENS_MOCKUP_MAX_FILE_BYTES`.
- `integrations/lens/mockup-support.ts`: `fetchLensSchema(baseUrl, basePath)`, `checkMockupSupport(copyTypes, copyLimit, schema)` returning missing items; consumed by `doctor.ts` and `upload.ts`.
- `integrations/lens/scripts/check-mockup-types.ts`: `--rev`/`--recorded` CLI above; `package.json` script `test:mockup-types-release`.
- `GET /v1/schema` consumed shape: `mockupContentTypes: Record<string,string>`, `limits: { mockupMaxFileBytes: number }` (extra fields ignored).

## Checklist

### Wave 1

- **U1 — Copy, pre-validation, release check.** Owns `integrations/lens/mockup-types.ts` (new), `integrations/lens/shared.ts`, `integrations/tests/lens.test.ts`, `integrations/lens/scripts/check-mockup-types.ts` (new), `integrations/tests/fixtures/lens-mockup-types/recorded.ts` (new, one real `gh api` fetch body with source/date/command header) and `package.json` (one script line). Changes: D1, D2, D6, D8 (lens.test.ts parts, release replay cases, stale-list grep). Shared test resource: none. Depends on: nothing. Note: stamp the revision via `git rev-parse 9b5f6a4^{commit}` in the Lens repo; never read or print `.env` values.

### Wave 2

- **U2 — Serving maps, review admission, prose.** Owns `.claude/skills/_shared/libraries/static-http.mjs`, `.claude/skills/_shared/libraries/static-http.test.ts`, `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts`, `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`, `test/variant-review-fixtures/ttf-allowed/` + `exe-refused/` (new), `.claude/skills/design-create-mockup/kit/contracts.md`, `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md`, `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md`, `integrations/lens/README.md`. Changes: D3, D4, D5, D8 (consumer parts). Shared test resource: none. Depends on: U1 (imports the copy).
- **U3 — Live support check.** Owns `integrations/lens/mockup-support.ts` (new), `integrations/lens/commands/doctor.ts`, `integrations/lens/commands/upload.ts`, `integrations/tests/lens-mockup-support.test.ts` (new), `integrations/tests/fixtures/lens-schema/live.json` (new, one real `curl /v1/schema` body with source/date/command header; edge fixtures inline as hand-written allowed inputs). Changes: D7, D8 (support parts) plus the one live `bun run integration lens doctor` run for criterion 5. Shared test resource: live production Lens `/v1/schema` (read-only). Depends on: U1 (imports the copy).

## Docs affected

- `kit/contracts.md` — replace the enumerated `assets/` list and both `10 MiB` lines with the copy pointer and 25 MiB.
- `variant-planner.md` — replace the Step 10 allowlist line with the copy pointer and 25 MiB; the `.otf` halt line stays.
- `variant-builder.md` — replace the output-contract `assets/` line with the copy pointer and 25 MiB.
- `integrations/lens/README.md` — replace the pre-validation paragraph's list and `10 MiB` with the copy pointer and 25 MiB; document the `support` step and fail-closed upload gate.
- No other agent or human doc is affected.

## Acceptance evidence per criterion

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
| --- | --- | --- | --- | --- |
| 1 (copy equals Lens at revision, has mp4/webm/vtt, records revision) | `bun run test:mockup-types-release` live (default rev from copy) passes; `bun test ./integrations/tests/lens.test.ts` copy-keys case | wrong pairs, missing video/vtt entries, wrong stamped sha | seconds | any change to the copy, the release script, or the Lens source |
| 2 (consumers admit .vtt/.mp4/.ttf, refuse .exe naming shared rule, no other list) | `bun test ./integrations/tests/lens.test.ts`, `bun test ./.claude/skills/_shared/libraries/static-http.test.ts`, `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` MIME lookup, `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test`, plus the D8 stale-list grep | divergent list, lost .ttf admission, silent .exe acceptance | minutes (review self-test runs browsers) | any change to a consumer or its test |
| 3 (26214400 accept, 26214401 refuse before network) | `bun test ./integrations/tests/lens.test.ts` boundary + `mockNoNetwork` oversize-upload cases | wrong constant, off-by-one, network before validation | seconds | any change to `shared.ts`, the copy, or upload prepare |
| 4 (release check: pass at rev, MIME-change fails naming ext, reorder/prose pass, exact-rev fetch, no checkout read) | release script `--recorded` replay cases in U1 tests (pass/fail-name/reorder) + one live `bun run test:mockup-types-release` in-leaf | order-sensitive compare, prose-sensitive compare, fallback to local files | seconds | any change to the release script or its fixtures |
| 5 (live doctor reports full support) | `bun run integration lens doctor` from the worktree on the final commit (read-only) | copy/Lens drift, limit shortfall, discovery regression | seconds | final commit; rerun after any copy or doctor change |
| 6 (missing .vtt stops with deploy-Lens-first; 403/malformed report URL/status/response, unknown; extra passes) | `bun test ./integrations/tests/lens-mockup-support.test.ts` (doctor + upload paths, mocked fetch asserting zero POST/DELETE on stop) | fail-open upload, vague errors, copy widened by Lens extras | seconds | any change to support check, doctor, or upload |
| 7 (refused set uploads and prunes nothing, offline, no write) | `bun test ./integrations/tests/lens.test.ts` mixed-set zero-network case (no `fetch` calls, no artifact write) | half-uploaded mockup, prune after failed validation | seconds | any change to upload prepare or validation |
| Leaf checks | `bun run hooks:parity && bun run contracts:verify` | enforcement or contract drift from consumer/prose edits | minutes | any change in the leaf |

## Constraints and notes

- Credential check 2026-10-08: `akrogon status mockup-type-authority` shows no `Missing:` lines, so `LENS_PROJECT_API_KEY_PROD`, `LENS_PROJECT_ID_PROD`, and `LENS_MOCKUP_TYPES_REVISION` are present; no human-only blocker. The live doctor key is consumed only inside the `bun run` process; reports print statuses and paths, never values.
- No grants needed: the leaf's live calls are read-only (`GET /v1/schema` via doctor/curl, `gh api` fetch of one Lens source file). No Lens write, deploy, or prune runs.
- Restart boundaries (live steps are read-only): rerun `bun run integration lens doctor` and `bun run test:mockup-types-release` at the final commit; no cleanup needed.
- The plan adds no `merge_checks` and no whole-suite run; criterion proofs use the leaf's own tests plus `hooks:parity` and `contracts:verify`.
- No brief/design conflict: the Taken lines agree on ownership, semantic compare, fail-closed discovery, and extra-compatible support. One line drift noted: the `.ttf` ban is at `review-variants.mjs:48` today, not `:46`.
- Open limitations preserved: (1) the release fetch proves the operator gh identity only; CI needs its own `contents:read` token for `Tamdoma/tamdoma-lens`. (2) Unknown schema support fails closed, so an unreachable `/v1/schema` blocks upload even when Lens would accept. (3) Serving `.js` as `application/javascript` follows Lens; strict `text/javascript`-only clients were not found in-repo.

## Implementation notes (2026-10-08)

- Refines D8 (verify-variant-parity test): the script top-level awaits a Playwright import and calls `main()` on load, so importing it in a unit test launches a browser. Instead the script gains a `--check-mime <ext...>` flag that prints `ext=MIME` per argument from the imported copy (`application/octet-stream` fallback) and exits before any browser code. U2 proves the four extensions through that flag.
- Refines D6/D8 (release script test): the script carries `--self-test` (repo pattern from `check-font-delivery.ts`) covering recorded-pass, one-MIME-changed fails naming the extension, and reorder passes, all through `--recorded` bodies. The recorded fixture keeps a header comment with source URL, capture date, and the exact `gh api` command.
