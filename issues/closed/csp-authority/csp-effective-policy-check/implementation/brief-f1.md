# Repair brief F1: CLI dist-root identity validation (review-B F1 behavior)

## 1. Goal

Repair review-B F1: `check-effective-policy.ts` must reject empty and
unpublished dist roots with named errors instead of returning clean.
Implements the `## Implementation notes (check.fix round 1)` refinement of
plan D7. Criterion: plan D7 + binding dist-root Taken (named
empty/unpublished errors, no fallback).

## 2. Acceptance criteria

1. `--project-root <dir>` flag exists; required if and only if `--dist-root`
   is supplied, in both `--built` and `--served` modes. Missing `--project-root`
   with `--dist-root` is exit 2 naming the flag.
2. The dist root is validated with `assertDistRoot(projectRoot, distRoot)`
   from `dev-build-astro/scripts/lib/dist-dir.js` before any request
   collection. `DIST_ROOT_NOT_FOUND`, `DIST_ROOT_NOT_DIRECTORY`,
   `DIST_ROOT_EMPTY`, `DIST_ROOT_FOREIGN_BUILD` each surface as a named exit-2
   error carrying the code.
3. New failing-first CLI tests: empty directory, directory with unrelated
   HTML but no build record, and populated directory whose build_id does not
   match the project's `.build-published.json` all exit 2 with the named
   code. Record the red run before the fix.
4. Existing `--built`/`--served` CLI tests updated with project/identity
   fixtures (`--project-root` + matching `.build-published.json`) so prior
   pass/fail outcomes are unchanged; only the invocation gains the flag.
5. Spine stage 7 (green + red cases) passes `--project-root SITE` and stays
   green; the red case's scratch dist copy still fails naming `frame-src`.
6. `security-audit.md`'s CLI invocation line quotes `--project-root
   <audited project root>`; no other doc changes.

## 3. Read-first

- `plan.md` `## Implementation notes (check.fix round 1)` + D7 — binding.
- `review-B.md` F1 — the defect, its probes, and the repair direction.
- `.claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts` —
  the file you change (parseArgs + usage + validation call).
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — `assertDistRoot`
  semantics and codes.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts:4`
  — the established `_shared` import of dist-dir.js (copy it).
- `.claude/hooks/tests/csp-effective-policy.test.ts` CLI sections and
  `.claude/hooks/tests/csp-spine.test.ts` stage 7 block — what you extend.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts`
  (add flag, usage, `assertDistRoot` call; replace the existence-only check)
- `.claude/hooks/tests/csp-effective-policy.test.ts` (new F1 cases + project
  fixtures for existing CLI cases)
- `.claude/hooks/tests/csp-spine.test.ts` (stage 7 invocations gain
  `--project-root SITE` only)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`
  (CLI invocation line only)

`assertDistRoot(projectPath, distRoot)` returns `{ distRoot }` or
`{ error: { code, message } }`; compare `dist/.build-origin.json build_id`
against `project/.build-published.json build_id`. The fixture build writes
both (gitignored `.build-published.json` at SITE); the stage-7 scratch copy
keeps its `.build-origin.json` build_id so identity still matches there.

## 5. Do-not

- Do not guess the project root from the dist location (parent dir or
  otherwise) — custom and outside-project output roots make that wrong; the
  flag is required.
- Do not add fallback, rebuild, or discovery behavior anywhere.
- Do not touch the evaluator, collector, chains, or served-mode semantics —
  this repair is input validation only.
- Do not weaken existing test outcomes; fixture-only updates to existing CLI
  cases, with the `Test-Change:` trailer.
- Do not touch `live-worker-proof.ts`, capture.json, or any file outside the
  owned paths.
- Exceptions only via a revised brief from A; on conflict return a mismatch
  with evidence.

Reasons restated: guessing breaks real layouts; fallback contradicts the
binding Taken decision; the defect is validation, so semantic changes would
widen scope; the F4 worker owns the live script concurrently.

## 6. Ordered steps (advisory: ~4 files, under 50 turns)

1. Write the AC3 failing tests first; run them red and record the output.
2. Implement the flag + `assertDistRoot` validation + usage text.
3. Update existing CLI test fixtures, stage 7 invocations, and the doc line.
4. `bun install` in your worktree; run both test files; run the changed-test
   command below.

## 7. Commands

```
export AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/csp-effective-policy.test.ts ./.claude/hooks/tests/csp-spine.test.ts
```

## 8. Done-when, evidence and report

All ACs green, both test files green, changed-test command green, ONE commit
with owned paths only. The commit MUST carry one `Test-Change:` trailer per
changed existing test file in its final trailer block
(`csp-effective-policy.test.ts`: new F1 cases + project fixtures, prior
outcomes unchanged; `csp-spine.test.ts`: stage 7 invocations gain
`--project-root`, no assertion changed).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
