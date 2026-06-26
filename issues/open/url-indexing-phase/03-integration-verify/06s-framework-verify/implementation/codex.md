# Position

Codex recommends treating this leaf as an execution-grade verification pass, not as a feature or refactor pass. The implementation brief is stale: it still says the leaf is blocked by unapproved planning and unfinished phase-01/02 leaves, but the live series state has already moved the prior leaves to `D-merge` and this leaf to `I-draft`. The implementation synthesis should first rewrite `implementation/plan.md` so it inherits the planning synthesis instead of the old scaffold blocker, then keep the execution contract narrow: run the framework umbrella, classify the first failure, fix only URL-indexing-owned integration defects, and rerun the whole umbrella.

The single acceptance command should remain `bun run framework:verify`, because the repo defines it as one composed `&&` chain that includes `hooks:verify`, `contracts:verify`, docs checks, lifecycle self-test, skill and section scans, secret-env validation, the index-URLs runner tests, and the rest of the framework gates (`package.json`). A green sub-gate is useful diagnostic evidence, but it is not a substitute for a green umbrella rerun.

The two planning-level evidence items still belong in the implementation plan because they are not fully proven against real wired surfaces by the umbrella alone: sitemap host inspection and real-blueprint handoff continuity. The sitemap host surface is the Astro config template's `site` selection and sitemap integration (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`). Real-blueprint Phase Contract coverage is handled by `contracts:verify`, which discovers blueprint files and checks Phase Contracts including duplicate `failure_code` values (`.claude/workflow/scripts/contracts-verify.ts`). Real handoff continuity is a distinct validator path through `validateBlueprintContinuity`, which checks handoff subroutine carry-through at handoff validation time (`.claude/hooks/validation/validate-handoff-schema.ts`).

# Recommended Direction

1. Refresh the implementation brief before execution planning.
   - Remove the stale `Status: Blocked` text about planning approval and incomplete phase-01/02 leaves.
   - Carry forward the planning synthesis decision exactly: umbrella first, sub-gates as triage/attestation, separate sitemap-host evidence, separate real-blueprint handoff-continuity evidence, owner-routed fixes only, unrelated-red becomes Blocked.
   - Make `Done Means` concrete: one green `bun run framework:verify` plus recorded sitemap-host and real-blueprint continuity evidence.

2. Preserve the verification-only execution order.
   - Run `bun run framework:verify` first, with no pre-fixes.
   - If red, classify the first failing gate and surface.
   - If the failure belongs to URL indexing, repair only that owner surface and rerun the full umbrella.
   - If the failure is unrelated to URL indexing, record Blocked and route a separate issue instead of expanding this leaf.

3. Keep owner routing concrete.
   - `dev-index-urls` runner or skill-shape failures belong under `.claude/skills/dev-index-urls/`; the skill owns Direct Mode, sitemap mode, one-line JSON stdout, and no-secret-logging behavior (`.claude/skills/dev-index-urls/SKILL.md`).
   - Monkey Indexer credential or transport failures belong in the credential-boundary runner/library, where `MONKEY_INDEXER_API_KEY` resolves through the shared secret-env boundary and API responses are redacted/retried according to the runner surface (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`).
   - Sitemap host mismatches belong to the Astro site/canonical-host surface, not the indexing skill (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`).
   - Blueprint wiring failures belong in the affected blueprint file: local business, ecommerce, or national brand. All three currently contain `url-indexing`, `dev-index-urls`, and `phases/index-from-sitemap` rows with handoff-schema Phase Contract rows for the terminal indexing paths (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`).
   - Credential docs or `.env.example` pressure should not be fixed here; the live framework convention stores env var names only and treats secret transport into `process.env` as operator-owned (`.claude/docs/secret-env-operator-setup.md`).

# Risks

- **Stale brief risk.** If implementation planning starts from the current scaffold text, it may incorrectly re-block the leaf even though lifecycle state has already advanced to `I-draft`.
- **Acceptance dilution risk.** Running only a failed sub-gate after a fix could create false confidence. The full `framework:verify` chain must be rerun because the acceptance target is the composed command (`package.json`).
- **Scope creep risk.** A framework-wide red can tempt broad cleanup. The planning decision already limits this leaf to integration-surfaced URL-indexing defects and routes unrelated red to a separate issue.
- **Coverage confusion risk.** Phase Contract coverage and handoff continuity are separate checks with separate owners; blending them would misroute failures (`.claude/workflow/scripts/contracts-verify.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`).

# Simpler Alternative

The simpler alternative is to leave `implementation/plan.md` mostly as-is and just append the planning synthesis checklist. I do not recommend that: the stale Blocked header and stale execution trigger would sit above the real contract and make the plan internally contradictory. The smaller safe move is a focused implementation-plan rewrite during synthesis, not extra code or new verification scripts.

# Checklist

- [ ] Rewrite `implementation/plan.md` to remove stale planning/phase blockers and inherit the synthesized planning decision.
- [ ] Keep `bun run framework:verify` as the first command and the only umbrella acceptance command.
- [ ] Define first-failure classification before any edit: URL-indexing owner fix, new-behavior stop, or unrelated-red Blocked.
- [ ] Preserve two separate evidence items: emitted sitemap host check and real-blueprint handoff continuity.
- [ ] Keep owner routing tied to concrete files: `dev-index-urls`, Astro sitemap/canonical host, the three website blueprints, secret-env boundary.
- [ ] After any URL-indexing-owned fix, rerun the full `bun run framework:verify` chain.
- [ ] Do not add `.env.example`, fallback behavior, new validator behavior, or broader framework cleanup.

## Rebuttal Addendum

Claude's implementation position is directionally right and should be incorporated into synthesis. Its strongest addition is the execution precondition: before the verifier means anything, the implementation plan should confirm the combined phase-01/02 deliverables are present in the checkout under test. That precondition should be framed as evidence that the correct tree is being verified, not as a second acceptance gate, because `bun run framework:verify` remains the composed umbrella acceptance command (`package.json`).

I also agree with Claude that the first red result must be classified before any edit. The script is a single `&&` chain, so a failing run names only the first blocking command; a targeted sub-gate rerun after a fix cannot replace the full umbrella rerun (`package.json`). That keeps the unrelated-red Blocked posture practical rather than theoretical.

The one correction I would make is about the real-blueprint handoff-continuity evidence. Claude cites the series routing as part of the continuity proof, but the execution evidence should be grounded in the live blueprint files, not in `issues/open` lifecycle artifacts. The framework overview explicitly separates mutable `issues/open` data from framework verification sources, and the real website blueprints themselves declare `url-indexing`, `dev-index-urls`, and `phases/index-from-sitemap` (`.claude/docs/framework-overview.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`).

The second refinement is procedural, not substantive. Claude's manual element-wise pass is valid because `validateBlueprintContinuity` matches the blueprint phase by name/scope and compares phase `subroutines` to carried handoff subroutines by length and index (`.claude/hooks/validation/validate-handoff-schema.ts`). Synthesis should not make "manual" the only acceptable mechanism, though: a runtime handoff exercise or an explicit live-file continuity pass is fine as long as it records, for each blueprint, the phase subroutine list, the handoff subroutine list, and the match result. That preserves the planning decision without adding new verifier behavior.

So the merged implementation plan should keep Claude's concrete execution sequence, with two small guardrails: precondition as evidence, and continuity proof sourced from the real blueprint/handoff surfaces. Everything else aligns with the Codex position: refresh the stale implementation brief first, run the umbrella first, record the two separate evidence items, fix only URL-indexing-owned integration defects, keep credentials env-name-only, and rerun the full umbrella after any in-scope fix (`.claude/docs/secret-env-operator-setup.md`; `.claude/skills/dev-index-urls/SKILL.md`; `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`).

## Addendum Log

- 2026-06-25: Placeholder scaffold created during series materialization. Awaiting planning approval.
- 2026-06-26: Codex independent implementation position added. Recommends refreshing the stale implementation brief, then executing the synthesized verification contract with `framework:verify` as the umbrella acceptance gate and owner-routed fixes only.
- 2026-06-26: Codex rebuttal addendum added. Agrees with Claude's execution sequencing while narrowing the precondition to evidence and grounding real-blueprint continuity proof in live blueprint/handoff surfaces.
