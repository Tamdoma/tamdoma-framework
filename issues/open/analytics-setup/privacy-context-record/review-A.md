# Review A: privacy-context-record

Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`
Reviewed head: `02d348186` (branch `privacy-context-record`)
Diff: `git diff 09f8b8047..HEAD` — 66 files, +893/-514. Waves U1-U4 all landed; worktrees removed.

## Verification evidence

- `bun run test:consent-jurisdiction` — 12/12 PASS at reviewed head.
- `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` — pass, 240 expects.
- `bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing `test-audit-backlink-portfolio`
  `outputs_written` warnings only; confirmed same warning set exists at base via their file paths
  untouched by this diff).
- `bun run test:sb-consent-lifecycle` — PASS.
- Grep sweep of `.claude/skills/arch-create-analytics-config/` and the four blueprints: no
  consent/Clarity `AskUserQuestion`, signals check, or `inputs.goals` remains; the only surviving
  `AskUserQuestion` is `check-credentials.md:232`, the operator apply/decline election (Mode
  Decision Matrix), correctly retained.
- Fixture mirror semantics verified against the landed docs line-by-line: halt order
  (`RETIRED_INPUT` before record load), record required-key set matching `load-handoff` Step 5,
  presence overlay with record-owned `consent.regions`/`providers.clarity` conflict handling,
  consent risk conditions, INVALID_CONFIG ordering, and the doc-marker guard all match
  `analyze-requirements.md`/`clarity-decision.md` as written.

## Fix

- **F1 — `legal_jurisdiction` wrongly required in the legal-spec emission rule.**
  `extract-unit-specs.md` Step 2.8 (the new block after the `legal_source` rules) lists
  `legal_jurisdiction` among the keys whose absence omits `inputs.privacy_context` entirely. But
  the record contract makes `legal_jurisdiction` optional: design D1 marks it `legal_jurisdiction?`,
  `load-handoff.md` Step 5's required-key list omits it, and `contracts.md`/`business-data-discovery.md`
  show it optional. Realistic source: a real project whose operator fills the record per the
  contract — governing law confirmed, no separate legal-page jurisdiction named (the common
  case). Consequence today: the whole `inputs.privacy_context` block is dropped, so the confirmed
  `governing_law` never reaches the legal-page unit and the page falls back to a business-address
  state — content contradicting the confirmed record. Criterion/gap: done-criterion 1 (writer prep
  reads the record) and the design's optional `legal_jurisdiction` field. Smallest fix: treat
  `legal_jurisdiction` as optional in the emission rule — emit the block with it when present,
  omit just that key when absent.

## Nits

- **N1 — Overlay branches `consent.mode`/`consent.required`/`ad_tags`/`providers.ga4:false` have
  no fixture.** The mirror implements them and they're secondary or pre-existing branches; no
  done-criterion names them. Would promote to a Fix only if a named criterion scenario lacked a
  proof.
- **N2 — `analytics_requirements` manifest type is `path` while load-handoff treats it as an
  object.** Pre-existing at base (unchanged semantics), surfaced by the description rewrite; a
  stale-type quirk, not a leaf-introduced defect.

## Verdict

`fix` — one Fix (F1).

# check.fix — 2026-10-07

Reviewed state on entry: B's check.repair completed three repairs at `51cfe2fc8`
(rebased to `4cbc88629`, `cad5d4231`, `41ba71af4`, `ab983a528` on applied head
`ab983a528` over base `80c31d6906e86a6f1b104f000b94743f0f66d0fb`), then a merge
attempt returned the leaf to check.fix with `bun run framework:verify` exit 1:
`test:render-satellite` and `test:emdash-kit` failed with `Cannot find module
'node-html-parser/package.json'`, `astro/cache/memory`, `@playwright/test`,
`typescript` inside temporary fixture directories.

## Cause established

Root `node_modules` was absent in this worktree (`ls node_modules` → 0 entries).
The failing suites spawn fixture subprocesses that resolve packages from the
project root; without installed dependencies every child resolution fails. This
is an environment defect, not a code defect introduced by the leaf — the diff
touches no dependency manifest, no renderer file, and no emdash-kit file.
Repair: `bun install --frozen-lockfile` (599 packages), no lockfile or code change.

## Re-verification at head `ab983a528`

- `bun run test:render-satellite` — exit 0.
- `bun run test:emdash-kit` — exit 0, 116 pass / 0 fail.
- `bun run framework:verify` — exit 0 (full run, 1842s, zero `(fail)` lines).
- `AKROGON_BASE=80c31d6906e86a6f1b104f000b94743f0f66d0fb` + `bun run hooks:parity` — exit 0, 17 pass.
- `bun run contracts:verify` — `contracts: ok` (same pre-existing backlink-portfolio warnings only).
- `bun run test:consent-jurisdiction` — 12/12 PASS.
- `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` — 2 pass / 242 expects, including B's F2 regression.
- `bun run test:sb-consent-lifecycle` — PASS.
- `git diff --check` clean; worktree clean (test-created `__pycache__` removed).

## Repair diffs verified

- F1 (`4cbc88629`): `extract-unit-specs.md` now requires only `governing_law`,
  `consent_scope.regions`, `territories.operating`, `territories.targeted` —
  `legal_jurisdiction` emitted when present, omitted alone when absent;
  `legal-page.md` uses `governing_law` for terms whenever privacy_context is
  present, address fallback only for the optional jurisdiction. Matches contract.
- F2 (`cad5d4231` + `41ba71af4`): internal `privacy_context` object removed from
  the required manifest; the new validator regression drives a path-only plan
  handoff and asserts `valid`, `errors: []`. Fix is minimal — required path key
  retained, body still describes the object via load-handoff.
- F3 (`ab983a528`): SKILL.md `analytics_requirements` retyped `path` → `object`
  (matches the subroutine manifest and kit contract); only the two intentional
  object entries catalogued in `KNOWN_OBJECT_INPUT_DEFECTS` with a design-cited
  comment; `generate:deps` produced no diff. A.N2 closed by this change; A.N1
  remains nonblocking coverage commentary, accepted.

Verdict: pass — leaf moved to check.review for B's re-check of the repair diff.

# check.review (re-check) — 2026-10-07

Applied base: `80c31d6906e86a6f1b104f000b94743f0f66d0fb`. Reviewed head:
`ab983a528`. Repair delta: `c76051cd6..ab983a528` (4 commits).

Re-checked the repair diff against the rubric. F1, F2, F3 repairs verified in
check.fix and re-inspected here: each is minimal, cites its source (review-B.md /
design / plan D4-D6), and introduces no new defects. The F2 regression asserts a
path-only plan handoff validates clean; the F3 manifest retype is consistent with
the subroutine manifest, kit contract, and the catalogued inventory entries.

No new Fixes or Nits. Evidence reused per the rerun rule from check.fix at this
same head: hooks:parity 17/0, contracts:verify ok, consent-jurisdiction 12/12,
analytics-config-contracts 242 expects incl. the F2 regression,
sb-consent-lifecycle PASS, framework:verify exit 0. Worktree clean.

Verdict: ready — no remaining findings.
