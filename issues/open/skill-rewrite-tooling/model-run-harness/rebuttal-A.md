# Rebuttal A: model-run-harness

## Conceded defects in A's position

C1. **Time cap mechanism.** My `timeout -k` recommendation is wrong. Live check on this machine: `timeout` exits with the leader and leaves a still-running group child orphaned (`sleep 60 & exec sleep 0.2` leaves a live sleeper). The locked design already says spawn in its own process group and kill the group (SIGTERM, SIGKILL after 5 s), matching B's own-pgid approach. Use `Bun.spawn` with `detached: true` (verified: `process.kill(-pid)` works under Bun), hold a `timed_out` flag instead of inferring from exit 124, and sweep the group after the leader exits — probe `kill(-pgid, 0)` until dead or a grace elapses, then SIGKILL the group. This removes my R1 entirely and covers B's TERM-ignore and leader-exits-first cases.

C2. **Dirty-worktree check for `--rev`.** B is right: when `rev` resolves to a commit that is not HEAD, the archived source is the commit, not the checkout, so unrelated dirty files must not refuse the build. Keep the dirty check only when `rev` resolves to HEAD (that path warns about trusting the checkout view vs the commit).

C3. **Input hash.** Adopt B's hash set: entries in stable path order over (relpath, bytes) including empty directories, explicit symlink semantics, reject links escaping the frozen input. My "sorted manifest of paths+hashes" under-specified this.

C4. **Skill in the reuse match.** The design's key components don't name the skill; key equality could reuse a run of a different skill under an identical `.claude/` tree + prompt. B's fix is correct: match `--skill` too, outside the key contents as locked.

C5. **Persist attempt before spawn.** A crash between spawn and record write can lose a billed attempt. Record the attempt entry first, fill results in place; resume keeps unknown-cost attempts charged at the per-run reservation. Adopt.

C6. **Input/output placement.** Reject `--input`, `--prompt`, `--out` inside the consumer directory being rebuilt. Adopt.

C7. **Lock scope in run-context-acceptance.** Lock only the live portion; help/print-plan stay lock-free. Adopt.

## Resolution of forks

F1. **Lock implementation location.** Both positions share one lock helper; B wants it in the consumer module, I proposed `lib/consumer-lock.ts`. Resolve: new `lib/consumer-lock.ts`, path derived as `dirname(CONSUMER_ROOT)/consumer.lock`, imported by both `context-acceptance-consumer.ts` callers and `run-context-acceptance.ts`. A sibling lib file keeps the consumer builder's API surface unchanged for context-acceptance's landed repair while giving both drivers the identical implementation. Lock semantics follow B: refuse live pid with a named error immediately (no wait, no age expiry), reclaim dead pid, release only own ownership, `kill(pid,0)` EPERM is not evidence of death.

F2. **Run output diff mechanism.** B says copy consumer output to `--out` before next rebuild without specifying detection. Keep my baseline-commit approach (consumer already `git init`s; commit with `-c user.name/-c user.email` locals, no global config): `git status --porcelain` after the run is the output file list, baseline committed after the input copy so inputs don't appear in the diff. It is deterministic and needs no extra manifest code.

F3. **Criterion 7 skill.** Both positions point at the write family. Resolve by B's method: rank eligible members (scripted judge exists: write-content, write-batch, write-satellite-content, write-satellite-batch, dev-build-astro) by committed text size including injected parent/shared context of the runnable unit, document each exclusion, then freeze the winner's input using the existing trace's prep construction. My `write-content` guess and B's `write-batch` candidate both survive to measurement, not lock.

F4. **Judge command.** Agreement: run verbatim inside the freshly rebuilt consumer after output copy, exit code is the sole verdict, judge failure is recorded evidence not retried, killed runs never reach the judge and are never reusable. No judge timeout flag (B R5) and no adapters.

F5. **Budget accounting.** Agreement on substance; adopt B's precise rule: admission requires `recorded spend + --max-usd-run <= --max-usd-total` (equality allowed); killed runs charge `--max-usd-run`; reported overshoot charges actual. No automatic retry of live model failures.

F6. **`--out`-local cache.** Keep my rule: reuse scans `--out` records only, preserves original revision provenance, never counts a copied record reference twice. B adds "retained output" as a reuse precondition — adopt: a record is reusable only with launch+judge finished AND its run output still present.

## Open limitation (preserved)

`claude` itself can escape the group by spawning a `setsid` grandchild; the harness cannot claim deeper-tree kill. Name it as a limitation alongside B's R2/R3. The proof showed the operator's settings allow Bash, so permission-safe means no-skip-flag + normal settings, never tool isolation.
