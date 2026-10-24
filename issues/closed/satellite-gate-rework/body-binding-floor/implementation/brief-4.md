# Sub-brief U4: gate-path call site (body-binding-floor)

## 1. Goal

`assertReviewedBuilds` in `admin-satellite-approve/scripts/resolve-gate.ts` calls `assertBodyBindings` over `checkedSites` (already honoring `onlySiteIds`) after `checkedSites` is computed and before the per-site loop, so plain approve, `--from-recorded-intent` approve and reject's kept-set check all refuse `SATELLITE_BODY_BINDING_STALE` before any gate write (plan D4). Turns the planned `body-binding-gate.test.ts` green.

## 2. Acceptance criteria

1. One call: `await assertBodyBindings(networkId, checkedSites)` placed after `checkedSites` resolves, before the per-site audit loop in `assertReviewedBuilds`.
2. `BodyBindingHalt` propagates unchanged — its message already starts `SATELLITE_BODY_BINDING_STALE: ...`; approve surfaces it as refusal, reject's `haltReject(message.split(':')[0], ...)` yields the code. Do NOT wrap/rethrow it in another error type.
3. Planned test green: `bun test ./.claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts` — 3 refusal cases (plain approve, intent approve, reject kept-set naming a different site) exit non-zero naming the code and `content-review`, gate stays `awaiting_user`, ledger byte-identical, `gate_intent` unrecorded for reject; plus the unedited leg stays green.
4. Existing gate tests stay green: `.claude/skills/admin-satellite-discard/test/` (except no-op pre-check fixtures — those manifests carry real `pages[]` now via the committed fixture change and bound hashes, so they pass; if one turns out to have a stale binding baked in, that is a fixture defect — return a mismatch, do not edit the fixture).
5. Docs: `.claude/skills/admin-satellite-approve/SKILL.md` and `.claude/skills/admin-satellite-reject/SKILL.md` each name the new refusal in the section that lists gate refusals (one line, existing style: re-enter `content-review` to rebind).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — `assertReviewedBuilds`, `checkedSites`, `onlySiteIds`, import style for workspace libs.
- `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts` — `haltReject` splitting (`message.split(':')[0]`); read only, do not change.
- `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` — `assertBodyBindings`, `BodyBindingHalt` (on your base commit; landed by U2).
- `.claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts` — the planned test.
- The two SKILL.md files' refusal sections.

## 4. Change list and interfaces

Owned paths: `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`, `.claude/skills/admin-satellite-approve/SKILL.md`, `.claude/skills/admin-satellite-reject/SKILL.md`.

Depends on: U2's module (on your base commit). Consumed by: the three gate paths automatically — no reject-file change needed (design: reject reaches the check through its existing `assertReviewedBuilds` call).

## 5. Do-not, reasons and exceptions

- Do not edit tests or the discard fixture — already committed by A; red that survives correct code is a mismatch.
- Do not add a separate reject call site; one call inside `assertReviewedBuilds` covers all three paths.
- Do not change `checkPage`/content-verify or `haltReject` semantics.
- The thrown error must reach reject as `SATELLITE_BODY_BINDING_STALE: <detail>` — a swallowed or re-wrapped error breaks the code split.

Restating: any scope/interface conflict is a mismatch back to A with evidence and the smallest brief correction; only a revised brief authorizes change.

## 6. Ordered steps

1. Read `resolve-gate.ts` (approve): find `assertReviewedBuilds` and `checkedSites`; check its import block for how workspace libs are reached.
2. Add the call in the right spot; add docs lines.
3. Run the targeted gate test; then the whole discard suite to catch fixture fallout.
4. Run typecheck: `bun run skills:typecheck`.

Advisory size: 3 files, under 15 turns.

## 7. Commands

Setup once: `bun install --frozen-lockfile --backend=copyfile`

Targeted:
- `akrogon run-check --name u4-gate -- bun test ./.claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts`
- `akrogon run-check --name u4-suite -- bun test ./.claude/skills/admin-satellite-discard/test/`
- `akrogon run-check --name u4-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

Gate test and discard suite green on committed worktree HEAD. Commit: `feat: body-binding refusal in reviewed-builds gate (body-binding-floor U4)` — no test-file changes, no trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
