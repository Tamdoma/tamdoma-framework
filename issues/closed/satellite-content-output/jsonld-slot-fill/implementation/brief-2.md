# Brief 2 — audit refuses content-weaver markers on package sites (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/jsonld-slot-fill-u2` (detached at the leaf HEAD). Install with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` first.

## 1. Goal

`check-schema-validity` refuses a package site's built HTML that still carries `content-weaver:` text, naming the site, page and the repin target (newest frozen renderer). Pooled sites are not scanned. Plan decision D5; brief done-criterion 5.

## 2. Acceptance criteria

- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only schema-validity` passes: three committed cases — "refuses a package site whose dist carries content-weaver" (currently red: `runNamedCheck did not halt`), "passes a marker-free package dist", "does not scan a pooled site carrying markers" (green already, must stay green).
- `bun run hooks:typecheck` green.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `checkSchemaValidity` (~line 1613; takes `siteRoot, siteId, config, handoff`), `siteDist` (917), `htmlFiles` (943), `AuditHalt` (280), `buildRecordPath` (imported from `../../_shared/libraries/build-record`), `resolveRepoPathField` import.
- `.claude/skills/test-audit-satellite-network/scripts/chrome-repeat.ts` — the sibling-module pattern: imports `AuditHalt` from `./audit-core` and `hasSitePackage` from `../../_shared/libraries/site-design`.
- `.claude/skills/_shared/libraries/site-design.ts` — `hasSitePackage(siteRoot)` (line ~171: package = `05-design-system/site-design/manifest.json` exists).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `repoRoot()` (113).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the three cases near the end (~lines 6040–6085): `markerLd` injected into `07-build/dist/index.html`, `writeSiteDesignManifest` writes `{manifest_version: 2}` (makes `hasSitePackage` true), halt must be `AuditHalt` code `JSON_LD_MARKER_UNRESOLVED` with message containing `site-1`, `index.html` or `/`, and matching `/1\.\d+\.\d+/`.
- `.claude/skills/dev-render-satellite/renderers/` — directory of frozen versions; repin = semver max.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

- New `.claude/skills/test-audit-satellite-network/scripts/jsonld-markers.ts`:
  - `export function checkJsonLdMarkers(siteRoot: string, siteId: string): void`
  - Gate: `if (!hasSitePackage(siteRoot)) return;`
  - Scan every `.html` file under `siteRoot/07-build/dist` (replicate the small `walkFiles`/`htmlFiles` walk — audit-core's copies are private; copy the pattern, don't export them) for the literal substring `content-weaver:`.
  - First hit → `throw new AuditHalt('JSON_LD_MARKER_UNRESOLVED', '<siteId>: <html path> still carries a content-weaver marker; repin to renderer <newest>' )` where `<newest>` = the semver-max directory name under `join(repoRoot(), '.claude/skills/dev-render-satellite/renderers')` (names are `\d+\.\d+\.\d+`; compare numerically). If a `build-record.json` exists (`buildRecordPath` from `_shared/libraries/build-record`), name the recorded `renderer_version` as the current pin too — e.g. `rendered by 1.13.1, repin to 1.13.2`. Message must contain siteId, the dist-relative page path, and a `1.x.y` version.
  - Import `AuditHalt` from `./audit-core` exactly as `chrome-repeat.ts` does.
- `audit-core.ts`: import `checkJsonLdMarkers` from `./jsonld-markers` and call it as the first statement of `checkSchemaValidity(siteRoot, siteId, config, handoff)` — before `identityBindingFor` runs inside the file loop (the planted fixture ld+json carries no `_identity_binding_hash`, so order is what makes the refusal fire; placing it at the top keeps it before every other halt and covers both `runPerSite` and `runNamedCheck` callers).
- No test edits — the cases are committed. No SKILL.md change unless a check list in `.claude/skills/test-audit-satellite-network/SKILL.md` names per-check behavior; if a checks list exists add one line for `JSON_LD_MARKER_UNRESOLVED`, else none.

## 5. Do-not, reasons and exceptions

- Do not modify `run-fixtures.ts`, `chrome-repeat.ts`, `checkSchemaValidity` internals beyond the one call, or any schema-validity logic — the criteria file is committed and its other assertions must hold. Exception: none.
- Do not scan pooled sites (`hasSitePackage` false → return; the pooled fixture carries the same marker and must keep passing). Do not scan non-HTML dist files.
- Do not widen the gate: no sitemap parsing, no ld+json parsing — a substring scan only; the planted marker sits inside a `<script type="application/ld+json">` block but `content-weaver:` anywhere in dist HTML is the defect.
- Do not add config, outputs, or report-writing — this check throws like `checkLocalQaSchema`.
- Restating: exactly one new module + one call line (+ optional SKILL.md line); a mismatch returns evidence, not scope changes.

## 6. Ordered steps

1. Read the three committed cases and `checkSchemaValidity`. (criterion: correct call site)
2. Write `jsonld-markers.ts`; add the call + import in `audit-core.ts`.
3. `akrogon run-check --name jsonld-markers -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only schema-validity` — iterate until all three pass.
4. `bun run hooks:typecheck`.
5. Commit.

Advisory size: 2 files, under 25 turns.

## 7. Commands

- `akrogon run-check --name jsonld-markers -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only schema-validity`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

The three cases pass on your commit; `hooks:typecheck` green; four lines filled in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
