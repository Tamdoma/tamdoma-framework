# Repair brief R1: working `wheel` mechanism + live test

## 1. Goal

Fix review-B F1: `wheel <target> <dx> <dy>` hangs (15s `cdp_timeout`) because `Input.dispatchMouseEvent` with `type: mouseWheel` never resolves in headless Chromium 153 (proven via adapter CLI and raw CDP; `mouseMoved` on the same target answers instantly). Plan D2 as refined by the 2026-09-23 implementation note.

## 2. Numbered acceptance criteria

1. `wheel <target> <dx> <dy>` scrolls a real page in headless Chromium and returns within the normal op timeout (no `cdp_timeout`).
2. CLI signature, USAGE text (updating the mechanism wording only if it names dispatchMouseEvent), `NEEDS_TARGET`, adapter table, and connector doc stay as-is; `normalizeWheel` validation unchanged.
3. `tests/unit/rendered-review-ops.test.mjs` still passes unmodified (it pins only arg validation).
4. A new live test proves the scroll: on a tall loopback-HTTP page, `scrollY` changes after `wheel`. Place it where it runs headless without a display (follow `review-variants.mjs` `launchBrowser`: profile dir at `$RUNTIME/browser-profile`, pin via `--port`; `/usr/bin/chromium` is a wrapper that injects flags, still usable).

## 3. Read-first list

- `.claude/browser-core/scripts/cdp-core.mjs` `wheelStr` (~1500) and `clickXyStr` (working dispatchMouseEvent sender to contrast)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` `launchBrowser` (~216, headless launch + pin pattern to copy)
- Plan implementation note 2026-09-23 in the authoritative `plan.md`
- /home/ivan/.pi/agent/skills/implement-issue/ponytail.md

## 4. Change list and needed interfaces

- `cdp-core.mjs` `wheelStr` only: replace the send with `Input.synthesizeScrollGesture` (`x`, `y`, `xDistance: dx`, `yDistance: dy`) or another mechanism verified live per criterion 1. Keep the return string shape.
- New or extended live test: if browser-core has a headless-capable integration spot, use it; otherwise add the live assertion to the review self-test fixtures (a `wheel-scroll` case is acceptable only if it does not slow the suite unduly — prefer a small standalone test file run by `browser-core:test` that self-skips when no browser binary exists).
- CDP quirk (observed): `mouseWheel` via `dispatchMouseEvent` hangs at the protocol level here; do not retry variants of that payload.

## 5. Do-not, reasons and exceptions

- Do not change the `wheel` CLI signature, arg validation, or help/adapter/doc entries (criteria 1-3 pin them). Exception: none.
- Do not touch `scroll` or any other op. Exception: none.
- Do not change scope or an interface; return a mismatch with evidence instead. Exception: a revised brief from B authorizing the change.
- Restated: mechanism swap only, sibling ops untouched, mismatches return with evidence unless B revises this brief.

## 6. Ordered steps

1. Reproduce the hang live (tall page over loopback HTTP, `wheel`, observe timeout) (criterion 1, red).
2. Swap the `wheelStr` send mechanism; verify `scrollY` changes and the op returns promptly (criterion 1, green).
3. Add the live test; run it green (criterion 4).
4. Run `bun run browser-core:test` green including unmodified `rendered-review-ops.test.mjs` (criterion 3), then section 7 commands.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c && bun run hooks:parity && bun run contracts:verify`
- Targeted: `bun run browser-core:test`

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted output of the live reproduction (before/after `scrollY`), the new test run, and both commands.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
