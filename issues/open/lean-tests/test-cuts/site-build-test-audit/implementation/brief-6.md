# Worker brief U6 — audit: astro e2e family

Worktree: `/home/ivan/.akrogon/worktrees/framework/site-build-test-audit-u6` (created detached at lane HEAD 4445b4bcc47df2290d6b272ee114ac7881db6fc8, no prerequisite chunks).

## 1. Goal

Audit every test case in the astro end-to-end spec family and write its verdict table, per plan.md D4, D5, D6, D13, D14, D17 of the leaf `site-build-test-audit`. You judge; you delete nothing, edit nothing, commit nothing.

## 2. Acceptance criteria

- The table `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/verdicts/U6.md` exists and covers every case of these 13 files (owned paths, 1,673 lines, ~57 cases):
  - `.claude/skills/dev-build-astro/test/action-activation/e2e/actions.spec.ts` (108)
  - `.claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts` (242)
  - `.claude/skills/dev-build-astro/test/ga4-click-binding/e2e/binding.spec.ts` (95)
  - `.claude/skills/dev-build-astro/test/hero-small-h1/e2e/hero.spec.ts` (68)
  - `.claude/skills/dev-build-astro/test/lead-trigger/e2e/extracted-gtm.spec.ts` (128, T1 6x — audit FIRST) plus `distinct-ga4.spec.ts` (64), `formspark-wired.spec.ts` (140), `owned-none.spec.ts` (56), `shared-gtm-deferred.spec.ts` (34), `shared-gtm.spec.ts` (78)
  - `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/mobile-nav.spec.ts` (176, T1 6x) plus `form-archetype.spec.ts` (211), `mpa.spec.ts` (273)
- Every inventory case has exactly one verdict row with valid code and non-blank reason. These are Playwright specs: inventory `test(`/`test.describe` cases exactly as written.
- Every DUP/CAUGHT delete row and every `| risk: yes` delete row carries `| plant:` evidence. NOTE cost: plants against e2e specs run the spec's own runner command only, never a whole lane; they build real astro sites (minutes) — prefer one defect per file shared across its cases where the same defect genuinely exercises each.
- Runner verdict sections for: `test:remote-image`'s three runners (`test/remote-image/proxy-control.js`, `probe-ignore.js`, `run.js`) and `test:remote-image:live` (fixture-only judgment — never execute the live step); `action-activation/run.js` (test:e2e:action-activation), `ga4-click-binding/run.js` (test:e2e:ga4-click-binding), `hero-small-h1/run.js` (test:e2e:hero-small-h1), the `test:e2e:declared-surfaces` line-shape verdict (playwright direct, no custom runner — record that shape in the reason), `lead-trigger/run.js` (test:lead-trigger), `mpa-navigation/run.js` (test:mpa-navigation runner segment), `hero-first-paint/run.js` (test:sb-hero-first-paint), `version-migration/run.js` (test:version-migration runner segment), `test:sb-mpa-meta` (dual role: `run-meta.test.mjs` is both a leaf audit file in U7 and the whole body of this script line — the line is verdicted here as a runner line).
- File headers: `| resources: browser server build` on the spec files (verify per file — some build, some only serve) and `| scriptline:` names.

## 3. Read-first list

- Design.md fork sections + plan.md D4-D8, D13, D14 binding.
- `.claude/skills/dev-build-astro/test/lead-trigger/run.js` and `mpa-navigation/run.js` — the runner orchestration structure (spec order, rebuilds, teardown) before judging specs or runners.
- `test/e2e` spec files and the astro kit/product surfaces they exercise.
- `learnings/LESSONS.md` — 2026-09-13, 2026-10-16, 2026-11-01, 2026-11-21 (no `.rejects` on browser-heavy promises), 2026-12-01.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

No worktree changes. One output file: the verdict table (absolute path above). Format per plan D5. Catchers per D14 (same file/unit, protected, out-of-leaf spine). CAUTION: these e2e specs are exactly the kind of "kept end-to-end tests" the operator wants more of — apply the cut rule strictly (redundant ones go) but expect a higher keep share than unit-test families; a CAUGHT verdict against another spec in the same unit needs the usual plant proof. Formspark-wired cases touch an outside service (form delivery) — judge risk-area membership honestly.

Plants (D6): scratch `/home/ivan/.akrogon/scratch-sbta-U6/`, same procedure. Spec invocation inside scratch: `node .claude/skills/dev-build-astro/test/<dir>/run.js` or the script body; playwright direct for declared-surfaces (`playwright test ... --config ...`). Timeouts high (builds take minutes).

## 5. Do-not, reasons and exceptions

- Never edit, delete or commit in the worktree — audit only. No exception.
- Never `git stash` — shared stash corrupts siblings, no exception.
- Never `pkill`/`killall`/pattern-kill — use `akrogon stop-run`; runner-spawned chromium/servers die with their parent runner.
- Mismatch with evidence instead of scope/format changes; exception: revised brief from A.
- Commands unattended: no prompts, no poll/sleep loops, slow runs once in foreground with the timeout above their expected time (e2e runners can take 5-15 minutes — set timeouts accordingly, e.g. 1200s+); denials re-expressed in-grant or mismatch verbatim; no env file paths on command lines; never set REMOTE_IMAGE_LIVE.
- Restated: table + plant evidence only.

## 6. Ordered steps

1. Read design fork sections + plan D1-D20.
2. Read the runner orchestrations first (they define what the specs mean), then specs T1-first: read whole, enumerate cases, git history.
3. Verdicts; risk marks; plants where required with logs.
4. Runner verdicts after reading each runner.
5. Table completeness self-check.

Advisory size: 13 files, 13 runner verdicts, up to ~50 turns.

## 7. Commands

Spec runners inside scratch: `node .claude/skills/dev-build-astro/test/<dir>/run.js`; `playwright test` with the spec's config for declared-surfaces; `bun test` does NOT apply to these specs. `akrogon run-check` on every evidence run. Never `akrogon verify`, never whole lanes, never REMOTE_IMAGE_LIVE=1.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.
