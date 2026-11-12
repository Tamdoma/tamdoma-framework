# Sub-brief 3: handoff surfaces and docs (U3)

## 1. Goal

Implement plan decisions D9–D10 and the doc updates: the inventory phase accepts supplied lists/origin/prior-map inputs, `target_url` becomes optional, and the docs describe the new flow. Worktree: `/home/ivan/.akrogon/worktrees/framework/supplied-url-inventory-u3` (detached at the leaf head `3870391f9e`; the committed handoff tests are present and must NOT be edited).

## 2. Numbered acceptance criteria

1. `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md` front matter: `target_url` moves from required to optional; new optional `old_origin` (type `string`), `url_lists_root` (type `path`), `approved_redirect_map_path` (type `path`); `existing_url_inventory_path` stays required `path_class: write-destination`. Body text describes the full CLI (`--target-url`/`--run-id`/`--crawl-root`/`--profile`, repeatable `--url-list`, `--origin`, `--prior-map`) and instructs the agent: pass one `--url-list` per `<label>.txt` file in `url_lists_root` (label = filename without `.txt`, `[a-z0-9-]+`), `--prior-map` only when `approved_redirect_map_path` exists, `--origin <old_origin>` when `target_url` is absent, both `--target-url` and `--origin` when both are given; at least one of crawl or list required; it never infers prior URLs.
2. `.claude/skills/test-audit-technical-seo/SKILL.md` `inputs.variants` gains a `when: { scope: redirect-inventory }` variant whose `optional` lists `target_url`, `old_origin`, `url_lists_root`, `approved_redirect_map_path` (the `scope: crawl` variant keeps `target_url` required); the `prep/redirect-inventory` table row updates purpose ("old-site URL set from crawl and/or supplied lists") and key inputs.
3. `.claude/extensions/redirect-continuity/extension.yaml` `redirect-inventory-crawl` phase `inputs` become: `scope: redirect-inventory`, `existing_url_inventory_path` (unchanged path), `url_lists_root: /.spec/workspaces/[workspace]/deliverables/testing/redirect-continuity/[project]/url-lists/`, `approved_redirect_map_path: /.spec/workspaces/[workspace]/deliverables/development/redirect-continuity/[project]/approved-redirect-map.json`. Phase name and `route: redirect-inventory` unchanged.
4. `.claude/extensions/redirect-continuity/extension.md` inventory paragraph describes the three input modes (live crawl via operator `target_url`, supplied `url_lists_root` + `old_origin`, and `approved_redirect_map_path` prior-map ingestion on reruns) in place of the crawl-only description.
5. Wording fixes in two consumer subroutine docs: `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` and `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md` — replace "crawled"/"crawled-200" descriptions of the inventory with inventory wording (the inventory may come from a crawl or supplied URL lists); the `coverage_basis` surface line in the verify doc becomes `eligible prior HTML and PDF server paths classified against the approved redirect map and every emitted _redirects rule`.
6. The committed tests in `.claude/hooks/tests/validate-handoff-schema.test.ts` ("inventory handoff accepts supplied-list inputs without target_url…" and "…re-validates when the lists folder and approved map exist") pass; the existing write-destination suite and `pretool-skill.test.ts` inventory handoff (`scope: 'crawl'` + `target_url`) stay valid.

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md` — current required-only manifest + command text.
- `.claude/skills/test-audit-technical-seo/SKILL.md` — `inputs` block (variants list near line 70–118), subroutines table row for `prep/redirect-inventory` (~line 360).
- `.claude/extensions/redirect-continuity/extension.yaml` and `extension.md`.
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md`, `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md` — wording updates only.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — the `handoff-schema-write-destination` describe (read-only; see `WD_STEPS[0]` inventory step and the two new tests).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Files owned (only these): `prep/redirect-inventory.md`, `test-audit-technical-seo/SKILL.md`, `extension.yaml`, `extension.md`, `test-verify/subroutines/verify/redirect-continuity.md`, `dev-build-redirects/subroutines/phases/propose-map.md`.

- Optional path inputs take plain `type: path` with NO `path_class` (plan D9: `write-destination` is for outputs; `workspace-artifact-root` asserts a workspace-artifact prefix these read paths do not have; neither the resolver nor the schema validator existence-checks non-overlay path inputs).
- SKILL.md variant shape copies the existing `when: { scope: crawl }` block structure; new variant uses `optional:` (all four keys), keeping `scope: crawl`'s `target_url` required.
- The CLI flags the subroutine documents must match plan D1: `--output <path> [--target-url <url> [--run-id <id>] [--profile <name>] [--crawl-root <dir>]] [--url-list <label>=<path>]... [--origin <origin>] [--prior-map <path>]`.
- Keep front matter structure (`name`, `parent_skill`, `version`, `description`, `inputs`, `outputs`); description text updates from "latest completed SEO Spider crawl" to crawl-and/or-supplied-lists.

## 5. Do-not, reasons and exceptions

- Do NOT edit `.ts` files, schemas, or test files.
- Do NOT change `existing_url_inventory_path`, the phase `name`, `route`, or any other phase's inputs.
- Do NOT add `path_class` to the new optional path keys (reason above), do NOT add `target_url`/`old_origin` to `extension.yaml` inputs (they stay operator-supplied like `target_url` today).
- Do NOT touch manifest keys or docs of other skills/extensions.
- Mismatch return (with evidence) instead of scope/interface changes; exception: a revised brief from A.

Restated: edits confined to the six owned files, declarations match D9/D10 exactly, mismatches return with evidence unless A revises the brief.

## 6. Ordered steps

1. Edit `prep/redirect-inventory.md` (criterion 1).
2. Edit `SKILL.md` variant + table row (criterion 2).
3. Edit `extension.yaml` + `extension.md` (criteria 3,4).
4. Edit the two consumer docs (criterion 5).
5. `bun test --test-name-pattern "inventory handoff|write-destination" ./.claude/hooks/tests/validate-handoff-schema.test.ts` — all green (criterion 6; needs `bun install --frozen-lockfile --backend=copyfile` first if node_modules absent).
6. `bun test ./.claude/hooks/tests/pretool-skill.test.ts` — no new failures vs base (report any that were already red).

## 7. Commands

- `akrogon run-check --name u3-handoff -- bun test --test-name-pattern "inventory handoff|write-destination" ./.claude/hooks/tests/validate-handoff-schema.test.ts`
- `akrogon run-check --name u3-pretool -- bun test ./.claude/hooks/tests/pretool-skill.test.ts`

## 8. Done-when, evidence and report

Criteria 1–6 met; commit on detached HEAD with a conventional `feat(supplied-url-inventory):` message covering only the owned files. Report below with the commit id and pasted check lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
