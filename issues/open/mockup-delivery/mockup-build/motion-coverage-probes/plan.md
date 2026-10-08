# Plan: motion-coverage-probes

Debate off (`debate: "no"`); synthesized directly from brief.md, design.md, `issues/chart/mockup-delivery/forks/motion-analysis.md` (operator Taken "1a | 2a", 2026-10-06) and the live worktree. `selection-active-set` is merged; `active-set.ts`, `readActiveSet`, `selectedArtifactDeps` and the selection fields (`selected_artifact_path`, `selected_artifact_hash`) exist and are consumed here, never reimplemented.

**Selected revision** resolves to the active-set artifact identity: `artifact.path` + `artifact.hash` (sha256 of the artifact's bytes, equal to `selected_artifact_hash` when a selection is recorded). Every recorded result names both.

## Decisions

- **D1 — Script classification at extraction.** `extractMarkupSourceRecords` (`index.js`) parses each `<script>` tag's attributes per the HTML spec: `type` absent/empty → classic; ASCII case-insensitive JS MIME (`text/javascript`, `application/javascript`, `text/ecmascript`, `application/ecmascript`, `text/jscript`, `text/livescript`, `text/x-ecmascript`, `text/x-javascript`, `module`, `importmap` handled separately below) → code; `type` = `module`/`importmap` → code; `type` = any other non-empty value → data block, skipped (keeps its own gates: font-delivery still reads `id="font-delivery"` independently); absent `type` + non-empty `language` → executable. `<script src=...>` bodies are never parsed as driver or error evidence. Parse locations are unchanged (`baseLine`/`baseColumn` bookkeeping stays).
- **D2 — Static scope is declared reveals only.** `selectorLooksLikeReveal` (index.js:142-145 area) narrows to `[data-animate]` presence; the `reveal|motion` keyword heuristic and the transition/animation/will-change inference are removed, and `inline-style` records enter candidates only when the tag carried `data-animate` (inline-style records keep `animate` in their selector today; gate on that). Undeclared hidden widgets (drawers, accordions) stop being static findings; rendered probes own them. Custom-reveal corpus cases migrate to `data-animate` + `motion-visible`; the hidden-plus-transition cases whose whole point was the removed inference are deleted with the reason recorded in the corpus entry name or deleted outright.
- **D3 — One shared analyzer, three entry points.** `analyze()` stays the single implementation behind `analyzeMockupHtml`, `analyzeAstroSource` and both CLIs; no entry point re-implements classification. `run-mockup-coverage.js` gains a `--record` mode printing one JSON record per file `{path, sha256, status, findings}` so finalize binds the verdict to the artifact revision.
- **D4 — The probe map is agent-authored, the runner is deterministic.** In `rendered-variant-review` the reviewing agent writes `_variant-review/probe-map-variant-NN.json` per artifact (schema `motion-probe-map-v1`: `items[]` with `id`, `source` (section_id | requirement id | content quote), `target` CSS selector, `state`: `initial|scrolled|controlled`, optional `controls[]` with `selector`, `kind`: `toggle|modal`), or `{unmapped: true, next_action}` instead of `target`. It is the only design-faithful shape: 2b manual click-through is foreclosed and a deterministic content→selector mapper does not exist. No plan requirement, no probing.
- **D5 — Probe runner.** New `kit/scripts/lib/motion-probe.mjs` exports `runMotionProbe(browser, url, map)` using only existing blepsis ops in `page-measure.mjs` (`openPage`, `evalOnPage`, `bcOk` scroll/click/press_key/emulate_media/set_script_enabled). Per item: `visible|not_visible|unknown|control_no_effect`; visibility = `checkVisibility({checkVisibilityCSS:true})` + computed `opacity` + `scale` transform + ancestor check + in-viewport `getBoundingClientRect` geometry. `scrolled` = `scroll` to the target then re-measure. `controlled` = measure, `click` the control, measure again; `control_no_effect` when nothing changes. Modal items verify focus-in-on-open and focus-return on close. Two fresh loads per artifact: `emulate_media reduced-motion`, `set_script_enabled false`, each reporting per-item visibility. `unknown` always carries `next_action`, never passes.
- **D6 — Record binding.** The record embeds `{schema: "motion-probe-v1", artifact: {path, sha256}, items[]}` at `_variant-review/variant-NN-probe.json`; `variant-NN.json` gains `motion_probe: "variant-NN-probe.json"` and `summary.json` variants gain `probe: "<filename>"` (nullable; `check-review-summary.ts` updated to allow null, require the path when present). Refine rounds record no probe evidence — `check-refine-freshness.ts`'s `review: 'none (refine round)'` exemption is untouched.
- **D7 — Judgment stays with the agent.** P1 adds two bullets: mapped probe item not visible in its reachable state → P1 fail; `control_no_effect`/`unknown` items judged, never silently passed. Repair rows land in existing `functional` findings.
- **D8 — Probe fixture + Playwright acceptance (criteria 4–6).** `test/variant-review-fixtures/probe/` adds four static pages (reveal-after-scroll, accordion, drawer-behind-ancestor, disconnected-button) plus a probe map each. `motion-probe.spec.ts` (consumer-local Playwright, `trace:'on'`, `video:'off'`, one chromium worker) asserts the same states the probe records; the recorded blepsis product-probe stage runs the probe script over the same pages and a check asserts record == Playwright-observed states.
- **D9 — Judgment recording (criterion 10).** `hooks/tests/fixtures/motion-probe-judgment/scripts/record.ts` runs two `launchSkillSession` sessions (Sonnet 5.5, `skipPermissions:false`, lane-dedicated trusted consumer `.temp/proof-34b/consumer-motion-judge`) dispatching a temporary `proof-motion-judge` skill that reads one probe record and writes a verdict file: `acceptable` on the all-visible record, `unacceptable` on the unreachable-item record. Committed under `recordings/` per page: `session.json`, `child-transcript.jsonl`, `handoff.json`, `meta.json` (model, captured_at, source revision, argv = capture command), `verdict.json`, `README.md`. `hooks/tests/motion-probe-judgment.test.ts` replays both recordings (no spawn) asserting verdicts + meta fields, picked up by `bun run hooks:selftest`. Re-record on review-instruction change; never hand-patch.

## Read first

- `.claude/skills/_shared/libraries/motion-vocabulary/index.js` (extractMarkupSourceRecords ~:76, selectorLooksLikeReveal ~:142, analyze ~:724-758)
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/corpus.json`, `scripts/verify-fixtures.ts`, `scripts/run-mockup-coverage.js`, `README.md`
- `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js`, `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js`, `dev-build-astro/scripts/fixtures/motion-coverage/`, `dev-create-pitch/scripts/fixtures/pitch-motion-coverage/`
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`, `kit/scripts/check-review-summary.ts`, `kit/scripts/lib/landing-measures.mjs`, `subroutines/phases/rendered-variant-review.md`, `test/variant-review-fixtures/`
- `.claude/skills/_shared/libraries/page-measure.mjs` (ops + `EXPR_HIDDEN`, `checkVisibility` note at :127)
- `.claude/skills/_shared/scripts/active-set.ts`
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` (Step 6)
- `.claude/skills/design-create-mockup/scripts/check-refine-freshness.ts` (refine exemption)
- `.claude/workflow/scripts/lib/session-trace.ts`, `.claude/hooks/tests/fixtures/gate-route-binding/scripts/record-build-verify.ts`, `.claude/hooks/tests/gate-route-binding-replay.test.ts`
- `.claude/skills/dev-build-astro/test/mpa-navigation/` (consumer-local Playwright pattern), `.claude/skills/_shared/subroutines/validation/fixtures/formspark/`

## Open limitation (kept, not fixed)

No claim of complete page-motion coverage: undeclared widgets are probed only when the agent maps them from content/requirements. The README and review doc must state this.

## Waves

### Wave 1

**U1 — Static checker: spec classification + declared-reveal scope.**
Owns: `index.js`; `scripts/run-mockup-coverage.js`; `fixtures/corpus.json`; `README.md`; `dev-build-astro/scripts/fixtures/motion-coverage/{pass,fail}/`; `dev-create-pitch/scripts/fixtures/pitch-motion-coverage/{pass,fail}/`; `dev-build-astro/scripts/verify-motion-coverage.js`, `dev-create-pitch/scripts/verify-pitch-motion-coverage.js` (only if entry wiring needs touching — the two entry points must be diff-verified identical in verdict per criterion 3); `variant-assembler.md` Step 6 (record line for `--record` output naming artifact path + sha256).
- Classification per D1; candidate narrowing per D2; `--record` per D3; fixture migration per D2 (corpus + both entry-point fixture sets).
- README states: covers declared `data-animate` reveals only; undeclared motion is not statically checked; data blocks keep their own gates.
- Test resource: none shared. No dependency.

**U2 — Probe engine + review wiring.**
Owns: `page-measure.mjs` (visibility expr + `runMotionProbe` support helpers); new `kit/scripts/lib/motion-probe.mjs`; `review-variants.mjs` (probe stage + `motion_probe` field); `check-review-summary.ts` (`probe` field); `rendered-variant-review.md` (probe-map contract, Step-1.5 probe run, P1 additions per D7, record naming); `test/variant-review-fixtures/` new probe cases + self-test additions.
- Runner per D5; map + record schema per D4/D6; agent instruction that a single-artifact set missing a probe map fails `PLAN_REQUIREMENTS_MISSING`-style, never vacuous pass.
- Test resource: launches the same isolated blepsis browser. Depends on nothing in U1 (disjoint paths).
- Contains the consumer-local Playwright spec: `test/variant-review-fixtures/probe/` pages + `probe.spec.ts` + `playwright.config.ts` (or reuse a root runner script `test:motion-probe` in package.json scripts — add one line, same file as U4; give U2 package.json).

### Wave 2

**U3 — Judgment recording + replay test (criterion 10).**
Owns: `hooks/tests/fixtures/motion-probe-judgment/**` (record.ts, recordings/, README.md, fixture probe records + maps + fixture pages), `hooks/tests/motion-probe-judgment.test.ts`.
- Per D9. Depends on U2's `motion-probe-v1` record shape. Needs live `claude` on Sonnet 5.5 in the operator environment — record once, commit; the replay test is pure.

### Wave 3

**U4 — Verification pass.** Runs the criterion map below; owner = whoever finishes the leaf. Owns nothing new; `package.json` script line lands in U2.

## Criterion → proof map

| # | Criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Font JSON + JSON-LD beside a declared reveal passes; real classic parse error fails with line/column | `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` (new corpus cases: `font-json-beside-reveal`, `jsonld-beside-reveal`, `classic-parse-error-location`) | script misclassification, lost error offsets | seconds | `index.js` or corpus change |
| 2 | Declared reveal w/o trigger fails; undeclared hidden+transition not a reveal | same verify-fixtures run (migrated + deleted cases), plus `node verify-motion-coverage.js --self-test` and `node verify-pitch-motion-coverage.js --self-test` | D2 regression both ways | seconds | `index.js`, fixtures |
| 3 | Both entry points same verdict on same input | `bun run test:motion-coverage` (`test:sb-motion-astro` + `test:sb-motion-pitch`) on migrated fixture sets | entry-point drift | seconds | either verify script or index.js |
| 4 | Scroll reveal visible; accordion opened state visible; drawer hidden till control opens | `playwright test` probe spec (D8) + `review-variants.mjs --self-test` probe cases | visibility-measure and activation bugs | minutes | probe runner, page-measure, fixtures |
| 5 | Working vs disconnected control told apart in the record | same Playwright spec + probe self-test asserting `control_no_effect` | missing before/after diffing | minutes | same |
| 6 | Fresh reduced-motion and JS-off loads visible or item named | same spec (contextOptions `reducedMotion:'reduce'`, `javaScriptEnabled:false`) + probe record load block | load-variant regressions | minutes | same |
| 7 | Unmapped item recorded unknown + next_action, never pass | `review-variants.mjs --self-test` unmapped case | silent pass | seconds | record schema |
| 8 | Records only for active-set artifacts, naming selected revision; refine records none | `check-review-summary.ts --self-test` (`probe` field), `check-refine-freshness.ts --self-test` unchanged-green, `run-mockup-coverage.js --record` output naming path+sha256 | census drift, missing revision binding | seconds | summary/active-set logic |
| 9 | Criteria 4–6 in consumer-local Playwright + blepsis stage match | `bun run test:motion-probe` (new script): playwright spec + probe script over same pages + state equality assert | product-vs-acceptance divergence | minutes | probe or fixture change |
| 10 | Recorded judgment: acceptable + unacceptable on real runs; replayed in selftest | `bun test ./.claude/hooks/tests/motion-probe-judgment.test.ts` inside `bun run hooks:selftest` | fake/skipped model judgment | minutes (record) / seconds (replay) | review instruction change → re-record |

Merge-phase checks run only what the brief names: `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest`, and the leaf's own commands (`validators:verify-motion-vocabulary-fixtures`, `test:motion-coverage`, `test:motion-probe`, `test:variant-review`). No whole-suite `framework:verify` requirement beyond `merge_checks.verify` already configured.

## Restart boundaries

Recording (U3) is the only long step: two `claude -p` sessions, each bounded by session-trace's 30 min timeout. Re-run `record.ts` wholesale on failure; it rewrites `recordings/` atomically. Everything else is seconds-to-minutes and idempotent.

## Implementation notes

2026-10-08 constraints discovered at implement, refining (not changing) the decisions:

- `generate-checksums.ts` covers every `.ts` under `.claude/hooks/` including `tests/` and fixture scripts. U3's `record.ts` and `motion-probe-judgment.test.ts` require a `checksums.json` regen in U3's commit; U2's `check-review-summary.ts` lives under `.claude/skills/` and needs none. U1 touches no `.ts` under `.claude/hooks/`.
- Every commit touching a path matched by akrogon `src/test-files.ts` (any `test`/`tests`/`fixtures`/`e2e`/`spec` path segment or `*.test.*`/`*.spec.*` basename) needs a `Test-Change: <path> <source and reason>` trailer. This hits U1 (corpus.json, fixtures), U2 (fixture pages, spec, self-test cases) and U3 (recordings dir name contains `fixtures`).
- Worktree has no `node_modules`; each worker runs `bun install` in its worktree first.
- `motion-runtime-fixtures.js` already imports `@playwright/test` from repo devDependencies — no new dependency needed anywhere.
- `record.ts` names its lane consumer `consumer-motion-judge`, copied from `.temp/proof-34b/consumer` plus `acceptConsumerTrust` and `.claude` rsync, matching `record-build-verify.ts`. It is not the `gate-route-binding.lane` dir but the same proven pattern.
- The probe map file per artifact is `probe-map-<stem>.json` beside the record inside `--out`; runner input is the map file, output `variant-NN-probe.json`.

## Implementation notes (check.fix, 2026-10-08, B finding F3)

D9 refined, not weakened: criterion-10 judgment inputs must be product-probe records generated from committed real fixture pages (known-acceptable + unreachable-content, realistic variant scale), never hand-written records; the judging child reads and applies the shipped `rendered-variant-review.md` probe/judge instructions (Step 1.5 + P1) instead of embedded synthetic rules; the replay test asserts page→probe→verdict binding (map artifact sha equals page bytes, generated record artifact equals map artifact, transcript shows the production-doc read and the probe run). Plan D1's `importmap → code` phrase stays superseded by the binding design Taken (importmap not parsed), as implemented and corpus-proven; no change.

## Docs touched (one line each)

- `motion-vocabulary/README.md` — declared-reveal scope + undeclared-motion disclaimer (D2).
- `rendered-variant-review.md` — probe map, record, P1 additions (D4–D7).
- `variant-assembler.md` — `--record` line in Step 6.
- `check-review-summary.ts` docstring/`test:variant-review` — `probe` field.
- `hooks/tests/fixtures/motion-probe-judgment/README.md` — recording contract.
- `quickref.md` (test-audit-design-impeccable) — probe line if it lists review outputs.
