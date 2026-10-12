# Fix brief R8: F5 — capture-script failure-mode boundary proofs

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-r8

## 1. Goal

Repair the remaining review-B F5 unit for the client-voice capture drivers: runnable failure-mode proofs showing named failure evidence survives at the caller's holder and owned scratch is removed — using a stub `claude` on PATH, never a real session.

## 2. Numbered acceptance criteria

1. New test file `.claude/hooks/tests/capture-failure-mode.test.ts` (new file — do not touch `scratch-writer-isolation.test.ts` or `scratch-writer-cleanup.test.ts`): for each runnable capture script — `capture-landing.ts`, `capture-local.ts`, `capture-research.ts`, `capture-website.ts`, `capture-review.ts`, `capture-verify.ts`, `capture-stage-4-pitch.ts` — spawn the real script with:
   a. a private `TMPDIR` + private `HOME`,
   b. `PATH` prefixed with a stub `claude` executable that exits 1 (or a script-specific failure — pick the smallest stub that makes the script take its real failure path),
   c. `--evidence-root <callerHolder>` — assert: script exits non-zero, failure evidence lands INSIDE the caller holder (the leaf's `failure-<case>-*` / reduced kept-set convention), the holder's unrelated sentinel file survives, and no owned consumer/scratch trees remain under holder or TMPDIR outside the kept set.
   d. a second variant with default evidence root (no flag) — assert the printed default root becomes the named holder on failure (kept + printed), with consumer trees pruned inside it.
2. Scripts that exit before reaching a session on stub-claude failure still count if the real failure path runs — but if a script's only failure path needs `claude` to start successfully, stub it to fail at the point the script treats as session failure. Inspect each script's actual spawn site; use the stub shape it consumes (JSON stdout? nonzero exit? missing output file?).
3. Every case asserts the checkout gains no entry: `git status --porcelain --ignored` unchanged.
4. If a script cannot reach a failure path without a real session, report it as mismatch with the file+line evidence — do not fake the proof.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `issues/open/worktree-isolation/check-scratch/review-B.md` — round-3 repair section, "Handed to A" F5 paragraph
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts` — `failureDir`, `--evidence-root`, cleanup call
- `capture-local.ts`, `capture-research.ts`, `capture-website.ts` — same sites (R2 added `--evidence-root` to local/research)
- `capture-review.ts`, `capture-verify.ts` — `finishEvidenceRun`, `CONSUMER_DIRS`
- `capture-stage-4-pitch.ts` — B's F7 repair: `parseArgs` root-ownership + `runCaptureCases`/`cleanupRunEvidence` exports (testable without live sessions per `import.meta.main`)
- `capture-shared.ts` — `finishEvidenceRun`, `cleanup`, `removeTrustEntries`
- `.claude/hooks/tests/scratch-writer-isolation.test.ts` — the spawn/TMPDIR harness pattern to copy
- `.claude/hooks/tests/pitch-capture-cleanup.test.ts` — B's precedent for driving pitch capture without live sessions

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/hooks/tests/capture-failure-mode.test.ts` — new file with the per-script failure cases.
- A capture script — ONLY if the stub reveals a real defect in its failure path (evidence outside holder, consumer retained, trust entries left). Fix it and cite the finding; do not refactor.

Prerequisites: none. Shared resource: none. Owned paths: above.

## 5. Do-not, reasons, exceptions

- No `bun -e` mocks of the code under test — spawn the real scripts (pitch's exported functions may be imported per B's precedent since `import.meta.main` gates CLI).
- Do not edit `scratch-writer-isolation.test.ts` — B owns it this round.
- Do not change the kept-set definitions — assert what the scripts actually keep.
- `bun test` needs the `./` prefix.
- A needed file outside §4 = return mismatch with evidence.

## 6. Ordered steps

Advisory size: 1 new file, ≤40 turns.

1. Read each script's claude spawn site + failure path; design the stub shape (probably: `#!/bin/sh\nexit 1` or JSON-less failure — verify per script).
2. Write the test file with the 7-script × holder/default matrix. AC1-3.
3. Run green; `hooks:parity`; `hooks:typecheck`. Fix only real defects found. AC4.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/capture-failure-mode.test.ts
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Real-boundary failure proofs green for every runnable capture script; un-stubbable ones reported with evidence. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
