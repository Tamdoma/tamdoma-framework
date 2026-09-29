# Brief 1: satellite-scope scoped-style doc line

## 1. Goal

Plan D1: the dev-build-astro build procedure states that a `scope: satellite-network` build writes `scopedStyleStrategy: 'class'` into `astro.config.mjs`. Covers plan criterion C1.

## 2. Numbered acceptance criteria

1. Phase 2 Setup in `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` contains one conditional sentence: when the handoff `scope` is `satellite-network` (legacy satellite builds), the generated `astro.config.mjs` gets `scopedStyleStrategy: 'class'` so scoped styles survive DOM anonymization; all other scopes omit it.
2. `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` is byte-unchanged (verify with `git diff --stat` showing no change to it).
3. No other text in `whole-skill-default.md` is reworded.

Trivial doc one-liner: no test needed.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (Phase 2 Setup, the `**Use templates:**` paragraph that copies the config template)
- `.claude/workspaces/seo/blueprints/satellite-network.md` lines 53-58 (the `per-site-build` step with `scope: satellite-network`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing conditional style of Phase 2 Setup paragraphs (short imperative sentences, no new headings).

## 4. Change list and needed interfaces

- Edit exactly one file: `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`.
- Insert the D1 sentence immediately after the `**Use templates:**` paragraph in Phase 2 Setup. Suggested wording (equivalent wording accepted): "When the handoff `scope` is `satellite-network` (legacy satellite builds), also write `scopedStyleStrategy: 'class'` into the generated `astro.config.mjs` so scoped styles key on classes that survive DOM anonymization; builds for any other scope omit this setting."
- No interfaces needed.

## 5. Do-not, reasons and exceptions

- Do not touch `kit/pattern-astro-config-template.mjs`: it is the shared template for all scopes and must stay byte-unchanged. Exception: none.
- Do not add a new heading or section: a conditional sentence inside Setup keeps the diff minimal and reviewable. Exception: none.
- Do not reword surrounding paragraphs: unrelated churn breaks review diffs. Exception: none.
- Do not change scope or interfaces: return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: template untouched because shared; no new section because minimal diff; no rewording because clean review; mismatches go back to B unless B revises the brief.

## 6. Ordered steps

1. If `node_modules` is absent in the worktree root, run `bun install` once (criterion: commands run).
2. Read the Phase 2 Setup `**Use templates:**` paragraph, insert the D1 sentence after it (criteria 1, 3).
3. Run `git diff --stat` and confirm only `whole-skill-default.md` changed (criteria 2, 3).
4. Run the section 7 command.

Advisory size: 1 file, under 6 turns.

## 7. Commands

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-3 hold and the section 7 command passes. Paste the `git diff --stat` output and the command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
