# Plan: dist-root-binding

Debate is off (`debate: "no"`); synthesized directly from brief.md and design.md. Brief/design agree; no conflicts to note.

## Decisions

- **D1 — One input, one flag.** Every built-output reader takes `dist_root` (absolute path of the built root). CLI form is a single flag `--dist-root <abs-path>`; parent-supplied handoffs carry `inputs.dist_root`. `project_path` remains the input for all source and config reads. `dist_root` is never derived from `project_path` by any reader.
- **D2 — Published record + pointer pair.** `pattern-build-origin.cjs` writes two JSON files on `astro:build:done`: the full record at `<built_root>/.build-origin.json` (extends today's `{site, base}` with `built_root`, `build_id`, `built_at`, `routes`) and a pointer at `<project_root>/.build-published.json` containing `{built_root, build_id, built_at, routes}` (site/base kept there too for parity). The pointer at the project root is the "published" authority; a record inside the dist folder alone never counts as published, so a stale folder cannot masquerade after a newer build rewrote the pointer.
- **D3 — Build identity is a content hash.** `build_id` = sha256 over the emitted tree (`relative\0sha256(file)` lines, posix paths, sorted — the `tree-hash.ts` byte format, reimplemented inline in the `.cjs` pattern since the pattern must stay dependency-free and byte-copyable). `routes` comes from the `astro:build:done` hook's `pages` argument (pathnames, sorted). `built_at` is the ISO completion time. Exclusion from the hash: `.build-origin.json` itself is written after hashing (the record never contains its own bytes) — the hash is computed over the tree before the record file lands, and the reader does not re-verify the hash at read time; it compares `record.build_id === pointer.build_id` only. Equality is enough for the foreign-build check (D4); recomputing adds no signal since a hand-copied identical tree is an identical build.
- **D4 — Shared reader in `scripts/lib/dist-dir.js`.** Rewritten from "join a folder name under the project" to the single validation surface every verifier imports:
  - `parseDistRoot(argv)` → `{ distRoot: string }` or `{ error }`: `--dist-root` absent or empty → `DIST_ROOT_MISSING`; `--dist-dir` present at all (with or without value) → `DIST_ROOT_LEGACY_FLAG` (refused, no alias). One new error code beyond the design's named list, covering criterion 4's "refused rather than aliased".
  - `assertDistRoot(projectPath, distRoot)` → resolved absolute path or named error: nonexistent → `DIST_ROOT_NOT_FOUND`; not a directory → `DIST_ROOT_NOT_DIRECTORY`; zero files → `DIST_ROOT_EMPTY`; missing/unparseable `<distRoot>/.build-origin.json` or its `build_id` differs from `<projectRoot>/.build-published.json`'s `build_id` (or the pointer is missing/unparseable) → `DIST_ROOT_FOREIGN_BUILD`. Every message carries the path received and the identity expected (pointer `build_id` or "no published build").
  - `readPublishedBuild(projectPath)` → parsed pointer record or `null`; the interface the design reserves for gate-route-binding's completion hook.
  - Validation order is fixed (exists → type → non-empty → foreign) so each negative maps to exactly one code regardless of other defects present.
- **D5 — Verifier call shape.** `verify-<name>.js <project_path> [--dist-root <abs>] [existing flags]`. Each verifier parses args, calls `assertDistRoot`, prints `<CODE>: <message>` to stderr and exits 1 on failure — before any file under the root is read. The `distDir = 'dist'` default parameter and `parseDistDirName`/`resolveDistDir`/`DEFAULT_DIST_DIR` exports are deleted; there is no default.
- **D6 — Mixed readers get both inputs.** `verify-script-execution.js` (dist path `path.join(projectPath,'dist')` at :284) and `checkFontDeliveryEvidence(projectPath, …)` in `css-checks.js:185,226` (dist path :226) take `distRoot` for built-output reads while keeping `projectPath` for source/config reads. `verify-astro-architecture.js` gains `--dist-root` and passes it into `checkFontDeliveryEvidence`; its `--self-test-font-delivery` fixtures gain fabricated record+pointer pairs. `prune-sitemap-noindex.js:94` CLI takes `--dist-root`.
- **D7 — Handoff readers: one source of `dist_root`, no fallback.** `render-paragraph-coverage` `handoff.ts:48-58` and `image-slot-coverage` `handoff.ts:207-232` resolve `inputs.dist_root` only; the `dist_path`/`deliverable_dir` candidate lists, the `join(projectPath,'dist')` probe and `runBuildFallback` are deleted. Validation failure maps to the module's existing halt surface (`MISSING_DIST` / `IMAGE_COVERAGE_NO_DIST` fail codes stay; the carried message holds the `DIST_ROOT_*` code).
- **D8 — Gate plumbing.** `dev-build-astro/verification-gates.json` adds `--dist-root ${dist_root}` to every built-output gate (default-404, data-granularity, markdown-leak-dist, h1-meta-content, sitemap-shape, page-map, archetype-intent, nav-closure, consent-lifecycle, analytics-id-presence, schema-conformance, script-execution) and to `architecture-compliance` (mixed). `composition-coverage`, `motion-coverage`, `mockup-prefix` unchanged (source-only / self-test). `dev-build-emdash/verification-gates.json` replaces every literal `--dist-dir dist-emdash` with `--dist-root ${dist_root}`, and `gate-script-execution.ts` accepts `--dist-root`. `run-gates.ts` gains a `--dist-root` passthrough (maps to `dist_root` input) — `${dist_root}` substituting to empty makes each built-output gate exit `DIST_ROOT_MISSING`, which is the desired fail-closed behavior.
- **D9 — The build publishes `dist_root`.** `phases/build-verify.md` gains `outputs: dist_root` (absolute path of the root it built, read from the pointer after `astro:build:done`) and `phases/post-build-gate.md` / `dev-build-astro/SKILL.md` declare optional `dist_root` input so `${dist_root}` resolves in `verification-gates.json` args. `dev-build-emdash/SKILL.md` declares it likewise. `dist_root` is optional in manifests (routes without a build legitimately lack it); the reader hard-fails when a built-output gate actually runs without it.
- **D10 — Fixtures fabricate, don't hash.** Fixture `dist/` trees get a `.build-origin.json` carrying a literal `build_id` string (e.g. `"fixture-sitemap-pass"`) plus `routes`/`built_at`/`site`/`base`, and their project root gets `.build-published.json` with the same literal `build_id`. The reader compares string equality, so fixtures never run the writer.
- **D11 — No rebuild, no fallback, anywhere.** `css-output-coverage.md:42` drops "otherwise run the project build command" — `dist_root` comes only from `inputs`. `meta-content-coverage.md:71` resolves `inputs.dist_root` the same way. `crawl-compare.ts` writes the new record shape into `dist-emdash` (`build_id` = hash of the crawled tree it just wrote, `routes` = crawled route list) and `<project>/.build-published.json`, so `dist-emdash` stays a readable published root. The decoy `dist/` folder (unrelated HTML) appearing in tests is a criterion-2 negative, not a fallback target.
- **D12 — Criterion-6 proof vehicle: mpa-navigation with nondefault `outDir`.** `test/mpa-navigation/astro.config.mjs` sets `outDir: 'dist-mpa'`; `run.js` passes `--dist-root <here>/dist-mpa` to every built-output verifier (including script-execution and astro-architecture/font-delivery) and writes a decoy `dist/` with one unrelated `index.html` after the build. Green run proves every reader used the published nondefault root and none read the conventional folder. `.gitignore` gains `dist-mpa/` and `.build-published.json`. `test/mpa-navigation/build-origin.cjs` and the emdash fixture copies (`test/emdash-kit/site/`, `dev-build-emdash/test/fixture*/`) get the new pattern byte-identical (kit contract is byte-unchanged copies).

## Read-first list

- `docs/reference-index.md` — area map; `.claude/skills/AREA.md` index for the touched skills.
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — file being rewritten; current join at :13-15 is the bug class.
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` — record writer; today writes `{site,base}` only (:15-21).
- `.claude/skills/dev-build-astro/verification-gates.json` and `.claude/skills/dev-build-emdash/verification-gates.json` — gate arg lists to migrate.
- `.claude/hooks/posttool/skill-completion.ts:493` (`resolveTemplateValue`) and :715-726 — `${key}` resolves from `handoff.inputs`; empty values are filtered out of argv.
- `.claude/skills/_shared/libraries/tree-hash.ts` — byte format for `build_id` (reimplemented in the pattern, not imported).
- `.claude/skills/_shared/libraries/build-record.ts` — satellite contract, stays unchanged (excluded); useful as the prior art for record+hash discipline.
- `.claude/skills/_shared/libraries/{render-paragraph-coverage,image-slot-coverage}/scripts/lib/handoff.ts` — the two handoff readers carrying fallbacks.
- `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md:42` — the silent-rebuild line to remove; `meta-content-coverage.md:71` — the other `dist_path` resolution.
- `learnings/LESSONS.md` — 2026-09-14 template-path-convention-drift (grep authoring surfaces after moving a convention), 2026-09-12 leaf-artifacts-authoritative-checkout (write artifacts to the registered checkout, not the worktree).

## Interfaces

- `inputs.dist_root: string` — absolute path of the built root; present only after a build phase ran.
- Published pointer `<project>/.build-published.json` and dist record `<dist_root>/.build-origin.json`: `{ site, base, built_root, build_id, built_at, routes[] }`.
- `dist-dir.js` exports: `parseDistRoot(argv)`, `assertDistRoot(projectPath, distRoot)`, `readPublishedBuild(projectPath)`, `DIST_ROOT_CODES`.
- Errors: `DIST_ROOT_MISSING`, `DIST_ROOT_NOT_FOUND`, `DIST_ROOT_NOT_DIRECTORY`, `DIST_ROOT_EMPTY`, `DIST_ROOT_FOREIGN_BUILD`, `DIST_ROOT_LEGACY_FLAG`. Stderr line shape: `<CODE>: <path received> — <detail incl. expected identity>`.

## File checklist by wave

### Wave 1 — contract producers (parallel)

**U1 · Shared reader** — owns `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js`, `.claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts` (rewritten to the new API + all six error cases incl. two-populated-builds). No deps.

**U2 · Record writer** — owns `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs`, `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` and `kit/emdash/pattern-emdash-astro-config.mjs` (comments naming the record), `.claude/skills/dev-build-astro/test/mpa-navigation/build-origin.cjs`, `.claude/skills/dev-build-astro/test/emdash-kit/site/build-origin.cjs`, `.claude/skills/dev-build-emdash/test/fixture/build-origin.cjs`, `.claude/skills/dev-build-emdash/test/fixture-simple-banner/build-origin.cjs` (byte-identical copies), `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts` (:256-313 record+pointer write), `.claude/skills/dev-build-emdash/test/gates/fixtures/**` record+pointer files, `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` if it asserts record shape. No deps.

**U3 · Verifier fixture records** — owns `.claude/skills/dev-build-astro/scripts/fixtures/**` (add `.build-origin.json` inside each `dist/`, `.build-published.json` at each fixture project root; new negative fixtures: file-not-dir, empty dir, foreign-build pair). No deps (fabricated literals, D10).

### Wave 2 — consumers (parallel; all need U1)

**U4 · Positional-arg verifiers** — `verify-404.js`, `verify-astro-data-granularity.js`, `verify-h1-meta-content.js`, `verify-markdown-leak.js`, `verify-page-map.js`, `verify-sitemap.js` (each: `--dist-root` via `parseDistRoot`+`assertDistRoot`, drop `parseDistDirName`/`resolveDistDir` imports and `distDir='dist'` defaults; sitemap keeps its `readBuildOrigin` `{site,base}` validation on the extended record).

**U5 · Flag-parsing verifiers** — `verify-analytics-id.js`, `verify-archetype-intent.js`, `verify-consent-lifecycle.js`, `verify-nav-closure.js`, `verify-schema-conformance.js` (replace `--dist-dir` branch with `--dist-root`, same reader call).

**U6 · Mixed/self-joining readers** — `verify-script-execution.js:284` (`distPath` from `--dist-root`), `scripts/lib/architecture/css-checks.js:185-226` (`checkFontDeliveryEvidence` gains `distRoot` param), `verify-astro-architecture.js` (parse `--dist-root`, pass to check at :219,907 and to self-test calls :241-344), `scripts/prune-sitemap-noindex.js:94` CLI. Owns the shared fixture `test/mpa-navigation/astro.config.mjs` `outDir: 'dist-mpa'` + `.gitignore` + `run.js` decoy-`dist` write — shared because U8 also edits `run.js` invocation args; conflict resolved by giving U6 the config/ignore/decoy and U8 the args block (non-overlapping regions, listed so the merge is clean).

### Wave 3 — handoff readers, callers, contract surfaces (parallel; U6 needs U1)

**U7 · Handoff readers + test-verify docs** — `_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts:38-58`, `_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts:88-110,207-232` (delete `resolveDistPath` fallback chains + `runBuildFallback`; resolve `inputs.dist_root` through the shared reader), `test-verify/subroutines/verify/css-output-coverage.md:42`, `meta-content-coverage.md:54,59,71-72` (`dist_path` → `inputs.dist_root`, drop build-command fallback). Depends on U1 (imports the reader).

**U8 · Gates, runners, subroutine docs** — `dev-build-astro/verification-gates.json`, `dev-build-emdash/verification-gates.json`, `dev-build-emdash/scripts/run-gates.ts` (`--dist-root` passthrough), `dev-build-emdash/scripts/gate-script-execution.ts`, `dev-build-emdash/test/gates/{run-gates,sitemap-emdash,script-execution-base-url}.test.ts`, `dev-build-astro/test/mpa-navigation/run.js` verifier arg lists (:205-216 add `--dist-root`), `dev-build-astro/SKILL.md` inputs, `subroutines/phases/post-build-gate.md` (inputs + :178-196 commands), `subroutines/phases/build-verify.md` (outputs.dist_root + :144-167 dist language), `dev-build-emdash/SKILL.md`, `dev-build-emdash/kit/quickref.md`, `kit/README.md:537-542`, `subroutines/phases/setup.md:78`.

## Done-criteria → proof mapping

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 — record + only `dist_root` read | `bun run test:mpa-navigation` (real build → record+pointer, all gates read `--dist-root`); `bun run contracts:verify` (manifest inputs valid) | writer doesn't publish; a gate substitutes empty | minutes | any W1/W2/W3 file change |
| 2 — six named negatives | `bun test ./.claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts` (missing input, nonexistent, file, empty, project-root-with-unrelated-html=FOREIGN, two populated builds=FOREIGN) + per-verifier spot check `verify-404.js <fixture> ` cases | wrong/absent error code, reads before validation | seconds | dist-dir.js or U1 test change |
| 3 — no fallback, no rebuild | `grep -rn "join(.*['\"]dist" .claude/skills/dev-build-astro/scripts/` empty; `grep -n "runBuildFallback\|deliverable_dir\|build command" css-output-coverage.md handoff.ts×2` empty; `bun run validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures` green | residual fallback paths | seconds | W3 changes |
| 4 — no joined paths, `--dist-dir` refused | `bun test ./.claude/skills/dev-build-emdash/test/gates/` (run-gates, sitemap-emdash, dist-dir incl. legacy-flag refusal) + `grep -rn "dist-dir\|--dist-dir" .claude/skills/` shows only the refusal string | alias left behind, arg parse drift | seconds | U4/U5/U8 changes |
| 5 — source reads stay on `project_path` | `bun run test:nav-closure test:schema-conformance test:analytics-id-gate` (mixed verifiers still resolve configs/intents from `project_path`); `verify-composition-coverage.js`/`verify-motion-coverage.js` args unchanged in gates json (diff review) | project_path dropped or dist_root leaked into source reads | seconds | U4/U5/U6 changes |
| 6 — nondefault outDir | `bun run test:mpa-navigation` (outDir=dist-mpa, decoy `dist/` present — any reader ignoring `--dist-root` reads the decoy and fails its own check); `bun run test:font-delivery` (architecture font check reads dist-mpa root); `bun run test:script-execution-gate` | conventional `dist/` read surviving | minutes | U6/U8 or config change |

Aggregate leaf checks per `akrogon config`: `bun run hooks:parity && bun run contracts:verify` (checks.test) after the last wave; `bun run test:mpa-navigation` is the one heavy proof (~real astro build, minutes; restart boundary: reruns clean — run.js already wipes `.astro`/dist before building). Per-verifier self-tests to run where fixtures changed: `test:sitemap-shape`, `test:page-map`, `test:nav-closure`, `test:schema-conformance`, `test:analytics-id-gate`, `test:sb-404-gate` equivalents (`verify-<x>.js --self-test`).

## Doc-affected checklist

- `.claude/skills/dev-build-astro/SKILL.md` — optional `dist_root` input.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — input row + every command line takes `--dist-root`.
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` — `outputs: dist_root`; "dist/ populated" wording → published root.
- `.claude/skills/dev-build-astro/subroutines/phases/setup.md` — build-origin copy line mentions record fields.
- `.claude/skills/dev-build-astro/kit/README.md` — existing-site repair writes the extended record via the new pattern.
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`, `kit/emdash/pattern-emdash-astro-config.mjs` — comments.
- `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md`, `meta-content-coverage.md` — `dist_root` resolution.
- `.claude/skills/dev-build-emdash/SKILL.md`, `kit/quickref.md` — `dist_root` input; dist-emdash is the published root.
- Other subroutine `verify/*.md` files already declare `dist_root`; no change.

## Notes for review

- `DIST_ROOT_LEGACY_FLAG` adds a sixth code beyond the design's five; it implements brief criterion 4 ("old `--dist-dir` form is refused") which the design's error list doesn't name.
- The `build_id` content hash is not re-verified on read (D3): readers compare record↔pointer equality only. A reviewer wanting byte-verification would add a rehash; current design ("identity … is not the published build") needs only equality.
- open/limitation preserved: hand-editing both record files can forge identity — accepted, matches "no mocked filesystem" test stance; tamper-proofing is not a brief criterion.
