# Worker brief 4 — extension manifest, manifest gate, docs (unit U4)

Worktree: `/home/ivan/.akrogon/worktrees/framework/deployed-redirect-check-u4` (detached HEAD `e8e8c7aa98`).

## 1. Goal

Wire the `redirect-continuity` extension's go-live contribution, relax the contribution-target gate to at-least-one attaching blueprint, and update the affected docs per plan decisions D12, D13 in the leaf's `plan.md`. Criterion proven: brief done-criterion 7's manifest part; criterion 6's doc surface.

## 2. Numbered acceptance criteria

The planned test exists in `.claude/hooks/tests/extension-verify-gates.test.ts` ("contribution target passes when one attaching blueprint holds it and fails when none does") with fixtures `pass-mixed-attach` and `fail-target-absent` already committed. It currently fails under the every-blueprint rule. Your `contributionTargetFindings` change makes it green; the `fail-target-absent` arm must still flag.

1. `contributionTargetFindings` in `.claude/hooks/tests/extension-verify-gates.test.ts` emits the `subroutine` finding for `contributions[i].target_phase` only when NO attaching blueprint holds a phase with that name (currently it emits one finding per attaching blueprint lacking it). Keep reason text (`does not exist in attaching blueprint`), `check`, `field`, `extension_id`, `phase`; drop the per-blueprint `blueprint` attribution or keep it naming one attaching blueprint — judge by what keeps the reason meaningful; simplest correct: one finding per contribution whose target is absent from every attaching blueprint.
2. `.claude/extensions/redirect-continuity/extension.yaml` `contributions` (currently `[]`) gains one entry:
   ```yaml
   contributions:
     - target_phase: deployment-go-live
       inputs:
         approved_redirect_map_path: /.spec/workspaces/[workspace]/deliverables/development/redirect-continuity/[project]/approved-redirect-map.json
         existing_url_inventory_path: /.spec/workspaces/[workspace]/deliverables/testing/redirect-continuity/[project]/existing-url-inventory.json
   ```
   — the same paths `redirect-map-review` writes and `redirect-inventory-crawl` produces. The production-registry test (`production extension registry and blueprint attach points verify cleanly`) must stay green, which is exactly what the gate change enables.
3. `.claude/extensions/redirect-continuity/extension.md` gains the standalone check and recrawl step, matching this binding text: the live deployed check is `bun .claude/skills/test-verify/scripts/verify-deployed-redirects.ts --approved-map <approved-redirect-map.json> --canonical-host <canonical host> [--host <other declared host>]... [--inventory <existing-url-inventory.json>]`; it is the live check for `technical-seo-fix` (which has no `deployment-go-live`), the rerun command after a go-live halt (`OLD_URL_CHECK_FAILED`), and the post-launch check for every blueprint; after a passing live check or a go-live carrying the map, the operator submits the old URLs from the inventory path to Search Console as a temporary sitemap. Place it in the prose where the verification/coverage story lives; keep it one paragraph.
4. `.claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md` frontmatter `optional:` gains `approved_redirect_map_path` and `existing_url_inventory_path` (type `path`, same style as `dry_run`) and its prose gains one sentence: when `approved_redirect_map_path` is present a confirmed go-live probes every emitted old-URL form and host form after domain readiness and halts `OLD_URL_CHECK_FAILED` naming each failing URL; evidence records `old_url_check` (`run`/`not requested`/`skipped (dry run)`/`skipped (cutover not confirmed)`) and the verdict; join-mode go-live records `not run (join mode)`; the way forward after the halt is decisions → emit → rebuild → redeploy → the standalone command in `redirect-continuity`.
5. `.claude/skills/dev-cf-workers-deploy/SKILL.md` — grep first for every claim about go-live handoff inputs and evidence (the docs lesson); update the `phases/go-live` table row or the go-live bullet list to name the two optional inputs and the `old_url_check` result/halt in one line each.
6. `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` — grep its claims; add one line noting the deployed-check command exists for live verification (name the script path), only where it already names verify surfaces.
7. `docs/extensions.md` and `.claude/workflow/orchestrator/extension-composition.md` — grep for any text stating the contribution target must exist in every attaching blueprint; if found, fix to "at least one attaching blueprint"; if neither states the rule, record that in your report (expected: neither does — the every-blueprint rule lives only in the test implementation).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/extension-verify-gates.test.ts` — `contributionTargetFindings` (~line 260), the new conjunction test (~line 487), `pass`/`pass-mixed-attach`/`fail-target-absent` fixtures.
- `.claude/extensions/redirect-continuity/extension.yaml` — `contributions: []` at the tail; path style `/.spec/workspaces/[workspace]/...`.
- `.claude/extensions/redirect-continuity/extension.md` — coverage table; add the check paragraph after the verification story.
- `.claude/extensions/fixture-extension-proof/extension.yaml` — contribution entry shape.
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md`, `.claude/skills/dev-cf-workers-deploy/SKILL.md` — input list style and go-live claims.
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` — verify-surface claims.
- `issues/chart/redirect-continuity/forks/deployed-check.md` (in the main checkout `/home/ivan/Work/infra/tamdoma/framework`) — Taken decisions if wording is unclear.

## 4. Change list and needed interfaces

Owned paths:
- `.claude/hooks/tests/extension-verify-gates.test.ts` — `contributionTargetFindings` body only (this file is both the check implementation and the test file by repo design; the `Test-Change` trailer names it).
- `.claude/extensions/redirect-continuity/extension.yaml`
- `.claude/extensions/redirect-continuity/extension.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md`
- `docs/extensions.md` and `.claude/workflow/orchestrator/extension-composition.md` — only if the grep finds the every-blueprint rule.

`verify-deployed-redirects.ts` CLI args referenced in doc text: `--approved-map`, `--canonical-host`, repeatable `--host`, `--inventory`. Do not create the script (U1 does).

## 5. Do-not, reasons and exceptions

- Do not edit the new fixtures or the new test: they are the planned criterion proof; a wrong expectation is a mismatch.
- Do not touch `mergeConflictFindings`, `attachPointFindings`, `phaseSubroutineFindings` or any other finding function.
- Do not add `route:` or `subroutines:` to the contribution: the manifest schema rejects those keys (the `fail-subroutines-key` test proves it).
- Do not edit blueprint files: the rejected alternatives (per-blueprint inputs, `blueprints:` field) are locked.
- Do not rewrite extension.md wholesale: add the check paragraph, keep existing text.
- Exception: return a mismatch with evidence instead of changing scope. Restated: exclusions stand unless A revises this brief.

## 6. Ordered steps

Advisory size: ~6 files, under 14 turns.

1. `contributionTargetFindings` — the at-least-one rule.
2. `extension.yaml` contributions.
3. `extension.md` check + recrawl paragraph.
4. `go-live.md` inputs + prose.
5. `SKILL.md` go-live claims (grep first).
6. `redirect-continuity.md` one line (grep first).
7. `docs/extensions.md` / `extension-composition.md` grep-and-fix-or-record.
8. `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` — all green incl. the conjunction test.
9. Commit: `feat(redirects): go-live contribution, at-least-one target gate and check docs` with `Test-Change: .claude/hooks/tests/extension-verify-gates.test.ts deployed-redirect-check D13: contributionTargetFindings narrows to at-least-one attaching blueprint holding the target phase`.

## 7. Commands

- `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts`

Keep output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

The whole gates file green (23 tests incl. production registry), contribution manifest and docs updated. Commit on detached HEAD. Report: changed files and reasons, tests run with results, known limitations, unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
