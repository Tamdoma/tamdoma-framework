# Brief 6: Slot planner split

## 1. Goal

Implement plan D7. Checklist items 14-15. Acceptance A8. Pure split; no dependency on other briefs
except the skill dir (create it if absent, without SKILL.md).

## 2. Numbered acceptance criteria

1. `slot-planner.ts` exports `planImageSlots({persona, pageSchema, geography})`, reading persona, page
   schema, geography, and slot rules only. It runs with no tokens file present and never imports a
   token reader or generator.
2. Output written as `06-images/slot-plan.json` carries every slot the manifest path needs (same slot
   set `build-image-model.mjs` derives today for the same inputs).
3. `load-model.mjs` reads the slot plan file instead of deriving slots; `run-bootstrap.mjs` keeps its
   CLI and still emits SVGs, manifest, helper prompt, and page folders from slot plan plus tokens.
4. A parity test proves identical manifest bytes for identical inputs across the move (old derivation
   vs new slot-plan-fed path on a fixture).
5. A test proves slot planning completes with the tokens file absent and asserts no call to the logo,
   background, or OG-card generators.
6. Existing `design-bootstrap-image-slots` tests pass, updated only where they asserted internal
   derivation rather than outputs; report each update.

## 3. Read-first list

- `plan.md` D7 (`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/plan-script/plan.md`)
- `.claude/skills/design-bootstrap-image-slots/scripts/{load-model,run-bootstrap}.mjs`
- `.claude/skills/design-bootstrap-image-slots/libraries/build-image-model.mjs` (derivation to move)
- `.claude/skills/design-bootstrap-image-slots/data/page-kind-slot-rules.json`
- `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All worktree-relative paths resolve under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`.

## 4. Change list and needed interfaces

Files: new `.claude/skills/arch-plan-satellite-network/scripts/slot-planner.ts`; edited
`load-model.mjs`; new tests in the plan skill's `test/` dir (plus any fixture under the image-slot
skill's `test/` dir if its suite needs one).

```ts
export function planImageSlots(args: { persona: Persona; pageSchema: SiteSchema; geography: string }): SlotPlan;
```

`SlotPlan` is the moved slot-derivation output type from `build-image-model.mjs`; move the code, do
not re-derive the rules. `load-model.mjs` gains a required slot-plan input (missing file halts
`MISSING_INPUT` naming it) and drops the tokens requirement only for the slot-derivation half — token
validation for SVG generation stays.

## 5. Do-not, reasons and exceptions

- Do not change slot rules or manifest output shape. Reason: parity (criterion 4). Exception: none.
- Do not change `run-bootstrap.mjs` CLI shape. Reason: callers pin it. Exception: none.
- Do not write anything under `issues/` in the worktree. Reason: the lifecycle refuses it. Exception: none.
- Do not alter plan/design scope; return a mismatch with evidence instead. Exception: a revised brief from B.
- Restated: rules and outputs stay identical because parity proves the move; the CLI stays because
  callers pin it; `issues/` stays untouched because the lifecycle rejects it; scope changes come back
  as mismatches unless B revises this brief.

## 6. Ordered steps

1. Move derivation into `slot-planner.ts` with slot-set tests first, red then green (criteria 1-2).
2. Rewire `load-model.mjs` to read the slot plan (criterion 3).
3. Parity test old-vs-new manifest bytes (criterion 4).
4. No-tokens test with generator-call assertion (criterion 5); reconcile the image-slot suite
   (criterion 6); run section 7.

Advisory size: about 4 files, under 20 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
bun test ./<new and touched test files for this brief>
```

`bun test` paths need the `./` prefix. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted red/green outputs and section 7 passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
