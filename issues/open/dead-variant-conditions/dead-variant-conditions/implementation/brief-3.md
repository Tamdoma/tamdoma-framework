# Brief U3: delete dead target-keyed variants and repoint Startup step 4 in dev-lens-connector

Worktree: /home/ivan/.akrogon/worktrees/framework/dead-variant-conditions-u3
Leaf: dead-variant-conditions. Base commit for this worktree: 99071519e5.

## 1. Goal

Plan decisions D1, D2, D3 for one skill: delete all 9 `inputs.variants` entries in `.claude/skills/dev-lens-connector/SKILL.md` (all keyed on `target`, which is neither a declared input nor set anywhere — the branches can never match), remove the entire `inputs:` block left empty (it held only an empty `optional:` plus `variants:`), and repoint Startup step 4 at each selected subroutine's own front matter.

## 2. Numbered acceptance criteria

1. No `- when:` block remains in the front matter (all 9 keyed `target: connectors/...` deleted).
2. The `inputs:` key is gone entirely from the front matter — no `inputs:` line, no empty `optional:`/`variants:` shell.
3. Startup step 4 (in the `## Startup` numbered list, currently "Resolve the per-target required inputs listed in frontmatter for every target that will run. Never invent defaults for missing inputs.") is rewritten to name each selected subroutine's own front matter, e.g. "Resolve the per-target required inputs declared in each selected subroutine's own front matter `inputs` for every target that will run. Never invent defaults for missing inputs." Steps 1-3 and 5 are unchanged.
4. `routes:` (default/site-review/pull/restyle/resolve/verify-closures), `kit: {}`, `libraries:`, and every prose block are unchanged.
5. No required/optional key from a deleted variant is copied into any subroutine file or kept at skill level (locked decision — receivers' own `inputs` are the manifests).
6. Only `.claude/skills/dev-lens-connector/SKILL.md` changes.

## 3. Read-first list

- `.claude/skills/dev-lens-connector/SKILL.md` — front matter `inputs:` at lines ~18-115, `## Startup` at lines ~176-180.
- A receiving subroutine's own `inputs`, e.g. `.claude/skills/dev-lens-connector/subroutines/connectors/*.md`, to confirm step 4's new wording describes a real thing.
- Skill folder `ponytail.md` — minimal-diff rule.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/dev-lens-connector/SKILL.md`.
- Change: delete the `inputs:` block; rewrite Startup step 4; commit. Pure deletion plus one prose line; no interface.
- Chunks that must land first: none (wave 1). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch `routes`, `kit`, `libraries`, halt codes, or any subroutine file — out of scope. Exception: none.
- Do not keep an empty `inputs:`/`optional:`/`variants:` shell — the locked decision removes the whole `inputs:` block. Exception: none.
- Do not copy deleted variant keys (`project_name`, `mockup_host`, `site_host`, `deliverable_dir`, `built_dist_path`, `deployment_evidence_path`, `variants_dir`, `gallery_presentation`, `gallery_title`, `extra_pages`, `applied_annotations_path`, `resolve_confirmed`, `confirmed_ids`) anywhere — receiving subroutines already declare what they need (locked decision). Exception: none.
- Do not edit any test file. A planned test red because its expectation is wrong is a mismatch returned to A.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
- The worker never runs any `git stash` subcommand — every worktree shares one stash and a pop can lift a sibling's edit; to set work aside, commit it as WIP and before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Restated: remove the `inputs:` block and rewrite only Startup step 4; anything else needs a revised brief or a mismatch return.

## 6. Ordered steps

1. Read the front matter `inputs:` block and `## Startup`; confirm the 9 variants all key on `target:` and `optional:` is empty.
2. Spot-check one subroutine (e.g. `subroutines/connectors/publish.md`) to confirm it carries its own `inputs` front matter — this is what step 4 now points at.
3. Delete the whole `inputs:` block (lines from `inputs:` through the last variant entry, before `kit:`).
4. Rewrite Startup step 4 per acceptance criterion 3.
5. Run the commands in section 7; commit the change as one commit.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `grep -A1 -E "^\s+- when:" .claude/skills/dev-lens-connector/SKILL.md` — must print nothing.
- `grep -nE "^  (inputs|optional|variants):" .claude/skills/dev-lens-connector/SKILL.md` — must print nothing (no `inputs:`/`optional:`/`variants:` keys remain; `routes:`/`kit:`/`libraries:` stay).
- `grep -n "front matter\|Startup" .claude/skills/dev-lens-connector/SKILL.md | head` — shows the rewritten step 4.

Keep output via `akrogon run-check --name u3-<label> -- <cmd>` for the first two commands and cite the `check u3-<label>: <exit> <path>` lines. Note the `grep` returning exit 1 on no matches is the EXPECTED result — the check log records the empty output.

## 8. Done-when, evidence and report

All acceptance criteria hold, the greps show the expected empty output, and the file change is committed as one commit whose ID you return.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
