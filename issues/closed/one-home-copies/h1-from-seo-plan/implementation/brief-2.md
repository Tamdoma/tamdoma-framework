# Worker brief 2 — build call sites, blueprints, prepass deletion (leaf h1-from-seo-plan, unit U2)

Worktree: created by A at commit `1935eb39eac4905becb97db5d1513e6089c37dad` (leaf HEAD at wave start). Paths this unit owns: `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md`, `subroutines/phases/post-build-gate.md`, `subroutines/phases/whole-skill-default.md`, `subroutines/phases/content-extraction.md`, `subroutines/prep/derive-page-data.md`, `subroutines/prep/shared-data-prepass.md`, `subroutines/prep/compute-content-batch-assignments.md`, `subroutines/targeted/apply-change.md`, `subroutines/targeted/apply-site-annotations.md`, `.claude/workflow/orchestrator/parallel.md`, `.claude/skills/_shared/scripts/batch-lane.ts`, `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `.claude/skills/dev-build-astro/SKILL.md`. Consumes no other unit's output; no shared test resource. Prerequisite: none (wave 1).

## 1. Goal

Every website build call site binds `meta_mapping_path` and passes it as `--meta-mapping` (the renamed flag unit 1 implements — you edit docs to the final interface, never the old one); `shared-data-prepass.md` Step 4 and every `meta-lookup` line in the framework docs die. Implements plan decisions D10 and D11 of `plan.md` (read it first).

## 2. Numbered acceptance criteria

1. `build-verify.md`: the build entry command block gains `[--meta-mapping <meta_mapping_path>]`; the `meta_mapping_path` optional input moves into `inputs.variants` as required for the three website blueprints (`local-business-website`, `national-brand-website`, `ecommerce-website` — same shape as the existing `writer_content_path` variant entry); a guidance line says to pass `--meta-mapping` whenever the input is bound.
2. `post-build-gate.md`: frontmatter optional inputs gain `meta_mapping_path`; the build entry command block gains the optional flag.
3. `whole-skill-default.md`: the Phase 15 build entry command block gains the optional flag; frontmatter already declares `meta_mapping_path` — description adjusted if it mentions meta-lookup.
4. `content-extraction.md`: the Website Lane command block swaps `[--meta-lookup <output_path>/src/data/shared/meta-lookup.json]` for `[--meta-mapping <meta_mapping_path>]`; the meta-lookup consumption bullet (pre-pass outputs list), the two lookup-override bullets in Step 2 (the `data.meta` override bullet and the WARN bullet), the concurrency-note mention of `meta-lookup.json` and the offer-lane lookup references are deleted; Step 1's prepass consumption section no longer lists `meta-lookup.json`.
5. `prep/derive-page-data.md`: input description for `meta_mapping_path` rewritten — it binds `--meta-mapping <meta_mapping_path>` directly (no lookup file anymore); command block swaps to `[--meta-mapping <meta_mapping_path>]`; the "Omit `--meta-lookup`" line becomes the equivalent `--meta-mapping` guidance; frontmatter input description updated.
6. `targeted/apply-change.md` and `targeted/apply-site-annotations.md`: optional inputs gain `meta_mapping_path` ("SEO plan meta-mapping.md bound by the site's blueprint; forwarded as --meta-mapping"); the build entry command strings gain `[--meta-mapping <meta_mapping_path>]` and the guidance sentence covers omitting it only when unbound.
7. `.claude/workflow/orchestrator/parallel.md`: both build entry command blocks (the `## Rewrite a page`-era block ~line 115 and any other) gain `[--meta-mapping <meta-mapping-path>]` consistent with the file's placeholder style.
8. `.claude/skills/_shared/scripts/batch-lane.ts`: `SITE_ANNOTATION_INPUT_KEYS` gains `'meta_mapping_path'`.
9. The three website blueprints: `development-build-verify` `inputs:` gains `meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md`; `development-page-assembly-finalize` gains an `inputs:` block with the same line (it currently has none). `development-data-extraction-prep` already binds it — verify, do not duplicate.
10. `shared-data-prepass.md`: Step 4 (Meta-Mapping Lookup Generation) deleted entirely; `meta_mapping_path` input declarations (frontmatter + Input table) deleted; the offer-scoped meta-lookup sentence in "Offer-Scoped Outputs" deleted; the Output section's `meta-lookup.json` bullet deleted; the Validation Checklist meta-lookup line deleted; the frontmatter description's "and meta-lookup.json" phrase removed. Nothing replaces Step 4 — deletion, not substitution.
11. `compute-content-batch-assignments.md`: every `meta-lookup` line deleted — the `context_paths` example lines, the offer-lane `context_paths` meta-lookup bullet, the "A unit whose site produced the meta lookup" bullet, the Validation Checklist meta-lookup mention (adjust the sentence so it stays grammatical: `context_paths` names composition map and component files only).
12. `dev-build-astro/SKILL.md` line ~386: the prepass summary drops "meta-lookup" ("navigation, site chrome, canonical datasets").
13. After all edits: `grep -rn "meta-lookup\|meta_lookup" <your owned files>` returns nothing; `grep -n "META_PLAN_OVERRIDE\|meta-lookup" .claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` returns nothing.

## 3. Read-first list

- `plan.md` in the leaf folder (D10, D11)
- Each owned file before editing it; for `batch-lane.ts` only the `SITE_ANNOTATION_INPUT_KEYS` region (~line 492)
- The blueprint phase blocks (grep `development-build-verify` / `development-page-assembly-finalize` in each blueprint)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

Per-file edits exactly as the acceptance criteria list. Placeholder style: match each file's existing bracket style (`<meta_mapping_path>` in files that write `<writer_content_path>`; `parallel.md` uses dashes). `build-verify.md` variants entry shape to copy:

```yaml
  variants:
  - when:
      blueprint:
      - local-business-website
      - national-brand-website
      - ecommerce-website
    required:
    - key: meta_mapping_path
      type: path
      description: Path to seo-planning meta-mapping.md; forwarded to the build entry as --meta-mapping
```

(check the file's actual existing variant block for exact indentation first and match it)

## 5. Do-not, reasons and exceptions

- Do NOT touch any `.ts`/script file other than `batch-lane.ts`'s one constant — the scripts are unit 1's.
- Do NOT touch test files or fixtures — unit 3's.
- Do NOT add new input keys to blueprints beyond `meta_mapping_path`, and do NOT bind it in `advertising-landing-page` (that project has no SEO plan; the exclusion is locked).
- Do NOT delete the `meta_mapping_path` binding of `development-page-assembly` (dev-assemble-batch) or `development-data-extraction` — only verify and add where missing.
- Do NOT rewrite surrounding doc prose beyond the lines the criteria name; a minimal-diff pass.
- Do NOT run any `git stash` subcommand — every worktree of a repo shares one stash; to set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit 1935eb39eac4905becb97db5d1513e6089c37dad>` and make the unit's one commit.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read plan.md D10/D11 and grep each owned file for `meta-lookup`, `meta_lookup`, `--meta-lookup`, `meta_mapping` to build the exact edit list.
2. Edit the five subroutine command-block docs (criteria 1–3, 5) then `content-extraction.md` deletions (criterion 4).
3. Targeted routes (criterion 6), parallel.md (7), batch-lane.ts (8).
4. Blueprints (criterion 9) — identical edit three times.
5. `shared-data-prepass.md` Step 4 deletion (criterion 10) — read the whole file first so Step 5's numbering references stay coherent (steps after 4 keep their numbers; do not renumber — check whether any text references "Step 4" elsewhere in the file and fix only direct references).
6. `compute-content-batch-assignments.md` deletions (11), SKILL.md (12).
7. Verify criterion 13 greps; commit once; report.

Advisory size: about 14 files and under 60 turns.

## 7. Commands

No test command covers these docs directly. Verification is mechanical:

```
grep -rn "meta-lookup\|meta_lookup" .claude/skills/dev-build-astro/subroutines/ .claude/workflow/orchestrator/parallel.md .claude/skills/dev-build-astro/SKILL.md .claude/skills/_shared/scripts/batch-lane.ts .claude/workspaces/website/blueprints/
```
(must print nothing when you are done)

```
bun test --timeout 120000 ./.claude/hooks/tests/build-routes.test.ts -t "Q4"
```
(build-routes Q4 greps owned instruction text including shared-data-prepass.md — must stay green; run it, it's fast)

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>:` lines.

## 8. Done-when, evidence and report

Criteria 1–13 done, greps clean, commit ID returned. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
