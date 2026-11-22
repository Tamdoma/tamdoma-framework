# Review A: emdash-dev-waits

Base `4884e34cb76ed56c8a84560a7ba3d958ba8fdd50`, reviewed head `f3937b5c511bfa944a877f1744da555f29cf3822`. Diff: one file, `local-dev-deadline.test.ts`, +10/−16, two commits with correct `Test-Change:` trailers.

## Findings

### Criteria

- **C1 (changed test still fails its guarded fault): met.** Report records the temporary `stopChild()` removal red (`check impl-c1-test2-red`, exit 1, fails at the `wrangler.local.jsonc` removal assertion — the same kill chain the empty `processesIn` scan finishes proving), the revert, the clean `pgrep` and the green rerun. The still-proves list names what remains proven.
- **C2 (cap-crossing test keeps its real wait): met.** Test 1 untouched; `CONFIG_WAIT_MS` 31_000; solo pass at 58.6 s (`impl-c2-test1`).
- **C3 (real default value check): met.** New case asserts the exported constant `=== 240_000`; red and green plan demos logged; green in both suite runs.
- **C4 (solo times drop; script recorded): met.** 48.27 → 7.09 s solo. Script 298.71 → 352.70 s recorded, not gated; the report attributes the +54 s to load on untouched local-dev tests (66→116 s, 37→60 s, 77→86 s per-test), matching the leaf's recorded load-swing history.

### Design and plan

- D1–D5 implemented as written; `net` import kept for `freePort`, `startedAt`/`rejectedAfterMs` kept and still asserted.
- Exclusions hold: no `package.json` line, no other test file, no kit edit kept in the diff (kit `local-dev.ts` and its byte-locked site copy are unchanged on head, so `local-dev.test.ts` criterion 6 is unaffected).
- Dropped probe cannot catch a reachable fault: `processesIn` passes only with no live process inside `fixtureDir`; the child is spawned `detached` under that cwd and SIGKILLed as a group, so no process remains to bind the port. A daemon escaping its own cwd is unreachable from this spawn path.
- No AREA.md or doc in the diff; no documented behavior changed.
- Verify receipt: leaf run `21b5806f` on `f3937b5c5`, cheap exit 0, log `implementation/check-cheap-1795288129341-819422.log`.
- No grants, paid or live operations; launch audit is the recorded free local runs only.

### Nits

None held.

## Verdict: ready
