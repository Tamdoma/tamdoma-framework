# Fork notes, slot A: run-identity-binding

## Pick
Handoff producer binds, through one skill-owned resolver. Before the setup dispatch the orchestrator runs a deterministic resolver owned by test-audit-backlink-portfolio (today's target-resolution slug rule plus a generated run_id) and writes `site_slug`, `run_id` and `run_root` into the handoff inputs. Every later phase handoff carries the same `run_root` next to `manifest_path`. All per-run outputs_written use `[run_root]/...`. Reason: pretool-skill creates declared output dirs and opens the output window at admission (.claude/workflow/orchestrator.md:9), so paths must be concrete before the skill runs; one resolver keeps one derivation owner. Cost: a small script plus orchestrator instruction; the derivation leaves target-resolution prose.

## Rejected
- Explicit output-root input with the orchestrator inventing the slug itself: two derivations of site_slug drift (see backlink-audit-run cross-audit-identity, dots vs hyphens).
- Declare a stable parent `seo/[site_slug]/backlink-pulls/` and generate run_id inside setup: the window and step commit then cover every prior run (phase-lifecycle step-commit-ownership).
- Keep run_id generation inside setup with no declared run path: output parity cannot check anything.

## Evidence
- better-than-training, 2026-10-12: substitution fills only `[key]` from handoff inputs `.claude/hooks/infrastructure/subroutine-registry.ts:67-73`; an unresolved `[key]` is an admission error `subroutine-output-placeholder-unresolved` `.claude/hooks/validation/validate-handoff-schema.ts:330-337`.
- Setup generates run_id (optional override) and derives site_slug from target_url `whole-skill-setup.md:17-22`.
- Later phases already receive `manifest_path` explicitly `workspaces/seo/blueprints/backlink-portfolio-audit.md:176`, `:189`; 12 backlink subroutines already use `[manifest_path]`.
- 17 backlink subroutine files use angle placeholders with three spellings for the run segment: `<run_id>`, `<timestamp>`, `<run_root>` (grep outputs_written).
- Precedent: `[output_path]` 22 uses, `[manifest_path]` 13, `[deliverable_dir]` 3 across skills.
- Technical SEO: same `handoff` declaration in 4 phases; its run path binding not yet inspected (A, gap).

## Pitfalls
- Three run-segment spellings merge into one `[run_root]`; removed by a done-criterion that no outputs_written path in the skill keeps `<...>`.
- run_root and manifest_path disagree: removed by deriving manifest_path as `[run_root]/manifest.json` or validating equality at admission.
- Proof by fixture that supplies the inputs itself (LESSONS.md:108): removed by a real pretool-skill admission of a setup handoff produced by the resolver.

## Questions the fork does not ask
- Does technical SEO bind its run path the same way, or does it already have one?
- Should run_root also answer backlink-audit-run promotion-layout Q2 (stored vs derived)?
