# Brief 3 — U3: core record/run drivers dispose their consumer

## 1. Goal

Four drivers must call `consumer.dispose()` in `finally` after their evidence is copied out, and their "keep the consumer alive" flags must go. Plan decision D6.

## 2. Numbered acceptance criteria

1. `run-context-acceptance.ts`: `dispose()` runs in `finally` around the section after `createAcceptanceConsumer()` (the case runs + `copyEvidence`/report writes). On success or failure the consumer dir ends empty.
2. `record-composition-spine.ts`: `--no-rebuild` is removed from argv handling and usage text; the consumer is always built via `createAcceptanceConsumer` and disposed in `finally` after all stage work and recording writes. `--resume` keeps working (it re-seeds a fresh consumer from a prior run dir — that path is untouched apart from the flag removal).
3. `record-mockup-bundle.ts` and `record-mockup-video.ts`: same `--no-rebuild` removal + `dispose()` in `finally`.
4. Header comments and USAGE strings in these four files no longer promise a reusable/surviving consumer; they state the consumer is built per run and deleted when the run ends.

## 3. Read-first list

- `.claude/workflow/scripts/run-context-acceptance.ts` — `createAcceptanceConsumer()` call ~:1597, `copyEvidence` ~:650-660, `main()` ~:1535.
- `.claude/workflow/scripts/record-composition-spine.ts` — argv `--no-rebuild` :840, `--resume` block :857-890, `ensureConsumer` helper, `restoreStage*` functions.
- `.claude/workflow/scripts/record-mockup-bundle.ts` (:802,:804,:888) and `record-mockup-video.ts` (:1150,:1152,:1240) — same flag shape.
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `AcceptanceConsumer` now carries `dispose(): void`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files you own:
- `.claude/workflow/scripts/run-context-acceptance.ts`
- `.claude/workflow/scripts/record-composition-spine.ts`
- `.claude/workflow/scripts/record-mockup-bundle.ts`
- `.claude/workflow/scripts/record-mockup-video.ts`

Interface (landed on lane HEAD):

```ts
const consumer = await createAcceptanceConsumer(...); // consumer.dispose(): void
```

Pattern: wrap everything after the build in `try { ... } finally { consumer.dispose(); }`. Keep evidence copies (`copyEvidence`, `copyTree` to run dir, `writeJson` to recordings) inside the `try` — they must land before dispose. When a driver holds the `AcceptanceConsumer` in a `let` because of a conditional build, dispose only when built.

`--no-rebuild` removal: delete the argv check, the `if (!rebuild)` skip around the builder, the fail-fast `"--no-rebuild given but no consumer"` branch, and the flag from USAGE. In `record-composition-spine.ts` `ensureConsumer(rebuild, revision)` may collapse to always-build — simplify it to a plain build call, keeping its `ForeignWipeError` retry materialization calls intact.

Do NOT reorder stages, seeds, or transcript logic — the diff is disposal + flag removal only.

## 5. Do-not, reasons and exceptions

- Do NOT touch `run-variant-count-proofs.ts`, `check-variant-count-proofs.ts`, `run-shape-inline-trace.ts`, `run-excluded-worker-proof.ts`, any `run-*-proof.ts`, or fixture `capture.ts`/`record.ts` files — other units own them.
- Do NOT remove `--resume` — it feeds stage-1/2 retry from recorded run dirs, independent of consumer persistence.
- Do NOT "keep the `.flock`" or reintroduce a lock opt-out — `dispose()` releases the lane lock by contract.
- Do NOT change evidence paths, run-dir layout, or stage ordering.
- If a driver's structure prevents a clean `try/finally` (e.g. consumer used inside a nested helper holding no reference), return a mismatch with evidence instead of restructuring.

Reasons restated: disjoint ownership prevents wave conflicts; `--resume` is session-state not consumer state; swallowing the dispose contract breaks criterion 4; unrelated restructuring is out of scope.

## 6. Ordered steps

Advisory size: 4 files, under 25 turns.

1. Read all four drivers end-to-end; mark each `createAcceptanceConsumer` call site and each evidence-copy boundary.
2. `run-context-acceptance.ts`: wrap the post-build section in try/finally with `consumer.dispose()`.
3. `record-composition-spine.ts`: remove `--no-rebuild`, always build, wrap run section in try/finally with dispose; update USAGE/header.
4. `record-mockup-bundle.ts`, `record-mockup-video.ts`: same edits.
5. `bun run hooks:typecheck` for the edited files (they are under `tsconfig.hooks.json`? verify via `bunx tsc -p tsconfig.hooks.json --noEmit` if cheaper; the section-7 command is the gate).
6. Run section-7 command.
7. Commit `feat(recording-drivers): dispose consumer in finally, drop --no-rebuild flags`.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

with `AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf`. Do NOT run these drivers — they launch live `claude -p` sessions and are exercised by the operator.

## 8. Done-when, evidence and report

Done when: criteria 1–4 hold and the section-7 command passes. If your commit touches any file matching the test-file rule (these four do not), add `Test-Change:` trailers — expected: none needed here. Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
