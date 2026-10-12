# Sub-brief 1: motion-probe bounded waits

## 1. Goal

Every fixed sleep in `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` that precedes a state read becomes a bounded wait on that state (plan D1, D6; leaf probe-waits, done-criterion 5). Motion verdicts (`visible | not_visible | control_no_effect | unknown`, `loads.*`) must not change. This is wave 1 of 2; your `POLL_HELPER` pattern is the exported reference the playback unit copies.

## 2. Numbered acceptance criteria

1. No `setTimeout`-based sleep that precedes a snap/effect/state read remains in motion-probe.mjs except the 100 ms poll inside the existing bounded `SCROLL_SETTLE_MS` loop (reachSnapExpr scrolled branch).
2. Every replaced wait is bounded by one total deadline (`WAIT_DEADLINE_MS = 5000`), polls every 100 ms, and keeps the last observed state on expiry.
3. Every motion item record carries `wait_ms` (number, total ms spent in bounded waits for that item, always present including `unmapped` items where it is 0) and every item with `status: 'unknown'` carries `status_reason` naming the branch (`'unmapped'` for unmapped items).
4. Existing record shape unchanged otherwise: `checks.before/after/closed`, `controls[]`, `loads.{initial,reduced_motion,js_off}`, statuses and their semantics are identical on the same pages.
5. `bun run test:motion-probe` (in your worktree, after `bun install`) produces the same outcomes as before on its fixtures.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` — the whole file; the scrolled-branch poll loop at :143 is the in-file precedent to copy.
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js` — the consumer that must stay green.
- Plan D6 live-line inventory (leaf `plan.md`): replace `:135` initial SETTLE_MS (poll `snap.found`), `:146` initial-branch second SETTLE_MS (poll `snap.visible === true`, keep last snap on deadline), `:154` click-settle SETTLE_MS (poll `snap.found` or effect differs from the before-snapshot passed in), `:158` post-scroll 200 (poll the target rect stable across two consecutive polls), `:325` loadState per-control SETTLE_MS (poll target `snap.found` or that control's `aria-expanded` attribute changed). Keep `:143` 100 ms poll (already inside a bounded loop).

## 4. Change list and needed interfaces

Owns: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` only. No test edits, no fixture edits, no other file.

Needed interfaces (you create):

```js
// generated into eval expressions; pollFn returns {hit:boolean, ...payload}
const POLL_HELPER = 'function __ppPoll(d, f) {'
  + ' const t0 = Date.now();'
  + ' return (async () => {'
  + '   let s = f();'
  + '   while (!s.hit && Date.now() - t0 < d) {'
  + '     await new Promise((r) => setTimeout(r, 100));'
  + '     s = f();'
  + '   }'
  + '   return { hit: s.hit === true, wait_ms: Date.now() - t0, state: s };'
  + ' })();'
  + '}';
const WAIT_DEADLINE_MS = 5000;
```

Export `POLL_HELPER` and `WAIT_DEADLINE_MS` from motion-probe.mjs (playback-probe.mjs will import them in wave 2; it already imports `assertMapBinding` from this file).

Expression changes (all inside existing `*Expr` builder functions):
- `reachSnapExpr(selector, withScroll)`: initial `SETTLE_MS` wait → `__ppPoll` hit on `snap.found === true`; non-scrolled branch's second `SETTLE_MS` → `__ppPoll` hit on `snap.visible === true`, last snap on deadline.
- `clickSnapExpr(selector, controlSelector)`: `SETTLE_MS` → `__ppPoll` on `snap.found` OR the effect snapshot differing from the before-snapshot (pass the before-effect JSON string in as a new parameter from `probeControls`, which already computed `before`); post-scroll `200` → `__ppPoll` on two consecutive identical `r.top`/`r.left`/`w`/`h` of the target rect (or `snap.visible`), keep last on deadline.
- `loadState` controlled path: per-control `SETTLE_MS` eval (`'new Promise((r) => setTimeout(...))'` at :325) → an eval running `__ppPoll` on target `snap.found` or that control's `aria-expanded` differing from its pre-click value; in `sync` mode keep the no-wait behavior (page timers dead under `set_script_enabled:false`).
- Each replaced wait returns its `wait_ms`; accumulate per item into `itemRecord.wait_ms` (add to the record object where the item is built in `probeItem`; `unmapped` branch gets `wait_ms: 0` and `status_reason: 'unmapped'`).

## 5. Do-not, reasons and exceptions

- Do not touch playback-probe.mjs — wave 2 owns it; overlap would conflict.
- Do not edit any test or fixture — workers write no tests; a red planned test is a mismatch.
- Do not change verdict logic, map validation, `assertMapBinding`, or the sync (`reachSnapExprSync`) path — sync runs under dead page timers where polls cannot fire.
- Do not add sleeps "just in case" — a readiness condition must be the state the very next read consumes.
- Do not change `SCROLL_SETTLE_MS` semantics — it already is a bounded wait.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
- Do not commit anything but motion-probe.mjs. One commit.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Read motion-probe.mjs fully; add `POLL_HELPER` + `WAIT_DEADLINE_MS` consts with exports (AC1-2).
3. Rewrite the five sleep sites per the D6 inventory (AC1-2), threading `wait_ms` into the item record (AC3).
4. Add `status_reason: 'unmapped'` to the unmapped branch (AC3).
5. Run `bun run test:motion-probe` in the worktree; verify green and unchanged outcomes (AC5). If a fixture case shows a changed verdict, that is a mismatch — report it, do not patch around it.
6. Commit with a message naming the leaf and the change.

Advisory size: 1 file, under 20 turns.

## 7. Commands

Changed-test command (run once after install):
```
AKROGON_BASE=83e0a1a21c774425d61b92464c2feeb393702383 akrogon run-check --name 'test_changed' -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''
```
Plus your unit proof: `bun run test:motion-probe` (real browser; chromium is on PATH).

## 8. Done-when, evidence and report

Done when AC1-5 hold: zero replaced-class sleeps remain, `wait_ms`/`status_reason` present, `test:motion-probe` green with unchanged verdicts, test_changed command output pasted, one commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
