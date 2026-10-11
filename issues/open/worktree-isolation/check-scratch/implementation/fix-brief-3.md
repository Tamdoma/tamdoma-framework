# Fix brief R3: F3 — mockup recorders serialize the shared consumer

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-r3

## 1. Goal

Repair review-B F3: `record-mockup-bundle.ts` and `record-mockup-video.ts` share `CONSUMER/.temp/mockup-{bundle,video}` between overlapping runs. Serialize the whole consumer+recordings surface on the existing consumer flock so a second invocation waits instead of racing the symlink, and remove the leftover symlink on exit.

## 2. Numbered acceptance criteria

1. A second invocation of either recorder while the first is running blocks on the consumer lock (existing `acquireConsumerMutex` flock semantics) rather than deleting the first run's `.temp/mockup-*` link mid-run.
2. On process exit (success, thrown error, signal), both the mkdtemp target and the `SCRATCH_ABS` symlink are removed — no dangling link in the consumer.
3. The `.temp/mockup-bundle`/`mockup-video` strings stay verbatim in recorded handoffs/logs (contract); only the physical backing changes.
4. Boundary proof: a test or scripted check shows a second `resetScratch`/entry waits while the first holds the lock, and the link path is gone after exit. Smallest real proof acceptable: spawn two `bun -e` snippets that acquire the lock and touch SCRATCH_ABS, OR a unit test stubbing the spawn layer — prefer the real-flock proof without `claude`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `issues/open/worktree-isolation/check-scratch/review-B.md` §F3
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts:45-70` (`acquireConsumerMutex` — flock held for process lifetime, kernel releases on exit)
- `.claude/workflow/scripts/record-mockup-bundle.ts` (`CONSUMER`, `resetScratch`, `ensureConsumer`, exit handler, `RECORDINGS_ROOT`)
- `.claude/workflow/scripts/record-mockup-video.ts` (same pattern)

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — export `acquireConsumerMutex` if not exported.
- `.claude/workflow/scripts/record-mockup-bundle.ts` — acquire `acquireConsumerMutex(CONSUMER)` at `main()` start (before `ensureConsumer`, covering the whole run including `RECORDINGS_ROOT` writes which are also shared); exit handler removes `SCRATCH_ABS` link + mkdtemp root; header documents single-flight.
- `.claude/workflow/scripts/record-mockup-video.ts` — same.
- Proof per AC4 — new small test or added case wherever the flock seam fits; a test of two real processes holding/releasing the flock is smallest.

Prerequisites: none. Shared resource: none. Owned paths: the 4 above.

## 5. Do-not, reasons, exceptions

- Do not copy the consumer per run — `claude` trust is keyed to the consumer folder path; per-run roots are an operator-config change, out of scope. Serialization is the elegant option: these are recorders run intentionally, never in parallel by design.
- Do not change recorded content or `SCRATCH_REL` strings.
- Do not hold the lock inside `createAcceptanceConsumer` only — `ensureConsumer`'s internal mutex releases mid-run; the lock must cover the whole script.
- `bun test` needs the `./` prefix.
- A needed file outside §4 = return mismatch with evidence.

## 6. Ordered steps

Advisory size: 3 files + proof, ≤25 turns.

1. Export `acquireConsumerMutex`; acquire at `main()` start in both recorders; exit cleanup removes link + root. AC1-2.
2. Boundary proof per AC4.
3. `bun run hooks:typecheck`; `hooks:parity`.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun run hooks:typecheck
bun test ./.claude/hooks/tests/record-satellite-write-stage.test.ts
```

## 8. Done-when, evidence and report

Serialization + link cleanup proven with pasted output; `Test-Change:` trailer on any changed test file. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
