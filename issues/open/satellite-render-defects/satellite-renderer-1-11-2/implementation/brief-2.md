# Brief U2 — front matter read with YAML semantics (plan D5, #383)

## 1. Goal

Replace `parseFrontmatter`'s line splitter in `scripts/site-dist.ts` with a js-yaml `load` parse plus typed required-key validation, keeping the signature, the `FM_RE` body capture and the `CONTENT_FRONTMATTER` halt code. Plan decision D5.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts` passes fully (planned tests, committed on HEAD; 9 red before your change).
2. `bun test ./.claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts ./.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts` stays green (both consume `parseFrontmatter` through `renderSiteDist`).

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `FM_RE` (line ~195), `parseFrontmatter` (~197), the `halt(siteId, code, message)` helper and `SiteRenderHalt`, the existing `js-yaml` import at line 20 (`import { dump as dumpYaml } from "js-yaml";`).
- `.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts` — the committed assertions you must satisfy, including message content (filename + key name, or parser message).
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `parseMarkdownDocument` already uses `yaml.load`; same library.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Only `scripts/site-dist.ts` changes:

- Extend line 20's import to also bring in `load as loadYaml` and `YAMLException` from `js-yaml`.
- `parseFrontmatter(raw, file, siteId)` keeps its signature and `{ fm: PageFrontmatter; body: string }` return; `body` stays `match[2]` verbatim.
- Parse `match[1]` with `loadYaml` inside `try`; catch `YAMLException` only → `halt(siteId, "CONTENT_FRONTMATTER", \`frontmatter parse failed in ${file}: ${(error as Error).message}\`)`.
- If the parsed value is not a non-null plain object (`typeof !== "object"` or `Array.isArray`) → `halt(siteId, "CONTENT_FRONTMATTER", \`frontmatter block in ${file} must be a mapping\`)`.
- For each of `slug`, `kind`, `url_path`, `title`, `meta_description`: `typeof value !== "string" || value.trim().length === 0` → `halt(siteId, "CONTENT_FRONTMATTER", \`frontmatter key ${key} missing or empty in ${file}\`)`.
- Extra keys pass through ignored; `return { fm: fm as unknown as PageFrontmatter, body: match[2] }`.

Owned paths: `scripts/site-dist.ts` only. Prerequisites: none. Shared resources: none.

## 5. Do-not, reasons and exceptions

- No test edits — committed tests belong to A; a test red after correct code is a returned mismatch, never a test fix. Exception: revised brief.
- Do not change `FM_RE`, body extraction, `collectSources`, `loadPhotos` or the `halt` signature — body bytes feed `photos.json` content hashes; any drift breaks `PHOTO_PLACEMENT_STALE` semantics (criterion 4). Exception: revised brief.
- Catch only `YAMLException` — a broad `catch` swallows programming errors the boundary must not own. No exception.
- No hand unescaping or per-key scalar guessing — js-yaml owns YAML semantics. No exception.
- Do not touch the three `SLUG_RE` readers in `photo-targets.ts`, `photo-gate.ts`, `homepage-design-render.ts` — the design keeps that residual. Exception: revised brief.

Reasons and exceptions restated: scope or interface changes return a mismatch with evidence; the only exception is a revised brief from A.

## 6. Ordered steps

1. Read the file slices and the committed test file.
2. Edit the import and `parseFrontmatter`.
3. Run setup once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` from the worktree root.
4. Run both criterion-2 commands; fix and re-run until green.
5. Commit `scripts/site-dist.ts` on the detached HEAD with a `fix(...)` message.

Advisory size: 1 file, under 15 turns.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` — setup, once.
- `bun test ./.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts`
- `bun test ./.claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts ./.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts`

Run every command from the worktree root. Output you keep goes through `akrogon run-check --name <label> -- <cmd>`; cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Both commands green and the change committed; return the commit ID and pasted command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
