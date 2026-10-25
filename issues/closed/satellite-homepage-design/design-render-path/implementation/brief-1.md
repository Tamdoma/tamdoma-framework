# Brief 1 — design-render-path U1: shared homepage-design module + build-record key

## 1. Goal

Create `_shared/libraries/homepage-design.ts` (manifest boundary parse + render-input hash) and add the `design` input-hash key to `_shared/libraries/build-record.ts`, so the committed test file passes. Plan decisions D1, D2, D3.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/_shared/libraries/homepage-design.test.ts` exits 0.
2. `bun test ./.claude/skills/_shared/libraries/build-record.test.ts` exits 0 (no regression).
3. `bun run skills:typecheck` still exits 0 for the files it covers.

## 3. Read-first

- `.claude/skills/_shared/libraries/build-record.ts` and `.claude/skills/_shared/libraries/build-record.schema.json` — the chrome precedent at build-record.ts:146-149 fills missing keys with EMPTY_SHA256.
- `.claude/skills/_shared/libraries/homepage-design.test.ts` — the contract (read it fully first; it pins every export name and behavior).
- `.claude/skills/write-satellite-content/scripts/home-display.ts` — boundary-parse style precedent.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Paths owned by this unit: `.claude/skills/_shared/libraries/homepage-design.ts` (new), `.claude/skills/_shared/libraries/build-record.ts`, `.claude/skills/_shared/libraries/build-record.schema.json`.

Exports the test pins (names exact):

- `HOMEPAGE_DESIGN_DIR` = `join("05-design-system", "homepage-design")`.
- `hasHomepageDesign(siteRoot: string): boolean` — manifest file exists.
- `class HomepageDesignHalt extends Error` carrying a `code` field; message contains the code.
- `parseHomepageDesignManifest(jsonText: string)` — strict parse: bad JSON or `manifest_version !== 1` throws `HomepageDesignHalt` with code `DESIGN_MANIFEST_VERSION`. Return type `HomepageDesignManifest` with at least `manifest_version`, `direction`, `palette` (record), `fonts` (array of `{family, role: "heading"|"body", fallback, source, version, licence, licence_path, files: {path, sha256}[]}`), `revision`, `repairs_used`, `acceptance`. Validate required fields; unknown manifest_version is the only version gate (don't validate revision/acceptance semantics).
- `homepageDesignHash(siteRoot: string): Promise<string>` — sha256 covering, in a fixed canonical order: manifest_version, direction, palette (canonical JSON — sorted keys), fonts[] entries (family, role, fallback, source, version, licence, licence_path, files[] path+sha256), home.html bytes, home.css bytes, every file under `fonts/` (bytes, sorted by relative path), and `04-content/home-display.json` bytes (when present). Excludes `revision`, `repairs_used`, `acceptance`, `binding-repair.json`. Site without a manifest returns `createHash("sha256").update("").digest("hex")`. Keep it simple: read each file, update one hash with a length-prefixed name+bytes per input; no need for a tree-hash library unless `_shared` already exports one that fits (`build-record.ts` has `treeHashOrEmpty` using a `treeHash` helper — reuse if it already walks dirs deterministically).

build-record.ts changes: add `design: string` to `BuildInputHashes`, add `"design"` to `INPUT_HASH_KEYS`, add `design: await homepageDesignHash(siteRoot)` to `currentBuildInputHashes`, extend the missing-key fallback in `parseBuildRecord` (`key === "design"` also defaults to EMPTY_SHA256 — the chrome precedent line), and add `"design": { "type": "string" }` to `input_hashes.properties` in `build-record.schema.json` (NOT required).

Prerequisites landed: none — this is wave 1. Downstream units import `parseHomepageDesignManifest`, `hasHomepageDesign`, `homepageDesignHash`, `HomepageDesignHalt`, `HomepageDesignManifest`.

## 5. Do-not

- Do not touch the test file — a planned test that is wrong is a mismatch back to A.
- Do not add schema validation for fields the tests don't require (keep the parse minimal but typed; no `any`).
- Do not hash the directory tree including binding-repair.json — the control fields exclusion is the criterion. Walk `fonts/` only plus the two fixed files.
- Return a mismatch with evidence instead of changing an interface; exception: a revised brief from A.
- Restated: mismatches come back, don't fix tests, don't widen scope.

## 6. Ordered steps

1. Read the test file end to end. Write `homepage-design.ts` (criteria 1).
2. Run the test; iterate until green.
3. Edit `build-record.ts` + `build-record.schema.json` (criteria 1, 2).
4. `bun test ./.claude/skills/_shared/libraries/build-record.test.ts`.
5. `bun run skills:typecheck` — only fix errors in your files.
6. Commit with a `feat(design-render-path):` message naming the new module and the build-record key.

Size: ~2 files new/edited + schema; under 25 turns.

## 7. Commands

- `akrogon run-check --name 'u1-hash' -- bun test ./.claude/skills/_shared/libraries/homepage-design.test.ts`
- `akrogon run-check --name 'u1-record' -- bun test ./.claude/skills/_shared/libraries/build-record.test.ts`
- `akrogon run-check --name 'u1-tsc' -- bun run skills:typecheck`

Run `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile` first if deps are missing.

## 8. Done-when, evidence and report

Green check lines for the three commands, commit id, and the report lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
