# Worker brief 4 (U4) — prep/target-resolution pointer rewrite

## 1. Goal

Rewrite `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md` so its slug rule points at the resolver (one rule, plan D7) and its `outputs_written` uses `[key]` spelling (D4). This is the last file carrying an `outputs_written` angle placeholder — the leaf's admission test fails on exactly this line until it lands.

## 2. Numbered acceptance criteria

1. `outputs_written` paths: `[manifest_path]` (already correct) and `seo/[site_slug]/target-vocabulary.template.yaml` (was `seo/<site-slug>/target-vocabulary.template.yaml`). Keep `description` fields as they are.
2. Procedure steps 2–4 rewritten: the resolver (`scripts/resolve-run-identity.ts`) owns the slug rule; this subroutine reads the manifest, compares `manifest.site_slug`/`manifest.run_id` to the `seo/[site_slug]/backlink-pulls/[run_id]/` segments of the manifest's own path, and HALTs `TARGET_SITE_SLUG_MISMATCH` when they disagree (the existing halt name stays — it is the identity-mismatch halt the design names). No re-derivation of the slug from `manifest.target_url` stays as the primary rule; where an independent check is useful the step compares against the resolver-derived convention, not a second copy of the rules.
3. Steps 6–7 vocabulary flow preserved: `seo/[site_slug]/target-vocabulary.yaml` is the read path; a missing file still writes `seo/[site_slug]/target-vocabulary.template.yaml` then HALTs `MISSING_TARGET_VOCABULARY`. Add one sentence naming `scripts/resolve-run-identity.ts` as the printer of the same template content before dispatch (resolver checks vocabulary in new-audit mode).
4. All remaining `<site-slug>`/`<run_id>`/`<timestamp>`/`<run_root>` occurrences in this file respelled to `[site_slug]`/`[run_id]`. The `[manifest_path]` template stays.
5. `bun run hooks:parity` and `bun run contracts:verify` pass; `bun test ./.claude/hooks/tests/backlink-run-identity.test.ts` shows zero angle-placeholder offenders.

## 3. Read-first list

- `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md` — the whole file; it is small.
- `.claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts` — the resolver this file points at (now in the worktree).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md` — how sibling steps phrase the bound-identity contract.
- `.claude/hooks/tests/backlink-run-identity.test.ts` — the angle-scan assertion (do not edit).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

One file. Keep the frontmatter `inputs` (required `manifest_path`, optional `target_vocabulary_path`), `outputs`, HALT condition names, and verification checkboxes as-is except respelled paths and the updated comparison step. The substitution spelling is `[key]` (`substituteTemplateSegments` in `.claude/hooks/infrastructure/subroutine-registry.ts:74`).

## 5. Do-not, reasons and exceptions

- Do not touch any other file — all other surfaces are committed on the lane. Exception: none.
- Do not write or edit test files — planned tests are A's. Exception: none.
- Do not drop the vocabulary template write or the `MISSING_TARGET_VOCABULARY` HALT — the resolver gate runs before dispatch, but direct leaf dispatch still needs the leaf-level HALT (design note). Exception: none.
- Do not re-add a second copy of the slug rules — one rule lives in the resolver; this file points at it. Exception: none.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the file; respell `outputs_written` path and all prose angles. (~10 turns)
2. Rewrite procedure steps 2–4 per criterion 2. (~15 turns)
3. Update step 7 text per criterion 3. (~5 turns)
4. `grep -n '<' ` the file; run the two commands below.

Advisory size: 1 file, under 40 turns.

## 7. Commands

In your worktree, after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

```bash
AKROGON_BASE=2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9 && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/backlink-run-identity.test.ts
```

## 8. Done-when, evidence and report

All five acceptance criteria hold; admission suite fully green (8/8); one commit with only this file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
