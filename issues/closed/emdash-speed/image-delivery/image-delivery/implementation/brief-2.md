# Brief 2: compare unwraps `/_image` to the original and adds the delivery check

## 1. Goal

Plan D3 + D4 (leaf `image-delivery`) in `.claude/skills/dev-build-emdash/scripts/lib/compare.ts`:

`capturePage`'s per-image rule: a served `src` resolving (via `new URL(src, href)`) to pathname `/_image` on the page's own origin is a transform. For it, the `href` search param is read once. If `href` resolves against the page URL to the same origin with a pathname starting `/_emdash/api/media/file/`, the original is fetched and its bytes' sha1 is `CapturedImage.sha1`; `CapturedImage.original` records the unwrapped href (the `new URL` pathname suffices, e.g. `/_emdash/api/media/file/orig.png`). `CapturedImage.size` stays the served rendition's byte count for the budget check.

`CapturedImage` gains three fields: `original: string | null`, `fetchFailed: boolean`, `deliveryFailed: boolean`.

Semantics the tests pin down:

- Transform with missing `href`, an `href` that does not parse as a URL part, or an `href` resolving off the media route (wrong pathname or different origin): `sha1` null, `fetchFailed: true`, `original: null` → `image-digest` fires. (A `/_image` src never falls back to served-byte digest.)
- Delivery probe (every non-`data:` src, both captures): fetch fails, non-2xx, or 200 bytes `sharp` cannot decode as an image → `deliveryFailed: true`. `compareImages` reports aspect `image-delivery` on the EmDash side (`ea`) when `ea.deliveryFailed`. Sharp is already imported in the unit test (`import sharp from "sharp"`, root devDependency `sharp@^0.35.4`) — use `sharp(buf).metadata()` or equivalent decode.
- `fetchFailed: true` whenever the image's digest source was not obtained: fetch threw, non-2xx, or (for transforms) the invalid-href cases above. `image-digest` fires when `ea.fetchFailed || ab.fetchFailed || ea.sha1 !== ab.sha1` — two failed fetches never compare equal. The detail keeps naming `ea.src` and may mention `fetchFailed`.
- `data:` srcs and empty srcs stay `sha1: null, fetchFailed: false` as before.
- A served-src URL that does not parse (`new URL` throws) is `fetchFailed: true, sha1: null`.
- `alt`, `image-dimensions`, `image-crop`, `image-size-budget` (served `size` only) keep their shapes; `image-delivery` applies only to `ea` (the EmDash capture).

Also update the file's header comment if it describes image digest semantics, and keep `CompareIssue`/`CompareCode` usage consistent (`aspect` is a free string — `image-delivery` needs no enum change; verify by grep).

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts` green, including: transform original-difference → `image-digest`; matching original → no `image-digest`/`image-delivery` and `original` recorded; delivery failures (500, non-image 200, corrupt bytes) → `image-delivery` only; missing/malformed/non-media `href` → `image-digest`; failed fetch either side → `image-digest` (never equal nulls).
2. `bun test ./.claude/skills/dev-build-emdash/test/unit/capture.test.ts` still green (structural image shape only).
3. `tsc --noEmit` on the file clean if the repo's existing typecheck covers it (`skills:typecheck` scope); at minimum `bun --check`/`bun build` or the bun test runs typecheck the file.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/lib/compare.ts` — `CapturedImage` (~line 23), `capturePage` image loop (~lines 95-122), `compareImages` (~lines 271-305), `originOf`, `sha1Hex`. Copy the file's existing naming/structural style (`x: x` object literals, `=== null` checks).
- `.claude/skills/dev-build-emdash/test/unit/compare.test.ts` lines 225-345 — the tests that must go green (do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `compare.ts` only. Interface changes: `CapturedImage` gains `original`, `fetchFailed`, `deliveryFailed` (all required, matching the test's `page()` defaults `original: null, fetchFailed: false, deliveryFailed: false`). No signature changes to `capturePage`/`comparePages`/`compareImages`.
- Prerequisites landed: none — wave 1. Owned paths: `compare.ts` (and its header comment) only.
- Fetch order for a transform: fetch the rendition (delivery + `size`) and the original (digest). Both use the same `try/catch → null` pattern already in the loop.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a red or wrong planned test is a mismatch returned to A.
- Do not touch `crawl-compare.ts`, `add-offer.ts`, `normalize.ts` or fixture/test fixtures — other units or A own them.
- Do not apply `image-delivery` to the approved side (`ab`) — the tests assert it only on `ea`.
- Do not add retries, timeouts or logging beyond the existing `try/catch → null` pattern.
- Return a mismatch with evidence instead of changing an interface; the exception is a revised brief from A authorizing that change. Restated: scope and interface changes go back to the plan author, never into the diff.

## 6. Ordered steps

1. Read `compare.ts` and the test block; update `CapturedImage` and the capture loop (fetch rendition + original per the semantics above).
2. Update `compareImages`: `image-digest` rule includes `fetchFailed`; add the `image-delivery` issue on `ea.deliveryFailed`.
3. `bun install --frozen-lockfile --backend=copyfile` in the worktree, then run both targeted tests (section 7) until green.
4. Commit with message `feat(image-delivery): compare unwraps /_image originals and checks delivery` (no test-file changes).

Advisory size: 1 file (~80 lines touched), under 20 turns.

## 7. Commands

Targeted tests only:

- `bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts`
- `bun test ./.claude/skills/dev-build-emdash/test/unit/capture.test.ts`

Keep kept output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

Both test files green; commit id returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
