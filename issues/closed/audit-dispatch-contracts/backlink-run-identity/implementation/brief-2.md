# Worker brief 2 (U2) — phase subroutine declarations and setup rewiring

## 1. Goal

Edit the four backlink phase subroutine files so the bound run identity is declared and `outputs_written` uses `[key]` substitution (plan decisions D4–D6):

- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-pull.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md`

## 2. Numbered acceptance criteria

1. `whole-skill-setup` `inputs.required` = `target_url` (string), `site_slug` (string), `run_id` (string); `inputs.optional` keeps `competitor_pull_cap`, `discovery.*`, `min_quota_threshold` and gains `resume` (`type: boolean`, "explicit resume keeps the recorded run identity"). The old optional `run_id`/`site_slug` override entries are gone (they are required now).
2. `whole-skill-pull` `inputs.required` = `manifest_path`, `site_slug`, `run_id`. `whole-skill-analysis` `inputs.required` = `manifest_path`, `backlink_pull_result`, `site_slug`, `run_id`. `whole-skill-review` `inputs.required` = `manifest_path`, `site_slug` (no `run_id` — nothing consumes it).
3. Every `outputs_written` path respelled: `<site-slug>` → `[site_slug]`, `<run_id>`/`<timestamp>` → `[run_id]`. Setup: `seo/[site_slug]/backlink-pulls/[run_id]/` and `.../[run_id]/manifest.json`; analysis: `seo/[site_slug]/backlink-pulls/[run_id]/{findings.json,report-team.md,report-client.md}`; review: `.spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/`. Keep any existing `description` fields verbatim (contracts warns on missing descriptions today — warnings stay).
4. `whole-skill-setup` procedure steps 2–3 replaced: step 2 states the bound `site_slug`/`run_id` inputs are used verbatim; step 3 invokes `bun .claude/skills/test-audit-backlink-portfolio/scripts/init-run-manifest.ts --root <workspace root> --site-slug [site_slug] --run-id [run_id] --target-url [target_url]` (plus `--setup-fields-json` carrying optional discovery inputs, and `--resume` when `inputs.resume` is set) and propagates its non-zero exit as the matching HALT (`MANIFEST_EXISTS` → halt, `IDENTITY_MISMATCH` → halt). Old minting text ("Resolve `run_id` from the optional input or generate the current ISO-8601 timestamp") and old step-4 manifest skeleton prose are replaced by the script step; HALT list gains `MANIFEST_EXISTS`/`IDENTITY_MISMATCH`.
5. Every angle-bracket placeholder gone from these four files including prose and tables (verification checklists, outputs tables, HALT lines, `disavow` path shapes): `<site-slug>`→`[site_slug]`, `<run_id>`→`[run_id]`, `<run_root>`→`[run_root]`, `<timestamp>`→`[run_id]`.
6. `bun run hooks:parity` and `bun run contracts:verify` pass.

## 3. Read-first list

- The four phase files themselves (setup is the largest rewrite; pull/analysis/review are frontmatter + respell).
- `.claude/hooks/infrastructure/subroutine-registry.ts` lines ~74-105 — `substituteTemplateSegments` shows `[key]` is the substitution spelling.
- `.claude/skills/dev-build-emdash/subroutines/upgrade.md` line ~29 — a `type: boolean` manifest entry to copy for `resume`.
- `.claude/hooks/tests/backlink-run-identity.test.ts` — the admission test these declarations must satisfy (do not edit).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Only the four files above. Inputs manifest shape: `inputs.required`/`inputs.optional` arrays of `{key, type, description}`; `type: boolean` is valid (`MANIFEST_INPUT_TYPES`). `outputs_written` entries: `{path, description?}` — respell `path` only, never add/remove fields. The sibling script `init-run-manifest.ts` (another worker, may not exist in your worktree — the invocation line in setup prose references it; that is expected, you are writing the call, not the script).

## 5. Do-not, reasons and exceptions

- Do not write or edit test files — planned tests are A's; a red or wrong expectation returns a mismatch. Exception: none.
- Do not touch any other file — U1/U3/U4/U5 own their paths; concurrent edits collide. Exception: a revised brief.
- Do not declare `run_id` on review — it binds only `[site_slug]` per criterion 8. Exception: none.
- Do not change route names, subroutine ids, or skill frontmatter — those are locked scope. Exception: a revised brief.
- Do not add a `description` to `outputs_written` entries that lack one, and do not drop ones that have it — minimal diff; contracts shape warnings are pre-existing and stay warnings. Exception: none.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `whole-skill-setup.md`: frontmatter (required `target_url`/`site_slug`/`run_id`; optional `resume` + existing optionals minus removed overrides), procedure steps 1–4, outputs table, verification, HALT conditions. (~30 turns)
2. `whole-skill-pull.md`: frontmatter required inputs; respell body. (~15 turns)
3. `whole-skill-analysis.md`: frontmatter; respell body including `<run_root>` on the findings-consolidate step line. (~15 turns)
4. `whole-skill-review.md`: frontmatter; respell `.spec/...` path. (~10 turns)
5. Run `bun run hooks:parity && bun run contracts:verify`.

Advisory size: 4 files, under 80 turns.

## 7. Commands

In your worktree, after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

```bash
AKROGON_BASE=2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9 && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All six acceptance criteria hold; parity/contracts green; one commit with only the four files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
