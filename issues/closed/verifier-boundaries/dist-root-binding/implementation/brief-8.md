# Worker brief U8 — gates, runners, subroutine docs, mpa-navigation args

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/dist-root-binding-u8

## 1. Goal

Move every gate entry, runner, caller and doc to `dist_root` (plan D8/D9/D11). After this unit, `${dist_root}` flows: build publishes pointer → handoff `inputs.dist_root` → gate runner substitutes `--dist-root ${dist_root}` → verifier validates.

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/verification-gates.json`: add `"--dist-root", "${dist_root}"` to `args` of every built-output gate — `default-404`, `data-granularity`, `markdown-leak-dist`, `h1-meta-content`, `sitemap-shape`, `page-map`, `archetype-intent`, `nav-closure`, `consent-lifecycle`, `analytics-id-presence`, `schema-conformance`, `script-execution`, `architecture-compliance`. Leave `composition-coverage`, `motion-coverage`, `mockup-prefix` untouched.
2. `.claude/skills/dev-build-emdash/verification-gates.json`: replace every literal `"--dist-dir", "dist-emdash"` with `"--dist-root", "${dist_root}"`; `script-execution` entry keeps `gate-script-execution.ts` but its args gain `"--dist-root", "${dist_root}"`.
3. `.claude/skills/dev-build-emdash/scripts/run-gates.ts`: add `["--dist-root", "dist_root"]` to the passthrough list (same mechanics as `--composition-maps-path`).
4. `.claude/skills/dev-build-emdash/scripts/gate-script-execution.ts`: accept `--dist-root <abs>`; forward `--dist-root <value>` to `verify-script-execution.js` in place of whatever it passes for the dist today (check the spawn args — the verifier takes positional project + `--dist-root`; the gate currently relies on the verifier joining `project/dist`). Update its usage line.
5. `.claude/skills/dev-build-astro/test/mpa-navigation/run.js`: in the gates table (~:205-216) add `'--dist-root', distDir` to every dev-build-astro verifier entry that reads built output (all except `nonindexable-archetypes` self-test, `motion-coverage`, `mockup-prefix`; `astro-architecture` gets it too). `distDir` already resolves from the const at :12 (which a sibling unit flips to `dist-mpa` — read the actual const value at your HEAD; if still `dist`, leave the arg referencing the const, not a literal). After the build step, write a decoy `dist/` containing one unrelated `index.html` (tiny, `<title>decoy</title>`) so any reader ignoring `--dist-root` fails on foreign content.
6. Test updates: `dev-build-emdash/test/gates/run-gates.test.ts` — pass `--dist-root <project>/dist-emdash` to `run-gates.ts` invocations (the passthrough you added). `sitemap-emdash.test.ts` — replace `--dist-dir dist-emdash` with `--dist-root <project>/dist-emdash`. `script-execution-base-url.test.ts` — add `--dist-root` where the spawned verifier invocation needs a dist (check whether its scratch projects need `.build-origin.json`/`.build-published.json` record files — fabricate with literal `build_id` matching between the two files; `dist-emdash` fixture trees in gates fixtures already have records from wave 1).
7. Docs/manifests:
   - `dev-build-astro/SKILL.md` inputs.optional += `dist_root` (type path): "Absolute path of the published build root (from `.build-published.json`); required for built-output gates."
   - `subroutines/phases/post-build-gate.md`: inputs optional += `dist_root`; the Input table row; and the command blocks at ~:171-196 pass `--dist-root <dist-root>` to each built-output verifier. Also any `dist/.build-origin.json` wording at :179 updated to name the record fields.
   - `subroutines/phases/build-verify.md`: outputs += `dist_root` ("Absolute path of the built root; published record at `.build-published.json`"); the `dist/` checklist language at :144-167 updated to "built root (`dist_root`)".
   - `subroutines/phases/setup.md:78`: the build-origin copy line mentions it writes `dist/.build-origin.json` + `.build-published.json`.
   - `dev-build-astro/kit/README.md:537-542`: repair steps reflect the extended record (site/base plus built_root/build_id/built_at/routes; new pattern writes both files).
   - `dev-build-emdash/SKILL.md` inputs += optional `dist_root`; `kit/quickref.md` line 15 notes `crawl-compare.ts` writes the publish record into `dist-emdash` + project `.build-published.json`.

## 3. Read-first list

- `.claude/hooks/posttool/skill-completion.ts:493-507` (`resolveTemplateValue`: `${key}` resolves from `handoff.inputs`, empty strings filtered from argv — an absent `dist_root` passes no flag and the verifier exits `DIST_ROOT_MISSING`, the intended fail-closed).
- `.claude/skills/dev-build-emdash/scripts/run-gates.ts:55-80` (passthrough table).
- `.claude/skills/dev-build-emdash/scripts/gate-script-execution.ts` (whole file).
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js:10-15,155-216`.
- `.claude/skills/dev-build-emdash/test/gates/*.test.ts`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: the two `verification-gates.json`, `run-gates.ts`, `gate-script-execution.ts`, `mpa-navigation/run.js` (verifier arg table + decoy write only — the `distDir` const line belongs to the sibling unit; do not touch it), the three emdash gate test files, `dev-build-astro/SKILL.md`, `post-build-gate.md`, `build-verify.md`, `setup.md`, `kit/README.md`, `dev-build-emdash/SKILL.md`, `kit/quickref.md`.

Verifier CLI (landed): `verify-<x>.js <project_path> --dist-root <abs> [other flags]`; errors print `CODE: message`, exit 1.

## 5. Do-not, reasons, exceptions

- Do not touch any verifier `.js`, `dist-dir.js`, `pattern-build-origin.cjs`, `crawl-compare.ts`, `_shared` handoffs, or the `distDir` const line in `run.js` — owned by sibling units.
- Do not add `--dist-dir` handling anywhere — refused, no alias.
- Do not add `dist_root` to `composition-coverage`/`motion-coverage`/`mockup-prefix` entries or to `emdash-seed`/`emdash-queries`/`emdash-compare` gates — source-only or separate tools.
- In docs, no new sections — edit lines in place.
- Reasons/exceptions restated: shared-file ownership is split deliberately to merge cleanly; the alias ban is criterion 4; unowned changes return as mismatch.

## 6. Ordered steps (~14 files)

1. Both `verification-gates.json` edits.
2. `run-gates.ts` passthrough; `gate-script-execution.ts` `--dist-root`.
3. `mpa-navigation/run.js` args + decoy write.
4. Three emdash test files (record fixture needs: check scratch projects' dist record presence first).
5. Manifest + docs batch.
6. Run: `bun test ./.claude/skills/dev-build-emdash/test/gates/` (all files green), plus a manual `spawnSync` of `verify-sitemap.js` with `--dist-dir` to show `DIST_ROOT_LEGACY_FLAG` if you want evidence for the refusal path in your report.

## 7. Commands

```bash
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-build-emdash/test/gates/
```
AKROGON_BASE=10aedf84ce91d1162fa8ce99663f217f79c4ccd1 (export it). Run from the worktree root.

## 8. Done-when, evidence, report

Committed on top of HEAD (one commit). Changed existing `test/**` files need `Test-Change: <path> <reason>` trailers — one per file: run-gates.test.ts, sitemap-emdash.test.ts, script-execution-base-url.test.ts, mpa-navigation/run.js (it's under `test/`). Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
