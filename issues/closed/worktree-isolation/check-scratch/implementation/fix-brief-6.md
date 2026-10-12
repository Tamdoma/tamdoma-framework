# Fix brief R6: F2 pitch failure evidence + F4 geometry caller export route

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-r6

## 1. Goal

Repair the two remaining re-check defects: `capture-stage-4-pitch.ts` failure path retains the full case consumer tree (must extract a named kept set, remove the consumer), and `variant-geometry.test.ts` has no caller-named export route for its retained trace/boxes (must accept one).

## 2. Numbered acceptance criteria

1. `capture-stage-4-pitch.ts`: on failure, kept evidence under each `evidenceDirFor(caseName)` is reduced to the failure-relevant set (recording outputs written so far, error context — e.g. a `failure.json` naming the error + the consumer's `.spec` state) and the rest of the consumer tree (`.claude` copy, node_modules, repo files) is removed; the kept dir path is printed. On success the current behavior stays (case dirs + owned root removed).
2. `variant-geometry.test.ts`: retained `trace.zip`/`boxes.json` honor a caller-named route: `TAMDOMA_CAPTURE_DIR` env (the leaf's capture-route convention — check how `session-trace`/`effort-guard` consume it) or equivalent env flag; when set, evidence lands under `<route>/variant-geometry-<stamp>/`; when unset, the current mkdtemp+print stays. Root must still be printed either way.
3. No full consumer tree survives a failure in either writer; every kept path is printed.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `issues/open/worktree-isolation/check-scratch/review-B.md` — re-check F2 (pitch bullet) and F4 (geometry bullet)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts:255-282` — current finally/failed logic, `evidenceDirFor`, `createReplayConsumer`, `captureCase`
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` — `finishEvidenceRun`, `cleanup`, `removeTrustEntries` (reuse)
- `.claude/skills/dev-render-satellite/test/variant-geometry.test.ts:325-345`
- `.claude/workflow/scripts/dispatch-costs.ts` — `TAMDOMA_CAPTURE_DIR` convention (env var name + meaning)
- `.claude/hooks/tests/client-voice-spine.test.ts` — what it asserts about pitch capture

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts` — failure-set extraction + consumer removal + `--evidence-root` flag if the script lacks one (check — if absent, add per the sibling capture scripts' convention).
- `.claude/skills/dev-render-satellite/test/variant-geometry.test.ts` — `TAMDOMA_CAPTURE_DIR` route.
- `.claude/hooks/tests/client-voice-spine.test.ts` — only if the pitch contract change breaks an assertion.
- `client-voice-spine` README lines if behavior text changed.

Prerequisites: none. Shared resource: `capture-shared.ts` is NOT yours — R5 doesn't touch it either, but reuse its exports as-is. Owned paths: the 4 above.

## 5. Do-not, reasons, exceptions

- Do not change recording content or the consumer-build path — only post-run disposition.
- Do not weaken `removeTrustEntries` — always run it for `EVIDENCE_ROOT`.
- `TAMDOMA_CAPTURE_DIR` name is fixed by the leaf's capture route (dispatch-costs.ts); do not invent a new var.
- `bun test` needs the `./` prefix.
- A needed file outside §4 = return mismatch with evidence.

## 6. Ordered steps

Advisory size: 2-4 files, ≤30 turns.

1. Pitch failure extraction + consumer removal (+ `--evidence-root` if missing). AC1.
2. Geometry caller route. AC2.
3. `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` and `./.claude/skills/dev-render-satellite/test/variant-geometry.test.ts` green; `hooks:typecheck`.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/client-voice-spine.test.ts
bun test ./.claude/skills/dev-render-satellite/test/variant-geometry.test.ts
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Both defects repaired with printed kept paths and no surviving full consumer trees. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
