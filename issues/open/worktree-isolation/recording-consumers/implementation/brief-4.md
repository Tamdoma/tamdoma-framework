# Brief 4 — U4: variant-count, shape-inline, excluded-worker drivers

## 1. Goal

Four drivers switch to builder + dispose: `run-variant-count-proofs.ts` drops `--keep-consumer` and its `pgrep` busy-wait, `check-variant-count-proofs.ts` gets a small adjust, `run-shape-inline-trace.ts` gets `dispose()` in `finally`, and `run-excluded-worker-proof.ts` replaces its hand-rolled `buildConsumer()` with `createAcceptanceConsumer`. Plan decisions D6, D9.

## 2. Numbered acceptance criteria

1. `run-variant-count-proofs.ts`: no `--keep-consumer` flag in argv/USAGE; no `pgrep` busy-wait loop (~:387-400); `consumer.dispose()` in `finally` around the case-run section after `createAcceptanceConsumer({ consumerRoot: CONSUMER })` (~:862).
2. `check-variant-count-proofs.ts`: compiles and keeps `CLAWBACK_DIR` copy conditional (`fs.existsSync` guard stays — it is now a permanent no-op at record time, by design; do not delete it). No other behavior change needed — `--record` still spawns `run-variant-count-proofs.ts`.
3. `run-shape-inline-trace.ts`: `dispose()` in `finally` after the build at ~:251; evidence copies stay inside the `try`.
4. `run-excluded-worker-proof.ts`: `buildConsumer()` (~:106) deleted; replaced with `const consumer = await createAcceptanceConsumer({ root: ROOT, consumerRoot: CONSUMER })` and `consumer.dispose()` in `finally`. The lane path `CONSUMER` (`.temp/proof-34b/excluded-worker-stop`) and the `pgrep -f` liveness check (~:360) stay — pgrep detects a live session, not lock state. `acceptConsumerTrust` import and call removed.
5. Header/USAGE text in the four files reflects build-per-run + delete-at-end.

## 3. Read-first list

- `.claude/workflow/scripts/run-variant-count-proofs.ts` — flag :34/:61, busy-wait :387-400, build :862.
- `.claude/workflow/scripts/check-variant-count-proofs.ts` — `CLAWBACK_DIR` :47, record() :407-425.
- `.claude/workflow/scripts/run-shape-inline-trace.ts` — build :251, evidence/artifact copies below it.
- `.claude/workflow/scripts/run-excluded-worker-proof.ts` — `buildConsumer` :106-124, `acceptConsumerTrust` :37, `pgrep` :360.
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `createAcceptanceConsumer`, `AcceptanceConsumer.dispose`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files you own:
- `.claude/workflow/scripts/run-variant-count-proofs.ts`
- `.claude/workflow/scripts/check-variant-count-proofs.ts`
- `.claude/workflow/scripts/run-shape-inline-trace.ts`
- `.claude/workflow/scripts/run-excluded-worker-proof.ts`

Interface (landed on lane HEAD):

```ts
const consumer = await createAcceptanceConsumer({ root?: string; consumerRoot?: string });
// consumer.root, consumer.revision, consumer.env, consumer.dispose(): void
```

Details:

- `run-excluded-worker-proof.ts`: the existing `buildConsumer` copies `.claude`, `integrations`, `package.json`, `bun.lock` then `bun install --silent` — `createAcceptanceConsumer` covers all of this plus injector rewrite and `git init`. Delete the function and its callers' plumbing; keep downstream seeding steps (`.spec` state, handoffs) unchanged. If the driver ran `git init`/trust setup itself, remove those too — the builder owns them.
- `run-variant-count-proofs.ts`: remove the `--keep-consumer` argv parse and any conditional keep logic; `dispose()` runs unconditionally in `finally`. The busy-wait loop that `pgrep`s for `claude -p` inside CONSUMER is deleted — per-lane flock serializes rebuilds.
- Evidence ordering: `copyTree`/`writeJson` to `evidence-dir`/`recordings` must happen inside the `try` before `finally { consumer.dispose() }`.

## 5. Do-not, reasons and exceptions

- Do NOT touch the other record/run drivers or fixture scripts — sibling units own them.
- Do NOT remove `CLAWBACK_DIR`/`fs.existsSync` guard in check-variant-count-proofs — the conditional stays (R4 in plan).
- Do NOT change the lane path constants — trust is path-keyed (criterion 5).
- Do NOT remove the `pgrep -f` liveness *detection* inside `run-excluded-worker-proof.ts` (it watches for a live `claude` in its own lane mid-run) — only the variant-count busy-wait goes.
- Do NOT restructure seed/workspace setup.
- Return a mismatch with evidence instead of widening scope if the code differs from section 3/4.

Reasons restated: ownership disjointness; conditional clawback is deliberate per plan; path-keyed trust forbids renames; the liveness probe is orthogonal to locking; minimal diffs.

## 6. Ordered steps

Advisory size: 4 files, under 25 turns.

1. Read all four files end-to-end.
2. `run-variant-count-proofs.ts`: remove flag + busy-wait, add try/finally dispose.
3. `check-variant-count-proofs.ts`: verify no change needed beyond compile-level compatibility (import stays; if `CONSUMER` const is only used for CLAWBACK_DIR it stays).
4. `run-shape-inline-trace.ts`: try/finally dispose.
5. `run-excluded-worker-proof.ts`: replace `buildConsumer` with builder + dispose; remove `acceptConsumerTrust`.
6. Run section-7 command.
7. Commit `feat(proof-drivers): builder + dispose for variant-count, shape-inline, excluded-worker lanes`.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

with `AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf`. Do NOT run these drivers — live sessions.

## 8. Done-when, evidence and report

Done when: criteria 1–5 hold and the section-7 command passes. No `Test-Change:` trailer expected (no test/fixture files here). Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
