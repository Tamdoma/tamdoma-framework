# Map rebuttal, slot C: `emdash-launch-fleet`

Checked against `main` at `7197f08c06` and `issues/chart/emdash-launch-fleet/direct/` (2026-11-28).

## Charting observations by A
No disagreement. Verified P1–P5 against `direct/check-cf-read-probes-1795883620142-50684.log`, `direct/check-access-denial-shape-1795883647041-54724.log`, `.claude/skills/dev-build-emdash/kit/placeholder-worker/index.ts:8-15`, and `node_modules/emdash/src/astro/middleware/auth.ts:116`.

## Shared causes and proposed picks

- **S1** (one app root, `--repo` removal, `#906` `<appRoot>/.env`): No disagreement.
- **S2 `#901`** (`map-merged.md` S2 `#901` — `"8760h"` token duration instead of refresh in recovery):
  - **Objection**: P2 itself observed two orphaned framework gate tokens (`emdash-gate-emdash-upgrade-v1/v2.tamdoma.ai`) still sitting on `tamdoma-primary` since `2026-10-02` (`direct/check-cf-read-probes-1795883620142-50684.log:34-47`, `[primary: observed, 2026-11-28]`). Raising `createAccessServiceToken` duration from `"24h"` (`access-gate.ts:49,187`, pinned by `access-gate.test.ts:317` `[primary: code, 2026-11-28]`) to `"8760h"` turns every orphaned token and plaintext `access-gate.credentials.json` (`launch-core.ts:495`, `[primary: code, 2026-11-28]`) from a 24-hour window into a 1-year active Access credential. It also leaves `assertRecoveryProbesInert` (`launch-core.ts:985-1014`, `[primary: code, 2026-11-28]`) burning its 5-minute retry budget on any expired/revoked token and halting `"answered 401"` without naming token expiry. Calling `POST /access/service_tokens/{id}/refresh` inside `recoverGateClose` (keeping `"24h"`) is ~10 lines and already proven live by `#901` (`INTAKE.md:242`, `[intake, 2026-11-28]`).
  - **Concrete consequence**: Every abandoned/crashed gate token remains valid for a full year, and recovery still fails opaquely after 5 minutes on any expired or revoked token (including gates already open with 24h tokens).
- **S2 `#902`, `#903`, `#904`**: No disagreement (P5 resolved the placeholder-404 and `/_emdash/api`-401 constraints).
- **S3 (`#895`)**: No disagreement.
- **S4 (`#899`)**: No disagreement.
- **S5 (`#909`)** (`map-merged.md` S5 — ASCII-marker-only comparison AND deferred-throw `mark` instead of `finally`/cleanup stack):
  - **Objection 1 (HTML matching)**: Comparing only the ASCII marker in `run-acceptance.ts` leaves `proveServedPage` (`content-update.ts:848,853`, `[primary: code, 2026-11-28]`) doing raw `html.includes(s)`, which leaves **four other live call sites** broken on the exact same `&` / `'` / `"` HTML-escaping bug whenever real site copy has `&` or `'` (e.g., `"Pain & Vascular"`, `"Services & Care"`, `"Women's Health"`):
    1. `run-acceptance.ts:161` (`block-revert`: `present: [blockOld]`)
    2. `run-acceptance.ts:319` (`menu-revert`: `present: [menuOld]`)
    3. `verify-first-boot.ts:829` (check 4 revert: `present: [editable.oldValue]`)
    4. `spine.ts:572` / `run-content-fix-apply.ts` (`proveServedPage(url, expectStrings, ...)`)
    (All `[primary: code, 2026-11-28]`.)
  - **Concrete consequence 1**: Violates signpost 1a ("fix once at the layer that owns the invariant"). Any site whose first block text or first menu label contains `&`, `'`, or `"` still fails `block-revert`, `menu-revert`, first-boot check 4 revert, or `content-fix-apply`. A ~8-line single-pass HTML entity decoder in `proveServedPage` (`content-update.ts:845-855`) fixes every caller once.
  - **Objection 2 (revert mechanism)**: The premise ("between each write and its revert only non-throwing proofs and `mark` run") is **factually false** in `run-acceptance.ts:150-333` (`[primary: code, 2026-11-28]`): throwing calls sit between mutation and revert in **five of six steps**:
    - `block-edit`: `putEntry` (`:150`) -> `publishRevision` (`:151`, throws `ContentUpdateError`) before revert (`:159-160`).
    - `draft`: `POST /_emdash/api/content/pages` (`:169`) -> `publishRevision` (`:178`, throws) before `DELETE` (`:182`).
    - `add-block`: `putEntry` (`:200`) -> `publishRevision` (`:201`, throws) before revert (`:206-207`).
    - `image-change`: `POST /_emdash/api/media` (`:214`, uploads live `mediaId`) -> `getEntry` (`:219`), `if (imgBlock === null) throw` (`:267`), `putEntry` (`:283`), `publishRevision` (`:284`) ALL throw before revert (`:300-303`).
    - `menu-edit` / `setting-edit`: `if (...status !== "applied") throw` (`:314,327`) and `writeMenuItem`/`writeSiteSetting` throw on transport/HTTP failure.
    Also, continuing after a failed `mark` breaks `dev-build-emdash/test/first-boot.test.ts:800,812-821` (`[primary: code, 2026-11-28]`), which stubs `/_emdash/api/media` as `500` and asserts `runAcceptance` stops and throws `"draft-publish: draft not served"` rather than continuing to later mutations.
  - **Concrete consequence 2**: Deferring `mark`'s throw still leaves live site edits, temp pages, and uploaded media un-reverted whenever `publishRevision`/`putEntry`/`getEntry`/`:267` throws, and cascades later live mutations on top of an already-broken step. One LIFO `cleanups` stack run in `finally` (keeping `mark` fail-fast, catching revert errors without masking the primary throw) covers both `mark` failures and thrown errors across all 6 steps.
- **`#907`**: No disagreement.
- **`#908`** (`map-merged.md` `#908` — "write the test strings into the first non-empty string field of an existing block ... leave markdown-vs-plain-field split to the plan only if the round-trip read compares rendered HTML"):
  - **Objection**: Check 5 **already compares rendered HTML** on `main` (`verify-first-boot.ts:1027-1038`: fetches `GET base + "/" + slug` and asserts `served.text.includes(need)` for all 6 tokens `unicodeVal`, `multiFirst`, `multiSecond`, `tableVal`, `nestedVal`, `linkVal` `[primary: code, 2026-11-28]`). And the `run-acceptance` / `findEditable` heuristic (`verify-first-boot.ts:499-516`, `run-acceptance.ts:130-141`, `[primary: code, 2026-11-28]`) blindly grabs the first non-empty string key of block 0, which on real sites can be a URL (`cta_href: "/contact"`), an enum/variant (`variant: "dark"`), or a single-line heading that does not render markdown tables/lists/links or is not rendered verbatim into visible text.
  - **Concrete consequence**: Writing multiline markdown tables/lists/links into an arbitrary first string key of block 0 will false-fail `served.text.includes(...)` on valid sites (or push an unresolved design fork into plan time). Decide in the leaf contract: pick a non-URL/non-enum text field (preferring a markdown/rich-text block field from `seed/seed.json` when present) and assert markdown-rendered tokens only when the chosen field is markdown/rich text.
- **`#911`**: No disagreement.
- **`#891`**: No disagreement.

## Proposed split
- **Mild disagreement** (`map-merged.md` Proposed split item 4): Bundling `#911` (the red test currently failing on `main`, `launch-sequence.test.ts:1194`, `[primary: observed, 2026-11-28]`) inside leaf 4 (`launch-checks-fit-site`) alongside the non-trivial `#908` and `#909` rewrites delays turning `main` green until `#908` and `#909` finish and review, AND puts two concurrent leaves (3 and 4) in both `launch-core.ts` and `launch-sequence.test.ts`.
- **Concrete consequence**: Longer red-main window and avoidable merge conflicts in `launch-core.ts` / `launch-sequence.test.ts` if 3 and 4 run in parallel (not fatal, just unnecessary friction; keeping `#899`+`#911` separate or ordering 3/4 removes it).

## Pitfalls (merged)
No disagreement.
