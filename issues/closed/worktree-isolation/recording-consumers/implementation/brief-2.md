# Brief 2 — U2: root-state guard runs the abandoned-lane sweep

## 1. Goal

`.claude/hooks/scripts/run-with-root-state-guard.ts` must run `sweepAbandonedLanes` over the real `.temp/proof-34b` parent dir on every guarded run, before spawning the child command. Plan decision D5. This is the second crash-sweep trigger (criterion 7).

## 2. Numbered acceptance criteria

1. `run-with-root-state-guard.ts` imports `sweepAbandonedLanes` and `CONSUMER_ROOT` from `../../workflow/scripts/lib/context-acceptance-consumer` and calls `sweepAbandonedLanes(path.dirname(CONSUMER_ROOT))` after argument parsing and before `spawnSync`.
2. No try/catch added around the sweep — errors propagate (wrapper exits non-zero naturally).
3. The wrapper's existing behavior (sentinel check, child status/signal passthrough) is unchanged.

## 3. Read-first list

- `.claude/hooks/scripts/run-with-root-state-guard.ts` — the whole file (~80 lines; arg parse at top, `spawnSync` mid-file).
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — exports `CONSUMER_ROOT` (hardcoded main-checkout lane path) and now `sweepAbandonedLanes(parentDir)`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files you own:
- `.claude/hooks/scripts/run-with-root-state-guard.ts`

Available interface (already landed on lane HEAD):

```ts
export const CONSUMER_ROOT: string;                                  // /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer
export function sweepAbandonedLanes(parentDir: string): string[];    // empties unheld lanes
```

Edit: add the import and the call. The file already imports `path` and `detectRepoRoot`. Use `path.dirname(CONSUMER_ROOT)` as the sweep parent — it is the hardcoded main-checkout path so the sweep hits the real lanes even when the guard runs inside a worktree whose `.temp/proof-34b` does not exist.

Note: this file is under `.claude/hooks/scripts/` — it is a script, not a `*.test.*` file, so no `Test-Change:` trailer is needed for it.

## 5. Do-not, reasons and exceptions

- Do NOT wrap the sweep call in try/catch — a sweep failure must fail the wrapper, not be swallowed (skill rule: no silent error handling; criterion 7 needs the sweep to actually run).
- Do NOT sweep `detectRepoRoot() + '/.temp/proof-34b'` — under a worktree that path is empty; the hardcoded `CONSUMER_ROOT` dirname is the invariant target.
- Do NOT touch the sentinel logic, argument parsing, or any other file.
- Return a mismatch with evidence instead of widening scope if the import path or export names differ from section 4.

Reasons restated: propagating errors preserves the criterion; the fixed sweep target is what makes the guard call meaningful from any checkout; single-file ownership keeps the diff minimal.

## 6. Ordered steps

Advisory size: 1 file, under 8 turns.

1. Read the guard file and the builder exports.
2. Add the import and the sweep call (before `spawnSync`).
3. `bun run hooks:typecheck` must be clean for this file (it is covered by `tsconfig.hooks.json`); also run the section-7 command.
4. Commit `feat(root-state-guard): sweep abandoned proof-34b lanes on every run`.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

with `AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf`. Do NOT execute `run-with-root-state-guard.ts` itself for verification — a real run sweeps the real `.temp/proof-34b` lanes, which other proof drivers may hold; typecheck + checks are the evidence.

## 8. Done-when, evidence and report

Done when: criteria 1–3 hold and the section-7 command passes. Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
