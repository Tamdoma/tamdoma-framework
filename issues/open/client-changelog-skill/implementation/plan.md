# Implementation Brief — client-changelog-skill

## Inherited Intent Snapshot

- **Requested change:** Build the `cast-draft-changelog` skill through `meta-create-skill`, per the approved planning decision.
- **Execution outcome sought:** A registered, user-invocable `cast` skill that authors a self-verified, honest, conditionally link-proofed client changelog from the session narrative plus the workspace's real modified files, and refuses to write the deliverable on any hard-fail.
- **Why this implementation matters now:** Closes the `cast`-domain gap so client-changelog authoring stops being ad-hoc inline work.
- **Constraints and exclusions:** No `change_surface` field, no central type registry, no live link fetch, no publishing/deploy, client-facing only, in-skill verification only.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse `humanizer-validator` strictly via its CLI (never fork or edit it), reuse the `cast` deliverables home and the `cast-pbn-status-report` self-verification pattern, author pattern helpers skill-local (no cross-skill imports), reuse existing third-party deps (`js-yaml` is already in `package.json`), and add a JSON Schema only where an object is persisted or accepted as external input — internal render→validate handoff runs on TypeScript types plus fixture assertions.
- **Execution trigger:** Both implementation consultants positioned and rebutted; this synthesis is the execution contract. Execution begins on operator approval (`I-synth → I-ready`), then `implement-issue`.

## Implementation Scope

- New partitioned skill `.claude/skills/cast-draft-changelog/`, generated through `meta-create-skill`, mirroring the `cast-pbn-status-report` layout: deterministic TypeScript gates under `scripts/` (plus a skill-local `scripts/lib/`), subroutines under `subroutines/{phases,prep,mapping,validation,finalize}/`, fixtures under `test/` with a `test/run-fixtures.ts` runner, `kit/quickref.md`, `scripts/.gitkeep`.
- The skill's input contract: narrative (two lanes, see Ordered Execution step 1), required `workspace_root`, required discriminated `proof_source` (`git-workspace` | `provided-file-list`), optional `canonical_domain` and per-change link map consumed only on derivation failure.
- The emitted deliverable convention: `/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md` with defined frontmatter.
- Registration: one Skills-table row in `.claude/docs/reference-index.md`; a `test:cast-draft-changelog` package script mirroring `test:cast-pbn-status-report` (`package.json:32`).

## Non-Goals

- No `change_surface` state/schema field; no central deliverable-type registry; no registered posttool `verification-gates.json` gate (verification is in-skill).
- No live HTTP resolution of cited links; liveness is carried by the deploy-gate note.
- No sending/publishing; no developer changelogs, release notes, or git-history rendering.
- No external-system / no-file change coverage; there is no asserted-proof lane.
- No `targeted/apply-change` subroutine: the `cast-` prefix is not in `meta-create-skill`'s focused-change default set (`arch-`, `design-`, `dev-`, `write-`), and this skill authors a broadcasting artifact, not mini-blueprint code edits.
- No edits to `cast-pbn-status-report`, the `humanizer-validator` library, or `batch.schema.yaml`; no imports across skill boundaries.

## Deliverables

- `.claude/skills/cast-draft-changelog/SKILL.md` with generator-authored frontmatter (`name`, `_schema_version`, `version`, `model`, `output-type: artifact`, `workspace: cast`, `context: fork`, `disable-model-invocation: true`, 40–80 word description disambiguated from `cast-pbn-status-report` and `broadcast-issue`) — frontmatter values come from the template via the generator, not hand-frozen.
- Subroutines: `phases/draft-changelog`, `phases/dry-run`, `prep/gather-change-proof`, `mapping/render-changelog`, `validation/preflight`, `validation/post-render` (proof + link + humanizer enforcement), `finalize/atomic-write`.
- Scripts: `preflight.ts`, `reconcile.ts` (proof gate), `render-*.ts`, `derive-canonical.ts`, `link-check.ts`, humanizer wrapper, `run-dry-run.ts`, `atomic-write.ts`, plus skill-local `scripts/lib/` types and helpers (typed claim→source-file object lives here).
- Tests: `test/run-fixtures.ts` + asserters + the seven-case fixture corpus (Regression Checklist).
- Registration row in `.claude/docs/reference-index.md`; `test:cast-draft-changelog` script in `package.json`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: clone the `cast-pbn-status-report` posture instead of inventing a new verification shape; drive the humanizer through its existing CLI; keep the claim→file object as internal TS types unless it is persisted; let `meta-create-skill` author the scaffold and frontmatter.

## Risks

1. **Narrative source vs generated posture (highest).** Generated skills inherit `context: fork` + `disable-model-invocation: true` + handoff-driven posture (`.claude/skills/_template/SKILL.md:33-36`), so live-session reading is not guaranteed on every path. Mitigation: the two-lane narrative contract (step 1) with a specific missing-narrative halt; confirm the CC2.x runtime transcript behavior for a user-invoked forked skill before locking wording. Proof is orthogonal and always enforced against real files, so honesty holds on every lane.
2. **Humanizer envelope/rule fit.** The validator parses website-copy markdown between YAML frontmatter and `<!-- METADATA -->`, exits `0`/`1`/`2`, takes `--rules`, and `paragraph-structure` is a hard-fail rule tuned for website paragraphs (confirmed in `INDEX.md` severity table). Naive whole-document validation of a bullet-list changelog can misfire. Mitigation: envelope only the client-prose body, select the applicable `--rules` subset, settle `paragraph-structure` applicability against the `list-paragraphs` edge fixture, and encode the result in a terse-honest-bullet pass fixture. Treat exit `2` as a halt, never a pass.
3. **Un-mechanized reconciliation.** Without a typed claim→source-file binding emitted at render time and re-checked by validation, the honesty gate degrades to model judgment and the acceptance criterion is unfixturable. Mitigation: the typed object is the render output contract (precedent: `scripts/lib/state-types.ts` in `cast-pbn-status-report`).
4. **`provided-file-list` self-certification (security).** A list accepted as proof lets a wrong or dishonest file set produce a "verified" changelog. Mitigation: the list is a locator — every path must exist on disk and, where the root is under git, appear in the observed changed set; reject claimed-but-unchanged paths; never fall back from observed to asserted proof.
5. **Canonical-derivation depth.** Keep to the surfaces the repo actually has: `worker.canonical_host` in `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` (required by `project-deploy.schema.json:21,33`), then the public `SITE` production-URL strategy, then operator `canonical_domain` only on explicit derivation failure. Halt only when links are required and nothing derives; non-site work simply carries no links.
6. **Cross-skill import temptation.** `cast-pbn-status-report`'s `scripts/lib/{hash,paths,escape}.ts` are skill-local. Reuse the pattern; author skill-local equivalents; import nothing across the skill boundary.

## Ordered Execution Structure

1. **Lock the narrative contract (blocking design decision).** Confirm the CC2.x runtime behavior for a user-invoked `context: fork` skill regarding transcript access. Regardless of the answer, the contract is two lanes plus a floor: (a) direct/operator invocation captures the live-session narrative by default at the invocation boundary (the approved planning Fork-1 decision, unchanged); (b) `change_narrative` is the explicit resolved input for spawned, headless, orchestrated, deterministic, or re-run paths and is always supported; (c) when neither a live-session narrative nor `change_narrative` is available, the skill halts with a specific missing-narrative error — it never proceeds narrative-less and never invents.
2. **Author the scaffold via `meta-create-skill`.** Handoff JSON (`$schema: handoff-v1`) with `name: cast-draft-changelog`, `output-type: artifact`, the 40–80 word disambiguated description, 5–10 process steps and 3+ validation checks that make the partitioned shape the generator's own "partition only when needed" outcome (repeated units + multi-gate validation); omit the handoff `subroutines` dispatch field so `phases/whole-skill-default` local-plans the full creation; hand-extend only where the generated shape falls short. Omit `targeted/apply-change`. Run the placeholder scan.
3. **Preflight / input contract** (`subroutines/validation/preflight` + `scripts/preflight.ts`): validate `workspace_root`, the discriminated `proof_source`, the narrative rule from step 1, and optional `canonical_domain` / per-change link map. Parse once at the boundary; halt on malformed input.
4. **Proof gate** (`scripts/reconcile.ts`): `git-workspace` mode observes the real changed set via `git -C <workspace_root> status --porcelain` + `git diff --name-only`; `provided-file-list` mode re-verifies each path (exists on disk; where the root is under git, appears in the changed set) and rejects any claimed-but-unchanged path. Reconcile each rendered claim's bound source file(s) against the observed set; hard-fail on any unsourced claim; no asserted-proof fallback.
5. **Render** (`subroutines/mapping/render-changelog` + `scripts/render-*.ts`): group by user-visible area when the work maps to pages/areas, else by logical work area (never a flat list); rewrite each change into plain client language; emit the typed claim→source-file(+optional URL) object (TS types in `scripts/lib/`; JSON Schema only if the object is persisted, e.g. for dry-run inspection).
6. **Canonical-domain derivation** (`scripts/derive-canonical.ts`): ordered — deploy config `worker.canonical_host` first, then the public `SITE` production-URL strategy, then operator `canonical_domain` only on explicit derivation failure; halt when links are required and none is derivable.
7. **Link structural check** (`scripts/link-check.ts`): each cited link well-formed + host equals the canonical domain + path maps to an actually-changed page; no live HTTP; hard-fail otherwise; render the deploy-gate operator note when the target site is unpublished; non-site work carries no links.
8. **Humanizer gate** (`subroutines/validation` wrapper): materialize the client-prose body in the frontmatter…`<!-- METADATA -->` envelope, invoke `bun .claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts <tmp> --format json` with the settled `--rules` subset, refuse on exit `1`, halt on exit `2`.
9. **Dry-run path** (`subroutines/phases/dry-run` + `scripts/run-dry-run.ts`): the full pipeline without writing, mirroring the precedent (`cast-pbn-status-report` ships both `run-dry-run.ts` and `run-fixtures.ts`). The finalize/atomic-write step remains the sole writer so dry-run and real paths cannot diverge.
10. **Finalize** (`subroutines/finalize/atomic-write` + `scripts/atomic-write.ts`): assemble frontmatter (`deliverable_type: client-changelog`, `created`, `canonical_domain` when known, deploy-gated `status`), validate-before-write, atomic write with content-hash no-op; refuse to write on any prior hard-fail; emit to `/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md`.
11. **Fixtures & test wiring** (`test/run-fixtures.ts` + asserters): the seven-case corpus (Regression Checklist item 2); add the `test:cast-draft-changelog` package script.
12. **Register & verify**: add the Skills-table row to `.claude/docs/reference-index.md` (Purpose + Related Docs); confirm catalog/roster discovery; run the `meta-create-skill` two-trial self-test, `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`, and the new fixtures.

## Review Addendum

### QA Pass - 2026-07-01

- [x] Contract compliance reviewed against the active worktree state.
- [x] Fixed critical proof-observer defect: `git-workspace` mode now asks Git for `--untracked-files=all`, so untracked new files are observed individually instead of as one directory entry.
- [x] Re-ran focused changelog fixtures after the proof fix; all seven pass.
- [x] Re-ran strict TypeScript compile for the new changelog skill scripts after the proof fix; passed.
- [x] Re-ran `skills:scan --json`; `cast-draft-changelog` shape checks pass.
- [x] Re-ran `hooks:typecheck`; passed.
- [x] Re-ran `test:cast-pbn-status-report`; passed.
- [x] Confirmed placeholder scan over `.claude/skills/cast-draft-changelog` is clean.
- [x] Confirmed changed scope remains the new skill folder plus `.claude/docs/reference-index.md` and `package.json`; no edits to `humanizer-validator`, `batch.schema.yaml`, `cast-pbn-status-report`, or hook code.
- [ ] `framework:verify` remains blocked by the pre-existing `hooks:selftest` failure: `dev-build-astro legacy injection remains byte-equivalent`. The same baseline blocker was identified before QA and is not caused by this issue's changed files.
- [ ] `meta-create-skill` two-trial self-test was not re-run during QA; leave open unless implementer has separate evidence.

## Regression Checklist

1. [ ] Framework verification: `bun run framework:verify` passes with the new skill present. QA rerun failed in baseline `hooks:selftest` on `dev-build-astro legacy injection remains byte-equivalent`; `bun run skills:scan --json` and `bun run hooks:typecheck` both pass.
2. [x] New fixture corpus (all seven): pass case with terse honest bullets clearing the settled humanizer subset; unsourced-claim fail; malformed/non-canonical-link fail; no-link non-site work pass; unpublished-site deploy-gate output; humanizer fail; `provided-file-list`-claims-unchanged-file fail.
3. [x] `bun run test:cast-pbn-status-report` still passes - the precedent skill is untouched.
4. [x] `humanizer-validator` library untouched (reused via CLI only); `batch.schema.yaml` untouched.
5. [ ] `meta-create-skill` two-trial self-test passes. Placeholder scan clean.
6. [x] Preservation: no cross-skill imports from `cast-pbn-status-report/scripts/lib/`; no new registry surface; no posttool gate registration.

## Rollout Notes

- The skill lands inert: no hooks, no runtime wiring, no state-machine changes — risk is confined to the new folder plus one index row and one package-script line.
- First real use should run the dry-run phase against a genuine change round before the first written deliverable.
- If the CC2.x transcript-access confirmation (step 1) shows live-session reading is unavailable to the forked skill, the direct-invocation lane is satisfied by the invoking agent converting the working chat into `change_narrative` at the boundary; the contract wording already covers this, so no re-plan is needed — record the observed behavior in the skill's quickref.

## Done Means

`cast-draft-changelog` exists as a generated, registered, partitioned `cast` skill; one invocation after a change round yields an honest, humanizer-clean, conditionally link-proofed client changelog at the deliverables home, or a specific refusal naming the failed gate; all fixtures and framework verification pass with every precedent surface untouched.

## Grounding Anchors

- `.claude/docs/reference-index.md` (partial read: Skills-table span covering `cast-pbn-status-report` and `dev-cf-workers-deploy` rows)
- `.claude/skills/_template/SKILL.md`
- `.claude/skills/meta-create-skill/SKILL.md`
- `.claude/skills/cast-pbn-status-report/` (layout: `scripts/`, `scripts/lib/`, `subroutines/{phases,prep,mapping,validation,finalize}/`, `test/`, `data/network-state.schema.json`)
- `.claude/skills/_shared/libraries/humanizer-validator/SKILL.md`
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts`
- `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md`
- `.claude/skills/_shared/libraries/humanizer-validator/kit/fixtures/edge/list-paragraphs/`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/workflow/skill-shape-contract.md`
- `package.json`
- `issues/config.yaml`

## Doc/Code Tensions

- **Codex asserted generated artifact-producing skills "may include `targeted/apply-change` by default."** Diverged: `meta-create-skill`'s focused-change default set is `arch-`, `design-`, `dev-`, `write-` only; other prefixes are opt-in. A generated `cast` skill would not include it by default. Resolved: omit it, as both consultants concluded.
- **Claude asserted `change_narrative` is "the primary resolved input on every path."** Diverged from the operator-locked planning Fork-1 decision (live-session default for direct invocation, re-decided by the operator after an earlier over-claim in the same direction). Resolved: the two-lane contract in step 1 — live-session default for direct invocation preserved; `change_narrative` always supported and required for spawned/deterministic paths; halt when neither is present (Claude's floor, adopted).
- **Claude's "generate whole-skill, then extend to the partitioned shape."** Slightly diverged from the generator contract: `phases/whole-skill-default` is the full creation pipeline and itself selects the partitioned template when the shape warrants it ("Partition only when needed"). Resolved: feed creation inputs that justify partitioning and let the generator emit the partitioned shape; hand-extend only on generator shortfall.
- **`meta-create-skill`'s two-trial self-test sentence is migration-scoped in the generator doc.** The approved planning Workstream G carries it as an acceptance step for this build regardless; kept.
- Confirmed with no tension: template posture keys and line numbers (`_template/SKILL.md:9,29,33,35`); humanizer envelope, exit codes `0/1/2`, `--rules`, `paragraph-structure` hard-fail severity, `list-paragraphs` fixture; `canonical_host` required (`project-deploy.schema.json:21,33`) and the `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` path; `js-yaml` and `test:cast-pbn-status-report` in `package.json`; `run-dry-run.ts` precedent; skill-shape contract's partitioned catalog and `<partition>/<name>` ID rules.

## Addendum Log

- 2026-07-01 — Implementation scaffold seeded during issue import. Inert until planning is approved.
- 2026-07-01 — Implementation synthesis: both consultant positions plus both rebuttal addendums judged and merged into this execution brief. Grounding re-verified every load-bearing citation; two consultant divergences corrected (Codex's `targeted/apply-change` default claim; Claude's `change_narrative`-primacy wording vs the settled Fork-1 decision) and one procedural nuance adjusted (generator emits the partitioned shape; no hand-extension by default). Narrative contract locked to two lanes + missing-narrative halt; typed claim→file object kept as TS types with schema-only-if-persisted. State `I-synth`, awaiting operator approval to advance to `I-ready`.
