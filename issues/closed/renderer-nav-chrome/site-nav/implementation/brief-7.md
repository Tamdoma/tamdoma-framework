# Brief U7: site-nav end-to-end (plan D11, brief criterion 8)

## 1. Goal

Implement plan D11: `site-nav-e2e.test.ts` + `site-nav-e2e-run.ts` prove the
whole leaf on a fixture network of six affected sites plus one read-only peer,
through the real planner, frozen renderer, capture and review gate, with both
named negatives.

## 2. Numbered acceptance criteria

1. Fixture network: six affected sites covering all three header variants and
   both pinned behaviours at least once, with longest-label navs (22-char
   labels), plus one read-only peer (static + sheet, recorded chrome-plan,
   chrome.json and content, excluded from the affected set).
2. Runner uses the real U1 planner, the real U6 frozen bundle, real U4 capture
   (Playwright-driven Chromium for interaction asserts: headless, trace on,
   video off) and the real U5 gate; no mocks of leaf surfaces.
3. Asserts: section-root nav with labels + about last on every variant;
   behaviour mix pinned 3 / pinned-bar 3 / static 1 (peer) and menus drawer 3
   / overlay 2 / sheet 2 with the peer holding sheet; one-row desktop headers
   at 1440 (`rows===1`, `overflow_px===0`) and menu presentation at 1024;
   open-menu Tab-walk reaches the last link; Escape closes and refocuses the
   summary; menu opens with JS disabled; anchor targets and focused controls
   uncovered with the menu closed; byte-identical rerun dists; chrome-plan-only
   edit stales `chrome_plan`.
4. Negative 1: a peer set exceeding quota halts `CHROME_MIX_IMPOSSIBLE`.
   Negative 2: a gate run whose review lacks the menu-open P1 entry halts
   `REVIEW_MENU_EVIDENCE_MISSING`.
5. All work runs in the child runner under `mkdtempSync(os.tmpdir())`; the
   test file only spawns it and asserts `result.json` checks; run output path,
   command and exit result print to console for the implementation report.
6. `bun test ./.../site-nav-e2e.test.ts` green; `./` prefix required (bare
   `bun test <path>` matches nothing and exits green).

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts` and
  `chrome-copy-e2e-run.ts` (the child-runner + `result.json` pattern to copy)
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts`
  (fixture-run helpers)
- The six landed unit diffs on the lane (planner, renderer, build-record,
  capture, gate, frozen version)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Existing pattern to copy: chrome-copy's runner structure (setup network,
  run real phases, collect `{id, ok, detail}` checks, write `result.json`).

## 4. Change list and needed interfaces

Files:

- NEW `dev-render-satellite/test/site-nav-e2e.test.ts`
- NEW `dev-render-satellite/test/site-nav-e2e-run.ts`
- NEW `dev-render-satellite/test/fixtures/site-nav/` (chrome.json,
  chrome-plan, pages, peer records)

Consumed interfaces (all landed on the lane; copy exact shapes from source):

- `planChrome` quotas incl. N=7 worked split (brief U1)
- `PageContext.chromePlan`, details/nav/behaviour markup, heading ids (U2)
- `chrome_plan` stale key (U3)
- `CaptureEntry.state`, measured `menu_open`/`scrolled`/`anchor`/`header_fit` (U4)
- `P1Result.state`, gate halt (U5); frozen `RENDERER_VERSION` (U6)

Chromium: `/usr/bin/chromium` exists; `@playwright/test@1.63.0` is already a
dev dependency. If Playwright's bundled chromium is absent, launch with
`executablePath: "/usr/bin/chromium"`; set `CHROME_PATH=/usr/bin/chromium`
for `page-measure` fallback paths. No new dependency.

Chunks that must land first: U1-U6, all on the lane. Paths this unit owns:
the three paths above. Shared test resources: OS temp dir only (unique
`mkdtempSync` prefix per run). Consumed output: the frozen bundle + all unit
diffs.

## 5. Do-not, reasons and exceptions

1. Do not mock the planner, renderer, capture or gate; criterion 8 requires
   the real surfaces. Fixtures stand in for agent-written content only.
   Exception: none.
2. Do not write run output anywhere except a fresh `mkdtempSync` dir (fixed
   tmp names are symlink-plantable). Exception: none.
3. Do not touch leaf source outside the three owned paths; a source bug found
   here is a mismatch with the failing check pasted, not a drive-by fix.
   Exception: none.
4. Do not weaken any assert to green; a failing assert is evidence. Exception:
   a revised brief from B.
5. On any conflict between this brief and the plan or live code, return a
   mismatch naming the requirement, the actual code, and the smallest brief
   correction instead of changing scope or an interface. Exception: a revised
   brief from B authorizing the change.

Reasons restated: the e2e is the leaf's proof, so its surfaces stay real and
its failures stay loud; source fixes route through B; mismatches go back to B.

## 6. Ordered steps

1. Fixtures for criterion 1 (six sites + peer; longest labels; variant
   coverage via seeded assignment or fixture `variant-assignment.json`
   with `source:"fixture"`).
2. Runner skeleton (spawn-safe, `result.json`) for criterion 5; one passing
   smoke check first.
3. Real-phase wiring (plan, render via frozen bundle, capture, gate) for
   criterion 2.
4. Interaction asserts via Playwright (criterion 3, second half), then static
   asserts (criterion 3, first half), rerun-identical and stale checks.
5. Both negatives (criterion 4), each asserting the named halt.
6. Full e2e green twice in a row (criterion 6), then section 7 command.

Advisory size: about 5 files, under 30 turns. If the runner exceeds this,
return what is done plus a mismatch scoping the remainder; do not silently
narrow asserts.

## 7. Commands

Only this changed-test command (base supplied):

```bash
export AKROGON_BASE=e159f17eb62d5208b2faabed85d9dc70744f4c13
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted check during development (with `./`):

```bash
bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with the e2e green twice consecutively and section
7 passing. Paste the console lines (command, exit, output dir), the failing
check list (empty), and section 7 results. Name the temp output path.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
