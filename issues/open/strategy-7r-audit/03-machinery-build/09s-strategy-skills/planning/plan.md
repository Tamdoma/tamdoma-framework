# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `03-machinery-build`
Issue root: `issues/open/strategy-7r-audit/03-machinery-build/09s-strategy-skills/`

## User Intent Snapshot

Build the skill the `seven-r-audit` blueprint's phases run, reading the extracted `_shared/libraries` method.

- **Requested change:** Implement the skill the merged 08s blueprint binds for every producer phase — `test-audit-7r` — as one scope-keyed dispatcher over rich leaf subroutines, each reading the 7R methodology libraries as its method and producing an audit part.
- **Outcome sought:** Every blueprint phase resolves to a real, `framework:verify`-valid actor; the subroutine catalog is a bijection with on-disk files; `SKILL.md` stays under the 500-line cap; the skill reads the libraries to emit the R0–R7 audit parts and the report.
- **Why this matters now:** The blueprint (08s) references `test-audit-7r` by name for every producing phase; without it the blueprint cannot run and the reference audit (10s) cannot be produced.
- **Constraints and exclusions:** Build only what the blueprint binds; reuse the existing `test-verify` (do not rebuild it); obey the skill-shape contract and naming convention; no methodology re-extraction (read the libraries).
- **Decision trigger:** Complete when `test-audit-7r` exists, passes `framework:verify` (skill-shape scan), every blueprint `scope:` resolves to exactly one advertised subroutine, and the skill reads the libraries to emit the audit parts.

## Observed Symptom

The repo has no `test-audit-7r` skill. The merged blueprint `.claude/workspaces/strategy/blueprints/seven-r-audit.md` binds `test-audit-7r` for all 18 producer phases (R0 intake through R7 reality-audit, plus `report` and `promote`), the already-existing `test-verify` for the two `*-coverage` verify phases, and `skill: manual` (`actor: user`) for `report-review`. Until `test-audit-7r` is built, those producer phases have no executor. The blueprint frontmatter confirms this binding map: phases at `scope: intake … scope: promote` all carry `skill: test-audit-7r`; the verify phases carry `skill: test-verify`; the review phase carries `skill: manual` (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).

## Expected Behavior

One new skill, `.claude/skills/test-audit-7r/`, that:
- carries a valid `SKILL.md` (frontmatter with `workspace: test`, the CC2.x `context: fork` block, a required `scope` enum matching the 18 blueprint tokens verbatim, `## Subroutines` catalog, and mode-independent dispatch boilerplate), `kit/quickref.md`, `scripts/.gitkeep`, and rich `subroutines/<partition>/<name>.md` files;
- dispatches each blueprint `scope:` to exactly one advertised leaf subroutine;
- reads the relevant `_shared/libraries` 7R doc as its method (no re-extraction);
- emits the R0–R7 audit parts and the report;
- declares `outputs_written[].ownership: shared` on its promote subroutine so the existing infrastructure promotion hook fires.

## Scope Of The Leaf

Build exactly one new skill, `test-audit-7r`, plus its subroutines (sequential; runs after 08s). No other skill is created and no external producer skill is reused — the blueprint binds none.

Named-surface inventory:
- **`.claude/skills/test-audit-7r/`** — the only new skill. `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, `subroutines/<partition>/*.md`, and a skill-local `libraries/` read-doc for the shared producer spine.
- **18 producer subroutines**, one per blueprint `scope:` token: `intake, harvest, recon, sweep, keywords, substrate` (R0); `reach, relevance, relatability, manifesto, identity, nurture, crm, reliance, reality-pr, reality-audit` (R1–R7); `report` (fan-in synthesis); `promote` (finalize).
- **Reused, not built:** `test-verify` resolves the two `*-coverage` verify phases at execution time; `report-review` is `manual`/user.
- **Optional repair surface:** a thin `targeted/apply-change` wrapper, reachable only via explicit `handoff.subroutines`, never a blueprint scope.

## Non-Goals

- Building any `arch-*`, `write-*`, `dev-*`, `intel-*`, or `strategy-*` skill — the blueprint binds none of them for the 7R producers. The earlier "reuse `arch-create-ia`/`write-content`/`test-audit-technical-seo`/`test-audit-backlink-portfolio`" framing was written against the pre-08s expectation and is stale; the merged blueprint overrode it.
- Re-extracting methodology (read the `_shared/libraries` docs as the method).
- Authoring the blueprint (08s) or the reference audit deliverable (10s).
- Building or modifying `test-verify`; declaring fabricated `substrate-coverage`/`report-coverage` verifier subroutines.
- Building hooks; reuse the framework's existing enforcement and the existing `shared-promotion.ts` infrastructure path.
- A bespoke transactional curated-pack promotion pipeline (the blueprint defers per-client curation to a later issue).

## Deliverables

- `.claude/skills/test-audit-7r/` — `framework:verify`-valid (skill-shape scan clean).
- 18 producer subroutines (one per blueprint scope), each a leaf executor obeying the subroutine contract (no `Task(`/`Agent(`, no own `subroutines:` array, Step-1 input validation), each reading its mapped `_shared/libraries` 7R doc.
- A skill-local `libraries/` read-doc carrying the shared "read brief → load method lib → produce deliverable → write handoff" spine that every producer reads.
- `finalize/promote-deliverable` declaring `outputs_written[].ownership: shared` and asserting the deliverable path, riding the existing `shared-promotion.ts` infrastructure hook.
- Optional thin `targeted/apply-change` wrapper over `_shared/subroutines/targeted/apply-change.md`, repair-only.

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md`.
- The merged 08s blueprint `.claude/workspaces/strategy/blueprints/seven-r-audit.md` — the authoritative skill/scope binding map this leaf fulfils (inherited decision context).
- The 07s-cohered `_shared/libraries` methodology pack (the method the skill reads).
- Skill grounding: `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/phase-decomposition-rules.md`, `.claude/skills/meta-create-skill/`, `.claude/skills/_principles/principles-meta.md` (scope-fit gates), `.claude/docs/naming-convention.md`, the scope-dispatch references `.claude/skills/test-audit-backlink-portfolio/` and `.claude/skills/test-audit-technical-seo/`, and the enforcement scanner `.claude/hooks/scripts/scan-skill-shape.ts`.
- Both planning consultant positions and both rebuttal rounds (`claude.md`, `codex.md`).

## Findings

- **The blueprint binds one producer skill.** Every producer phase from `scope: intake` through `scope: promote` carries `skill: test-audit-7r`; the two verify phases carry `skill: test-verify`; `report-review` carries `skill: manual` (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`). The skill is disambiguated only by `scope:`. So 09s builds exactly one new skill.
- **The scope-fit gate agrees with one skill.** The 7R audit has one outcome (the R0–R7 audit pack) and one reason to change (the 7R methodology); each `scope` fails the "direct ask" skill gate and passes the subroutine gate (`.claude/skills/_principles/principles-meta.md`). This is the strongest expression of the operator's "fewer skills + richer subroutines" preference, not a departure from it.
- **Mode-independent dispatch fits.** The blueprint phases carry `scope:` but declare no `subroutines:` arrays, so each handoff arrives with `subroutines` omitted. Per the dispatch contract, `SKILL.md` local-plans the target from `handoff.objective` + `handoff.inputs.scope`; a non-empty `handoff.subroutines` still executes verbatim (`.claude/workflow/skill-shape-contract.md`).
- **Canonical token is `workspace: test`.** The live scope-dispatch reference declares `workspace: test` (`.claude/skills/test-audit-backlink-portfolio/SKILL.md:10`). `testing` is not the enforced vocabulary.
- **The scanner enforces:** `SKILL.md` ≤ 500 lines; partitioned skills need a `## Subroutines` catalog; subroutine ids are two-segment kebab `^[a-z0-9-]+/[a-z0-9_-]+$`; catalog↔disk bijection; plural `handoff.subroutines` (no singular residue); leaf subroutines contain no `Task(`/`Agent(`/own `subroutines:` array (`.claude/hooks/scripts/scan-skill-shape.ts`).
- **Leaf subroutines cannot call one another.** Because subroutines are leaf-static, a shared "load run context" step cannot be a callable subroutine composed by the producers, and no blueprint `scope:` maps to one — it would be undispatchable, uncomposable dead surface. The shared spine belongs in a skill-local `libraries/` read-doc.
- **Infrastructure promotion is correct for the single reference client.** The framework `shared-promotion.ts` path promotes once per deliverable name (`audit/7r-audit`), which the blueprint states is correct and safe for the 10s reference client; per-client curated promotion is explicitly deferred to a later issue (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `.claude/hooks/infrastructure/shared-promotion.ts`).
- **`targeted/apply-change` is optional for `test-` skills.** It is mandatory only for generated `arch-`/`design-`/`dev-`/`write-` skills; `test-` skills may include it for mini-blueprint repair flows (`.claude/skills/meta-create-skill/SKILL.md`).
- **Live filename is `seven-r-audit.md`.** Some briefs reference the older `7r-audit.md`; implementation targets the live `seven-r-audit.md`. This is distinct from the deliverable *name* `audit/7r-audit` in the promotion slice, which stays as-is.

## Judge Synthesis

Both consultants independently corrected the same stale framing and then converged across two rebuttal rounds. Judged on host-codebase fit (not authorship), the merged path is:

- **Single skill, settled by both sides and the live contract.** Build only `test-audit-7r` as a scope-dispatch `test-` skill. The stale multi-skill-reuse language in the old brief is a real implementation hazard — left in place it would send implementation chasing reuse bindings the blueprint does not contain — so it is removed here.
- **Scope enum, verbatim (Claude's articulation, adopted by Codex).** The 18 tokens are copied verbatim from the blueprint frontmatter, not paraphrased, because a token mismatch is a silent dispatch failure: `intake, harvest, recon, sweep, keywords, substrate, reach, relevance, relatability, manifesto, identity, nurture, crm, reliance, reality-pr, reality-audit, report, promote`.
- **Promotion fork, closed to the minimal path.** Codex's round-1 "modeled after the backlink curated-pack promote" was narrowed by Codex itself to a thin verifier/declarer around the existing `shared-promotion.ts` path. `finalize/promote-deliverable` exists because `scope=promote` needs an executor, but its job is thin: assert/write the approved deliverable path, declare `outputs_written[].ownership: shared`, and let the infrastructure hook promote. No bespoke transactional copier.
- **`workspace: test`, not `testing`** — Codex's independent-position token was a bug; corrected.
- **Shared spine is a read-doc, not a subroutine.** Codex's `prep/load-run-context` subroutine is dropped; the spine lives in a skill-local `libraries/` read-doc every producer reads (leaf-static-legal).
- **One advertised subroutine per scope.** The "advertised route **or** local-planning branch" wording is dropped: each of the 18 scopes resolves to exactly one advertised subroutine for a clean catalog↔disk bijection and a trivial "every scope resolves" verify step. Local planning selects an advertised subroutine; it never hides a scope switch inside one entrypoint.
- **Partition naming is cosmetic.** Claude withdrew its insistence that all producers live under `phases/`; semantic partitions (`analysis/…`, `phases/…`, `finalize/…`) are the more idiomatic layout and are accepted, provided two-segment ids and the per-scope bijection hold.
- **`targeted/apply-change` — optional, repair-only.** Include a thin shared wrapper over `_shared/subroutines/targeted/apply-change.md`, reachable only via explicit `handoff.subroutines`, never a blueprint scope, never bespoke.
- **`test-verify` untouched; no fabricated verifier subroutines.**

No residual decision fork requires the operator's call.

## Decision

Build one new skill, `.claude/skills/test-audit-7r/`, as a scope-keyed dispatch `test-` skill modeled structurally on `test-audit-backlink-portfolio`. It carries `workspace: test`, the CC2.x `context: fork` block, and a required `scope` enum with the 18 verbatim blueprint tokens. Each scope resolves to exactly one advertised leaf subroutine; the shared producer spine lives in a skill-local `libraries/` read-doc; `finalize/promote-deliverable` is a thin shared-ownership declarer over the existing `shared-promotion.ts` path; `targeted/apply-change` is an optional repair-only wrapper. The skill reads the `_shared/libraries` 7R method without re-extraction. `test-verify` is reused untouched. Verify with `framework:verify`. This decision is ready for implementation planning approval.

## Dependencies

- Runs after 08s (the merged blueprint is the input contract).
- Depends on the 07s-cohered `_shared/libraries` methodology pack being landed (the method the producers read).
- Feeds 10s (the reference audit deliverable), which runs `test-audit-7r` end to end.

## Detailed Checklist

### Workstream A — Skill scaffold
- [ ] Create `.claude/skills/test-audit-7r/` with `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, `subroutines/`, and `libraries/`.
- [ ] Frontmatter modeled on `test-audit-backlink-portfolio/SKILL.md`: `workspace: test`, CC2.x block (`context: fork`, `allowed-tools` excluding `Agent`/`Task`, `disable-model-invocation: true`, `argument-hint: "[handoff-json-path]"`), `kit.quickref`, `libraries.required` binding the 7R libs with minimal `default_load` (canon + methodology) plus per-scope loads.
- [ ] Required `scope` enum with the 18 verbatim blueprint tokens; client-slug/run-path inputs keyed to the deliverable root `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/`.

### Workstream B — Dispatch + catalog
- [ ] `## Subroutines` catalog (id, purpose, use-when, key inputs/outputs, multi-subroutine-fit) with one row per producer subroutine + `report` + `finalize/promote-deliverable` (+ optional `targeted/apply-change`).
- [ ] SKILL.md local-planning block: map each `scope` → its one advertised subroutine; execute explicit `handoff.subroutines` verbatim; HALT `NEEDS_CLARIFICATION` on missing objective/inputs.
- [ ] Mention plural `handoff.subroutines`; no singular `handoff.subroutine` residue.

### Workstream C — Subroutines (rich, leaf-static)
- [ ] Author one subroutine per blueprint scope (18 total). Partition by lifecycle/semantics (`analysis/…`, `phases/…`, `finalize/…`); ids two-segment kebab. Each: Step-1 input validation, reads the mapped `_shared/libraries` 7R doc, produces the scoped deliverable, writes the canon-order handoff.
  - R0 producers read `_shared/libraries/r0-intel-method/` + `7r-methodology.md` (substrate also reads `audience-concept-substrate/`).
  - R1–R7 producers read `r1-r7-execution-method.md` + `7r-journey-canon.md` plus the relevant domain lib (`persuasion-doctrine/`, `conversion-copy.md`, `digital-pr-angles/`, `seo-conversion-manual.md`, `usability-readability.md`, `copywriting/`, `ocean/`).
  - `report` reads `report-build-method.md` + `report-structure.md`.
- [ ] Put the shared "read brief → load method → produce → write handoff" spine in a skill-local `libraries/` read-doc; every producer reads it (no callable `prep/load-run-context` subroutine).
- [ ] `finalize/promote-deliverable.md`: assert the deliverable path, declare `outputs_written[]` with `ownership: shared`, ride `shared-promotion.ts`; no bespoke curated-pack pipeline.
- [ ] Optional `targeted/apply-change.md`: thin wrapper over `_shared/subroutines/targeted/apply-change.md`, repair-only, reachable solely via explicit `handoff.subroutines`.
- [ ] Confirm no subroutine contains `Task(`/`Agent(` or its own `subroutines:` array.

### Workstream D — Verification
- [ ] `bun run framework:verify` (skill-shape scan) clean: ≤500 lines, catalog↔disk bijection, two-segment ids, plural field present, no singular residue, leaf-static.
- [ ] Every blueprint `scope:` token resolves to exactly one real advertised subroutine; no dangling scope, no internal switch.
- [ ] `test-verify` untouched; confirm no 09s edits leaked into it; no fabricated `*-coverage` verifier subroutines.
- [ ] Implementation and all citations target the live `seven-r-audit.md`; deliverable name stays `audit/7r-audit`.

## Acceptance Criteria

- `.claude/skills/test-audit-7r/` exists and passes the `framework:verify` skill-shape scan (≤500 lines, catalog↔disk bijection, two-segment ids, plural-field, no singular residue, leaf-static).
- The `scope` enum is the 18 verbatim blueprint tokens; every blueprint `scope:` resolves to exactly one advertised subroutine.
- Subroutines are rich and read the `_shared/libraries` 7R method (no re-extraction); the shared spine is a read-doc, not a subroutine.
- `finalize/promote-deliverable` declares `ownership: shared` and rides the infrastructure path; no bespoke curated-pack copier.
- `test-verify` is reused unchanged; no new verifier subroutines are declared; `report-review` stays `manual`.
- `workspace: test` is set; no `arch-*`/`write-*`/`dev-*`/`intel-*`/`strategy-*` skill is created.

## Done Means

The blueprint's producer phases all resolve to one real, `framework:verify`-valid skill — `test-audit-7r` — with rich leaf subroutines that read the 7R libraries and produce the audit parts and report, shared-ownership promotion riding the infrastructure path, `test-verify` reused untouched — ready for the reference audit (10s).

## Grounding Anchors

- `.claude/workspaces/strategy/blueprints/seven-r-audit.md` (the 08s skill/scope binding contract)
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/phase-decomposition-rules.md`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/hooks/infrastructure/shared-promotion.ts`
- `.claude/skills/meta-create-skill/SKILL.md`
- `.claude/skills/_principles/principles-meta.md` (scope-fit gates)
- `.claude/docs/naming-convention.md`
- `.claude/skills/test-audit-backlink-portfolio/` and `.claude/skills/test-audit-technical-seo/` (scope-dispatch references)
- The 07s-cohered `_shared/libraries/` 7R methodology (the method the skill reads)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **Stale multi-skill reuse framing (resolved this pass):** the brief's prior `## Scope`/`## Findings` described reusing `arch-create-ia`/`write-content`/`test-audit-technical-seo`/`test-audit-backlink-portfolio` for the R-phases. The live blueprint binds none of them — it binds `test-audit-7r` for every producer phase (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`). Brief rewritten to the single-skill reality. Resolved (diverged → corrected).
- **`workspace` token:** Codex's independent position used `workspace: testing`; the live canonical scope-dispatch skill uses `workspace: test` (`.claude/skills/test-audit-backlink-portfolio/SKILL.md:10`). Locked to `test`. Resolved (diverged → corrected).
- **Blueprint filename:** briefs sometimes cite `7r-audit.md`; the live file is `seven-r-audit.md` (`.claude/docs/reference-index.md`). Implementation targets the live name; deliverable name `audit/7r-audit` is unchanged. Resolved.
- None other observed during the planning grounding pass.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill chose "fewer skills + richer subroutines" and deferred the final skill set to the 08s gap analysis, which this leaf implements.
- Planning synthesis (P-synth): merged both independent positions and both rebuttal rounds into the single-skill `test-audit-7r` decision. Rewrote stale multi-skill-reuse scope/symptom/findings to the live blueprint binding map; locked `workspace: test`, the verbatim 18-scope enum, one-advertised-subroutine-per-scope bijection, shared-spine-as-read-doc, thin infrastructure-path promotion, and optional repair-only `targeted/apply-change`. Both load-bearing contracts (blueprint binding/scope list, `workspace` token) re-confirmed against live surfaces during synthesis. No residual fork; ready for implementation-planning approval.
