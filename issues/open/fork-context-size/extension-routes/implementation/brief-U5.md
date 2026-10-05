# Sub-brief U5 — Injector proof for `fixture-evidence-review`

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/extension-routes-u5` (work only inside it; paths below are relative to it). Lane already carries: `fixture-evidence-review` names `route: invariant-adherence`; `test-verify` has the `invariant-adherence` route; the validator rejects `subroutines`.

## 1. Goal

Leaf done-criterion 4 (design 25a): one injector test proves `fixture-evidence-review` receives the `invariant-adherence` route, not render coverage.

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/inject-context.test.ts` gains one test asserting `fixture-evidence-review` (inserted extension phase, `test-verify`) resolves `verify/invariant-adherence` in the printed context and does NOT print `verify/render-coverage` (the `fixture-final`/`default` route entry).
2. The test follows the existing pattern in that file (see read-first); it fails if the route were `fixture-final`, `default`, or missing.
3. `bun test ./.claude/hooks/tests/inject-context.test.ts` passes; `bun run hooks:parity` and `bun run contracts:verify` pass.
4. Commit ends with a `Test-Change:` trailer naming the file and "added fixture-evidence-review route assertion; no existing expectation changed".

## 3. Read-first list

- `.claude/hooks/tests/inject-context.test.ts:146-158` — 'inserted extension phase resolves its declared route'; copy its shape: `mkSpecRoot`, `writeBlueprintState(root,'global/fixture-extension-proof',['fixture-extension-proof'])`, `writeBlueprintHandoff` with `phase: 'fixture-evidence-review'`, `skill: 'test-verify'`, `run(['test-verify', handoff], {specRoot: root})`.
- `.claude/skills/test-verify/SKILL.md` routes block — `invariant-adherence: [verify/invariant-adherence]`; `fixture-final: [verify/render-coverage]`; `default` includes `verify/render-coverage`.
- `.claude/extensions/fixture-extension-proof/extension.yaml` — the phase's `route: invariant-adherence` is what resolves.
- `ponytail.md`: one test, no helpers added.

## 4. Change list and needed interfaces

One new `test(...)` in `inject-context.test.ts`, placed beside the existing 'inserted extension phase resolves its declared route' test. No source changes. If the run shows `fixture-evidence-review` does not resolve (e.g. unknown phase because effective-phase composition differs for a `checkpoint: true` phase), return a mismatch with the stderr — do not fix the extension manifest here (owned by U3, already landed; report instead).

Prerequisites landed: U3 manifest + route. Owned path: `inject-context.test.ts` only. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit any non-test file; do not edit other tests in the file.
- Do not weaken the existing 'inserted extension phase' test.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from A.

Restated: one added test in one file; anything else returns a mismatch.

## 6. Ordered steps

1. Read `:140-160` of the test file.
2. Add the test (criterion 1-2).
3. Run `bun test ./.claude/hooks/tests/inject-context.test.ts` — confirm the new test passes; optionally break the route name in a scratch manifest to confirm it goes red, then revert (record if done).
4. Run the commands (section 7).
5. Commit with the trailer (criterion 4); message e.g. `test(extensions): prove fixture-evidence-review resolves invariant-adherence`.

Advisory size: 1 file, under 10 turns.

## 7. Commands

```
bun test ./.claude/hooks/tests/inject-context.test.ts
AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5 bun run hooks:parity && AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5 bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold; report commit ID and test results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
