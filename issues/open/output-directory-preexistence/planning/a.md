# Position

Interview scan:

- Scope — `asked` (batch 1, question 1: which layer may own directory establishment). Answered `1-A`: SEO workspace, skill, or integration surfaces only; framework hook infrastructure is out of scope.
- Decision triggers — `no material fuzz`. The seed names the three candidate owners and explicitly assigns owner selection to planning ("Choose one owner, record why"), so this is a consult decision, not an operator question.
- Acceptance criteria — `asked` (batch 1, questions 2 and 3: what proves at-dispatch existence, and what "real prior-phase crawl artifacts" means). Answered `2-A` and `3-A`.
- Non-goals — `no material fuzz`. The seed's four exclusions are explicit and disjoint, and question 1's answer closed the one boundary they left open (whether hook infrastructure was reachable).
- Risk/rollout posture — `no material fuzz`. The change establishes an empty directory under `.spec/`, which `.gitignore` already declares consumer-owned runtime state the framework repo never tracks; there is no migration, no data movement, and nothing to roll back beyond reverting the owning surface.

## The gap is an ownership inversion, not a missing `mkdir`

The `seo-analysis` phase's first subroutine requires `deliverable_dir` to already exist (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`, `inputs.required`), while the phase's second subroutine declares that same directory as its own shared-ownership output (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`, `outputs_written`). The directory is modelled as both a precondition and a product of one phase. Nothing upstream closes the loop: the crawl phase verifies only `latest.json`, `manifest.json`, and `raw/` under the artifact root (`.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`, `### C2. Verify Crawl Outputs`), and the bootstrap hook creates only the workspace `deliverables` root plus the manifest-declared artifact root (`.claude/hooks/infrastructure/ensure-spec-exists.ts`, `ensureSpecExists` and `ensureActiveWorkspaceArtifactRoot`).

Because unclassed `type: path` inputs take a plain `fs.existsSync` (`.claude/hooks/validation/validate-handoff-schema.ts`, `validatePathInput`), the phase is undispatchable. The fix is to give the *upstream* phase the duty the downstream phase currently pretends is already discharged.

## The bootstrap hook cannot be the owner, on evidence

`ensure-spec-exists.ts` runs from workspace context only: `activeWorkspace()` plus the workspace manifest (`.claude/hooks/infrastructure/ensure-spec-exists.ts`, `ensureActiveWorkspaceArtifactRoot`). It has no handoff, no blueprint phase, and no target URL, so it cannot construct the `<site-slug>` path segment that the concrete directory requires (`.claude/workspaces/seo/blueprints/technical-seo-audit.md`, `### seo-analysis`). This is a capability argument, not a taste argument, and it holds independently of the operator's scope lock.

# Recommended Direction

**The crawl phase owns directory establishment as its closeout step, implemented as one deterministic script in the SEO skill's existing `scripts/` directory and invoked as a new numbered step in the crawl procedure.**

Concretely:

1. **Script** — `.claude/skills/test-audit-technical-seo/scripts/prepare-audit-deliverable.ts`, taking `--target-url`. It derives the slug through the integration's existing `siteSlugFromUrl` (`integrations/seo-spider/shared.ts`) so the deliverable slug and the crawl-tree slug come from one derivation and cannot diverge. It resolves the target with the existing workspace-scoped path primitive `specPath('deliverables', 'seo', 'technical-seo-audit', siteSlug)` and creates it with the existing `ensureDirExists` (`.claude/hooks/infrastructure/paths.ts`). It prints the resolved repo-relative path so the phase can carry it into the analysis handoff.
2. **Guard** — the script fails loudly when `activeWorkspace()` is not `seo`. `specPath` documents an explicit fallback to the root `.spec` directory when no workspace is active (`.claude/hooks/infrastructure/paths.ts`, `specPath`), so an unguarded call silently creates `.spec/deliverables/...` instead. A silent wrong-tree write would satisfy nothing and hide the defect.
3. **Procedure** — `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` gains step `### C3. Establish the Audit Deliverable Directory`, running that one command after C2's artifact verification. This matches the existing numbered `## Crawl Process` convention in that same file and the established "leaf procedure runs one skill script" idiom already used by `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md`, which invokes `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts`.
4. **Contract prose** — `.claude/workspaces/seo/blueprints/technical-seo-audit.md` records the owner and its timing in `### seo-spider-crawl` (phase intent) and `### Crawl -> Analysis` (handoff condition). The existing blocking row `technical-seo-audit-crawl-analysis-handoff` already covers this boundary; extend its meaning rather than adding a row.
5. **Index** — add the new script's row to `.claude/docs/reference-index.md`, which carries per-file rows for the SEO skill's existing script surfaces.

### Why the crawl phase and not a separate preparation phase

The blueprint's `phases:` block is a four-phase contract with a checkpoint cadence and three blocking handoff rows (`.claude/workspaces/seo/blueprints/technical-seo-audit.md`). Inserting a fifth phase would change phase ordering, checkpoint cadence, and the handoff row set, and would require every phase-sequence and cadence validator to be re-satisfied for a `mkdir`. The crawl phase already knows the target URL, already derives the site slug, and already runs immediately before the consumer. It is the smallest surface that can discharge the duty.

### Why a script rather than prose alone

The operator's `2-A` lock requires an automated test that invokes the *production* surface and fails when that surface is reverted. A markdown-only instruction has no callable seam, so prose alone cannot satisfy acceptance. One exported function plus a thin CLI wrapper is the minimum shape that satisfies it, and it is the shape the skill already uses.

### No new abstraction

Every primitive needed already exists: `siteSlugFromUrl` (`integrations/seo-spider/shared.ts`), `specPath` and `ensureDirExists` (`.claude/hooks/infrastructure/paths.ts`), the skill's `scripts/` placement convention, and the `## Crawl Process` numbered-step convention. I searched the configured index rows for the SEO skill, hooks infrastructure, and workspace packages, plus the live `paths.ts` export list, the seo-spider `shared.ts` export list, and `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` as the nearest two-root path-resolver precedent; no existing primitive already establishes a blueprint phase's deliverable directory, so the script is new but every part it composes is not.

## Proof shape

One new registered suite, `.claude/hooks/tests/test-seo-audit-deliverable-preexistence.ts`, added to `package.json` alongside the existing hook suites:

1. **Arrange a real crawl tree** — drive the integration's actual crawl-writing seams `collectManifestFiles`, `writeManifest`, and `writeLatestPointer` (`integrations/seo-spider/shared.ts`) over recorded export data, with `setSeoSpiderRuntimeForTests` for the runtime boundary. The layout is emitted by production code, so it cannot drift from the real writer. This is exactly the operator's `3-A` lock.
2. **Negative first** — before invoking the owning surface, run `validateHandoffSchema` on the canonical `seo-analysis` handoff and assert the literal `Input path "deliverable_dir" references non-existent file:` error is present.
3. **Invoke the owner** — call the script's exported entry function with the same target URL.
4. **Positive** — re-run validation and assert that error is gone, the directory exists, and it is empty (no `findings.json`, no placeholder).
5. **Revert guard** — steps 2 and 4 together mean deleting the owning surface turns the positive assertion red.

### One scoping decision inside the proof

Acceptance criterion 2 asks for full admission of the phase with *both* subroutines. That cannot be asserted by this issue alone: `spider-findings-triage` also requires `findings_path`, which is `spider-findings-ingest`'s output and is legitimately absent at dispatch. Admitting it depends on the strictly-earlier-producer provenance predicate that `intra-phase-dependency-undispatchable` is staged to build (`issues/open/intra-phase-dependency-undispatchable/implementation/plan.md`, `### W2 — Validator integration`). If this issue asserted full admission, the two issues would block each other.

My recommendation is that this issue proves exactly its own contract — the `deliverable_dir` error disappears because a named owner created the directory — and leaves the both-subroutines admission assertion where the sibling's plan already puts it (its W4 after-companion case). That keeps both plans unmodified, which is acceptance criterion 3, and it makes the landing order one-way: this issue first, sibling second.

# Risks

Severity-ordered.

1. **Circular blocking if acceptance criterion 2 is read literally.** Asserting both-subroutine admission here requires the sibling's provenance work; the sibling's plan requires this directory. Mitigation: the scoping decision above. Verification: this issue's suite asserts only the `deliverable_dir` error's disappearance; the sibling's W4 after-companion case, unchanged, asserts the rest.
2. **Silent wrong-tree creation when the workspace sentinel is unset.** `specPath` falls back to root `.spec` with no active workspace (`.claude/hooks/infrastructure/paths.ts`, `specPath`), so the script could create `.spec/deliverables/seo/technical-seo-audit/<slug>/` and report success while the analysis phase still fails. Mitigation: the explicit `activeWorkspace() === 'seo'` guard with a specific error naming the observed value. Verification: a negative test case with the sentinel unset asserts the thrown error and asserts no directory was created anywhere.
3. **Slug divergence between the crawl tree and the deliverable tree.** Two independent slug normalizers would produce a directory the analysis phase never looks in. Mitigation: derive only through `siteSlugFromUrl` (`integrations/seo-spider/shared.ts`); never re-implement normalization. Verification: a test asserts the deliverable path's final segment equals the final segment of `getSeoSiteArtifactRoot` for the same URL.
4. **Post-run deliverable verification rejecting an empty directory.** `.claude/hooks/infrastructure/deliverable-verification.ts` fails a `deliverable_dir` check when the directory exists but is empty. The crawl phase must therefore *not* declare the new directory in its handoff outputs; its declared outputs stay `crawl_dir` and `log_path` (`.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`, frontmatter `outputs`). Mitigation: leave that frontmatter unchanged and say so in the plan. Verification: assert the crawl subroutine's `outputs` keys are exactly `crawl_dir` and `log_path` after the change.
5. **Index and checksum residue.** New hook-test and skill-script files require a `.claude/docs/reference-index.md` row and a `.claude/hooks/checksums.json` regeneration, both of which the sibling issue also touches. Mitigation: keep the edits additive and land this issue first. Verification: `bun run hooks:verify`.
6. **Repeat runs.** A second crawl for the same site must not fail or wipe an existing pack. Mitigation: `ensureDirExists` is create-if-absent and never removes. Verification: a test calls the entry function twice and asserts success plus preserved contents.

# Simpler Alternative

Put the four lines of directory creation directly into the crawl command at `integrations/seo-spider/commands/pull.ts` and skip the separate skill script entirely.

I reject it. The `seo-spider` integration is blueprint-agnostic — `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` drives the same crawl for redirect-continuity work that has nothing to do with the audit pack (`.claude/docs/reference-index.md`, the `build-redirect-inventory.ts` row). Teaching a generic crawler about one blueprint's deliverable layout inverts the dependency and would create that directory for every unrelated crawl. The skill script keeps blueprint knowledge in the blueprint's skill.

A genuinely smaller variant that I do accept if slot B prefers it: skip the CLI wrapper and have step C3 call the exported function through `bun -e`. I recommend against it only because every other skill script in this tree ships a `--flag` CLI, and matching that convention costs about eight lines.

# Checklist

Proposed for planning synthesis; execution detail belongs to the implementation phase.

- [ ] Decide the owning surface: crawl-phase closeout, backed by a skill script.
- [ ] Add `.claude/skills/test-audit-technical-seo/scripts/prepare-audit-deliverable.ts` exporting a pure path resolver and an entry function, with a `--target-url` CLI.
- [ ] Guard on `activeWorkspace() === 'seo'` with a specific error; no fallback.
- [ ] Derive the slug only through `siteSlugFromUrl`.
- [ ] Add step `### C3` to `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`; leave its frontmatter `outputs` unchanged.
- [ ] Record owner and timing in `.claude/workspaces/seo/blueprints/technical-seo-audit.md` under `### seo-spider-crawl` and `### Crawl -> Analysis`; do not add a blocking row.
- [ ] Add the script's row to `.claude/docs/reference-index.md`.
- [ ] Add `.claude/hooks/tests/test-seo-audit-deliverable-preexistence.ts` and register it in `package.json`.
- [ ] Cover: negative-before, positive-after, unset-workspace guard, slug parity, idempotent repeat, crawl-outputs-unchanged.
- [ ] Regenerate `.claude/hooks/checksums.json`; run `bun run hooks:verify`.
- [ ] Confirm the sibling's plan needs no edit and record the one-way landing order.

## Rebuttal Addendum

Pending rebuttal round 1.

## Fidelity Audit

Not applicable in the planning phase.

## Addendum Log

- 2026-08-07 — Initial independent planning position for slot A, written after the position interview closed with operator answers `1-A`, `2-A`, `3-A`.
