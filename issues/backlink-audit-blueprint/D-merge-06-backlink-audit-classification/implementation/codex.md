# Position

The implementation plan is directionally ready, but it needs one execution-critical tightening before it becomes safe to approve: the new `analysis/*` subroutines conflict with the current `meta-update-skill-subroutines` contract, which documents `subroutine_kind` as one of `feature`, `prep`, or `unit`. Because the plan explicitly requires registration through that meta skill, execution cannot treat `"analysis"` as merely a local markdown convention unless the meta skill is updated in the same issue.

The lowest-complexity implementation path is to keep the planning synthesis intact, create the three contract artifacts under `.claude/skills/test-audit-backlink-portfolio/`, and make the registration tooling understand `subroutine_kind: "analysis"` as a standard feature-like analysis transform. Do not relabel these subroutines as `"feature"` just to appease the current schema; that would encode the wrong taxonomy into the framework and create drift for every later `analysis/*` issue.

# Recommended Direction

Proceed with the implementation plan, with these execution refinements:

1. Add `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md` as a flat markdown library matching `libraries/url-normalisation.md`.
2. Add `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md` and `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md` with the same frontmatter/body shape as `subroutines/data/csv-normalise.md`.
3. Keep `subroutine_kind: "analysis"` in both new subroutines, and update `meta-update-skill-subroutines` only where necessary to accept `analysis` as a feature-like standalone transform. The update should be narrow: schema text, writer kind table, output labels, and any validation copy that lists the closed kind set.
4. Update `.claude/skills/test-audit-backlink-portfolio/SKILL.md` with exactly two new subroutine-table rows, sorted before `data/*`, plus one new `libraries.required` entry. The implementation plan's "three rows" language should be interpreted as three registration additions, not three subroutine-table rows.
5. Keep `scope: analysis` as a scaffold-stop in `SKILL.md`; registered analysis leaves are callable by explicit subroutine handoff or downstream issues, not by whole-skill analysis dispatch yet.
6. Preserve the planning synthesis rules exactly: five public buckets, typed `other_spam_kind`, manifest-first cluster taxonomy, bucket-agnostic free-text stripping, confidence as audit-only metadata, and no duplicated runtime validation of `[04] target-resolution`.
7. Record hand-walk verification in `implementation/plan.md`'s `## Review addendum` after the files are written. The canonical fixture covers branded, naked URL, generic, exact-match, and explicit spam rows; fallthrough Other and default cluster fallback likely need synthetic hand-walks because the fixture manifest already has `cluster_taxonomy`.

# Risks

- **Meta-tool enum conflict.** `meta-update-skill-subroutines` currently says `subroutine_kind` is `feature | prep | unit`, while [06] requires `analysis`. If this is not resolved, registration either fails or the implementation lies by using `feature`.
- **Plan wording ambiguity around "three rows."** The deliverables section says three rows in the `SKILL.md` subroutine table, but the concrete artifacts are two subroutines plus one library. The implementation should add two table rows and one library entry.
- **Scope creep into whole-skill analysis dispatch.** Adding the subroutines must not create `phases/whole-skill-analysis.md` or change the analysis scaffold-stop. That wiring belongs to a later issue.
- **Input-contract drift.** `data/csv-normalise.md` still describes `target_site_tokens?` as optional. The [06] subroutine should declare a required input shape for classification instead of adding defensive checks throughout the procedure.
- **Fixture coverage gap.** `raw/anchors.csv` has strong examples for most buckets, but fallthrough Other and cluster default fallback are not clearly exercised by the canonical fixture. The review addendum must distinguish fixture-backed checks from synthetic hand-walk checks.
- **Library overreach.** The free-text library must not smuggle in bucket names, toxicity tiers, or classifier decisions. It returns residual text and strip evidence only.
- **Default taxonomy casing.** The fixture manifest uses Title Case cluster IDs. The fallback taxonomy in the planning synthesis uses kebab-case. The implementation plan's choice to align fallback IDs with fixture-style Title Case is reasonable, but it must be documented explicitly in the cluster subroutine.

# Simpler Alternative

If the team wants the smallest possible diff, skip changing `meta-update-skill-subroutines` and declare the two new subroutines as `subroutine_kind: "feature"` while keeping their IDs under `analysis/*`.

I do not recommend that alternative. It saves a small tooling edit now but makes the framework taxonomy less true: these are analysis transforms, not generic feature leaves. Since many downstream backlink-audit issues will add more `analysis/*` contracts, accepting `analysis` in the meta tooling is the cleaner one-time fix.

# Checklist

- [ ] Confirm duplicate issue roots do not exist before any later state rename.
- [ ] Create `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md` as a flat library contract.
- [ ] Create `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md` with `subroutine_kind: "analysis"`.
- [ ] Create `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md` with `subroutine_kind: "analysis"`.
- [ ] Update `meta-update-skill-subroutines` narrowly so `analysis` is accepted and rendered as a feature-like standalone transform.
- [ ] Update `.claude/skills/test-audit-backlink-portfolio/SKILL.md` with two analysis rows and one `libraries.required` entry.
- [ ] Verify the `SKILL.md` subroutine table remains lexicographically sorted by `id`.
- [ ] Verify the analysis scaffold-stop behavior remains unchanged.
- [ ] Hand-walk canonical fixture rows for Branded, Naked URL, Generic, Exact Match, and explicit Spam.
- [ ] Hand-walk a synthetic fallthrough Other row and a synthetic default-cluster fallback case.
- [ ] Record verification evidence under `implementation/plan.md`'s `## Review addendum`.
- [ ] Run `git --no-pager diff` and confirm the diff is limited to the issue contract plus required skill/meta-skill files.

## Rebuttal Addendum

Claude's implementation position is mostly aligned with Codex's: flat library file, two `analysis/*` subroutines, no analysis-scope orchestrator, two `SKILL.md` table rows plus one library entry, in-memory outputs, Title Case fallback IDs, fixture hand-walks, synthetic default-fallback verification, and no [16] edits from this issue. Those points should carry directly into synthesis.

The remaining implementation forks are narrower than they look:

1. **Make the `analysis` kind tooling change explicit, not conditional on a failed run.** Claude says to extend the enum if `meta-update-skill-subroutines` validates against a closed enum. Live repo evidence already shows the meta skill documents `subroutine_kind` as `feature | prep | unit` in `SKILL.md`, `libraries/subroutine-spec-schema.md`, and `subroutines/writer/subroutine-file.md`. Synthesis should therefore require the narrow meta-skill contract update as part of [06], not leave it as a "watch for validation errors" contingency. That keeps execution deterministic and avoids approving a plan that knowingly conflicts with current tooling docs.
2. **Do not let an empty manifest `cluster_taxonomy` trigger the pest-control fallback.** Claude's cluster skeleton says fallback fires when `cluster_taxonomy` is absent or empty. The planning synthesis and implementation plan both say defaults fire only when the manifest omits cluster taxonomy entirely, while `manifest.target_site_tokens.cluster_taxonomy` is authoritative when present and non-empty. An explicitly present empty taxonomy is not the same as an omitted legacy taxonomy. Treating `{}` as fallback would silently inject pest-control clusters into a manifest that explicitly declared no cluster vocabulary. The safer contract is: omitted means legacy fallback; present non-empty means manifest wins; present empty is an invalid or no-cluster manifest state that must not silently fallback.
3. **Keep `MISSING_TARGET_SITE_TOKENS` as an input-boundary contract, not compensating classifier logic.** Claude's documented HALT is acceptable only if synthesis keeps it framed as a required-input precondition, matching `csv-normalise`'s missing-file HALTs. The subroutine should not sprinkle defensive checks through bucket rules or compensate with defaults. One boundary HALT is enough.
4. **Be careful with classifier examples that imply residual verdicts.** Claude's skeleton is good overall, but synthesis should preserve the planning wording: free-text stripping returns residual plus evidence; the canonical evaluation order decides the bucket. Examples like "empty residual -> Branded" are fine as illustrative evidence, but should not become the sole rule because branded-plus-service anchors such as `PestPro pest control` still resolve Branded by top-down brand evidence.

What I would carry into synthesis: adopt Claude's detailed file skeletons, verification checklist, and [16] path-harmonization note; adopt Codex's stricter requirement that the `analysis` kind support be updated up front; and preserve the plan's manifest taxonomy semantics exactly, with no empty-object fallback.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-01: Codex independent implementation position written from `implementation/plan.md`, `../planning/plan.md`, and live repo context.
- 2026-05-01: Codex rebuttal addendum written in response to Claude's independent implementation position only. Claude's rebuttal addendum was not used.
