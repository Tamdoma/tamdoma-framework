# Brief U3 — producer compile + blueprint/docs wiring (website-form-closure)

Worktree: `/home/ivan/.akrogon/worktrees/framework/website-form-closure-u3` (detached at the leaf's committed HEAD). Text-only unit: agent-facing markdown and blueprint YAML; no code, no tests to write or edit.

## 1. Goal

Wire the CSP producer so a website's `forms.yaml` compiles into `_headers` before the build that ships, and document the post-go-live check. Plan decisions D8–D10. The check it names is `bun .claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts <dist>` (built by another unit; reference it, do not create it).

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` states, immediately before the `npm run build` step, the "Pre-build CSP policy" compile as a reference to `phases/setup.md`'s contract (named, not copied), run only when `csp-policy.json` exists in the project AND the handoff carries `forms_path`; `--forms <forms_path>` only when that file exists; `--analytics <analytics_config_path>` only when that file exists; `--font-delivery <font_delivery_path>` only when that file exists; never `--embed`. When the new CSP header drops any source the previous header granted under a directive: restore the previous `csp-policy.json`, `public/_headers` and, when it exists, `src/emdash/csp-policy.json`; report the dropped `directive source` pairs; continue the build. Frontmatter `optional:` gains `forms_path` and `font_delivery_path` entries with descriptions matching the surrounding style (`analytics_config_path` already exists as required input — do not change it).
2. `.claude/skills/dev-build-astro/kit/ownership-record.md` — the `phases/build-verify` row gains `development-build-verify` in fresh/resumed/offer columns (the row lists phase owners; `same` is used for identical owners, so use `development-build-verify` or `development-page-assembly-finalize and development-build-verify` per column semantics — read other multi-owner rows; simplest correct: fresh owner column becomes the two names, resumed `same`, offer `same`).
3. `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md` each gain a phase in the frontmatter `phases:` list immediately after `development-forms-declaration` and before `development-render-verify`:

```yaml
  - name: development-build-verify
    skill: dev-build-astro
    checkpoint: false
    scope: build-verify
    inputs:
      forms_path: /.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml
      analytics_config_path: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml
      font_delivery_path: /.spec/workspaces/[workspace]/deliverables/design/components/[project]/_font-delivery.json
    route: build-verify
```

   Each blueprint's Phase Index table gains a `development-build-verify | dev-build-astro | skill | No` row in sequence (match each file's own type/checkpoint column style). Each blueprint's `## Phase Contracts` `### Blocking` table must keep every phase classified exactly once: add a row `development-forms-declaration → development-build-verify` and a row `development-build-verify → development-render-verify` using the same contract shape as the existing `…-forms-handoff`/`…-page-render-handoff` rows (handoff-schema | hook | validate-handoff-schema), with NEW unique `id` and `failure_code` values following the file's existing code prefixes (e.g. `PCC-LBW-…`, `PCC-NBW-…`, `PCC-ECW-…` — pick unused numbers in each file's sequence), and REMOVE or repoint the direct `development-forms-declaration → development-render-verify` row so `development-render-verify` is still consumed and `development-build-verify` classified. Do not reuse failure codes.
4. `.claude/workspaces/global/blueprints/_template.md` — in the example grouped `phases:` YAML block, insert the same `development-build-verify` phase between `development-forms-declaration` and `development-render-verify` (same three inputs). In the `## Phase Contracts` `### Blocking` table add a `template-…` row classifying the new phase (template rows use `template-…` ids and `PCC-TPL-…` codes; mirror them).
5. `.claude/extensions/redirect-continuity/extension.yaml` — the `redirect-rebuild` phase's `inputs:` gains the same three keys (same paths as #3).
6. `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` — in `2. INTEGRITY CHECK`, immediately after the `npm run build` line, state: on a static runtime (deploy.yaml `worker.runtime` absent or `static`) run `bun .claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts <dist>` over the built dist; findings FAIL the verification. The EmDash branch paragraph stays unchanged.
7. Every file keeps its existing style; no unrelated edits.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/phases/setup.md` "Pre-build CSP policy" section — the contract being referenced.
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` — the file you're editing; note its frontmatter and step order (compile statement goes before `### Step 1: Run Production Build`).
- `.claude/skills/dev-build-astro/kit/ownership-record.md` — table row format.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — the "CSP evidence pre-check" paragraph (consistency: same flag set).
- The three website blueprints' frontmatter `phases:` lists, Phase Index tables and `## Phase Contracts` `### Blocking` tables — copy exact row shapes.
- `.claude/workspaces/global/blueprints/_template.md` — same spots.
- `.claude/extensions/redirect-continuity/extension.yaml` — the `redirect-rebuild` phase.
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` — INTEGRITY CHECK section.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths (exactly these):
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md`
- `.claude/skills/dev-build-astro/kit/ownership-record.md`
- `.claude/extensions/redirect-continuity/extension.yaml`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md`

Prerequisites: none (wave 1). No shared test resource. A's `contracts:verify` check will validate blueprint phase classification and route keys — self-review your tables carefully against the existing row shapes before finishing.

Interface note: `build-verify` is an existing `dev-build-astro` route (`build-verify: [phases/build-verify, phases/post-build-gate]`); no route registration is needed.

## 5. Do-not, reasons and exceptions

- Do NOT edit any `.ts`/`.mjs` code, test files, `deploy-core.ts`, or the new library — other units own them.
- Do NOT add `--embed` or embed-note handling anywhere — no writer/location exists (design).
- Do NOT change `phases/setup.md`'s compile contract — it's referenced, not copied.
- Do NOT invent new failure-code prefixes or contract shapes — mirror the file's own.
- Do NOT touch `landing-pages` blueprints or `advertising-landing-page` — out of scope (design exclusion).
- Do NOT weaken any done-criterion wording in your own text — state the conditions exactly as section 2 lists them.

Exception: a revised brief from A authorizes a scope change; otherwise return a mismatch naming the conflict, evidence and smallest correction.

## 6. Ordered steps

1. Read every file in section 3 (not just the ones you'll edit).
2. Edit `build-verify.md` (criterion 1): add the two `optional:` frontmatter inputs, then insert a short subsection right before `### Step 1: Run Production Build` stating the guarded compile exactly as criterion 1 lists.
3. Edit `ownership-record.md` (criterion 2).
4. Edit the three website blueprints (criterion 3): frontmatter phase, Phase Index row, Blocking rows.
5. Edit `_template.md` (criterion 4).
6. Edit `extension.yaml` (criterion 5).
7. Edit `remediation-coverage.md` (criterion 6).
8. Self-review the diff (`git diff`) for classification correctness and style; commit your changes on the worktree HEAD (message: `docs(website-form-closure): pre-build CSP compile wiring and post-build check`).

Advisory size: 8 files, under 50 turns.

## 7. Commands

No targeted test command — text-only unit. Optionally sanity-parse your YAML blocks with `bun -e` + `js-yaml` to confirm frontmatter parses.

## 8. Done-when, evidence and report

All seven criteria land in the owned files; `git diff` shows only the listed paths; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
