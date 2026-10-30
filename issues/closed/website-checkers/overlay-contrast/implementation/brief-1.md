# Sub-brief 1: collector evidence + resolver branches (overlay-contrast U1)

## 1. Goal

Implement the collector and resolver half of leaf `overlay-contrast` (plan decisions D1, D2, D3, D4): record `position` per ancestor layer and `aria-hidden` per element in `measure-text-contrast.ts`, and resolve the two new `unresolved` reasons in the locked order. Plan lives at `/home/ivan/Work/infra/tamdoma/framework/issues/open/website-checkers/overlay-contrast/plan.md`.

## 2. Acceptance criteria

1. Light text inside a transparent `absolute`, `fixed` or `sticky` box resolves `unresolved` with reason exactly `out-of-flow overlay` (360px and 1440px, light scheme).
2. A positioned box's own opaque background still counts as backing: the opaque `absolute` header produces no finding; the dim pair on another opaque `absolute` header stays `fail` with ratio < threshold.
3. An element with `aria-hidden="true"` on itself or an ancestor resolves `unresolved` with reason exactly `aria-hidden: decorative unless reviewed`.
4. Every such element still counts in `measured_elements` (18 total, 10 findings on the overlay fixture).
5. All pre-existing `--self-test` cases keep their states and verdicts.

The committed `collector/overlay-*` expectCase block and `fixtures/text-contrast/overlay/` fixture are the proof. They already exist at `088f034a17` and are red on it — you write and edit no test; the red comes from the missing behavior.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (required reading)
- `.claude/skills/test-verify/scripts/measure-text-contrast.ts` — `collectPageEvidence` (ancestor walk pushes `LayerEvidence`), `resolveBackground` (classification order), `evaluateElement`; self-test block at the bottom is committed and must not be edited by you.
- `.claude/skills/test-verify/scripts/fixtures/text-contrast/overlay/dist/index.html` — the fixture your resolver classifies.
- `.claude/skills/test-verify/scripts/contrast-core` import (`../../test-audit-satellite-network/scripts/contrast-core`) — `parseColor`, `compositeColor`, `contrastRatio` already used.

## 4. Change list and needed interfaces

One file: `.claude/skills/test-verify/scripts/measure-text-contrast.ts`.

- `LayerEvidence` gains `position: string`; the layer push in `collectPageEvidence` sets it from `style.position`.
- `ElementEvidence` gains `ariaHidden: boolean`; set true when `aria-hidden="true"` is on the element itself or any ancestor in the existing `parentElement` walk (use `node.getAttribute('aria-hidden') === 'true'` inside the walk).
- `resolveBackground` order, locked: (1) pseudo-element backgrounds → unresolved (unchanged); (2) `opacity < 1` layer → unresolved (unchanged); (3) `evidence.ariaHidden` → `{ reason: 'aria-hidden: decorative unless reviewed' }`; (4) the existing layer walk, per layer: image/gradient check (unchanged), parse + push color, then if `layer.position` is `absolute`, `fixed` or `sticky` → `{ reason: 'out-of-flow overlay' }`, then `alpha === 1` break (unchanged). The positioned check MUST come after the layer's own color was pushed/tested so an opaque positioned layer breaks as its own backing.
- No new report state; `Finding`, `Report` shapes and `collectRoutes` unchanged. Geometry is never consulted.

Owned paths: `.claude/skills/test-verify/scripts/measure-text-contrast.ts` only. Shared test resource: the `--self-test` run (Chromium) — concurrent with no other worker touching it; run it freely. No unit must land first.

## 5. Do-not, reasons and exceptions

- Do not edit the self-test cases or fixtures — tests are locked; a red test that stays red when your code is correct is a mismatch returned to A, not a test fix.
- Do not change `Finding.state`, the report schema, `collectRoutes`, or reason strings — locked vocabulary.
- Do not consult bounding boxes or `elementsFromPoint` — the locked walk is ancestor-order only.
- Do not write `.env*` or add dependencies.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A authorizing the change.

Restated: tests, schema, reason strings and walk semantics are locked; return a mismatch for any conflict rather than exceeding scope.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile` (worktree has no node_modules).
2. Add `position` to `LayerEvidence` and the layer push; add `ariaHidden` to `ElementEvidence` and detect it in the walk (criteria 1, 3).
3. Insert the `ariaHidden` branch after the opacity check and the positioned branch inside the layer loop in the locked order (criteria 1–3, D2 order).
4. Run the targeted test below; expect every `collector/overlay-*` case and all pre-existing cases green (criteria 1–5).

Advisory size: about 1 file and under 6 turns.

## 7. Commands

Targeted test (run with `akrogon run-check`):

```bash
akrogon run-check --name u1-overlay-selftest -- bun .claude/skills/test-verify/scripts/measure-text-contrast.ts --self-test
```

Expected after your change: exit 0, all `[PASS]` including `collector/overlay-out-of-flow`, `collector/overlay-opaque-scores`, `collector/overlay-aria-hidden`, `collector/overlay-measured-count`, `collector/overlay-exit`.

## 8. Done-when, evidence and report

Commit only `.claude/skills/test-verify/scripts/measure-text-contrast.ts` (message like `feat(overlay-contrast): ...`); it is not a test-matched path so no `Test-Change:` trailer is needed. Return the commit ID plus the filled lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results, cite the `check u1-overlay-selftest: <exit> <path>` line>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
