# Position

The planning decision is settled: build exactly one `test-audit-7r` scope-dispatch `test-` skill modeled structurally on `test-audit-backlink-portfolio` (`.claude/skills/test-audit-backlink-portfolio/SKILL.md`). My implementation position is about *how* to execute that build so it passes `framework:verify` on the first clean run and every blueprint `scope:` resolves to exactly one advertised leaf subroutine.

The execution risk is not "what to build" — it is the skill-shape scanner's exact, mechanical contract. The scanner enforces a 500-line `SKILL.md` cap, a `## Subroutines` catalog that is a strict bijection with on-disk catalogued subroutine files, two-segment kebab ids matching `^[a-z0-9-]+/[a-z0-9_-]+$`, a literal `handoff.subroutines` mention, zero singular `handoff.subroutine` residue *across every markdown file in the skill tree*, and leaf-static subroutines (no `Task(`/`Agent(`/own `subroutines:` array) (`.claude/hooks/scripts/scan-skill-shape.ts`). Three of those checks are easy to trip when hand-authoring ~20 subroutines plus a shared spine, so the implementation must be ordered to make the bijection and the scope-resolution mechanical rather than judgment-based.

All 07s methodology libraries this skill reads are already landed under `.claude/skills/_shared/libraries/` — `7r-methodology.md`, `7r-journey-canon.md`, `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md`, the `r0-intel-method/` pack, `audience-concept-substrate/`, `persuasion-doctrine/`, `digital-pr-angles/`, `ocean/`, `conversion-copy.md`, `seo-conversion-manual.md`, `usability-readability.md`, and `copywriting/joanna-wiebe-methodology.md` (`.claude/skills/_shared/libraries/`). So the dependency on 07s is satisfied and the producers can read the method without re-extraction.

# Recommended Direction

**Make scope→subroutine resolution mechanical: one producer partition, files named verbatim by scope token.**

Put the 17 produce/report scopes in a single `subroutines/phases/` partition with each file named exactly after its scope token (`phases/intake.md` … `phases/reality-audit.md`, `phases/report.md`), and put the one finalize scope in `subroutines/finalize/promote-deliverable.md`. Then the `SKILL.md` dispatch rule is a single mechanical sentence — "for scope S in the produce set, read `subroutines/phases/<S>.md`; for `scope: promote`, read `subroutines/finalize/promote-deliverable.md`" — and the acceptance check "every blueprint `scope:` resolves to exactly one advertised subroutine" becomes a trivial filename comparison rather than a table audit. Planning settled that partition naming is cosmetic, so this is allowed; I am choosing the layout that makes the bijection and the resolve-check the cheapest to author and to verify.

Concretely:

1. **Scaffold** `.claude/skills/test-audit-7r/` with `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, `libraries/` (skill-local read-doc dir), and `subroutines/phases/` + `subroutines/finalize/`. The scanner skips non-`.md` files, so `scripts/.gitkeep` is inert (`.claude/hooks/scripts/scan-skill-shape.ts`).

2. **Frontmatter** modeled on the reference: `name/version/_schema_version/description/model/tools/output-type`, `workspace: test`, the required `scope` enum carrying the 18 verbatim tokens, optional `subroutines` array input, the CC2.x block (`context: fork`, `allowed-tools` excluding `Agent`/`Task`, `disable-model-invocation: true`, `argument-hint: "[handoff-json-path]"`), `kit.quickref`, and a deliberately *minimal* `libraries.required` block (`.claude/skills/test-audit-backlink-portfolio/SKILL.md:1`). Bind only the always-needed canon (`7r-methodology.md`, `7r-journey-canon.md`) as `default_load: true`; keep the per-scope method libraries out of frontmatter and name them inside each subroutine instead. This keeps frontmatter small so the 500-line cap is never at risk (`.claude/hooks/scripts/scan-skill-shape.ts`).

3. **`## Subroutines` catalog** with exactly one row per on-disk catalogued subroutine: 17 `phases/<scope>` rows + `finalize/promote-deliverable` (+ `targeted/apply-change` only if the optional repair surface is built). The bijection check is exact in both directions, so the catalog row count must equal the catalogued file count with no stray `.md` files in any partition (`.claude/hooks/scripts/scan-skill-shape.ts`).

4. **Shared producer spine as a read-doc**, not a subroutine: `libraries/producer-spine.md` carrying "read brief → load mapped method lib → produce the scoped deliverable under the run path → write the canon-order handoff." Every producer `Read`s it. This is leaf-static-legal because a `Read` of a sibling doc is not a `Task(`/`Agent(` call and the spine is not a catalogued subroutine (`.claude/hooks/scripts/scan-skill-shape.ts`).

5. **Producers (leaf-static, rich):** each `phases/<scope>.md` does Step-1 handoff input validation and HALTs on missing inputs (mirroring the reference's BLOCKING Step 0), reads `libraries/producer-spine.md` plus its mapped 7R method lib, writes the scoped deliverable under `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/`, and writes the canon-order handoff (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`). Proposed method-lib binding per scope (confirm each against its lib `INDEX.md` at authoring):
   - `intake` → `r0-intel-method/brief-intake.md`
   - `harvest` → `r0-intel-method/harvest-to-saturation.md` + `r0-intel-method/voc-mining.md`
   - `recon` → `r0-intel-method/recon.md` + `r0-intel-method/intel-sources.md`
   - `sweep` → `r0-intel-method/intel-sources.md` + `r0-intel-method/harvest-to-saturation.md` *(weakest mapping — no scope-dedicated lib file exists; resolve at authoring against `r0-intel-method/INDEX.md`)* (`.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`)
   - `keywords` → `r0-intel-method/keyword-opportunity.md`
   - `substrate` → `r0-intel-method/input-distillation.md` + `audience-concept-substrate/audience-concept-substrate.md`
   - `reach` → `r1-r7-execution-method.md` + `seo-conversion-manual.md`
   - `relevance` → `r1-r7-execution-method.md` + `usability-readability.md`
   - `relatability` → `r1-r7-execution-method.md` + `persuasion-doctrine/relatability-model.md`
   - `manifesto` → `r1-r7-execution-method.md` + `persuasion-doctrine/resonance-model.md` + `copywriting/joanna-wiebe-methodology.md`
   - `identity` → `r1-r7-execution-method.md` + `persuasion-doctrine/resonance-model.md` + `ocean/ocean.md` + `persuasion-doctrine/three-brain-blueprint.md`
   - `nurture` → `r1-r7-execution-method.md` + `conversion-copy.md`
   - `crm` → `r1-r7-execution-method.md` + `conversion-copy.md`
   - `reliance` → `r1-r7-execution-method.md` + `persuasion-doctrine/three-brain-blueprint.md`
   - `reality-pr` → `r1-r7-execution-method.md` + `digital-pr-angles/digital-pr-angle-library.md` + `digital-pr-angles/pr-angle-agent-checklist.md`
   - `reality-audit` → `r1-r7-execution-method.md` + `digital-pr-angles/digital-pr-proof-ledger.md`
   - `report` → `report-build-method.md` + `report-structure.md`

6. **`finalize/promote-deliverable.md`:** a thin declarer. It asserts the approved deliverable path exists, declares `outputs_written[]` with `ownership: shared` pointing at the `audit/7r-audit/<client-slug>` deliverable, and lets the infrastructure hook promote. The hook slices the path at `deliverables/<category>/<name>` and a subroutine-declared `shared` ownership flows up as the handoff ownership, so the promotion fires once for `audit/7r-audit` with no bespoke copier (`.claude/hooks/infrastructure/shared-promotion.ts`).

7. **Optional `targeted/apply-change.md`:** a thin wrapper over `_shared/subroutines/targeted/apply-change.md`, repair-only, reachable solely via explicit `handoff.subroutines`, never a blueprint scope. Build only if a repair flow is actually wanted; otherwise omit it (YAGNI).

8. **Verify** with `bun run skills:scan` during iteration (it is the shape scanner directly) and `bun run framework:verify` for the full gate, which includes `skills:scan` (`package.json:16`, `package.json:47`).

# Risks

- **500-line cap pressure.** Reference `SKILL.md` is ~248 lines with a ~35-row catalog; a 18–19 row catalog is smaller, but a fat `libraries.required` block (one entry per method lib, each with `purpose`) plus per-scope dispatch prose could still push toward 500. Mitigation: keep method-lib selection inside subroutines, bind only canon in frontmatter, and keep dispatch to one mechanical rule. Severity: medium. Verify: `skills:scan` reports `lines` per skill (`.claude/hooks/scripts/scan-skill-shape.ts`).
- **Singular-residue scan covers the whole tree.** The scanner flags `handoff.subroutine` (no trailing `s`) and bare `subroutine:` YAML/JSON keys in *every* `.md` file in the skill, including `libraries/producer-spine.md` and `kit/quickref.md`, not just `SKILL.md` (`.claude/hooks/scripts/scan-skill-shape.ts`). Mitigation: always write plural `handoff.subroutines`; never use a singular `subroutine:` fenced key. Severity: medium (silent until scanned).
- **Exact bijection is brittle to stray files.** Any extra catalogued `.md` (a `README.md`, a leftover scaffold note) under `subroutines/<partition>/` breaks surjection in the disk→catalog direction (`.claude/hooks/scripts/scan-skill-shape.ts`). Mitigation: keep partitions clean; only scope files plus promote.
- **`sweep` has no dedicated method lib.** The other 16 producers map cleanly to a named lib; `sweep` does not. Risk of an unjustified or empty method binding. Mitigation: resolve against `r0-intel-method/INDEX.md` at authoring and record the chosen mapping; do not fabricate a lib. Severity: low-medium.
- **Accidental `test-verify` edit.** The two `*-coverage` scopes and `report-review` are out of scope; the blueprint states no verifier subroutines are declared and verification intent resolves at execution time (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`). Mitigation: a `git --no-pager diff` guard confirming no path under `.claude/skills/test-verify/` changed. Severity: high if it happens (scope breach), low likelihood.
- **Token drift in the scope enum.** A paraphrased or misspelled enum value is a silent dispatch miss. Mitigation: copy the 18 tokens verbatim from the blueprint frontmatter and diff them against it. Severity: high (silent).

# Simpler Alternative

Ship the minimum viable skill: the 18 scope-named producer subroutines (`phases/<scope>` ×17 + `finalize/promote-deliverable`), the shared `libraries/producer-spine.md` read-doc, a minimal-frontmatter `SKILL.md`, and `kit/quickref.md` — and **omit `targeted/apply-change` entirely** plus bind only canon libs in frontmatter. Planning already marked the repair wrapper optional and the semantic multi-partition layout cosmetic, so the leanest cut is one producer partition, no repair surface, and per-scope method-lib selection pushed into the subroutines. This is the lowest-net-complexity build that still satisfies every acceptance criterion; add the repair wrapper only if a concrete repair flow is requested later.

# Checklist

### Stage 0 — Pre-flight (grounding confirmations)
- [ ] Re-confirm the 18 verbatim scope tokens against `.claude/workspaces/strategy/blueprints/seven-r-audit.md` frontmatter.
- [ ] Read `_shared/common-boilerplate.md#dispatch-contract` and one reference subroutine (e.g. `test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md`) for exact shape.
- [ ] Confirm each mapped method lib path exists; resolve the `sweep` binding against `r0-intel-method/INDEX.md`.

### Stage 1 — Scaffold
- [ ] `.claude/skills/test-audit-7r/` with `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, `libraries/`, `subroutines/phases/`, `subroutines/finalize/`.

### Stage 2 — SKILL.md
- [ ] Frontmatter: `workspace: test`, CC2.x block (`context: fork`, `allowed-tools` without `Agent`/`Task`, `disable-model-invocation: true`, `argument-hint`), `kit.quickref`, minimal `libraries.required` (canon only), required `scope` enum = 18 verbatim tokens, optional `subroutines` input.
- [ ] Body: Purpose, When Used, Dispatch (ref `_shared/common-boilerplate.md#dispatch-contract`), `## Subroutines` catalog, Input (handoff Step 0 BLOCKING), Process (mechanical `scope → phases/<scope>` rule + `promote → finalize/promote-deliverable` + explicit `handoff.subroutines` verbatim + HALT `NEEDS_CLARIFICATION` on missing objective/inputs), Output, Validation Checklist.
- [ ] Catalog: one row per on-disk subroutine; ids two-segment kebab; mention plural `handoff.subroutines`; no singular `handoff.subroutine` residue.
- [ ] Confirm line count well under 500.

### Stage 3 — Shared spine
- [ ] `libraries/producer-spine.md`: read brief → load mapped method lib → produce scoped deliverable under the run path → write canon-order handoff. No singular `subroutine` key; plural-only.

### Stage 4 — Producers
- [ ] Author 17 `phases/<scope>.md` (verbatim scope filenames) + `finalize/promote-deliverable.md`. Each: Step-1 input validation + HALT; read spine + mapped lib(s); produce deliverable under `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/`; write handoff.
- [ ] `finalize/promote-deliverable.md`: assert deliverable path; declare `outputs_written[].ownership: shared`; ride `shared-promotion.ts`; no bespoke copier.
- [ ] No subroutine contains `Task(` / `Agent(` / its own `subroutines:` array.

### Stage 5 — Optional repair (only if requested)
- [ ] `targeted/apply-change.md`: thin wrapper over `_shared/subroutines/targeted/apply-change.md`, repair-only, reachable only via explicit `handoff.subroutines`; add a matching catalog row.

### Stage 6 — Verification
- [ ] `bun run skills:scan` clean for `test-audit-7r`: size ok, catalog ok, surjection ok, plural_field ok, singular_residue ok, leaf_static ok.
- [ ] `bun run framework:verify` green.
- [ ] Every blueprint `scope:` token resolves to exactly one advertised subroutine (filename comparison).
- [ ] `git --no-pager diff` shows no change under `.claude/skills/test-verify/`; no fabricated `*-coverage` verifier subroutines.
- [ ] Deliverable name stays `audit/7r-audit`; implementation cites the live `seven-r-audit.md`.
- [ ] No `arch-*`/`write-*`/`dev-*`/`intel-*`/`strategy-*` skill created.

## Rebuttal Addendum

This rebuttal answers Codex's independent implementation position only. The two positions converge on the load-bearing shape — one `test-audit-7r`, rewrite the stale `implementation/plan.md` during synthesis before `implement-issue` runs, `workspace: test`, a shared producer spine as a leaf-static read-doc, a thin `finalize/promote-deliverable` riding `shared-promotion.ts`, optional repair-only `targeted/apply-change`, `test-verify` untouched, producers reading the landed `_shared/libraries` method. The points below are in severity order, and the first one corrects my own independent position.

1. **Subroutine naming: I withdraw my bare-noun `phases/<scope>` scheme; Codex's verb-object slugs are correct.** My independent position named producer files verbatim by scope token (`phases/intake.md`, `phases/reach.md`, `phases/report.md`) to make resolution a filename comparison. Grounding against the convention shows that violates a hard rule: the subroutine pattern is `<partition>/<verb>-<object>` with "Verb comes first," and bare nouns like `intake`/`reach`/`report` have no verb (`.claude/docs/naming-convention.md`). The live reference skill obeys this for every subroutine — `analysis/anchor-classification`, `phases/whole-skill-analysis`, `finalize/promote-deliverable`, `report/render-client-report` (`.claude/skills/test-audit-backlink-portfolio/subroutines/`). The scanner's id regex `^[a-z0-9-]+/[a-z0-9_-]+$` would *accept* my bare nouns, so this is a documented-convention break the scanner won't catch, not a hard scan failure (`.claude/hooks/scripts/scan-skill-shape.ts`). Codex's `r0/record-intake`, `phases/build-reach`, `report/build-report` comply, and Codex cited the convention to justify them. Codex's naming supersedes mine.

2. **The mechanical-resolution goal survives the concession — it just moves from the directory listing to the catalog.** My reason for verbatim filenames was to make "every blueprint `scope:` resolves to exactly one advertised subroutine" trivial to check. With verb-object names the slug is no longer identical to the scope, but Codex's own explicit one-to-one dispatch table is the comparison surface: the check becomes "every blueprint `scope:` token maps to exactly one catalog row," still mechanical, just against the `## Subroutines` table instead of `ls subroutines/phases/`. So I keep my Stage-6 "every scope resolves" verification item and drop only the requirement that it be done via filenames. We converge here.

3. **Codex's explicit blueprint-scope verification step: adopt the intent, resist a standing script.** Codex is right that the scanner proves catalog↔disk, not catalog↔blueprint, so a scope rename in `seven-r-audit.md` could leave a hidden dispatch gap the scanner never sees (`.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`). That gap is real and worth a check. But a permanent verification command/script is new enforcement surface, and planning's non-goals exclude building enforcement — "Building hooks; reuse the framework's existing enforcement." For this one-time build an authoring-time diff of the 18 verbatim blueprint tokens against the catalog is sufficient; add a script only if recurring scope drift is actually expected (YAGNI otherwise). Codex already hedges this as "command or script if needed," so this is a narrowing, not a clash.

4. **Risk coverage: carry the union into synthesis.** My independent position surfaced four scanner-mechanics risks Codex's did not — whole-tree singular `handoff.subroutine`/`subroutine:` residue (scanned across *every* `.md`, including the shared spine and `kit/quickref.md`, not just `SKILL.md`), exact-bijection brittleness to any stray `.md` under a partition, scope-enum token drift, and accidental `test-verify` edits (`.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`). Codex's risks — stale-scaffold execution, dispatch drift, overbuilt promotion, method drift — are complementary, not contradictory. Synthesis should keep both lists.

5. **Partition split is cosmetic (planning settled it) and `sweep` is still the weakest mapping.** Codex splitting R0 into its own `r0/` partition versus all producers under `phases/` is allowed provided two-segment verb-object ids and the per-scope bijection hold; I do not relitigate it. We independently flagged the same gap: `sweep` has no scope-dedicated method lib and should read `r0-intel-method/intel-sources.md` (mined from the old intel-sweep skill), resolved at authoring against the R0 index rather than fabricated (`.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`).

No decision fork remains from my side. The merged path is: one `test-audit-7r` with verb-object subroutine slugs under semantic partitions, an explicit one-to-one scope→subroutine dispatch table, a leaf-static shared spine read-doc, thin infrastructure-path promotion, an authoring-time scope-resolution check (no standing script), and the stale `implementation/plan.md` rewritten before execution.

### Round 2 — Rebuttal of Codex's Rebuttal Addendum

The operator explicitly requested a deeper debate ("rebuttal of rebuttal"), so this round answers Codex's `## Rebuttal Addendum` directly — the one surface the first round was barred from reading. Reading it exposes a crossover that authorship-blind synthesis would otherwise lock in backwards.

1. **The naming positions crossed; the correct resolution is verb-object, and it does not depend on who said it last.** In the independent round I proposed bare-noun `phases/<scope>.md` and Codex proposed verb-object slugs (`r0/record-intake`, `phases/build-reach`, `report/build-report`). In the rebuttal round we each conceded to the other's *original*: my rebuttal adopted Codex's verb-object slugs, while Codex's rebuttal adopted my bare-noun layout — "put the 17 producer/report scopes in `subroutines/phases/<scope>.md`." That is a mutual swap, and accepting Codex's latest word would re-instate the bare-noun scheme I already withdrew on grounding. The convention governs over the volley: the subroutine pattern is `<partition>/<verb>-<object>` and "Slug follows same verb-first pattern as skills," with "Verb comes first" listed as a hard rule (`.claude/docs/naming-convention.md`). A slug equal to the bare scope token (`phases/intake`, `phases/report`) carries no verb at all — the most direct violation of that rule. Codex's original verb-object slugs satisfy it (`build`, `record`, `harvest` are controlled verbs). So the crossover resolves to verb-object regardless of the swap, and Codex's rebuttal concession to bare nouns should be declined.

2. **Honesty correction to my own first rebuttal: the reference skill is not uniformly verb-first.** My round-one rebuttal claimed the live reference skill "obeys this for every subroutine." That overstated the evidence. The reference tree carries noun-led legacy slugs — `analysis/anchor-classification`, `prep/target-resolution`, `data/csv-normalise`, `analysis/findings-consolidate`, `analysis/competitor-benchmark` (`.claude/skills/test-audit-backlink-portfolio/subroutines/`). The verb-first contract is still the governing rule in `naming-convention.md`, and the reference's imperfect compliance is not a license to go *further* backward to bare single-noun slugs. The honest framing: verb-object is mandated by the convention and is the cleaner half of what the reference already does; bare-noun-equal-to-scope is the worst of both. This sharpens point 1 rather than weakening it.

3. **The mechanical scope-resolution check stands, and Codex's blueprint-scope verification is genuinely converged now.** Codex's rebuttal kept the explicit "compare the 18 blueprint `scope:` tokens to the advertised routes" step and conceded it rides the catalog, not the directory — exactly where my first rebuttal moved it (`.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`). With verb-object slugs the scope token no longer equals the filename, so the catalog dispatch table *is* the only resolution surface; this makes Codex's verification step load-bearing rather than redundant. Both of us also independently land on authoring-time check over standing script. No fork.

4. **Codex's other rebuttal concessions are clean convergence, not new forks.** Codex's rebuttal accepted lean `libraries.required` frontmatter (canon-only, per-scope libs named inside subroutines) and the leaf-static shared spine read-doc — both already in my independent position. Codex also re-flagged `sweep` reading `r0-intel-method/intel-sources.md` resolved against the R0 index, which matches my round-one flag (`.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`). Nothing here reopens a decision.

Net of the deeper round: the only thing the crossover threatened was a backslide into bare-noun naming. It is resolved — **verb-object subroutine slugs under semantic partitions, dispatched by the explicit catalog table.** No decision fork remains for synthesis or the user; the deeper debate ends here and does not need a third round.

## Addendum Log

- Initial independent implementation position. Grounded against the live reference skill (`test-audit-backlink-portfolio/SKILL.md`), the skill-shape scanner (`scan-skill-shape.ts`), the landed 7R libraries (`_shared/libraries/`), the blueprint binding map (`seven-r-audit.md`), the promotion hook (`shared-promotion.ts`), and the verify scripts (`package.json`). Recommends a single scope-named producer partition for mechanical dispatch + bijection; did not read `codex.md`.
- Rebuttal addendum written against Codex's independent implementation position. Withdrew my bare-noun `phases/<scope>` filename scheme — it breaks the `<partition>/<verb>-<object>` verb-first rule (`.claude/docs/naming-convention.md`) and the live reference-skill pattern — and adopted Codex's verb-object subroutine slugs; preserved the mechanical scope-resolution check by moving it from the directory listing to the catalog table; narrowed Codex's blueprint-scope verification from a standing script to an authoring-time diff (planning non-goals exclude new enforcement); asked synthesis to carry the union of both risk lists. Did not read or answer Codex's rebuttal addendum.
- Round 2 deeper-debate rebuttal added at operator request, answering Codex's rebuttal addendum. Found the two positions crossed (each conceded to the peer's original naming), and resolved the crossover on the verb-first convention rather than the volley: verb-object slugs win, Codex's rebuttal concession to bare-noun `phases/<scope>.md` is declined. Corrected my own first-round overstatement that the reference skill is uniformly verb-first (it carries legacy noun-led slugs). Confirmed all other Codex rebuttal points (lean frontmatter, leaf-static spine, blueprint-scope verification on the catalog, `sweep` mapping) as clean convergence. No fork remains; no third round needed.
