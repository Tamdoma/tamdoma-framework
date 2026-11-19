# Wrangler config (#700)

## Question

Q1. How does `validateWrangler` read a Wrangler config?

Q2. Where does the config come from when the extension runs the verifier?

### Carries

- Signposts 2a to 7a. `validateWrangler` stays: it is the only pre-deploy owner of the static-assets property (no Worker entry, `assets.directory` = dist, no `run_worker_first`), and all slots agree.

## Findings

Merged notes: slots/map-merged.md. Rebuttals: slots/rebuttal-{B,C,D,E}.md.

- Reproduced at HEAD (A,B,C,D,E): a valid `wrangler.toml` throws at `verify-redirect-continuity.ts:218`, exit 1, no report. Valid JSONC with trailing commas also throws (D, E).
- better-than-training · Wrangler configuration docs (https://developers.cloudflare.com/workers/wrangler/configuration/, read 2026-11-18): Wrangler 3.91.0 and later read `wrangler.json`, `wrangler.jsonc` and `wrangler.toml`, with no precedence order stated. `main` is optional for assets-only Workers.
- better-than-training · Bun v1.3.6 release notes (https://bun.com/blog/bun-v1.3.6, via search 2026-11-18): `Bun.JSONC.parse` first shipped in 1.3.6. The framework floor is `package.json:251` `>=1.3.4`. `admin-factory-update` refuses a running Bun below an incoming `engines.bun` (`.claude/skills/admin-factory-update/scripts/root-files.ts:602-608`), so raising the floor blocks updates on older hosts. Whether `Bun.TOML` exists at 1.3.4 is unobserved. A's bunx probe of Bun 1.3.4 was refused by the harness.
- `.claude/extensions/redirect-continuity/extension.yaml:66` hard-codes `wrangler_config_path: website/wrangler.jsonc`. A TOML-only site on the default path fails as "Declared Wrangler config is missing" (C,D,E).
- The verifier's existing executable caller is `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` (Wrangler cases near `:605-619`), run by `package.json:43` `test:redirect-continuity:fixtures` (B,C,D).
- Proof P1 (free, recorded below): smol-toml and jsonc-parser parse synthetic configs.

### Proof P1

- operation: parse a Wrangler TOML and JSONC config with the lockfile's `smol-toml` and `jsonc-parser`
- command: `bun ./.probe-seo-audit-a.ts` run from the framework root (temporary file, removed after), script copy at /tmp/seo-audit-a/probe.ts
- inputs: synthetic TOML (`name`, `compatibility_date`, `[assets] directory = "./dist"`, `run_worker_first = ["/api/*"]`), synthetic JSONC (line and block comments, a trailing comma, a `//` inside a string), broken TOML, broken JSON
- identity: local user, no credentials
- version: Bun 1.4.4, smol-toml 1.8.0 (`bun.lock:1644`), jsonc-parser 3.3.1 (`bun.lock:1252`), framework HEAD e2592cf56
- date: 2026-11-18
- result: TOML parsed to `{"name":"example-site","compatibility_date":"2026-06-10","assets":{"directory":"./dist","run_worker_first":["/api/*"]}}`. JSONC parsed with 0 errors and the string kept intact. Broken TOML threw `Error`. Broken JSON returned 1 parse error.
- cleanup: the temporary probe file was removed from the repo root. `git status` shows no new file.
- limits: not run on Bun 1.3.4. Both libraries are plain JavaScript with no Bun API, so the engine floor does not apply, but that was not observed. Real client `wrangler.toml` files were not read (the Doctor Lanna checkout's `website/` is empty).

## Taken

A's pick under full autopilot, not operator words: `1a 2a`.

- 1a. `validateWrangler` parses by extension: `.toml` with `smol-toml` `parse`, `.json` and `.jsonc` with `jsonc-parser` `parse` (trailing commas allowed, any parse error a failure). Any other extension is a report error naming the path. `smol-toml` and `jsonc-parser` are declared in `package.json` `dependencies` at the lockfile versions. `stripJsonComments` is deleted. Every read or parse failure becomes an `errors[]` entry naming the path and the parser message, so the coverage report is always written. A config with no `assets` table gets an error that names the required static-assets shape (`[assets] directory` pointing at the dist folder) as the recovery. The three existing field rules stay as they are. Decided by fewest moving parts and the engine-floor evidence. Rejected 1b (native `Bun.TOML` and `Bun.JSONC`): `Bun.JSONC` is newer than the floor, and raising the floor blocks factory updates.
- 2a. An explicit `--wrangler-config` path still wins. Without it, the verifier looks for `wrangler.json`, `wrangler.jsonc` and `wrangler.toml` in the dist folder's parent directory. None found is a recorded skip in the report, saying the static-assets shape was not checked. One found is checked. More than one is an error naming the files. `extension.yaml:66` drops the hard-coded `wrangler_config_path`. The subroutine `redirect-continuity.md` input text says so. Decided by signpost 5a: no dead end on TOML sites, and framework-built sites keep the check. Rejected 2b (remove the default only): framework-built sites would silently lose the check.
- Pitfalls removed: a crash with no report (parse failures become report errors, a done-criterion); a TOML site failing on the default path (discovery, a done-criterion run through the extension's normal invocation shape, B).
- Recorded only, not in this leaf: the `run_worker_first` array form passing (C,E), and `main` failing assets-only Workers that keep `_redirects` (D). Standing dissent: E would fix both here.

Correction 2026-11-18, A's, adopted from the final-shape check (slots/final-check-{B,C,D,E}.md), binding over 2a's wording where they differ:

- The leaf owns `.claude/skills/test-verify/schemas/redirect-coverage-report.schema.json` and adds one optional root property, `wrangler_config: { status: "checked" | "skipped", path?: string, reason?: string }`. No config found writes `status: "skipped"` with the reason, and the verdict stays PASS when the redirect evidence passes. The skip is never an `errors[]` entry (B,C,E).
- The parse result must be a plain object. `null`, an array or a scalar is a path-specific error, so the report is still written (B).
- `jsonc-parser` `parse` is called with `{ allowTrailingComma: true }` and a `ParseError[]`, and a non-empty error list is a failure. `parse` never throws (C, matching Proof P1).

### Proof K3

- operation: run the verifier's existing fixture runner and read the report schema the skip result extends
- command: `bun run test:redirect-continuity:fixtures` from the framework root; `grep additionalProperties .claude/skills/test-verify/schemas/redirect-coverage-report.schema.json`
- inputs: the runner's own fixtures
- identity: local user, no credentials
- version: framework HEAD e2592cf56, Bun 1.4.4
- date: 2026-11-18
- result: "Redirect continuity fixtures: 79 passed, 0 failed", exit 0. The schema sets `additionalProperties: false` at the root and in `coverage_basis`.
- cleanup: runner-managed temp files, `git status` clean
- limits: no case covers TOML, JSONC with trailing commas or config discovery yet. Those are the leaf's own cases.
