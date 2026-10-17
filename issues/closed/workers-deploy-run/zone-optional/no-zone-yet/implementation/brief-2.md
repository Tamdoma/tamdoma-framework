# Brief 2 — declaration and documentation (unit U2)

## 1. Goal

Declare `zone_id` as a prep-variant optional input everywhere the prep handoff contract is published, and make the docs show `null` for no-zone-yet. Plan decisions D7, D8, and the stale-comment fix in `launch-core.ts`.

Leaf slug: `no-zone-yet`. Worktree: `/home/ivan/.akrogon/worktrees/framework/no-zone-yet-u2`.

## 2. Acceptance criteria

1. In each of these four files, the prep variant (`when: deploy_action: prep`) moves `zone_id` from `required:` to `optional:` with a description stating `null` means the project deploys on `workers.dev` only with no Cloudflare zone yet (or equivalent wording):
   - `.claude/skills/dev-cf-workers-deploy/SKILL.md` (~:65)
   - `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` (~:24)
   - `.claude/skills/dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md` (~:19)
   - `.claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md` (~:58)
2. `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`:47 — `zone_id: "<zone id>"` becomes `zone_id: null`.
3. `.claude/workspaces/website/blueprints/local-business-website.md`:1059 — `zone_id: <zone id>` becomes `zone_id: null`.
4. `.claude/skills/dev-build-emdash/scripts/launch-core.ts`:78 — comment says `project-deploy.schema.json` "requires zone_id and custom_domains". Fix it to reflect the new truth: custom_domains may be `[]` and zone_id may be `null`. Minimal edit, still one sentence if possible.
5. In `emit-deploy-config.md` (~:40-41), the "Required Handoff Context" bullet for `zone_id` must not contradict criterion 1 — either move the line to Optional or soften it (`zone_id` — may be `null` or `UNSET_*` when the project has no zone yet; prep maps both to `null`). Same check for `resolve-deploy-target.md`'s zone_id output description — update it to say null is recorded as-is and `zone_id_replaced` carries the source value (or equivalent; keep it one line).
6. No other file changes.

## 3. Read-first

- The four manifest files and two doc files above (read the surrounding ±30 lines before editing)
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` :70–85
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

Pattern to copy: `dev-cf-pages-deploy` SKILL.md:51 puts `zone_id` under `optional:` — match that YAML shape exactly in all four files.

## 4. Change list

- `SKILL.md`: cut the `- key: zone_id` block from `required:` and paste it as the last entry of `optional:` (after `builds`), description: `"Cloudflare zone id for go-live DNS and redirect calls; null when the project deploys on workers.dev only with no zone yet."`
- `emit-deploy-config.md`: same move in its `optional:` section, and update the `Required Handoff Context` bullet per criterion 5.
- `resolve-deploy-target.md`: same move in `optional:` (it has no `optional:` section — check; if absent add one after `required:` in the same `- key:` style), and update the Output contract zone_id line to mention `zone_id_replaced`.
- `preflight.md`: same move in `optional:`.
- `quickref.md` and blueprint: the two one-line `null` edits.
- `launch-core.ts`: comment fix only, no code change.

## 5. Do-not

- Do not edit `launch-core.ts` code — the runtime behavior is already correct; only its comment lies.
- Do not touch `deployment-prep`'s `zone_id` in `dev-cf-workers-setup` — that skill keeps its own required `zone_id`.
- Do not edit JSON schemas or TS code in this unit — unit U1 owns them.
- Do not add prose paragraphs; every change is a line move or a one-line edit.
- Reasons: single writer per surface, minimal doc diff, locked design. Exception: a revised brief from A.

## 6. Ordered steps

1. SKILL.md zone_id move.
2. emit-deploy-config.md zone_id move + context bullet.
3. resolve-deploy-target.md zone_id move + output line.
4. preflight.md zone_id move.
5. quickref.md and blueprint one-line edits.
6. launch-core.ts comment.
7. Run the targeted tests.
8. Commit.

Advisory size: ~7 files, under 28 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "zone_id"` (the planner's new test must pass)
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "input-manifest-vocabulary"` (regression — stays green)
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "reference-audit"` (preflight is audited — stays green)

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All six criteria green; the new declaration test passes; no other file touched. Commit message: `docs(no-zone-yet): declare zone_id optional and show null for no zone` or similar.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
