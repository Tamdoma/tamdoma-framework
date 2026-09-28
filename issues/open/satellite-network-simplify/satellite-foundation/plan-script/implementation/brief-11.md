# Brief 11: Fixture swap to real plan steps

## 1. Goal

Implement plan D13. Checklist item 20. Acceptance A13. Depends on briefs 1-10; verify the real
`init.ts`/`network-plan.ts` entry points before editing and return a mismatch on drift.

## 2. Numbered acceptance criteria

1. The fixture runner's schema and link steps run the real `network-plan.ts` producers; their
   recorded outputs are deleted from the fixture tree.
2. The persona, sitemap, image-slot, build, and deploy-preflight steps run against real plan output;
   every downstream consumer check passes unchanged for all four site types.
3. Fixture build and deploy preflight take `site_url` from the ledger planned domain name.
4. `bun run test:satellite-fixture-network` passes, including its determinism compare.
5. No recorded file remains for a step declared real; the runner's kind/run report reflects the swap.

## 3. Read-first list

- `plan.md` D13 (`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/plan-script/plan.md`)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (steps to flip)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/` (recorded files to delete)
- `.claude/skills/arch-plan-satellite-network/scripts/{init,network-plan}.ts` (real entry points)
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`
  (`buildDevBuildAstroHandoffInputs` reads the ledger domain)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All worktree-relative paths resolve under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`.

## 4. Change list and needed interfaces

Files: `run-fixture-network.ts`; deleted recorded outputs; fixture pool/citation/provider inputs as
needed (fixture-local frozen files, honoring the brief-9 input contracts). The fixture passes frozen
`--now` for determinism. Seed the fixture ledger through the real `init.ts` (or document why the
runner constructs it directly, if init's CLI cannot run inside the synthesized root — prefer the real
CLI).

## 5. Do-not, reasons and exceptions

- Do not change downstream consumer checks. Reason: the swap must prove compatibility. Exception: none.
- Do not change producer modules. Reason: their briefs own them. Exception: a mismatch to B on drift.
- Do not write anything under `issues/` in the worktree. Reason: the lifecycle refuses it. Exception: none.
- Do not alter plan/design scope; return a mismatch with evidence instead. Exception: a revised brief from B.
- Restated: consumers stay frozen because they judge the swap; producers stay untouched because their
  briefs own them; `issues/` stays untouched because the lifecycle rejects it; scope changes come back
  as mismatches unless B revises this brief.

## 6. Ordered steps

1. Flip schema + link steps to real with fixture-local frozen inputs (criterion 1).
2. Wire planned-name `site_url` into build and deploy preflight (criterion 3).
3. Delete recorded outputs; verify the kind/run report (criterion 5).
4. Full fixture run green including determinism (criteria 2, 4); run section 7.

Advisory size: about 4 files, under 20 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
bun run test:satellite-fixture-network
```

Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted outputs and section 7 passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
