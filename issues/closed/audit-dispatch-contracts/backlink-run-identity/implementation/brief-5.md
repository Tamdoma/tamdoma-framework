# Worker brief 5 (U5) — blueprint Handoffs + SKILL.md dispatch instructions

## 1. Goal

Name the run-identity resolver in the orchestrator-facing docs (plan D7):

- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` — the `## Handoffs` section gets a resolver step before each phase boundary, and the blueprint's `<site-slug>` spellings are respelled to `[site_slug]`.
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` — the Dispatch and Input sections describe the resolver-bound inputs.

## 2. Numbered acceptance criteria

1. Blueprint `## Handoffs` section: before `### Preflight -> Pull` (or as the lead-in to the section), one short block states that the orchestrator runs `bun .claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts --root <workspace root> --target-url <url>` before the setup dispatch and writes `site_slug`/`run_id` into `handoff.inputs` (plus `resume` only for an explicit resume), and runs `resolve-run-identity.ts --manifest <manifest_path>` before pull, analysis and review dispatches, carrying the same `site_slug`/`run_id` plus `manifest_path`. Each of the four existing boundary blocks gains one line naming the resolver invocation/outputs that feed it.
2. Blueprint's `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` spellings (Promotion section, backlink-promote intent) respelled to `[site_slug]`; no other blueprint semantics change.
3. SKILL.md: the `### Input`/`#### Required Inputs`/`#### Optional Inputs` lists and the Dispatch section's per-scope sentences name the bound inputs — setup: `target_url`, `site_slug`, `run_id` (optional `resume`); pull/review: `manifest_path` (+ `site_slug`, and `run_id` for pull); analysis: `manifest_path`, `backlink_pull_result`, `site_slug`, `run_id`. The subroutine table's "key inputs" column for the four `phases/whole-skill-*` rows is updated to match (`site_slug`/`run_id` replacing the removed `handoff` mentions where present).
4. `bun run hooks:parity` and `bun run contracts:verify` pass.

## 3. Read-first list

- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` — `## Handoffs` section is the target; the frontmatter and phase contracts tables stay untouched.
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` — `## Dispatch`, `## Input`, and the subroutine table rows.
- `.claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts` — the CLI the docs name (in the worktree now).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-*.md` — the declared required inputs to mirror.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Two files. The resolver CLI is `bun .claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts` with modes `--root <dir> --target-url <url> [--site-slug <s>] [--run-id <id>]` (new) and `--manifest <path>` (resume); it prints `{"site_slug","run_id"}` JSON. SKILL.md frontmatter `inputs.optional` may add `resume` and `site_slug`/`run_id` optional keys only if the file's manifest declares optional inputs already — check; if adding them would change variant semantics, leave frontmatter alone and document the per-scope inputs in the Input section prose/table instead (the phase subroutines are the enforcing declarations).

## 5. Do-not, reasons and exceptions

- Do not touch blueprint frontmatter, phase contract tables, or phase intent lists beyond the stated edits — locked scope. Exception: a revised brief.
- Do not change SKILL.md's `routes:`, `kit:`, or `context_loading:` maps — locked scope. Exception: none.
- Do not write or edit test files. Exception: none.
- Do not duplicate the slug rule in doc prose — name the script. Exception: none.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the blueprint's `## Handoffs` and surrounding sections; add the resolver lead-in and the four boundary lines; respell `<site-slug>`. (~15 turns)
2. Read SKILL.md's Input + Dispatch + subroutine table; update per criterion 3. (~15 turns)
3. Run `bun run hooks:parity && bun run contracts:verify`.

Advisory size: 2 files, under 40 turns.

## 7. Commands

In your worktree, after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

```bash
AKROGON_BASE=2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9 && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All four acceptance criteria hold; parity/contracts green; one commit with only the two files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
