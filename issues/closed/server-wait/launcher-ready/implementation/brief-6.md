# Unit 6 sub-brief: Node Bun shim `exited` + kit e2e `() => true` deletions

## 1. Goal

Both Playwright specs' Node `Bun` shims give `spawn`'s result an
`exited` promise so the awaited launcher works under Node; the kit
spec's two startup `pollUntil(origin, () => true)` calls are deleted
(plan D7; brief criteria 3, 7).

## 2. Acceptance criteria

1. In `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` AND
   `.claude/skills/dev-build-emdash/test/e2e.spec.ts`, the `Bun ??=`
   shim's `spawn` entry maps Node's `ChildProcess` so the returned
   object carries `exited: Promise<number>` resolving on the child's
   `exit` event, e.g.:

   ```ts
   spawn: (cmd: string[], opts: Record<string, unknown>) => {
     const child = spawn(cmd[0]!, cmd.slice(1), opts as never);
     return Object.assign(child, {
       exited: new Promise<number>((resolve) => child.once("exit", (code) => resolve(code ?? 1))),
     });
   },
   ```

   Update the stale comment "the three members it touches" if you
   choose, or leave it — it still names three members (`write`,
   `spawn`, `spawnSync`); `exited` rides on `spawn`'s return.
2. `emdash-kit/e2e.spec.ts`: delete
   `await pollUntil(`${server.origin}/`, () => true);` at ~line 202
   (beforeAll) and `await pollUntil(`${second.origin}/`, () => true);`
   at ~line 629. The `pollUntil` helper stays — it still serves the
   seeded-content wait at ~line 240 and its own definition must not be
   removed. Update the adjacent comment "Server up = the origin answers
   at all" only if it still reads true; the startup wait is gone but
   the note explains the 500. Keep the seeded `pollUntil` (status +
   content) at ~line 240 untouched.
3. `dev-build-emdash/test/e2e.spec.ts`: no `pollUntil` deletions — its
   beforeAll call checks status AND content (kept per design
   correction).
4. `grep -n "() => true" .claude/skills/dev-build-astro/test/emdash-kit/
   e2e.spec.ts` returns no hits.
5. `tsc --noEmit` passes on both spec files (section 7).

## 3. Read-first list

- `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` (~lines
  15-28 shim, ~lines 195-245 startup, ~lines 620-640 second server).
- `.claude/skills/dev-build-emdash/test/e2e.spec.ts` (~lines 14-26
  shim).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns (edit nowhere else): the two spec files.

Must land first: unit 1 (launcher — `await proc.exited` needs the shim
field). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `pollUntil`'s definition or its content-checking call
  sites.
- Do not edit `local-dev.ts`, `local-dev.test.ts`, or anything else.
- Do not reorder the spec's `underBun` capture — it must stay before
  the `??=` assignment.
- Do not add waits or sleeps anywhere.
- Do not change `spawnSync`'s shim.
- Return a mismatch with evidence instead of changing scope or an
  interface; the exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. Edit both shims to attach `exited` on the `spawn` result.
2. Kit spec: delete the two `() => true` startup calls.
3. Run targeted commands.
4. Commit per section 8.

Advisory size: 2 files, under 12 turns.

## 7. Commands

```
akrogon run-check --name u6-specs-tsc -- tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts .claude/skills/dev-build-emdash/test/e2e.spec.ts
akrogon run-check --name u6-grep -- sh -c '! grep -n "() => true" .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts && ! grep -n "() => true" .claude/skills/dev-build-emdash/test/e2e.spec.ts'
```

The Playwright runs (`test:e2e:emdash-kit`, `test:e2e:emdash-conversion`)
are A's criterion proof, not yours.

## 8. Done-when, evidence and report

Commit message:

```
test(launcher-ready): Node Bun shim carries exited; kit e2e startup polls deleted (unit 6)
```

`Test-Change:` trailers required — one per file in the final trailer
block:

```
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts — shim gains exited so the awaited launcher runs under Node; deletes pollUntil() => true startup waits per launcher-ready design item 2 + correction
Test-Change: .claude/skills/dev-build-emdash/test/e2e.spec.ts — shim gains exited so the awaited launcher runs under Node per launcher-ready correction
```

Done when: typecheck green, greps clean, files committed.

Report back with the commit ID and pasted `check <label>: <exit> <path>`
lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
