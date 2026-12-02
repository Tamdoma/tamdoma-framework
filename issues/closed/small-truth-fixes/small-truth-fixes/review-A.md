# Review A: small-truth-fixes

Base `6c2384f51f` (origin/main at review); reviewed head `d0c6b70cfa` (tree identical to verify-green `6c1f22785d` plus the empty citation commit). Reviewed the full diff `origin/main...HEAD` (16 files) blind against brief, design, plan.md and report.md.

## Verification evidence

- `verify leaf 6c1f22785d0ede7d9594d78521977a8007f607a9: green` (kept receipt in `implementation/`; `verify setup: 0`, `verify cheap: 0`).
- Criterion proofs read back from kept logs: `check c1-collect-all: 0`, `check c1-default-run: 0` (28 PASS / 0 FAIL vs base baseline 28/28), `check c1-halt-log: 0`, `check w2-lint-level-green: 0`, `check c2-repo-lint-final: 0`, `check c3-publish-head: 0` (11/11), `check c3-factory-update: 0` (70 passed incl. `wrangler-removed-ok`), `check c4-grep: 0`, `check c4-acceptance-test: 0` (10/10), `check w5-controls-regex: 0`, `check w5-no-second-copy: 0`, `check c6-final-check: 0`, `check w6-pin-green: 0`.
- Red-before evidence: `check c1-collect-all-red: 1`, `check c2-lint-level-red: 1`, `check c3-publish-head-red2: 1` all recorded at planning with exact failing output in `plan.md`; each is the same case green after the fix — fail-before/pass-after holds for every bug fix.
- Proof-command correction (c3 `--timeout=30000 --isolate`): judged against the plan.synthesis rule — the uncorrected form's red was timeout-caused, not criterion-caused; the corrected command mirrors the repo's own runner `test:factory-update-proofs`; same file, same 11 cases; the deliberate break (base `ref: "main"`) still fails under the corrected command (`c3-publish-head-red2` red with the parent assertion catching main-vs-checkout). Correction accepted.

## Criterion-by-criterion judgment

1. **#960**: `fixtureDirectories` early return matches the design's verbatim text; zero-collection throw names the root at the single callsite (grep confirms no other caller). The leaf-dir and both zero shapes are tested at the CLI, red on base, green after. Default-run equivalence is count-based (28 PASS lines), which the plan justified: enumeration inputs are unchanged tree content and the parent dir carries no `expected.json`, so the recursion cannot collect differently.
2. **#968**: script text is byte-exact the locked value. The scratch-copy test exercises the real wiring end-to-end (copied `package.json`/`biome.json`/grit plugin, symlinked `node_modules`); the planted error prints with file:line:column through the warning flood, warnings-only exits 0. `bun run lint` green on the clean repo and inside `verify cheap`.
3. **#971**: `ref: "HEAD"`; the wrangler fixture drops both `update-ref` lines and the comment, keeps detach/reattach; full suite green including that fixture. The detached-publish test asserts the checkout commit is a parent of the release and the tree drops `issues/` — exactly the criterion's observable.
4. **#976**: both constants derive under `.temp/capture-analysis-validation/`; comment reworded, `RECORDINGS` and header comments untouched; grep states hold; OLDEV deletion is clean (banner line retained as a section comment, no dangling reference). No recording file in the diff; the script was not launched. The `/home/ivan` hit at `check-context-acceptance.test.ts:40` is recorded-evidence content inside the combined-case fixture data (the archived session's cwd), never a live path — not the OLDEV constant, not a defect.
5. **#980**: controller gate is the design's verbatim form; rule sentence now reads "If autoplay is denied"; the exact `assertVideoMarkup` regex matches the controller text (`setAttribute('controls'` inside `offerManual` survives the edit); no second copy in `media-asset-integration.md`. The three HTML fixture pages still carrying `video.play().catch(offerManual)` are locked out of scope by the design ("Fixture pages unchanged", Q5 a, with pinned-hash reasons) — correctly untouched.
6. **#985**: both sites name `Bash(bun:*)` and scope `allowed-tools` to the tools the skill's own steps use; no batch frontmatter in the diff. Grep over `.claude/` and `docs/` finds no other surviving instance of the fixed-recipe teaching (the `allowed-tools: [Read, Write]` string in `run-effort-guard-live.ts:77` is test frontmatter construction, not guidance). The pin test green.
7. **Lesson retirements**: exactly the three lines removed, no other line touched, the two kept lines intact. Retire legitimacy per the lesson rule: #960 and #971 remove their mechanisms on every reachable path (`verify-fixtures.ts` is the only collection site; `publishFixtureRelease` funnels through the one corrected `publishRelease`); #985 is a running mechanical guard — the committed `.claude/settings.json` `Bash(bun:*)` entry, pinned by `page-line-contract.test.ts` so its removal fails the cheap suite — plus removal of the stale teaching itself. Each `Applied` line sits in the same commit as its stopping edit.

## Test-quality judgment

- No test mocks its unit under test; all criterion tests run at the real boundary (CLI spawns, real git clones, real biome binary).
- No test in the diff decides pass/fail by model-written text or a sourceless count; the `PASS ${leaf}` assertion and the lint regex match fixed references that run literally (file paths, biome's rule name — command-shaped output, not prose).
- Test-Change trailers present on every test-path-matched commit (`collect-all.test.ts`, `fixture-harness-proof.test.ts`, `wrangler-removed.fixtures.ts`, `check-context-acceptance.test.ts`, the lint-test fix, and the trailer-only `d0c6b70cfa` for `release-publisher.ts`). The phase move's citation guard accepted them.
- The deleted stale-evidence test carries a real source (brief criterion 4 + the gate folder existing nowhere; base green run confirmed the gate never fired — deletion loses no running case).

## Docs

The diff changes no behavior with a doc page beyond the owned files: `video-playback.md` and `parallel.md` are themselves the doc pages for their behaviors, corrected in place; no `AREA.md` in the diff. Planning's grep found no other page stating the six old claims; spot-verified during review (`extraction and assembly`, `allowed-tools: [Read, Write]`, `proof-34b` across `.claude/` and `docs/`). No documented behavior changed beyond the leaf's own edits.

## Nits

None recorded as blocking. Observed and dismissed: pass/fail fixtures' PASS lines name the runner scratch copy rather than the fixture (pre-existing naming, unchanged by the leaf, no consumer parses those lines); the capture script's `.temp` receipt folder shares its parent with the consumer dir (locked design shape, never run in this leaf).

## Verdict

`ready` — every done-criterion has green proof on the reviewed head, red-before evidence for each bug fix, the verify receipt is green, and no Fix or Nit remains open.

## Handed to A

(none — this is the initial review; Handed-to-A belongs to check.repair)

## Operator actions

None.
