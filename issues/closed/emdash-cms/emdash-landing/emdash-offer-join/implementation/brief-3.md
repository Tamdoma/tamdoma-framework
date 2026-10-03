# Brief 3 (U3): extension, blueprint attach, skill routes and subroutine docs

## 1. Goal
Plan D1, D2 and the docs list. Declare the `emdash-add-offer` extension, attach it to `advertising-landing-page` after `deployment-bringup`, and add the five routes and their subroutine docs to `dev-build-emdash`. Scripts for these routes land in later waves. Wave 1, no prerequisites.

## 2. Numbered acceptance criteria
1. `.claude/extensions/emdash-add-offer/extension.yaml` and `extension.md` pass `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts`. Manifest: `id: emdash-add-offer`, `version: "1.0.0"`, `description` under 200 chars, `activation_mode: insert-or-skip`, `nesting: forbidden`, `contributions: []`, exactly six phases in this order: `emdash-add-offer-check` (skill `dev-build-emdash`, route `add-offer-check`, checkpoint false), `emdash-add-offer-schema` (route `add-offer-schema`, false), `emdash-add-offer-routes` (route `add-offer-routes`, false), `emdash-add-offer-prep` (skill `dev-cf-workers-deploy`, `scope: prep`, checkpoint true, `inputs` binding `offer_slug` the way the blueprint's own `deployment-prep` phase binds it), `emdash-add-offer-bringup` (skill `dev-cf-workers-deploy`, `scope: bring_up`, checkpoint false, same binding), `emdash-add-offer-publish` (skill `dev-build-emdash`, route `add-offer-publish`, false). Phase names unique across all extensions.
2. `extension.md` follows `.claude/extensions/emdash-cms/extension.md`: one intro paragraph (what it does, attaches after `deployment-bringup` in `advertising-landing-page` only when the walk's hub is a launched EmDash site, skipped otherwise), `## Phase Contracts` with a `### Coverage` table whose rows chain the six phases (`produced_by | consumed_by`) and a paragraph per phase gate.
3. `advertising-landing-page.md` `extension_points` gains a second entry `after_phase: deployment-bringup`, `extension_ids: [emdash-add-offer]` beside the existing `analytics-apply-execute` entry. The prose near line 362 and the Phase Index name the extension, its six phases between `deployment-bringup` and `analytics-apply-preflight`, and that `end-offer` runs on demand when the operator asks to end one EmDash offer. The sequence is unchanged when the extension is not selected. No other blueprint changes.
4. `dev-build-emdash/SKILL.md` routes: `add-offer-check`, `add-offer-schema`, `add-offer-routes`, `add-offer-publish` map to `add-offer/<id>`, and `end-offer` maps to `end-offer/end-offer`. The Subroutines and Routes tables get one row each. Frontmatter `description` and Invariants stay accurate (the invariant that forbids editing the deployed wrangler config stays).
5. Five new subroutine docs in the shape of `subroutines/launch/first-boot.md` (frontmatter `name`, `parent_skill`, `version`, `description`, `inputs`, `outputs`, then a body that runs one script): `subroutines/add-offer/add-offer-check.md`, `add-offer-schema.md`, `add-offer-routes.md`, `add-offer-publish.md`, `subroutines/end-offer/end-offer.md`. Each states its single script call and evidence path and does not restate rules the script owns. The script CLI contract (the scripts land later, write it exactly):
   - `bun .claude/skills/dev-build-emdash/scripts/add-offer.ts <check|schema|routes|publish> --project <project_path> --workspace <workspace> --offer <offer_slug> --site-url <hub_url> --evidence-dir <dir>` where `<dir>` is `<repo_root>/.spec/workspaces/<workspace>/deliverables/emdash/<offer_slug>/`. It writes `add-offer-check.json` (check) and `add-offer-receipt.json` (schema, routes, publish; also `preview-compare.json` and `served-checks.json` for publish).
   - `bun .claude/skills/dev-build-emdash/scripts/end-offer.ts --project <project_path> --workspace <workspace> --offer <offer_slug> --site-url <hub_url> --evidence-dir <dir> --target <on_site:/path|off_site:https://url|gone> --confirm-ads-stopped`. The doc says the agent first asks the operator to confirm the offer's ads are stopped and which target, and passes `--confirm-ads-stopped` only after a yes. It writes `end-offer-receipt.json` and `ended-checks.json`.
   - `add-offer-check` refusal codes: `HUB_CHECK_NOT_PASSED`, `RUNTIME_NOT_EMDASH`, `SETUP_NOT_COMPLETE`. Resume codes: `RECEIPT_DRIFT`, `ENTRY_ID_CONFLICT`, `PREVIEW_MISMATCH`. End-offer: `ADS_NOT_CONFIRMED`.
   - The routes phase doc says: join prep (phase 4) and bring_up (phase 5) are the `dev-cf-workers-deploy` actions and follow it.
6. `.claude/hooks/tests/extension-selection-flow.test.ts` gains: a splice case (the six `emdash-add-offer` phases land right after `deployment-bringup` in `advertising-landing-page`, each phase's route resolves to an existing subroutine file) and a not-selected case (sequence unchanged). Extend the existing emdash-cms cases rather than adding a file. Note the route files for the five new subroutines exist after this unit, so those resolve.
7. `package.json` gains `test:emdash-offer-join`: `bun test` of `./.claude/skills/dev-build-emdash/test/add-offer.test.ts`, `add-offer-publish.test.ts`, `end-offer.test.ts`, `unit/emdash-api.test.ts`, `unit/offer-content.test.ts`, `unit/offer-routes.test.ts` (all under that skill's `test/`). Wire it the way `test:emdash-launch` is wired and no further. Do not run it in this unit: the test files land in later waves.
8. `bun run skills:scan` reports no new finding versus `AKROGON_BASE`.
9. `.claude/skills/dev-build-emdash/kit/quickref.md` gains one line per new route and one for the new libs (`scripts/lib/emdash-api.ts`, `offer-content.ts`, `offer-routes.ts`) only where it currently lists routes or libs.

## 3. Read-first list
- `.claude/extensions/emdash-cms/extension.yaml` and `extension.md`, `.claude/extensions/redirect-continuity/`, `.claude/schemas/extension.schema.yaml`.
- `.claude/hooks/tests/extension-verify-gates.test.ts`, `extension-selection-flow.test.ts` (lines 82-160).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (frontmatter 1-193, 340-365, 835-895), its `deployment-prep` and `deployment-bringup` phase entries (how `offer_slug` is bound).
- `.claude/skills/dev-build-emdash/SKILL.md`, `subroutines/launch/first-boot.md`, `kit/quickref.md`.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` (Join Mode).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces
Files: the new extension folder, the blueprint, `SKILL.md`, `kit/quickref.md`, five new subroutine docs, `extension-selection-flow.test.ts`, `package.json`.
Owned paths: exactly those. No shared test resource. Nothing must land first.

## 5. Do-not, reasons and exceptions
- Do not edit the other three blueprints, `emdash-cms`'s files or any `.claude/hooks` source: out of scope. Exception: none.
- Do not add `produces:` to `SKILL.md` for the receipts: the brief's path category `emdash` is not in the known-agent list in `validate-spec-path.ts` and `hooks:verify` could reject it. Exception: if `bun run hooks:verify` passes with them, add them with the path `/.spec/workspaces/[workspace]/deliverables/emdash/[offer_slug]/…`.
- Do not describe script internals in the docs: scripts own the rules. Exception: none.
- Do not edit `.env*` files.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
Reasons and exceptions above stay attached to each exclusion.

## 6. Ordered steps
1. Extend `extension-selection-flow.test.ts` (criterion 6, red).
2. Write `SKILL.md` routes, five subroutine docs, `extension.yaml`, `extension.md`, blueprint edits (green).
3. `package.json`, `quickref.md`.
4. Run the gate tests and `skills:scan`; compare scan output to `AKROGON_BASE` by running it in a detached `git worktree` of that SHA if it reports anything.
Advisory size: 12 files, under 50 turns.

## 7. Commands
`bun test ./.claude/hooks/tests/extension-verify-gates.test.ts ./.claude/hooks/tests/extension-selection-flow.test.ts` then `bun run skills:scan` then `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bun run hooks:parity && bun run contracts:verify`. Run `bun install --frozen-lockfile` first in your worktree.

## 8. Done-when, evidence and report
All criteria proven, pasted output. Commit only your chunk and return the commit ID.
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
