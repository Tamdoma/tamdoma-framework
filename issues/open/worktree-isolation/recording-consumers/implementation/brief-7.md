# Brief 7 — U6b: nine fixture drivers switch to the builder

## 1. Goal

Nine fixture recording scripts replace their `syncConsumer()`/`buildConsumer()` (rsync or `cp -a` + `bun install`) with `createAcceptanceConsumer` and dispose in `finally`. Plan decision D8.

## 2. Numbered acceptance criteria

1. In each of the 9 files, `syncConsumer`/`buildConsumer` becomes `return createAcceptanceConsumer({ root: ROOT, consumerRoot: CONSUMER })` (async); `acceptConsumerTrust` import/call, the rsync/`cp -a` block, manifest copies, `bun install` block, and any inline `git init`/`checkConsumerTrust`/`rewriteInjectors` copies are deleted — the builder owns all of it.
2. Lane-scratch wipes that follow the old build (`.spec`, `.temp/*`, lease files, hook-capture dirs) stay as post-build steps inside the same function or right after it — they reset consumer state between runs.
3. Every call site wraps its session work in `try { ... } finally { consumer.dispose(); }`; `recDir`/`recordings` writes stay in `try`.
4. `schema-spine/scripts/capture.ts` keeps lane `proof-34b/consumer` (shared lane); it gets the same builder call — do not rename.
5. Header comments updated: built from committed HEAD per run, deleted at end.

## 3. Read-first list

All under `.claude/hooks/tests/fixtures/`:

- `csp-spine/scripts/capture.ts` — `syncConsumer` :58-80, lane `CONSUMER = path.join(ROOT, '.temp','proof-34b','consumer-csp-spine')`
- `declared-surfaces/scripts/capture.ts` — `syncConsumer` :72-90
- `finished-site-review/scripts/capture.ts` — `syncConsumer` :104-135
- `gate-route-binding/scripts/record-build-verify.ts` — `syncConsumer` :58-80
- `image-slot-assignment/scripts/capture.ts` — `syncConsumer` :96-120
- `motion-probe-judgment/scripts/record.ts` — `syncConsumer` :69-97
- `schema-spine/scripts/capture.ts` — `buildConsumer` :110-130 (the `cp -a` shape with inline `checkConsumerTrust`/`rewriteInjectors`)
- `video-intake/scripts/record.ts` — `syncConsumer` :91-120
- `writer-proof/scripts/capture-writer-proof.ts` — `syncConsumer` :56-80

- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `createAcceptanceConsumer({ root, consumerRoot })`, `AcceptanceConsumer.dispose()`.
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` — the same conversion pattern (done by sibling unit U6a).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files you own: the nine script files above, only.

Interface (landed on lane HEAD):

```ts
import { createAcceptanceConsumer } from '../../../../../workflow/scripts/lib/context-acceptance-consumer';
const consumer = await createAcceptanceConsumer({ root: ROOT, consumerRoot: CONSUMER });
// consumer.dispose(): void
```

Pattern per file:

- `syncConsumer`/`buildConsumer` → `async function buildConsumer(): Promise<AcceptanceConsumer>` (keep the name if callers use `syncConsumer` — renaming is optional; smallest diff wins).
- Body: `const consumer = await createAcceptanceConsumer({ root: ROOT, consumerRoot: CONSUMER }); <existing post-build lane-scratch wipes, now against consumer.root>; return consumer;`
- Delete: `acceptConsumerTrust` import + call, `rsync`/`cp -a` blocks, manifest copies, `bun install` block, inline `git init`, inline `checkConsumerTrust`/`rewriteInjectors` copies (schema-spine).
- Callers: `const consumer = await buildConsumer(); try { /* session work, recDir writes */ } finally { consumer.dispose(); }`
- If a script calls `syncConsumer()` more than once (per stage), each call gets its own try/finally — `dispose()` between stages is correct: the consumer is rebuilt per stage anyway.
- Watch for scripts that `rm` the *consumer* `.spec`/`.temp` scratch post-build — keep those `fs.rmSync` calls (they still run, just now under the builder-built tree).

## 5. Do-not, reasons and exceptions

- Do NOT touch `composition-spine/scripts/capture.ts` (U6a owns it), `prove-live-build.ts` (a fixture copier, not a consumer driver), `client-voice-spine/*` (replay lanes, out of scope), or workflow drivers.
- Do NOT rename `CONSUMER` constants or lane paths — trust is path-keyed.
- Do NOT delete stage gating or recordings writes.
- Do NOT keep `acceptConsumerTrust` — the builder checks read-only; first run on an untrusted lane fails with an operator action (deliberate).
- Do NOT add keep-alive flags.
- Return a mismatch with evidence instead of widening scope if a script's `syncConsumer` does materially more than the list above (e.g., seeds stage inputs the consumer needs — then return a mismatch describing it).

Reasons restated: sibling/out-of-scope ownership; path-keyed trust; chaining gates are criterion-3 proof; read-only trust is a locked design decision; no surviving-consumer flags remain.

## 6. Ordered steps

Advisory size: 9 files, under 45 turns (mechanical).

1. For each file: read `syncConsumer`/`buildConsumer` + call sites; identify post-build wipes to preserve.
2. Apply the pattern.
3. `bunx tsc -p tsconfig.hooks.json --noEmit` or equivalent typecheck of touched files; run section-7 command.
4. Commit `feat(fixture-drivers): build consumers via createAcceptanceConsumer, dispose in finally` with `Test-Change:` trailers — one per changed file, all nine match the test-file rule (`tests/fixtures/`).

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

with `AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf`. Do NOT run any driver — live sessions.

## 8. Done-when, evidence and report

Done when: criteria 1–5 hold for all nine files and the section-7 command passes. Each commit touching a file under `tests/` or `fixtures/` ends with a `Test-Change:` trailer in the final block, one per changed file, e.g.:

```
Test-Change: .claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts switched syncConsumer to createAcceptanceConsumer + dispose; no existing expectation changed (plan D8).
```

Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
