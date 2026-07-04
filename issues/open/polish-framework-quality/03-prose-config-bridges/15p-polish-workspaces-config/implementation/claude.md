# Position

Independent implementation position for `polish-workspaces-config`, written from `implementation/plan.md`, the inherited `planning/plan.md` synthesis, and a live scan of the execution surfaces. The peer consultant file was not read.

The planning synthesis is unusually execution-ready: lanes are ordered, the two code items are already converted into self-resolving decision gates (C1 dedup, C2 read caching), and the freeze artifacts (path-freeze list, hash verdicts) are named. The implementation plan therefore does not need new decisions — it needs concrete sequencing, exact commands, and the mechanics of the freeze artifacts. My scan sharpened four execution facts the plan should carry verbatim:

- The data-led package tests run the draft scripts as **subprocesses via `spawnSync`** and resolve them by path (`DRAFT_SCRIPT = resolve(HERE, '..', 'scripts', 'press-release-draft.mjs')`), so they exercise real CLI behavior end-to-end — exactly the instrument Gate C1 needs — but they are `node:test` files with no package-script wiring; the run command must be stated explicitly: `node --test .claude/workspaces/seo/data-led-pr-campaign/tests/` (`.claude/workspaces/seo/data-led-pr-campaign/tests/press-release-scripts.test.mjs`).
- The shared boilerplate across the three drafts is wider than the planning brief's summary: identical shebang, identical 13-import header including the deep relative import of `placeholder-scanning.mjs`, identical `SCRIPT_DIR`/`PACKAGE_ROOT` resolution, structurally identical `usage()` and `parseArgs()` (`.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`, `.claude/workspaces/seo/data-led-pr-campaign/scripts/journalist-pitch-draft.mjs`). The three `*-deliverables.mjs` siblings likely share the same header; Gate C1's extraction should measure them in the same pass but expand to them only if the same tests cover them — the gate's scope is the three drafts unless coverage is proven.
- `test:satellite-network-blueprint` is a wired package script (`package.json`), so Gate C2's instrument is `bun run test:satellite-network-blueprint` plus the direct hook test `bun .claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts`.
- `framework:verify` chains hooks:verify → workspace-paths test → contracts:verify → docs drift (`package.json:56`); it is the correct closeout gate and also the baseline gate — run it once before any edit to prove the tree starts green, or every later failure is ambiguous.

# Recommended Direction

Execute in five ordered steps, each with its own verification, so a failure is attributable to exactly one step.

**Step 0 — baseline and freeze artifacts (no edits).** Run `bun run framework:verify` and `bun run test:satellite-network-blueprint`; record pass. Build the freeze artifacts into a working note under the issue root (not committed to `.claude/`): (a) frozen maps — blueprint `phases` frontmatter dumped per blueprint, schema structural skeletons (keys/types/enums/defaults, descriptions excluded), package script names, tsconfig values, satellite verifier needles; (b) the path-freeze list completed by grep — every file under `.claude/workspaces/` and `.claude/schemas/` referenced by path or import from outside its own package, with consumer paths; (c) per-schema hash-sensitivity verdicts for description candidates — grep consumers of each schema for `createHash`/`JSON.stringify`-over-schema/snapshot patterns; `ledger.schema.json` verdict must name `dev-cf-pages-deploy`'s `ledger.ts` and `test-satellite-network-blueprint.ts:163` explicitly. Classify every in-scope file into its lane (prose-only / description-only / code-polish / shared-data / root-config) in the same note.

**Step 1 — prose lane, ascending risk.** Strays and guides first (`browser-override.schema.yaml:3` one-word fix included, flagged in the parity note); then blueprint narratives — before touching them, confirm the walker keys on frontmatter only by reading `test-satellite-network-blueprint.ts`'s parse entry, then polish bodies with the phase tables byte-untouched and normalize the shared `## Architecture`/`## Verification Strategy` blocks byte-identical across the three blueprints; run `bun run test:satellite-network-blueprint` immediately after the satellite blueprint edit, not at lane end.

**Step 2 — description lane.** Only schemas with a clean hash verdict; only high-traffic fields (those named in validation-error paths agents actually see); meaning-preserving. After each schema: re-run its consuming test(s) from the path-freeze list, then a structural-skeleton diff against the Step 0 map to prove only `description` strings changed.

**Step 3 — gated code lane.** Gate C1: extract the shared header/parse/usage core into one package-local module (proposed name and placement following the package's own layout: `scripts/` sibling, e.g. `scripts/draft-script-shared.mjs`; no new folder). Instrument: `node --test .claude/workspaces/seo/data-led-pr-campaign/tests/` green with zero test-file edits, plus a byte-comparison of one representative CLI run per script (usage output and a fixture draft run) captured before/after. Gate C2: lazy module cache in `loadPhaseInputMap()` (`orchestrator-wrapper.ts:52`), a three-line change; instrument: `bun run test:satellite-network-blueprint` and `bun .claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` green unmodified. Either gate failing → revert that change wholesale, record the deferred finding, continue.

**Step 4 — root files and closeout.** Root `CLAUDE.md` (expect near-zero diff), `README.md`, `.claude/README.md`; package.json untouched. Then closeout: `bun run framework:verify`, all frozen-map diffs empty, parity notes per file family, deferred findings and escalations filed (tsconfig tension, selftest runner sketch, `test-preview-server.ts` deletion proposal), index rows updated only where purposes changed.

Commit per lane (Steps 1–4 each at least one commit), so a regression bisects to a lane.

# Risks

- **Gate C1's byte-identical criterion needs an operationalization.** "CLI behavior byte-identical" is only checkable if outputs are captured before the change; Step 3 must capture reference outputs (usage text, a fixture run's produced files) *before* extraction. If the plan skips the capture step, the criterion silently degrades to "tests pass."
- **Description enrichment is the only step that adds bytes to machine-read files**; a missed hash consumer fails far from the edit. Mitigation is Step 0's verdict-by-grep plus per-schema consuming-test reruns in Step 2 — not the closeout gate alone.
- **The satellite blueprint is edited in Step 1 but also behavior-coupled to Step 3's C2 change**; running the satellite verifier at both points (after the narrative edit, after the cache change) keeps the two attributable.
- **Blueprint walker keying**: if the workflow test scans body content (not just frontmatter), narrative restructuring could trip the `pbn-init`/`network-init` needles or section assumptions; the pre-check in Step 1 is mandatory, and polish must never introduce those strings even as historical mentions.
- **Scope creep in the shared lane**: `.claude/shared/` catalogs are data; the only editable surfaces there are folder READMEs/version notes. The Step 0 classification is the guard.

# Simpler Alternative

Skip both code gates and execute only Steps 0–2 and 4 (prose, descriptions, root files). This is strictly safer but abandons the two gates the approved planning decision explicitly placed in the main plan (Decisions 3 and 4 of `planning/plan.md`), so it is not a faithful implementation of the inherited brief. The legitimate shrink lever, if execution runs long, is narrower: execute Gate C2 (three lines, two wired tests) and defer Gate C1 via its built-in abort path — the gates were designed to make exactly that fallback cheap and recorded.

# Checklist

- [ ] Step 0: `framework:verify` + satellite verifier baseline green; frozen maps, path-freeze list (grep-built, consumers named), per-schema hash verdicts, lane classification — all in one working note under the issue root.
- [ ] Step 1: strays/guides polished (browser-override one-word fix flagged); walker-keying confirmed frontmatter-only before blueprint edits; blueprint bodies polished, phase tables byte-untouched, shared blocks normalized byte-identical; satellite verifier green immediately after the satellite blueprint edit.
- [ ] Step 2: descriptions only in hash-cleared schemas, high-traffic fields only; per-schema consuming tests green; structural-skeleton diff empty per schema.
- [ ] Step 3 / Gate C1: reference CLI outputs captured pre-change; shared module extracted package-local (`scripts/` sibling, no new folder); `node --test .claude/workspaces/seo/data-led-pr-campaign/tests/` green with test files unmodified; byte-comparison clean; else wholesale revert + deferred finding.
- [ ] Step 3 / Gate C2: lazy cache in `loadPhaseInputMap()`; `bun run test:satellite-network-blueprint` + `bun .claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` green unmodified; else revert + deferred finding.
- [ ] Step 4: root files minimal; closeout `framework:verify` green; all frozen-map diffs empty; parity notes per family; escalations and deferred findings filed; index rows updated only where purposes changed.
- [ ] One commit minimum per lane for bisectability.

## Rebuttal Addendum

Written against Codex's independent implementation position only; Codex's rebuttal addendum was not read.

**Broad agreement first.** The two positions converge on the load-bearing execution mechanics: freeze artifacts before any edit, prose in ascending risk with blueprint frontmatter byte-stable, direct data-led test commands named explicitly because they are not wired into `framework:verify` (`package.json`), Gate C2 carried with the static-within-process contract recorded, abort-to-deferred-finding paths on both gates, parity notes per changed family, and the `.claude/docs/**` exclusion. Codex's four workstreams and my five steps are the same plan at different granularity; synthesis can merge them mechanically.

**Where Codex is right and my position was too narrow.** Codex scopes Gate C1's shared surface wider than my header/`parseArgs()`/`usage()` core — it includes the frontmatter helpers, file helpers, hashing, and browser-core prompt dispatch. A live grep confirms this: the identical `sha256()` helper appears in all three drafts (`press-release-draft.mjs:114`, `journalist-pitch-draft.mjs:116`, `research-article-draft.mjs:133`) and the same `sendPromptToBrowserCore` spawn-and-check block is duplicated with matching error strings (`.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs:297-310`, `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-draft.mjs:521-534`). My position undercounted the duplication. I adopt Codex's breadth with one tightening: a helper qualifies for extraction only when its function body is byte-identical (or identical up to the script-name literal) across all three drafts — Codex's own "identical mechanics only, domain validation stays local" rule, made checkable. Anything that differs structurally stays put; that keeps Gate C1 polish, not refactor, which is the exact risk Codex names.

**Where my position holds and Codex's needs correction.**

1. **`package.json` and tsconfigs are not editable surfaces.** Codex lists them among "editable root-context surfaces." The planning synthesis freezes package script names and tsconfig values, and both files are JSON — there is no prose lane inside them. They belong in Workstream A as inspect-and-freeze surfaces only; the implementation plan should say "no diff expected" for both, or every closeout diff review starts with a false question.
2. **The baseline run is missing.** Codex's Workstream A freezes artifacts but never runs `bun run framework:verify` before the first edit; verification appears only in Workstream D. Without a recorded green baseline, any later failure is ambiguous between pre-existing breakage and this leaf's edits. Step 0 of my position (baseline both `framework:verify` and the satellite verifier, record pass) should survive synthesis verbatim.
3. **The byte-identical abort criterion needs its capture step.** Codex states Gate C1 "aborts if CLI outputs are not byte-identical" but never says when the reference outputs are captured. Captured after the extraction, the comparison is circular. The plan must order it: capture usage text and one fixture run per script *before* the extraction commit, diff after. This is the difference between an objective gate and a self-graded one.
4. **Minor sequencing point.** Codex ends the prose workstream with root files, before the code gates; I place root files after the gates so the final `framework:verify` run sits directly on top of the last edit. Either order passes the same checks — synthesis can take Codex's order if it prefers lane cohesion, but the closeout verify must be the last action either way.

**Procedural note, not a dispute.** Codex frames its position as "rewrite `implementation/plan.md` first." Rewriting the plan is the synthesis pass's job under this workflow; the position content is what synthesis consumes. No behavioral disagreement — both files leave the scaffold untouched — just a framing to discard.

**Net for synthesis.** Take Codex's C1 breadth with the byte-identical-body qualifier, keep my Step 0 baseline and pre-change capture mechanics, correct the editable-surface list to exclude `package.json`/tsconfigs, and merge the workstream/step structures — no genuine fork remains that needs an operator call.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent implementation position written from implementation/plan.md, inherited planning/plan.md synthesis, and live scan of data-led package layout, package.json scripts, and draft-script boilerplate (2026-07-04).
- Claude implementation rebuttal addendum written against Codex's independent implementation position; C1 duplication breadth re-verified by live grep of the three draft scripts (2026-07-04).
