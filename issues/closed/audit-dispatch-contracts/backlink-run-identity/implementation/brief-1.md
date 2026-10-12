# Worker brief 1 (U1) — run-identity resolver + manifest-init scripts

## 1. Goal

Create two TypeScript CLI scripts under `.claude/skills/test-audit-backlink-portfolio/scripts/` (plan decisions D1–D3, D6–D7):

1. `resolve-run-identity.ts` — derives `site_slug`/`run_id` for a backlink audit run. New-audit mode derives the slug from a target URL and mints a run ID; resume mode reads both from an existing manifest. Read-only in every mode.
2. `init-run-manifest.ts` — creates the per-run workspace `seo/<site_slug>/backlink-pulls/<run_id>/raw/` plus the skeleton `manifest.json` bound to the supplied identity; refuses an existing manifest unless `--resume`, and `--resume` verifies the recorded identity.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts --root <dir> --target-url <url> [--site-slug <s>] [--run-id <id>]` prints `{"site_slug": ..., "run_id": ...}` JSON on stdout and exits 0.
2. `bun .../resolve-run-identity.ts --manifest <path>` prints the identity recorded in that manifest and exits 0.
3. Failure exits are non-zero with the named reason printed to stderr: `RUN_FOLDER_OCCUPIED` (new mode, `seo/<slug>/backlink-pulls/<run_id>/manifest.json` already exists), `MANIFEST_IDENTITY_MISMATCH` (resume: manifest `site_slug`/`run_id` disagree with its path), `MISSING_TARGET_VOCABULARY` (new mode only), `INVALID_TARGET_URL`, `SITE_SLUG_OVERRIDE_REJECTED`, `MANIFEST_NOT_FOUND`, `MANIFEST_UNPARSEABLE`, `USAGE` (bad/missing args).
4. New mode checks `<root>/seo/<site_slug>/target-vocabulary.yaml` after deriving the slug and before printing; when absent it prints `MISSING_TARGET_VOCABULARY` plus the exact expected path and the template YAML (keys `brand_tokens`, `service_tokens`, `body_scrape_sentinels`, `location_tokens`, `competitor_domain_tokens` empty arrays, `cluster_taxonomy` scaffolded from the Default Fallback Taxonomy in `subroutines/analysis/anchor-cluster-keywords.md`), and writes nothing. Resume mode does not check vocabulary.
5. `init-run-manifest.ts --root <dir> --site-slug <s> --run-id <id> --target-url <url> [--setup-fields-json '<json>'] [--resume]`: creates `raw/` and `manifest.json` skeleton; existing manifest without `--resume` → `MANIFEST_EXISTS`, byte-identical; `--resume` with matching identity → exit 0, manifest untouched; `--resume` with mismatched `site_slug`/`run_id` → `IDENTITY_MISMATCH`, manifest untouched. Prints the manifest path on success.
6. The planned tests pass: `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/run-identity.test.ts ./.claude/skills/test-audit-backlink-portfolio/scripts/test/init-run-manifest.test.ts`.

## 3. Read-first list

- `.claude/skills/test-audit-backlink-portfolio/libraries/url-normalisation.md` — the slug rule, transcribed verbatim into the resolver.
- `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` — repo CLI style: `#!/usr/bin/env bun` not used; plain module with arg parsing; look at its halt/error conventions.
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/run-identity.test.ts` and `init-run-manifest.test.ts` — the exact CLI contract the tests exercise (spawn `bun <script>` with `cwd: repoRoot`).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md` — step 4's manifest skeleton fields (the init script writes exactly these).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md` — Default Fallback Taxonomy for the template scaffold.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

New files only: `scripts/resolve-run-identity.ts`, `scripts/init-run-manifest.ts`. Nothing else may change. These scripts are invoked by `Bun.spawnSync(['bun', script, ...args])` — they must be runnable modules (no export contract needed), use only Node/Bun stdlib (`node:fs`, `node:path`, `node:crypto`).

Resolver spec (D1–D3, D7):

- Args: `--root <dir>` + `--target-url <url>` + optional `--site-slug`, `--run-id` (new mode); or `--manifest <abs-or-relative path>` (resume mode). Anything else → `USAGE`.
- Canonicalization (transcribe `libraries/url-normalisation.md` rules 1–10): protocol-relative → `https:`; bare host → `https://`; parse host only (ignore path/query/fragment/credentials/port); lowercase; strip one leading `www.`; strip trailing dots; reject IP literals and non-Punycode (U-label) domains → `INVALID_TARGET_URL`; `site_slug` = last two dot-segments of the host; canonical `target_url` = `https://<site_slug>/`.
- Override: accepted iff `host === override || host.endsWith("." + override)`; else `SITE_SLUG_OVERRIDE_REJECTED`.
- `run_id`: supplied `--run-id`, else mint `YYYY-MM-DDTHH-MM-SSZ-<8 hex>` (UTC `new Date().toISOString()` reformatted to `T09-00-00Z` shape plus `randomUUID()` tail — the fixture shape `2026-04-29T12-00-00Z` with a random suffix).
- New mode order: parse args → canonicalize → derive slug/override → check vocabulary file → mint/accept run_id → check `seo/<slug>/backlink-pulls/<run_id>/manifest.json` (refuse `RUN_FOLDER_OCCUPIED`) → print JSON.
- Resume mode: resolve manifest path; `site_slug`/`run_id` read from the file must equal the path's `seo/<site_slug>/backlink-pulls/<run_id>/manifest.json` tail segments (`MANIFEST_IDENTITY_MISMATCH` on disagreement); missing file → `MANIFEST_NOT_FOUND`; bad JSON or missing keys → `MANIFEST_UNPARSEABLE`.
- Writes nothing anywhere.

Init script spec (D6): `--root`, `--site-slug`, `--run-id`, `--target-url` required; `--resume` flag; `--setup-fields-json '<json-object>'` optional discovery fields. Manifest skeleton (same as `whole-skill-setup` step 4): `run_id`, `site_slug`, canonical `target_url`, `input_source: null`, `target_resolved_at: null`, `preflight_doctor_status: null`, `preflight_doctor_notes: null`, `toxicity_window_days: 90`, `target_site_tokens` block (empty token arrays), `disavow_justification.status: "unevaluated"`, plus `discovery` fields from `--setup-fields-json` (`competitor_pull_cap`, `competitive_lines`, `declared_competitors`, `serp_depth`, `max_discovery_units` merged under `manifest.discovery` when supplied). Writes via temp file + rename is not required here (target-resolution owns manifest mutation) — plain `mkdirSync`/`writeFileSync` is fine since the file must not exist.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file — the two test files are the leaf's committed proof; a red or wrong expectation returns a mismatch, because workers never touch planned tests. Exception: a revised brief from A.
- Do not touch any `.md`, frontmatter, or other file — other units own those paths, because concurrent workers would collide. Exception: none.
- Do not add dependencies, abstractions, config, or features beyond the spec — YAGNI per ponytail. Exception: a revised brief.
- Do not write files in resume mode or on any failure path — design 3a grants no new write authority. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read the two test files end to end; they are the contract. (~20 turns)
2. Write `resolve-run-identity.ts` per section 4. (~30 turns)
3. Write `init-run-manifest.ts` per section 4. (~25 turns)
4. Run `bun test` on both files; iterate until green.
5. Also sanity-run `bun .claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts` with no args → `USAGE` non-zero.

Advisory size: 2 new files, under 80 turns.

## 7. Commands

In your worktree, after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

```bash
AKROGON_BASE=2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9 && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/run-identity.test.ts ./.claude/skills/test-audit-backlink-portfolio/scripts/test/init-run-manifest.test.ts
```

## 8. Done-when, evidence and report

Both planned test files green; `hooks:parity` and `contracts:verify` green; one commit on top of the worktree HEAD with only the two new script files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
