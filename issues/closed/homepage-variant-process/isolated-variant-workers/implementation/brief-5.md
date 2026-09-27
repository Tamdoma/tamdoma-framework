# Brief 5: Routes + blueprints + bytes + e2e

## 1. Goal

Land plan D11 remainder and D12. After this, direct mode runs 4 stages, blueprints run prep/execution/finalize, `injected-bytes.json` exists, and the e2e bundle leaves artifacts.

## 2. Numbered acceptance criteria

1. `domain-routing.md:23` lists 4 stages (planner → 3 slot dispatches → finalize → rendered review); `mini-blueprint-plan.md` gains optional phase `route` (16-27) + route-naming (97-99); planner stays forked leaf (plan A14).
2. Three website blueprints run `mockups-prep` (design-create-mockup, scope prep, route variant-planner) → `mockups` (design-variant-batch, scope execution, parallelizable) → `mockups-finalize` (design-create-mockup, scope finalize, route variant-finalize); phase lists + tables + Phase 4b/4e owned lines match (plan A16).
3. `.temp/homepage-variant-process/isolated-variant-workers/injected-bytes.json` has `{sources: [{name, base_bytes, after_bytes}], workers: [{unit_id, model: {declared, effective, evidence}, effort: {...}}]}`; per-worker `declared` from SKILL.md, `effective: unavailable`, `evidence: null`; sources are quickref/contracts/principles/libraries/subroutine/unit-brief; no target (plan A17).
4. One e2e command runs handoffs + 3 renders (+ bytes); handoffs, rendered contexts, bytes saved under `.temp/homepage-variant-process/isolated-variant-workers/` (plan A19).

## 3. Read-first list

- `.claude/workflow/orchestrator/domain-routing.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/skills/_shared/scripts/inject-context.ts` (brief-1 version)
- `.claude/skills/design-variant-batch/SKILL.md` (declared model/effort source)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files:
- EDIT `.claude/workflow/orchestrator/domain-routing.md`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`.
- EDIT 3 blueprints: `local-business-website.md` (63-66, 483-488, 739-760 minus 743/745-748/752 and 71-73), `national-brand-website.md` (62-65, table, 750-773 minus 754/756-759/765 and 70-72), `ecommerce-website.md` (62-65, table, 733-753 minus 737/739-742/746 and 70-72).
- WRITE `.temp/homepage-variant-process/isolated-variant-workers/injected-bytes.json` (+ handoffs + rendered contexts) via a throwaway script (delete after) that renders the fixture handoff on base (detached `git worktree` of `15e2c8d1606893a8acaddf89889e115f0f70b4e2`) and after, counting bytes per source.

Stage literal: `design-create-mockup` with `route: variant-planner`, three `design-variant-batch` slot dispatches from handoffs, `design-create-mockup` with `route: variant-finalize`, then `test-audit-design-impeccable` with `route: rendered-variants`.

## 5. Do-not, reasons and exceptions

- Do not touch blueprint lines owned by `variant-brief-planner` (743/745-748/752 etc.) or `rendered-variant-review` (71-73 etc.): merge conflicts; exception is a revised brief.
- Do not set a byte target or claim runtime savings: K4-A forbids targets here; exception is a revised brief.
- Do not commit `.temp/` artifacts or `implementation/` files on the branch: evidence lives in worktree `.temp`, report lives in the checkout leaf; exception is a revised brief.
- Do not rerun the full suite: B owns it after this brief; run section 7 only.
- Restated: exclusions protect sibling blueprint lines and artifact placement; only a revised brief from B authorizes a change.

## 6. Ordered steps

1. Workflow docs (criterion 1): edit domain-routing + mini-blueprint. Verify by grep.
2. Blueprints (criterion 2): edit owned lines in all 3. Verify phase/table/section greps match.
3. Bytes (criterion 3): write throwaway byte-count script, render base + after, write JSON, delete script + base worktree. Verify JSON shape + declared values.
4. E2E (criterion 4): run one command (handoffs + 3 renders); save outputs under `.temp/...`; record path + exit.
5. Run section 7 command.

Advisory size: about 5 files + artifacts, under 28 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=15e2c8d1606893a8acaddf89889e115f0f70b4e2`. Run from the worktree root. No full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 pass with pasted grep/JSON/command output and artifact paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
