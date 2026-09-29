# Brief R2: repair review-A F1 + F2 (+ N1 dead var, N2, N3)

## 1. Goal

Repair review-A findings F1 (server-failure attribution timing) and F2
(media-query overlap at exactly 70rem), plus nits N1 (dead `const p`), N2
(planner `site_id` check) and N3 (prep doc anchor line). N4 stays as is
(strict, not weakened).

## 2. Numbered acceptance criteria

1. `satellite-site-capture.ts` attributes server-side failed requests per job:
   each capture entry's `failed_requests` holds exactly the failures its own
   job observed (plus the page-measured set for `default`), not the previous
   job's leftovers. The `path !== urlPath` filter is preserved.
2. A regression test proves criterion 1: a fixture dist where exactly one
   page loads a failing subresource yields that path in that page's entry
   only (sibling entries clean). Real browser via the existing
   `launchIsolatedBrowser` pattern; follow `page-measure.test.ts` for
   Chromium resolution.
3. `templates/styles.ts` emits exclusive menu queries (`width < 70rem` /
   `width >= 70rem`); the strings `max-width: 70rem` and
   `min-width: 70rem` no longer appear in the generated stylesheet.
4. A stylesheet assert pins criterion 3 (exact placement at worker judgment;
   `variant-geometry.test.ts` already imports `tokensToStylesheet`), and a
   one-off Chromium probe at exactly 1120px shows the desktop nav row with
   no fixed menu panel (pinned/static) and a visible menu control
   (pinned-bar). Paste probe evidence; the probe script itself is not committed.
5. Renderer 1.4.0 is refrozen from the fixed source (delete
   `renderers/1.4.0/` + `test/fixtures/renderer-expectations/1.4.0.json`
   first; the script halts on an existing dir): `RENDERER_VERSION` stays
   1.4.0, `test:renderer-expectations` passes, old versions byte-identical.
6. N1: dead `const p` removed from `JS_PINNED_COVER` (hit-test semantics
   unchanged — the reviewer calls the judgment reasonable).
7. N2: planner `parseChromePlan` halts `CHROME_PLAN_INVALID` when `site_id`
   mismatches the expected site id (mirroring the renderer-side check), with
   a unit assert; all existing planner tests stay green. If any existing
   fixture legitimately mismatches, report it and leave N2 out rather than
   weakening a test.
8. N3: `rendered-review-prep.md` step 2 qualifies the anchor arrival ("when
   the longest page carries an h2 id", matching code).
9. Section 7 command passes; `skills:typecheck` shows no new error in a
   touched file.

## 3. Read-first list

- Review-A F1/F2 + N1-N3 in
  `/home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-nav-chrome/site-nav/review-A.md`
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` (job loop,
  `serverFailed` snapshot ~line 420)
- `.claude/skills/dev-render-satellite/templates/styles.ts` (media queries
  ~lines 94-101)
- `.claude/skills/_shared/libraries/page-measure.mjs` (`JS_PINNED_COVER`
  ~line 131) and `page-measure.test.ts` (browser pattern to copy)
- `.claude/skills/arch-plan-satellite-network/scripts/chrome-plan.ts`
  (`parseChromePlan`) and `dev-render-satellite/scripts/site-dist.ts`
  (`parseChromePlan` renderer check to mirror)
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (follow it)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Binding fact: the base code snapshotted `serverFailed` after `capturePage`;
  the reorder moved it before. Per-job deltas (slice `server.requests` from
  the pre-job length) are strictly more accurate than either and identical
  whenever nothing fails.

## 4. Change list and needed interfaces

Files (owned paths):

- EDIT `_shared/libraries/satellite-site-capture.ts` (F1: per-job delta)
- EDIT or NEW a capture regression test for criterion 2 (worker judges:
  extend `page-measure.test.ts`-style browser coverage or add a browser case
  to `satellite-site-capture.test.ts`)
- EDIT `dev-render-satellite/templates/styles.ts` (F2: exclusive queries)
- EDIT one stylesheet test (criterion 4 assert)
- REGENERATE `dev-render-satellite/renderers/1.4.0/` +
  `test/fixtures/renderer-expectations/1.4.0.json` (criterion 5)
- EDIT `_shared/libraries/page-measure.mjs` (N1: drop dead `const p` only)
- EDIT `arch-plan-satellite-network/scripts/chrome-plan.ts` + its test (N2)
- EDIT `test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`
  (N3: one line)

No interface changes. Chunks that must land first: none. Shared test
resources: OS temp dirs only (unique mkdtemp prefixes). Consumed output: none.

## 5. Do-not, reasons and exceptions

1. Do not change capture shapes, manifest bindings, quotas, allocation, gate
   logic, or review semantics; F1 is attribution timing only. Reason: repair
   scope is findings-only. Exception: none.
2. Do not redesign the breakpoint (70rem stays); make the two queries
   exclusive only. Reason: D5 locks the value. Exception: none.
3. Do not touch any `renderers/<old>/` tree or bump the version; 1.4.0 is
   unreleased (leaf branch) so refreezing it in place is correct. Reason:
   released versions are immutable. Exception: none.
4. Do not weaken any existing test to green. Reason: repair must not move
   goalposts. Exception: none.
5. On any conflict between this brief and the live files, return a mismatch
   naming the requirement, actual code, and smallest brief correction.
   Exception: a revised brief from B authorizing the change.

Reasons restated: findings-only repair, no redesign, no weakened tests;
mismatches go back to B.

## 6. Ordered steps

1. F1 delta fix + regression test for criteria 1-2 (prove the test fails on
   the pre-fix snapshot order if cheap: stash the lib edit, run, unstash).
2. F2 query fix + stylesheet assert + 1120px probe for criteria 3-4.
3. N1/N2/N3 for criteria 6-8 (N2 last among these; drop it on legitimate
   fixture conflict and report why).
4. Refreeze 1.4.0 for criterion 5 (after all source edits).
5. `test:renderer-expectations`, the touched suites
   (`satellite-site-capture`, `page-measure`, `render-page`,
   `variant-geometry`, `run-render-sites`, `chrome-plan`), then section 7.

Advisory size: about 8 files, under 30 turns (browser tests are slow; the
1120px probe and F1 test each pay a browser launch).

## 7. Commands

Only this changed-test command (base supplied):

```bash
export AKROGON_BASE=e159f17eb62d5208b2faabed85d9dc70744f4c13
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks during development (with `./`):

```bash
bun test ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts
bun run test:renderer-expectations
```

## 8. Done-when, evidence and report

Done when criteria 1-9 hold. Paste the F1 test result (ideally with
fail-first evidence), the 1120px probe output, the freeze output, the
touched-suite results, and section 7 results. Name any dropped nit with its
reason.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
