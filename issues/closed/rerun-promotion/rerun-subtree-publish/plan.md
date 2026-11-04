# Plan: rerun-subtree-publish

## Implementation notes

2026-11-04 check.repair F1: run the same-origin stray-entry scan before choosing replacement or repair, including absent/empty local subtrees, as brief criterion 5 requires refusal whenever a re-run holds an entry outside `<rel>`.

2026-11-04 check.fix merge M1: the scratch-root scanner bound `const`/`let` file-wide, so a checkout-bound `const localRootPath` judged an unrelated helper's parameter of the same name — the `2026-09-30-static-checker-scope-ownership` lesson exactly. `bindingClasses` became a lexical scope model (block-scoped bindings, parameters unbound, flat-map fallback on imbalance) in `scratch-root-inventory.test.ts`; two scanSource unit cases pin sibling-function non-judgment and inner-shadow resolution.

2026-11-04 check.fix merge M2: `integrations/tests/seo-spider.test.ts` and `pagespeed.test.ts` wrote crawl artifacts under `getSeoSiteArtifactRoot()` = `repoRoot()/seo/`, transiently creating `seo/` in the checkout (visible as `!! seo/` because `/seo/` sits in `.git/info/exclude`). A 78s `driver-failure-mode` status snapshot caught it mid-life. Reproduced on detached base `f1e713afee` (poller saw `seo/example-com`); both files now pin `CLAUDE_PROJECT_DIR` to a temp project root carrying the seo manifest and approved profile, so no `seo/` is created anywhere in the checkout. The upload assertion keeps its committed-bytes contract under the pinned root.

Slot A plan.synthesis, 2026-11-04. Bug fix (standing design): criteria are proven failing on AKROGON_BASE 2b844bbd and passing after, through the real posttool-skill completion and recheck-completion boundaries on temp spec roots. Filesystem only; no grants, env, produces or paid steps (readiness.yaml empty, no credential names in the design, `akrogon status` env check not applicable).

## Decisions

- D1. `<rel>` is `segments.slice(2).join('/')` inside `deriveSharedDeliverableRoots`; `CanonicalDeliverableRoots` gains `rel`, `localSubtreePath`, `sharedSubtreePath`. The promotion root stays `[category, name]`; nothing else about root derivation changes. `<rel>` is repo-relative, under the promotion root, possibly empty (`deliverable_dir` equals the root) and possibly multi-segment.
- D2. One predicate `localSubtreeHoldsOutput(roots)` in shared-promotion.ts: `local <root>/<rel>` is a directory whose `readdirSync` returns at least one entry; when `rel === ''` the entries `promotion.yaml` and `promoted-to.txt` are excluded first. Used by `validatedPromotionRoots` (returns null when true, so verification reads local files) and by `promoteSharedDeliverableForHandoff` (selects replace over repair). `readdirSync`, not `existsSync` (final-check C3: a pre-created empty `<rel>` is a halted re-run and takes repair).
- D3. Record-match branch order, when the predicate is true and `rel` is non-empty: (a) stray scan — every entry under the local root outside `<rel>`, other than root-level `promotion.yaml`/`promoted-to.txt`, is collected by walking each ancestor level of `<rel>` (entries at the root allowed: `rel` segment 1 + the two bookkeeping names; entries at deeper ancestors allowed: the next `rel` segment) — a non-empty stray list returns an error naming the entries before any removal, so the block arrives through the existing `shared-promotion-failed` emit and its recheck command; (b) `fs.rmSync(sharedSubtreePath, {recursive, force})`; (c) `fs.renameSync(localSubtreePath → sharedSubtreePath)` after `mkdirSync` of the shared parent; (d) `writeForwardingMarker` then `promoted: true` with the existing `shared-promotion-complete` emit.
- D4. Record-match branch, predicate true and `rel` empty: copy `shared/promotion.yaml` over the local root's `promotion.yaml` (byte copy, `consumers` survive), delete the local root's `promoted-to.txt`, `fs.rmSync` the shared root, then fall into the unchanged `ensureSharedPromotion` call (shared root now absent: it keeps the carried local record, renames the whole local root, writes the marker).
- D5. Predicate false under a matching record: today's repair path unchanged — obligations remapped to shared, missing-artifacts error, else `writeForwardingMarker` + `alreadyPromoted`. Record-less and foreign-record shared roots keep the two existing refusals exactly; a record-less partial shared root (mid-removal cut-off) therefore stays refused with local payload and carried record kept for the operator (B R6 recovery limit).
- D6. `shared-promotion-conflict` in `evaluateVerificationDisposition` emits only when the shared root exists AND its record does not match this local root. Implemented by exporting `sharedRecordMatches(roots)` (record non-null and `originalPath` matches `localRootRelative`) from shared-promotion.ts; posttool-core keeps its `roots !== null && fs.existsSync(sharedRootPath)` shape and adds `&& !sharedRecordMatches(roots)`.
- D7. No promotion-level obligation check on the replace path. Verification gates promotion in every caller (posttool completion and recheck share `evaluateVerificationDisposition`), and a missing local obligation blocks there first; duplicating the check inside promotion adds a second, weaker instance. The repair path's existing missing-artifacts check is untouched because the predicate-false path can replace nothing.
- D8. Design vs brief: the design's leaf-review corrections supersede the fork text verbatim (record carry for empty `<rel>`; `readdirSync` predicate; record-testing emit; filesystem stray block). No open questions remain for the plan — the design's "Open for the plan" paragraph was deleted by leaf-review C1 once the stray block moved to the filesystem.
- D9. No notice change (fork 4a), no pending-publication state (removed over added, final-check correction), no repair of the per-site `promotion.yaml` consumer mismatch in `technical-seo-fix.md` (recorded, out of scope).

## Read-first paths

- `.claude/hooks/infrastructure/shared-promotion.ts` — `deriveSharedDeliverableRoots`, `readPromotionRecord`, `validatedPromotionRoots`, `promoteSharedDeliverableForHandoff`, `ensureSharedPromotion`, `writeForwardingMarker`, `writePromotionMetadata`.
- `.claude/hooks/posttool/posttool-core.ts` — `evaluateVerificationDisposition` verification probe + `shared-promotion-conflict` emit + promotion call.
- `.claude/hooks/infrastructure/deliverable-verification.ts` — `remappedObligationPath`, `obligationSatisfied`, `collectObligations` (prefix remap already resolves `<root>/<rel>` obligations at shared after the move).
- `.claude/hooks/scripts/recheck-completion.ts` — recheck replays through `completeDispatchResult` → `evaluateVerificationDisposition`.
- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatchResult` → `evaluateVerificationDisposition` wiring.
- `.claude/hooks/infrastructure/paths.ts` — `workspaceSpecRelative`, `sharedDeliverablePath`.
- `.claude/hooks/tests/promotion-recheck.test.ts` — fixture and recheck boundary.
- `.claude/hooks/tests/shared-promotion.test.ts` — repair/consumers/bare-root cases that must stay.
- `docs/reference-index.md` → `.claude/hooks/AREA.md` (test preload, run-from-root).
- `issues/chart/rerun-promotion/forks/rerun-publish.md`, `slots/leaf-review-{B,C}.md`, `slots/rerun-publish-final-check-{B,C}.md` — correction evidence.
- `learnings/LESSONS.md` — no lesson binds this leaf's surfaces; 2026-10-10 env-cwd-guard lesson explains the `TAMDOMA_TEST_SPEC_ROOT` fixture pin shape already in use.

## Interfaces

- `CanonicalDeliverableRoots` + `rel: string`, `localSubtreePath: string`, `sharedSubtreePath: string`.
- `localSubtreeHoldsOutput(roots: CanonicalDeliverableRoots): boolean` (private or exported for tests — not required by any external caller).
- `sharedRecordMatches(roots: CanonicalDeliverableRoots): boolean` (exported; posttool-core consumer).
- `PromotionResult` shape unchanged; callers of `deriveSharedDeliverableRoots` that ignore extra fields unaffected (posttool-core reads `localRootRelative`/`sharedRootRelative`/`sharedRootPath` only).

## Checklist — waves

Single unit (serial-solo: one unit, one wave; implement-issue's rule has A implement it inline, no workers). Product files and test file cannot split: the posttool emit change depends on the shared-promotion export, and one test file covers both.

### U1 — subtree replace, predicate, conflict-emit, proof tests

Owns:

- `.claude/hooks/infrastructure/shared-promotion.ts`
- `.claude/hooks/posttool/posttool-core.ts`
- `.claude/hooks/tests/promotion-recheck.test.ts`

Shared test resource: none (temp spec roots only). Depends on: nothing.

Fixture change: `buildFixture(options?: { rel?: string; tokenFile?: string })` — `rel` defaults `''` (byte-identical existing fixtures); `tokenFile` defaults `'tokens.yaml'`. Handoff `deliverable_dir` becomes `${LOCAL_ROOT}${rel ? '/' + rel : ''}/`, `tokens_file` `${LOCAL_ROOT}${rel ? '/' + rel : ''}/${tokenFile}`, and the seeded local payload lands at `${LOCAL_ROOT}/${rel}/${tokenFile}`.

Doc checklist: no agent or human doc is affected — `.claude/workflow/orchestrator/handoff-schema.md` Shared-Owned Output describes promotion-after-QA generically and stays true; `.claude/hooks/AREA.md` lists no per-behavior claims; `integrations/seo-spider/docs/test-guide.md` mentions the marker only as consumer documentation of the unchanged `promoted-to.txt` format.

## Criterion proofs

Each criterion's observation is the real boundary: `runPosttoolSync` (the real posttool-skill process completing a dispatch) or `runRecheck` (the real recheck script). All sizes seconds. Rerun trigger: source edits under `.claude/hooks/infrastructure/shared-promotion.ts`, `.claude/hooks/posttool/posttool-core.ts`, `.claude/hooks/infrastructure/deliverable-verification.ts`, or the test file itself — `bun test --timeout=30000 .claude/hooks/tests/promotion-recheck.test.ts`. No model or outside stage; no recorded-output rule applies.

Planned tests (all in `.claude/hooks/tests/promotion-recheck.test.ts`):

| ID | Criterion | Boundary | Observes |
|----|-----------|----------|----------|
| T1 | 1 | posttool completion | re-run `rel=site-b` over shared `{site-a, site-b(old), promotion.yaml+consumers}`: phase→finish, `readdirSync(shared/site-b)` = `['tokens.yaml']` content 'rerun', shared site-a byte-unchanged, `promotion.yaml` byte-identical (consumers), `readdirSync(localRoot)` = `['promoted-to.txt']` |
| T2 | 2 | posttool | same minus shared site-b: publishes `shared/site-b/tokens.yaml`, sibling + record untouched |
| T3 | 3a | posttool | `rel=''` re-run: `readdirSync(sharedRoot)` = `['promotion.yaml','tokens.yaml']`, tokens content 'rerun' (stale.txt gone), promotion.yaml byte-identical, local = `['promoted-to.txt']` |
| T4 | 3b-cut-off | recheck | local `{promotion.yaml(consumers)+promoted-to.txt+tokens.yaml}` + shared root absent: recheck exit 0, shared promotion.yaml byte-identical, phase→finish (state after shared-root removal, pre-rename) |
| T5 | 3c-residual | recheck | record-less partial shared root (`site-a` debris, no `promotion.yaml`): exit 1, output names shared root, local `promotion.yaml`+payload intact, no marker written |
| T6 | 4 | recheck | shared `{site-a, promotion.yaml}`, shared site-b absent, local site-b payload: recheck exit 0, shared site-b holds 'rerun' payload, phase→finish |
| T7 | 5a | posttool | local site-b holds `notes.md` but required `tokens_file` missing (shared old site-b has it): blocked — phase stays 'promote', output names `tokens.yaml`, output lacks `shared-promotion-conflict`/record-mismatch wording; local output and shared untouched |
| T8 | 5b | posttool | local root holds `stray-dir/payload.txt` beside site-b: blocked — output names `stray-dir`, phase 'promote', shared promotion.yaml+site-b+site-a byte/file unchanged, local site-b+stray intact (nothing moved) |
| T9 | 6a | posttool | local root marker-only (`promoted-to.txt`), nested `rel=site-b`: repair path — phase→finish, shared site-b byte-unchanged, marker refreshed |
| T10 | 6a | posttool | local `site-b` present but empty: same repair expectations as T9 |
| T11 | 6a | posttool | `rel=''`, local root holds only `promotion.yaml`: repair path — phase→finish, shared byte-unchanged |
| T12 | 6b | posttool | `rel=site-b`, `tokenFile=promotion.yaml`, shared site-b holds `old.yaml`: nested bookkeeping name counts as payload — shared `site-b` = `['promotion.yaml']` (new content), `old.yaml` gone, phase→finish |
| T13 | 6c | (existing tests) | record-less shared root: `bare shared root folder (no record) is never proof` + T5's refusal; foreign record: `shared root with a record naming another local root refuses` — existing, no new case |

Existing tests that must stay green and prove criteria/conditions already: `shared root with a record naming another local root refuses` (6c foreign), `bare shared root folder` (6c record-less), `recheck preserves a promotion record written before the rename` (D4 relies on it), `recheck over a completed promotion keeps consumers entries` (repair keeps consumers, 6), `retry over a cut-off promotion preserves existing consumers entries` in shared-promotion.test.ts (root marker-only repair, 6a first clause), `reports both conflicting roots when a moved destination lacks its record` (D6 keeps this emit reachable).

### Condition checks (per-decision violation cases)

- D3 must delete shared `<rel>` and move local `<rel>` (merge/keep-stale would publish old files): T1/T2 red on base; violation demo E1 (record-match branch replaces `sharedSubtreePath` handling with `rmSync(sharedRootPath)` whole-root delete) run against T1+T4 — shows site-a/consumers/site-b assertions catch the wrong-removal class.
- D3 must not move on stray: T8 red on base; demo E2 (record-match branch gets a naive `rm shared/site-b; rename local/site-b` with no stray scan) — shows T8 red through the missing `stray-dir` naming and the phase advance.
- D2 `readdirSync` not `existsSync` (empty `<rel>` is a halted re-run, must repair): T10 red on base; demo E3 (predicate shape `existsSync(local/site-b)` in the record-match branch) — shows shared site-b replaced by the empty dir, T10's byte-unchanged assertion red.
- D2 bookkeeping exclusion is root-only: T12 red on base; demo E4 (predicate excludes `promotion.yaml`/`promoted-to.txt` at every level) — shows T12 red because the bookkeeping-only subtree stops counting as payload.
- D6 emit tests the record, not `promotion === undefined`: T7 red on base; demo E5 (make `validatedPromotionRoots` return null unconditionally — the violating state the criterion names) — shows T7 red on the emitted `shared-promotion-conflict` line.
- D4 copies the record and drops the marker before the rename: T3 red on base; demo E6 (record-match branch `rmSync(sharedRoot)` + `renameSync(localRoot → sharedRoot)` without the carry) — shows T3 red on consumers loss, stale `promoted-to.txt` surviving at shared, and `stale.txt` handling.
- D5 record-less refusal kept: T5 green on base (pins the residual state B R6 names); demo E1 also exercises T5's boundary indirectly (no — record-less path is before the branch); T5's refusal is an existing path, condition traced: the replace code sits strictly after the `record === null` refusal, so a partial shared root cannot reach removal code by construction.
- D7 no duplicated obligation check: traced, not demoed — promotion is unreachable when verification blocks (both callers run `evaluateVerificationDisposition` first); T7 proves the block lands at that boundary.

## Red evidence (base runs)

All runs `bun test --timeout=30000 ./.claude/hooks/tests/promotion-recheck.test.ts -t <pattern>` from the repo root through `akrogon run-check`; logs under `implementation/`. Tests committed at 077f1324 (`Test-Change:` trailer).

Base run, `check rerun-tests-base: 1` (implementation/check-rerun-tests-base-1793796925797-1391876.log) plus the T3 rerun below:

| Test | Base result |
|------|-------------|
| T1 re-run subtree replace | RED — `shared site-b holds exactly the new files` got `meta:\n  project: old` (silent stale accept: verification remapped to shared, `alreadyPromoted`) |
| T2 second-site publish | RED — `phase advanced past promote` `Expected "finish" Received "promote"` (verification block: `Output not found: .../site-b/`) |
| T3 root-level replace | RED (clean base, check-rerun-t3-base-clean) — `shared holds exactly ...` received extra `stale.txt`; stale pack accepted |
| T4 root cut-off after shared removal | RED — `marker never reaches shared` `Expected false Received true` (whole local root renamed carrying `promoted-to.txt`) |
| T5 record-less partial shared root | GREEN — existing refusal already keeps local payload; pins D5 |
| T6 nested cut-off after shared `<rel>` removal | RED — `recheck exited 1`, `deliverable-verification-failed Output not found .../site-b/` |
| T7 missing local file | RED — `completion blocked Expected "promote" Received "finish"` (remap found the file at shared; silent stale) |
| T8 stray local entry | RED — `completion blocked Expected "promote" Received "finish"` (stray accepted, subtree stranded) |
| T9 nested marker-only repair | GREEN — pins the repair path for nested rel |
| T10 empty local subtree | GREEN — pins halted-rerun repair |
| T11 root local only `promotion.yaml` | GREEN — pins marker/record-only repair |
| T12 nested bookkeeping payload | RED — `phase Expected "finish" Received "promote"` (`site-b/promotion.yaml` absent at shared → verification block) |

Violation demos (temporary edits, all discarded; product file clean at test commit):

- E1 whole-root `rmSync` in record-match, `check demo-e1-whole-root-rm: 1` (check-demo-e1-...-1404251.log): T1 red `ENOENT scandir shared/site-b` — deletion of record + siblings detected; T6 red `recheck exited 1`.
- E2/E3 naive subtree move (`existsSync`, no stray scan), `check demo-e23-naive-move: 1` (...-1410863.log): T8 red `Expected "promote" Received "finish"` — stray moved silently; T10 red `ENOENT open shared/site-b/tokens.yaml` — an `existsSync` predicate lets an empty dir erase the shared pack.
- E4 bookkeeping excluded at nested level, `check demo-e4-nested-bookkeeping: 1` (...-1414242.log): T12 red `Expected "finish" Received "promote"` — payload refused.
- E5 `validatedPromotionRoots` returns null unconditionally, `check demo-e5-null-probe: 1` (...-1419898.log): T7 red — output contains `[WARN][shared-promotion-conflict] Shared destination lacks a matching promotion record` on a same-origin record (the exact wrong diagnostic).
- E6 whole-root rm+rename without carry/marker-drop, `check demo-e6-no-carry: 1` (...-1422888.log) + rerun-t3-base (...-1443848.log): T3 red — shared `readdir` = `['promoted-to.txt','tokens.yaml']`: `promotion.yaml`+consumers destroyed, marker leaked to shared, phase blocked 'promote'.

D5 refusal condition (record-less partial shared root) is green-pinned by T5 and traced: the replace code sits strictly after the `record === null` refusal, so no partial shared root reaches it by construction.
