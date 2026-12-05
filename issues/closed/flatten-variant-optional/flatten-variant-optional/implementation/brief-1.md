# Brief 1: U1 flatten variants[].optional in 15 manifests

## 1. Goal

Implement plan decision D3: remove every `variants[].optional` declaration surface from the 15 manifests below, so optional inputs live only in top-level `inputs.optional`. Serves done-criteria 3 and 4.

## 2. Numbered acceptance criteria

1. In each listed file, no variant object inside `inputs.variants` carries any key other than `when` and `required`. No variant loses or gains a `when` condition or a `required` entry.
2. Non-duplicate keys move verbatim (same key, type, description string) into the file's top-level `inputs.optional`:
   - `deploy_at_planned` (type string) in `.claude/skills/dev-cf-pages-deploy/SKILL.md`, description: "Operator-approved planned deploy timestamp recorded on each site's deploy log."
   - `zone_id` (type string) in `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `.claude/skills/dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md`, `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`, `.claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md`, description in each: "Cloudflare zone id for go-live DNS and redirect calls; null when the project deploys on workers.dev only with no zone yet."
   - `old_origin` (type string, description "Old-site origin passed as --origin when no crawl runs"), `url_lists_root` (type path, description "Folder of supplied <label>.txt URL lists for the inventory"), `approved_redirect_map_path` (type path, description "Approved redirect map from a previous run, ingested as the prior-map source") in `.claude/skills/test-audit-technical-seo/SKILL.md` only.
3. Duplicate keys are deleted, not moved, with scope wording merged into the top-level description only as follows:
   - `target_url` everywhere it appears in a variant: the top-level description "Website URL or local project path (validation modes)" becomes "Website URL or local project path (validation modes); in setup scope, the target website URL if already known during preflight." In `.claude/skills/test-audit-technical-seo/SKILL.md` additionally append the redirect-inventory scope wording, yielding "Website URL or local project path (validation modes); in setup scope, the target website URL if already known during preflight; in redirect-inventory scope, the old-site origin to crawl (optional when supplied URL lists cover the inventory)."
   - `business_schema_type`: the top-level description already covers the variant wording ("Required when scope=planning and business_scope=LOCAL"), so the top-level text is unchanged; the variant entry is only deleted.
4. A variant left with no `required` after the flatten is removed whole: the `when: {scope: setup}` variant in `.claude/skills/test-audit-technical-seo/SKILL.md` and its 9 subroutine files, and the `when: {scope: redirect-inventory}` variant in `.claude/skills/test-audit-technical-seo/SKILL.md`. Every other variant (they all carry `required` entries) stays in place with only its `optional` key deleted.
5. YAML stays valid frontmatter: each file still starts `---` … `---`, parses with js-yaml, and preserves its existing indentation style (SKILL.md files use 2-space nested `- key` under 6-space variant keys; the dev-cf-workers-deploy subroutine files and test-audit subroutine files use the 2-space `- key` top-level style — copy the file's own surrounding entries as the style template).
6. The planned test passes after the flatten: `bun test --isolate -t "route-less handoff refuses" ./.claude/hooks/tests/handoff-resolver.test.ts` — it is red today because `url_lists_root`/`approved_redirect_map_path` sit in `variants[].optional` and escape the overlay path check.

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/SKILL.md` frontmatter (the most complex file: 9 variants, two variants removed, three keys moved, two merges).
- `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md` — the template shape the other 8 test-audit subroutines share.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` frontmatter.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Exactly 15 files, no others:

- `.claude/skills/dev-cf-pages-deploy/SKILL.md` — move `deploy_at_planned`; variant `when: {deploy_mode: satellite-network}` keeps `required` and stays.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — move `zone_id`; variant `when: {deploy_action: prep}` keeps `required` and stays.
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md` — same `zone_id` move.
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` — same `zone_id` move.
- `.claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md` — same `zone_id` move.
- `.claude/skills/test-audit-technical-seo/SKILL.md` — delete DUP `target_url`/`business_schema_type` entries with merges per criterion 3; move `old_origin`/`url_lists_root`/`approved_redirect_map_path` to top-level optional; remove the `scope: setup` and `scope: redirect-inventory` variants whole; all other variants keep `when`/`required` untouched.
- 9 subroutine files of test-audit-technical-seo: `subroutines/planning/{ecommerce-meta-tag-generation,ecommerce-schema-recommendation,meta-tag-generation,national-meta-tag-generation,national-schema-recommendation,schema-recommendation}.md` and `subroutines/validation/{content-cluster-validation,ecommerce-seo-validation,security-audit}.md` — delete the DUP entries with the `target_url` merge; remove the `scope: setup` variant whole; the `scope: planning` variant keeps `when`/`required` and stays.

New top-level entries go at the end of the existing `inputs.optional` list of each file.

Prerequisites: none (wave 1). Owns exactly the 15 paths above. No shared test resource. Worktree created at: e2fa7b453a71d300465a5dd205d6c38e75c59058.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, any `.ts` file, or any file outside the 15 listed: tests are locked after planning and other surfaces belong to wave 2 units. A planned test that is wrong or stays red with correct code is a mismatch returned to A with evidence, never a test edit.
- Do not reword any description beyond the two merges criterion 3 names: moved entries keep their exact strings because the brief requires moved entries keep name, type and description wording.
- Do not reorder entries inside `inputs.required` or `inputs.variants[].required`: ordering noise makes review harder for zero value.
- Do not reformat or re-wrap unrelated frontmatter lines: same reason.
- Never run any `git stash` subcommand: all worktrees of this repo share one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit inside your turn; a harness denial of a command is re-expressed inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule, and when no permitted formulation answers, return a mismatch to A with the denial text verbatim; name no env file path on a command line, and a value you need that is not declared is a mismatch, not a formulation to work around. The reason is that no human answers your commands; there is no exception.
- Reasons and exceptions restated: tests locked (exception: none, return a mismatch); verbatim descriptions and no reformatting keep the diff reviewable and the brief's wording criterion provable (exception: none); stash shared (no exception); unattended commands (no exception).

## 6. Ordered steps

1. Install deps once: `bun install --frozen-lockfile --backend=copyfile`.
2. Edit the 4 workers/pages files (moves only), then the 9 test-audit subroutine files (uniform shape), then `test-audit-technical-seo/SKILL.md` (the complex one). Criteria 1-5.
3. Verify each file parses: `bun -e 'const y=require("js-yaml");const fs=require("fs");for(const f of process.argv.slice(1)){const c=fs.readFileSync(f,"utf8");const m=c.match(/^---\n([\s\S]*?)\n---/);if(!m)throw new Error("no frontmatter "+f);const fm=y.load(m[1]);const bad=[];for(const v of (fm.inputs&&fm.inputs.variants)||[]){for(const k of Object.keys(v))if(k!=="when"&&k!=="required")bad.push(k)}if(bad.length)throw new Error(f+" stray variant keys "+bad.join(","))}console.log("clean")}' <the 15 paths>` — must print `clean`.
4. Run the section 7 commands until green.
5. Commit once: `feat(flatten-variant-optional): flatten variants[].optional into top-level inputs.optional in 15 manifests`. No co-author line.

Advisory size: 15 files, under 60 turns.

## 7. Commands

- `akrogon run-check --name u1-routeless-overlay -- bun test --isolate -t "route-less handoff refuses" ./.claude/hooks/tests/handoff-resolver.test.ts` — must go green (criterion 4's proof, red before your change).
- `akrogon run-check --name u1-skills-scan -- bun run skills:scan` — must exit 0 (parses all subroutine manifests).

## 8. Done-when, evidence and report

The parse check prints `clean`, both commands exit 0 with each `check <label>: <exit> <path>` line cited. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
