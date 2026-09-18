# Brief: forms-declaration-route

## What
`dev-build-astro` gains a `finalize/forms-declaration` subroutine whose handoff has one deliverable_dir under the workspace deliverables tree and which is the single writer of `forms.yaml`. `page-assembly-finalize` stops writing `forms.yaml` and returns the merged form entries in its log. The five blueprints that run page-assembly finalize gain the dispatch step after it. The orchestrator-write BLOCK lists the active windows' handoff paths.

## Why
`page-assembly-finalize` writes `forms.yaml` at the canonical deliverables path while its declared outputs sit under the Astro project, and a handoff has one deliverable_dir, so the write is blocked (GitHub Tamdoma/tamdoma-framework#14). It is the only dual-root route in 68 subroutines.

## Done-criteria
1. `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` exists with outputs `log_path` plus one `deliverable_dir` covering `/.spec/workspaces/[workspace]/deliverables/development/forms/`, inputs the form entries from the page-assembly-finalize log, and merge semantics from `forms-config.md:79-82` (never drop other batches' entries, not created when no entries).
2. `page-assembly-finalize.md` no longer names `forms.yaml` in its outputs (:189-199, :211, :216, :234) and returns `form_entries` in its log.
3. `local-business-website.md:158`, `national-brand-website.md:154`, `ecommerce-website.md:154`, `advertising-landing-page.md:117` and `_template.md:98` gain a `development-forms-declaration` step routed to `finalize/forms-declaration`, placed between page-assembly finalize and render verify, with contract tables updated.
4. `validate-orchestrator-work.ts:246-256` BLOCK message lists the handoff paths of active declared-output windows and asserts no single owning route.
5. A consumer run of a form-bearing blueprint produces `forms.yaml` at the canonical path through the new route with handoff validation passing; (B) clean no-entry input creates no file, an existing file survives an empty run unchanged, and a later run replaces matching (action, source) entries while retaining unrelated entries.
6. `bun run hooks:parity && bun run contracts:verify` pass; blueprint validation passes for all five blueprints.
