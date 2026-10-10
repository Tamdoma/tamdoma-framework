# Worker brief U3 — verifier fixture records

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/dist-root-binding-u3

## 1. Goal

Bring `.claude/skills/dev-build-astro/scripts/fixtures/**` projects up to the new completed-build contract so verifier self-tests keep passing once every verifier validates `dist_root` (plan D10: fixtures fabricate, never hash). Add the negative fixtures the reader's error contract needs.

## 2. Acceptance criteria

1. Every fixture project under `scripts/fixtures/**` that contains a built-output tree (a `dist/` directory with html/css/json) gets `<dist>/.build-origin.json` and `<project_root>/.build-published.json`. Both files carry `{ "site", "base", "built_root", "build_id", "built_at", "routes" }`; `build_id` is a literal stable string per fixture (e.g. `"fixture-verify-404-pass"`), identical in both files; `built_root` = the fixture's dist folder name/path string; `routes` = sorted pathnames matching the fixture's html files; `site`/`base` preserved or extended from an existing `.build-origin.json` where one exists.
2. Sitemap fixtures already have `dist/.build-origin.json` (`{"site":...,"base":...}`) — extend them to the full record shape; do NOT change `site`/`base` values (verify-sitemap derives expected URLs from them).
3. New negative fixtures under `scripts/fixtures/dist-root/` (own small group): `file-not-dir/` (a plain file named `out`), `empty/` (empty `dist/`), `foreign/` (project root with `.build-published.json` naming build_id `"build-new"` plus a populated `dist/` whose `.build-origin.json` carries `"build-old"`), `project-root-html/` (project root containing an unrelated `index.html` but no `dist/` — proves readers never fall back to the project root; also gets a `.build-published.json` pointing at a nonexistent `dist/` so the NOT_FOUND case is exercised). A `README.md` in `fixtures/dist-root/` is allowed (one line per fixture).
4. No fixture html/xml/css/json content changes beyond adding the two record files; self-test expectations in verifier scripts stay untouched (they change in wave 2).

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/fixtures/` — directory layout; `verify-404/`, `sitemap/`, `consent-lifecycle/`, `analytics-id/`, `archetype-intent/`, `h1-meta-content/`, `markdown-leak/`, `nav-closure/`, `schema-conformance/`, `font-delivery/`, `motion-coverage/`, `nonindexable-archetypes/`, `prune-sitemap-noindex/`, `verify-404/`, `script-execution-gate/`, `mockup-prefix/` (skip `mockup-prefix` — out of scope, self-test only, per design exclusion).
- `fixtures/sitemap/duplicate-loc/dist/.build-origin.json` — existing record (`{"site":"https://example.com","base":"/"}`) to extend.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: `.claude/skills/dev-build-astro/scripts/fixtures/**` only. Wave 2 verifiers call `assertDistRoot(projectPath, distRoot)` which requires both files (record inside dist, pointer at project root, equal `build_id`); your fixtures must satisfy that so `verify-*.js --self-test` stays green after migration. Fixture layout convention: `<fixture-name>/<dist>/...` where `<fixture-name>` is the project root the self-test passes as argv[0].

How to enumerate: `find .claude/skills/dev-build-astro/scripts/fixtures -type d -name dist` — every parent dir is a project root needing `.build-published.json`, every `dist/` needs `.build-origin.json`. If a fixture uses a non-`dist` folder name for built output, treat it the same way.

Record JSON for fixtures (literal build_id, deterministic):

```json
{"site":"https://example.com","base":"/","built_root":"<abs or relative path string>","build_id":"fixture-<name>","built_at":"2026-01-01T00:00:00.000Z","routes":["/", ...]}
```

`routes` = pathname per html file (`index.html` → `/`, `about.html` → `/about`, `nested/index.html` → `/nested`); exactness matters only where a verifier reads `routes` (none do yet — keep it honest anyway).

## 5. Do-not, reasons, exceptions

- Do not edit any verifier `.js`, `verification-gates.json`, `test/`, or `_shared` file — wave 2/3 own them.
- Do not touch `fixtures/mockup-prefix/` — mockup tooling excluded.
- Do not fabricate `build_id` by hashing — literal strings; the reader compares equality only.
- Do not delete or alter existing fixture content; only add the two JSON files (plus new negative dirs).
- Reasons/exceptions restated: correctness of site/base matters to sitemap URL derivation; hashing fixtures is wasted work (D10); scope beyond `fixtures/` needs a mismatch return.

## 6. Ordered steps (~40+ small files, mostly mechanical)

1. `find` all `dist/` dirs under `scripts/fixtures/`; script the two-file write per fixture (a throwaway `bun -e`/`node -e` is fine — delete it after). Derive `routes` from html filenames.
2. Extend sitemap `.build-origin.json` files in place (keep site/base values).
3. Create `fixtures/dist-root/` negative set.
4. Spot-verify: `node -e "const r=require('./.claude/skills/dev-build-astro/scripts/lib/dist-dir.js'); ..."` will only work after U1 lands — instead self-check with `node -e` that every fixture `dist/` has a parseable `.build-origin.json` with `build_id` equal to the sibling project's `.build-published.json` `build_id`.

## 7. Commands

```bash
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```
AKROGON_BASE=10aedf84ce91d1162fa8ce99663f217f79c4ccd1 (export it). Run from the worktree root.

## 8. Done-when, evidence, report

Committed on top of HEAD. Files under `fixtures/` match the test-file rule → commit message ends with `Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/** adds .build-origin/.build-published records + dist-root negative fixtures (leaf plan D10); no existing expectations changed` (single trailer covering the batch). Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
