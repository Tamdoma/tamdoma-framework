# Design: seo-audit-paths

## Binding decisions, verbatim

### Audit deliverable_dir (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/audit-deliverable-dir.md, `## Taken` and chosen option)

- 2a (recommended) Two bind lines in `technical-seo-audit.md`: crawl binds `outputs.deliverable_dir` to `/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/`; analysis binds `inputs.deliverable_dir` and `outputs.deliverable_dir` to the folder `prepare-analysis-directory.ts` printed at crawl step C4. No code. The resolver still reports MISSING until the overlay supplies it, which is its contract (invoke-contract Step 5).

A's pick under full autopilot, not operator words: 2a. Reason: signpost 1 (the blueprint owns its paths; add nothing removal cannot prevent) and the observed P2/P3 results. Rejected: 2b (resolver code for one blueprint, two mechanisms), making `outputs.deliverable_dir` optional per route (changes every skill's contract). Standing dissent: C (2b).

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/signposts.md, `## Taken`, items that apply)

- 1a: one home per fact; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures; new walks only.

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: the product is blueprint text; the test exercises the real resolver CLI path with values read from the blueprint (never a hand-copied path list), red before the bind lines exist. No resolver code changes.

## Held disagreements

- not a decision, the decision stands. Against 2a: C holds that the resolver should read phase `outputs:` from frontmatter with a `[site_slug]` placeholder so drafts resolve with no overlay. Fact: prose bind lines leave the draft reporting MISSING until the orchestrator supplies the overlay. Consequence: one orchestrator step remains per dispatch. Raised by C (map-rebuttal-C.md 2). State: unanswered (A's pick under autopilot).

## Leaf architecture

- Owned: `.claude/workspaces/seo/blueprints/technical-seo-audit.md` sections `### seo-spider-preflight` (B,C), `### seo-spider-crawl` and `### seo-analysis`; `.claude/hooks/tests/handoff-resolver.test.ts`.
- Charting proofs (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/charting-proofs.md P2, P3): the crawl value resolves; `/seo/` and `seo/` are refused without active workspace state; the analysis folder must exist (AMBIGUOUS `invalid_overlay_missing_on_disk` otherwise), which crawl step C4 guarantees in a walk.
- Consumers: the orchestrator at invoke-contract Step 5; `skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` step C4 (prints `{ directory }`); `validate-handoff-schema.ts` output parity for the triage's `outputs_written` (`[deliverable_dir]`).
- Preflight (B,C): a setup draft (route setup, scope setup, 2026-11-28, run by B and C) reports the same missing `outputs.deliverable_dir` (required per skill `output-type: artifact`, `validate-handoff-schema.ts` `getRequiredOutputKeys`); it gets the crawl's bind line, the pack root. Same mechanism as 2a, recorded in the fork's Findings.
- Exclusions: `handoff-resolver.ts`, `phase-actor.ts` and `live-site-audit.md` stay unchanged.
