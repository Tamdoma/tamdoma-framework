# Implementation report: optional-evidence-ids

Base `96998448` (already current at refresh; rebase no-op) → head `a040964c`. Delegated run, one wave of two workers on detached worktrees, both cherry-picked, both worktrees removed.

## Commits

- `eced2298` — criterion tests committed at plan.synthesis (before product code).
- `97214aa4` — test tidy.
- `cb14b760` — U1: both schemas' `required` lose `session_id`/`tool_use_id` at every level; `assemble-page.ts` stamp copies each id only when the draft carries it; `AnchorJudgment`, `EvidenceDoc.generation`, `ManifestPage.generation`, `ChoiceFile` id fields optional.
- `a040964c` — U2: `write-satellite-batch/SKILL.md` (:74, :92, :100), `dilutor-choice.md` (:25), `repair-links.md` (:42), `repair-review.md` (:41), `repair-paragraphs.md` (:48) stop asking workers for the ids.

## Changed files and reasons

- `.claude/skills/write-satellite-content/data/page-evidence.schema.json`, `weave-manifest.schema.json` — required→optional at draft root, `generation`, `anchor_judgment`; properties kept (`additionalProperties: false` stays valid for old files; D1).
- `assemble-page.ts`, `content-weaver-contract.ts`, `finalize-network.ts`, `update-units.ts` — conditional stamp + optional type fields (D2, D3).
- Five instruction `.md` files — id asks removed (D4).
- `test/fixture-network/phases/contract-test.ts` — id assertions relaxed to present-means-non-empty in the test commit (D5, locked false expectation).

## Commands run

- `bun install --frozen-lockfile --backend=copyfile` — ok.
- `check u1-changed-tests: 0` (127 pass across the four touched test files) — `implementation/check-u1-changed-tests-1793516219809-869693.log`
- `check u2-changed-tests: 0` (541 pass, whole `write-satellite-content/test/`) — `implementation/check-u2-changed-tests-1793516235071-871918.log`
- `bun run skills:typecheck` — clean (also run by worker `check skills-typecheck: 0`).
- `akrogon verify` on `a040964c` — **green** (fresh checkout; `test:satellite-fixture-network` inside the cheap suite passed). Corrected claim: the fixture spine copies `04-content` and rebuilds session bodies — it never runs the assembler, so it proves the recorded tree is a valid build input, not that recorded content still assembles. The assembly byte comparison for criterion 2 is the `byte-identically` case added under check.fix below.

## Criterion proofs (final head `93996359`; a040964c-era logs below, superseded logs cited under check.fix refresh)

| Criterion | Command | Result | Log |
|---|---|---|---|
| 1 id-less draft assembles + validates; pre-change rejected | `bun test assemble-page.test.ts -t "a draft without session/tool ids assembles"` | pass | `check c1-idless-assemble: 0 implementation/check-c1-idless-assemble-1793516255372-887669.log` |
| 2 recorded fixtures validate; finalize+assemble keep ids; assembly byte-identical | `bun test content-batch-schemas.test.ts` (22 pass incl. `byte-identically`); `finalize-network.test.ts -t AC6.1`; `assemble-page.test.ts -t "exits 0, prints ASSEMBLY_OK"` | pass | `check c2-idc-fixtures: 0`, `check c2-idc-finalize: 0`, `check c2-idc-evidence: 0` (implementation/, same suffixes `-887927`/`-890605`/`-890909`); `check c2-byte-replay: 0 implementation/check-c2-byte-replay-1793516989693-1413890.log` |
| 3 stamp carries no id keys | same C1 test — `generation` asserts `not.toHaveProperty` on evidence and manifest rows | pass | same c1 log |
| 4 no worker asks for ids (agent-judged) | `grep -n "session_id\|tool_use_id"` over the five files | 0 asks — single residual is `SKILL.md:92` factual stamp note, per criterion wording | `check c4-id-asks-gone: 0 implementation/check-c4-id-asks-gone-1793516262692-891186.log` |

## Worker returns folded in

- U1 (sa-1): `2145e256` — all targeted tests green incl. `skills:typecheck`; cherry-picked as `cb14b760`.
- U2 (sa-2): `07aa04ae` — grep evidence cited; cherry-picked as `a040964c`.

## Proof-command corrections

None — every planned command ran as written and observed its result.

## Known limitations / unverified criteria

- None. D6 note for review: `.claude/skills/write-review-copy/subroutines/lanes/satellite.md:20` still instructs setting the ids — outside the brief's named files, deliberately unchanged.
- Seconds-sized suite; no slow runs, no env vars, no grants used.

## 2026-11-01 check.fix (review F1)

B found criterion 2's assembly byte comparison missing: `test:satellite-fixture-network` copies `04-content` and rebuilds bodies but never runs the assembler. The `byte-identically` case in `content-batch-schemas.test.ts` now replays `assemble-page.ts` per revision — base `96998448` sources extracted via `git show` into a temp tree, head sources alongside — over staged inputs derived only from committed recordings: bodies rebuilt by `rebuildSessionBodies`, the contact evidence draft reconstituted from its recorded manifest row (judgments, rebased hash, ids) and the page's recorded `meta_description`. `site-2`/`site-4` contact pages assemble exit-0 on both revisions and every emitted file (`pages/contact.md`, `evidence/contact.json`, `weave-manifest.json`) compares byte-for-byte equal between revisions — generation and anchor-judgment ids included.

Two replay limits are asserted in-test rather than silently: site-1/site-3 contact carry a recorded body h1 the `body_h1` gate (on base and head) aborts on — no output exists to compare; and the committed contact briefs' `title` postdates the recordings (`24 7 Services` vs recorded `Contact`), so emitted page bytes cannot equal recorded bytes on any revision — only base-vs-head equality is claimed.

Deliberate break (id stamps dropped): `check cf-deliberate-break: 1 implementation/check-cf-deliberate-break-1793517061475-1439210.log` — head/base byte compare fails exactly where ids differ.

Evidence: `check c2-byte-replay: 0 implementation/check-c2-byte-replay-1793517080745-1472912.log`, full file `check c2-batch-file: 0 implementation/check-c2-batch-file-1793517087202-1483064.log`, `skills:typecheck` clean.

## Refresh during check.fix

Prior reviewed base `96998448` / head `a040964c` → refreshed base `fc5a3a56` (`suspended-stop-supersede` landed: hook scripts and tests only, disjoint from this leaf's files) / head `93996359`. Conflict-free rebase. All criterion proofs rerun on `93996359`: `check c1-idless-assemble: 0 -1483998.log`, `check c2-idc-finalize: 0 -1485051.log`, `check c2-idc-evidence: 0 -1487990.log`, `check c4-id-asks-gone: 0 -1521764.log` (inverted grep — no residual id mention at all now; the earlier "SKILL.md:92" note was stale), plus `akrogon verify` green on `93996359` (`check cheap: 0 implementation/check-cheap-1793517142493-1523462.log`).

## 2026-11-01 check.fix (merge rejection F3)

Merge attempt `705dc30a` rejected on red: `test:satellite-content` red via F3 (B's `content-batch-cleanup.test.ts` nested a `bun test` spawn, banned by the pre-existing `no-test-respawn` guard) plus 4 pre-existing reds in `test:satellite-update-discard` (`SATELLITE_APPROVAL_STALE_AUDIT`, fixture TTL crossed wall-clock on 2026-10-31).

F3 repair (`d3a1a0d0`): replay machinery extracted to `content-batch-replay.ts` (`runReplay`, finally-scoped cleanup, `bunBin` injection); `byte-identically` calls it in-process; the cleanup regression calls `runReplay` twice in-process with a resolvable and nonexistent binary — no nested test run, no guard evasion. Reproduced red first: `check f3-reproduce: 1 ...-538658.log`. Green: `check f3-respawn-guard: 0 ...-611420.log`, `check f3-cleanup-regress: 0 ...-618932.log`, full suite `check f3-suite: 0 ...-620237.log` (544 pass).

Discard red (not leaf-caused): reproduced red twice on head `d3a1a0d0` (`check discard-red-1: 1 ...-634877.log`, `check discard-red-2: 1 ...-639856.log`, same 4 tests each), then identical failures on base `49217fd2` in a detached worktree — base-red by the seat's own completed base run. `akrogon verify --known-red` ran the leaf-scope suite only (green; receipt `verify leaf d3a1a0d0: green`). Filing via seed-issue lifecycle rules found open report **Tamdoma/tamdoma-framework#521** covering the same failure (same mechanism, same 4 tests, filed from another leaf) — per the covering-report rule nothing was posted; URL recorded here.

Branch state: rejected merge attempt had already rebased onto `49217fd2` (range-diff equal); A refreshed base `fc5a3a56`→`49217fd2`, head `cd54875f`→`d3a1a0d0`.

## 2026-11-01 check.fix (merge attempt de838af0 rejection)

The second merge verify rejected on `framework:verify` exit 1. The known-red base comparison confirmed the four discard failures (`SATELLITE_APPROVAL_STALE_AUDIT`, covered by Tamdoma/tamdoma-framework#521, base-red established last pass) but the retry also showed retry-only failures — DNS installs (`EAI_AGAIN github.com`, manifest downloads), browser timeouts (`page.goto`, `blepsis navigate`), a 30s dev-server start — that the base run did not reproduce.

B's disposition required narrow reproduction of each failing unit through run-check on head `d3a1a0d0`. All green:

- `check retry-playback: 0 implementation/check-retry-playback-1793524681783-1628007.log` (7 pass)
- `check retry-emdash-kit: 0 implementation/check-retry-emdash-kit-1793524784083-1692628.log` (135 pass)
- `check retry-version-migration: 0 implementation/check-retry-version-migration-1793524849161-1760426.log`
- `check retry-variant-parity: 0 implementation/check-retry-variant-parity-1793524904813-1789443.log`
- `check retry-hero-first-paint: 0 implementation/check-retry-hero-first-paint-1793524973243-1803148.log`
- `check retry-hooks-selftest: 1 ...-1808942.log` then `check retry-hooks-selftest-pinned: 0 implementation/check-retry-hooks-selftest-pinned-1793525202348-1858306.log` (4819 pass). The first run's only failure was `bun runtime pin > selftest runs on the pinned Bun build` — environmental: ambient `bun` is 1.4.4, the suite pins `node_modules/.bin/bun` (revision 620b50f). Rerun with the pinned binary first on PATH is fully green. No leaf file is touched by either outcome.

No code change this pass: the leaf's own surfaces stayed green (`test:satellite-content` 544 pass under `check f3-suite`) and every retry-only failure reproduced green, consistent with transient network/browser flakes in the merge runner's environment, not this leaf. The discard suite remains base-red under #521. `akrogon verify` head `d3a1a0d0` reuses green receipt `2fc3710a-12cc-4666-8fbc-dad1b76e9b7e`.
