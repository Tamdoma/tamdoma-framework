# Implementation report: finding-remedy-records

## What changed

- `scripts/finding-records.ts` (new): `FINDING_RECORDS` — 62 remedy entries, one per repairable emitted code, verbatim-condensed from the five repair docs' resolution bullets; `EmittedCode`/`EmittedItem`/`RepairableCode`/`UnrepairableCode` (`'page_unreadable'`); each record carries `kind` (RepairKind) and `ITEM_KIND` is derived from the records (`Object.fromEntries`) — the single routing source; `parseEmittedCode`, `remediesFor`, `UNREPAIRABLE_CODES`.
- `verify-network.ts`: `Item` → `EmittedItem`; `add` takes `EmittedCode`; `addCheck` decodes via `parseEmittedCode` and throws `unknown check code: <UPPER>`; `brief.remedies = remediesFor(bucket.items)` in the brief loop covering page, synthesized, choice, chrome, display buckets; `page_unreadable` skipped by the existing unmapped guard and emitted verbatim as before.
- `assemble-page.ts`: `addCheckFinding` decodes via `parseEmittedCode`, throws naming the UPPER code on `null`; `?? fallbackKind` catch-all deleted.
- `ranked-window.ts`: `RankedListCode` literal union; `checkRankedList` returns it.
- `page-brief.ts`: dead `import type` paths repointed to real owners.
- `page-brief.schema.json`: optional closed `remedies: [{code, remedy}]` entries.
- `gate-repairs.ts`: `PAGE_REPAIR_KINDS = {paragraphs, links, review}`.
- `context-build.ts`: appends `## Subroutine: shared/repair-page-procedure` once after the subroutine loop when any batch item's `repair.kind` is a page kind.
- `subroutines/shared/repair-page-procedure.md` (new): shared mechanics only — draft conversion, swap repairs, evidence/judgments/assembly, refusals. Per-code remedies live in `FINDING_RECORDS`, never in context (criterion 4).
- `repair-{paragraphs,links,review}.md`: frontmatter, title, intro, `repair.items` description kept; resolutions + shared mechanics cut, replaced by a pointer line; `spec_path` frontmatter names remedies (B repair).
- `repair-{chrome,display}.md`: resolution lists replaced by a pointer to the brief's `remedies`; detail-level mechanics kept; `spec_path` frontmatter names remedies (B repair).
- `write-satellite-content/SKILL.md`: `shared/repair-page-procedure` catalog row (mechanics only).
- `package.json`: `skills:typecheck` gained the leaf's script set — `tsc` covers the leaf graph transitively.
- Fixture: `site-1/04-content/recording-meta.json` re-recorded twice (run at `980bc52b98`, re-run at `92e07d1d90` under the renewed grant); `site-1/07-build` re-rendered over the recorded chrome input at pooled renderer 1.11.3, frozen `2026-05-10T12:00:00.000Z`.

## Base and head

- Base: `5450d748cf` (origin/main at rebase).
- Head after A's check.fix round: `92e07d1d90`. Commits: `73e49a45d3`..`67bce2b16a` B's repair (kinds into records, verbatim restoration, assembly emission coverage, frontmatter remedies), then `7e6c9d82b8` (A test work: pins retargeted, no-catalog case, base-kind comparison, planted generation_missing/claim_bindings_missing cases), `0aeba18c6d` (A docs/helper: Item resolutions removed, catalog row, chrome doc dedupe, `cannedChrome` flag), `92e07d1d90` (site-1 07-build re-render over recorded chrome), `recording-meta.json` (grant run 3, this head).

## Evidence (check.fix round 2, head `c6cfa27ed4` + test-only fix)

- `bun run test:satellite-content`: 843 pass, 0 fail (`check-repair2-content-*.log`) — now green on the corrected expectation, verified under all three `AKROGON_BASE` values and unset.
- B's own green proofs at `c6cfa27ed4` (his pass, no input changed since): recorder tests `check-repair2-B-recorder-*.log` 29/29, render `check-repair2-B-render-*.log` 272/272, expectations `check-repair2-B-expectations-*.log`, replay `check-repair2-B-replay-*.log` 16/16, cheap incl. fixture-network `check-cheap-1794413863321-4181669.log`. Typecheck inputs unchanged since its green.

## Evidence (check.fix round, head `92e07d1d90`)

- `bun run test:satellite-content`: 843 pass, 0 fail across 41 files (`check-fix-round-content-*.log`).
- `bun run skills:typecheck`: exit 0 (`check-fix-round-typecheck-*.log`).
- `bun run framework:verify:cheap`: exit 0 (`check-fix-round-cheap-*.log`).
- `akrogon verify --sha 92e07d1d90...`: `verify leaf 92e07d1d907817b2a185ba7cc9ecc87d674053a4: green`.
- `bun run test:satellite-fixture-network`: PASS over the re-rendered 07-build (`check-fix-round-fixture-*.log`).
- `bun run test:renderer-expectations`: all PASS (`check-fix-round-expectations-*.log`).
- `bun run test:render-satellite`: 272 pass, 0 fail (`check-fix-round-render-*.log`).
- `bun run test:recording-replay`: 16 pass (`check-fix-round-replay-*.log`).
- `bun test --isolate fixture-weave-recorder{,-repair}.test.ts`: 29 pass (`check-fix-round-recorder-*.log`).
- B-F6 observation (`check-fix-round-c7-observation-*.log`): a blank `nav_labels["/appliance-installation"]` planted on the staged recorded chrome emits `chrome_copy_invalid: site-1 /appliance-installation /appliance-installation: blank`, and the `site-1/chrome` repair brief carries `remedies: [{code: chrome_copy_invalid, remedy: <record text verbatim>}]`.
- B-F5 recorded-input re-render (`check-fix-round-recorded-render-*.log`): staged run `cannedChrome=false` renders 4 sites, comparison=pass; site-1 `build-record.json` input_hashes.chrome `2eaf199ee7f5...` equals the recorded `chrome.json` sha (was canned `6392702f...`); run2 dist byte-identical (diff exit 0).

## Grant count lines

- grant: readiness.yaml grants[0] (2026-11-11, operator door pane t3k) — at most 1 recorder invocation reaching a paid session, at most 3 sessions. Count before this launch: 0 of 1.
  - outcome run 1: exit 1 before any paid session (0 of 3 sessions, no billing) — `advance-phase content-writing` admission refused on the manifest rule. Uncounted.
  - outcome run 2 (after upstream `5450d748cf` landed): exit 0, 3 gate rounds, 2 sessions, total_cost_usd 0.5348262, wall 101s. Bound consumed: 1 of 1 invocations, 2 of 3 sessions.
- grant: readiness.yaml grants[1] (2026-11-11, watch session — renewal because B's commits changed chrome repair model-facing inputs after the first recording) — at most 1 recorder invocation, at most 3 sessions. Count before this launch: 0 of 1.
  - outcome run 3 (at head `92e07d1d90`): exit 0, verify accepted after 3 gate rounds, 2 sessions (1 chrome repair via meta-batch-slot-6, 1 copy judgment), wall 98s (`check-fix-round-record-*.log`). The repair session restored `chrome.json` byte-identical to committed bytes; `recording-meta.json` now pins `source_revision`/`consumer_revision` `92e07d1d90`. Bound consumed: 1 of 1 invocations, 2 of 3 sessions.

## Resolved blocker (was: operator blocker)

The first recorder invocation failed pre-session on `advance-phase`/`checkManifestRule` admission. Upstream fix `5450d748cf` ("let chrome-only runs skip content-writing") landed on main; the leaf rebased onto it and the verbatim command runs green.

## Criterion results

- **C7 (paid run) — verified at the repaired head.** Run 3 (grants[1]) re-recorded site-1/chrome through the real paid lane at `92e07d1d90`: the repair session resolved the planted blank `nav_labels["/appliance-installation"]` defect (item `chrome_copy_invalid`, remedy from the brief's `remedies`) and restored committed bytes; recording-meta updated.
- **W5 (free refresh) — done.** `site-1/07-build` re-rendered over the *recorded* chrome input (the B-F5 fix): canned staging previously overwrote `chrome.json` with synthesized site-id labels, so the committed build showed canned strings; the re-render at pin 1.11.3 + frozen time renders the recorded nav labels/footer. `record-expectations.ts` verify-mode all PASS (no renderer version moved; the `--record` flag takes a version arg and was a misuse — documented).
- **C4 (no per-code catalog in context) — repaired.** `## Item resolutions` deleted from `repair-page-procedure.md`; the shared file is mechanics-only; `repair-chrome.md`'s duplicated `chrome_copy_repeat` sentence removed; the new finding-records test asserts the injected batch context holds no `Item resolutions` section and names no unrelated code remedies.
- **C5 (base kind parity) — covered.** `finding-records.test.ts` reads the base revision's `ITEM_KIND` block via `git show <AKROGON_BASE|merge-base>:verify-network.ts` at test time and asserts every base code keeps its kind (B's nine new assembly-emitted codes legitimately extend the set).
- **C6 (all emitted codes remedy-covered) — covered.** Planted fixtures: `generation: absent` evidence → `generation_missing` remedy; `claim_bindings: 'not-an-array'` → `claim_bindings_missing` remedy, both asserting the record's remedy text on the repair brief.
- **C8 (all six consumers) — run.** Content suite, skills:typecheck, cheap gate (covers `test:satellite-fixture-network`), renderer-expectations, render-satellite, recording-replay, and the two recorder test files all green on this head; logs cited above.

## Notes for check

- `akrogon verify` takes no slug (positional is `z.tuple([])`); earlier `akrogon verify <slug>` invocations in this session failed on that, not on the leaf.
- The staged `verify` run for B-F6 emits unrelated pre-existing findings on the staged sites (meta_description/anchor hash drift from staging) — the chrome item is the observed behavior.
- `7e6c9d82b8` is the test commit (delegated-mode test-first: pins retargeted to the surviving owner before the docs changed). `0aeba18c6d` holds the procedure/SKILL/chrome doc edits plus the `fixture-ctx.ts` `cannedChrome` flag.
- Fix round 2 (B-F6/F7): `chrome-label-context.test.ts` splice expectation was deterministic-red under bases already carrying the display rule — the live builder inserts the procedure *before* `## Rule: display copy`/`## Log facts`, the test spliced after. Fixed to splice at the earlier anchor; green under `AKROGON_BASE` = fea38c0ca3 (my env, lacks both), 5450d748cf (leaf base, rule only), and c6cfa27ed4 (self, moved owner). Earlier `843/0` was real under my env's base but the test was wrong — corrected, not a flake.
- `finding-records.test.ts` `baseKinds` now falls back to parsing `finding-records.ts`'s per-code `kind:` fields when the chosen revision's `verify-network.ts` has no `ITEM_KIND` block — the historical comparison stays valid on bases carrying the moved owner (post-merge, or this leaf's own commits as B repro'd).
- A-F4's earlier fix-round (catalog row + chrome dedupe) is the same repair B's F1 named; this round completed it (section removal + pins + C4 case).
