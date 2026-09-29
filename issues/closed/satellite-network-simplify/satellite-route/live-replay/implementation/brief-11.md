# Brief-11: measured pinned offsets + renderer release (#17)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/brief-11.md`.

## 1. Goal

Implement the operator decision for #17: fix pinned offsets in the
renderer so anchor targets clear the sticky header for every
variant — derive each variant's `--pinned-offset` from its real
rendered header height plus margin (measure, don't guess) — and
ship it as the next frozen renderer release via `freeze-renderer.ts`.

## 2. Numbered acceptance criteria

- AC1: every header variant's `--pinned-offset` is derived from a
  measured rendered header height plus an explicit margin (record
  the measured heights, the margin, and where the derivation
  lives). No guessed constants.
- AC2: a test fails when any variant's offset is below its header
  height (renders each header variant headless, measures, compares
  against the emitted offset).
- AC3: `RENDERER_VERSION` bumped once, `freeze-renderer.ts` run
  cleanly, new frozen dir byte-complete (its self-checks pass); no
  file under any `renderers/<version>/` hand-edited (prove via the
  freeze output + `git status` file list).
- AC4: existing renderer + audit suites green (modulo named
  pre-existing failures, each proven identical on clean HEAD).
- AC5: section-7 command passes.

## 3. Read-first list

- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/skills/dev-render-satellite/templates/styles.ts`
  (`--pinned-offset` per-variant rules; the current values
  under-measure real heights — live failure: anchor covered at
  scroll in dark/light).
- `.claude/skills/dev-render-satellite/scripts/render-page.ts`
  (header variants emitted: which variants exist).
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`
  (header usage: bump version, run tool, it re-records
  expectations; refuses to overwrite a complete freeze) +
  current `RENDERER_VERSION` (verify live; 1.6.1 at brief time).
- `.claude/browser-core/` headless measurement path
  (browser-core.mjs render/measure commands) for AC1/AC2.
- Existing renderer tests for AC2/AC4 insertion points.
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

1. Offset derivation (styles emitter and/or token source —
   worker picks the smallest honest seam and records why) with
   measured heights + margin documented in code.
2. Test rendering each header variant, measuring height, and
   asserting offset coverage (AC2).
3. Version bump + freeze run (new version dir + re-recorded
   expectations the tool writes itself).
4. No P2/rubric/audit-check changes (brief-10 owns review
   semantics and runs concurrently — do not touch its files).
   No other files.

## 5. Do-not, reasons and exceptions

- Do not hand-edit anything under `renderers/<version>/`
  (frozen means frozen; the tool owns those bytes). If the
  freeze tool cannot express the fix, stop and return a
  mismatch with evidence. No exception.
- Do not guess offsets (measure every variant headless).
  No exception.
- Do not touch P2, review rubrics, gate checks, or fixtures
  outside the freeze tool's own output (parallel unit owns
  them; overlapping edits collide). If genuinely blocked on
  their files, stop and return a mismatch. No exception.
- Do not run the live replay or any `claude -p` session. No exception.
- Restated: measured offsets + test + freeze, nothing else.
  Only a revised brief from B authorizes a change.

## 6. Ordered steps

1. Enumerate header variants; measure each rendered height
   headless; record heights + chosen margin. Write the AC2
   test red.
2. Implement derivation; test green; existing suites green.
3. Bump, freeze, verify freeze output + no hand edits.
4. Section-7 command; paste results.

Advisory size: about 5 files, under 22 turns. Work clearly beyond
it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=8d50d8af8d27e16240fcf16a88d4fa98674499e4
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted renderer/audit test commands for red/green
evidence. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted red then green output, the
measured heights table, freeze verification, and a passing
section-7 run. No end-to-end artifact is owed by this brief.
Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
