# Review A: extension-routes

Base: `debdc6494c03d745c040ae63c22228400b524bb5` · Reviewed head: `3063b51bc`

## Verification evidence

- `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts ./.claude/hooks/tests/inject-context.test.ts` — 43 pass, 0 fail (re-run during review).
- `git diff` inspected file-by-file: validator, schema, two extension manifests, three SKILL routes maps, build-verify sitemap note, five docs surfaces, test file, fixtures.
- `fail-subroutines-key` findings verified in worker output and test: `phases[0].subroutines` → `key "subroutines" is not allowed on phase "quality-prep"`; `contributions[0].subroutines` → `…on contribution target_phase "build"`. Criterion 1 satisfied.
- Six `route:` names in `redirect-continuity/extension.yaml` all resolve to entries in the owning skills' `routes:` maps (`build-verify`, `redirect-inventory`, `proposal`, `review-and-freeze`, `emission`, `redirect-continuity` present and correct — `dev-build-redirects` routes are one subroutine each per N6, `build-verify` excludes verification-gates per W2). Criterion 3 satisfied.
- `fixture-evidence-review` carries `route: invariant-adherence`; the new inject-context test proves the subroutine reaches the worker and `verify/render-coverage` does not. Criterion 4 satisfied.
- No `subroutines:` remains in any shipped `extension.yaml`; `fail-subroutine` still proves `phases[0].route` unknown-route detection. Criteria 2, 6 satisfied.
- `reject` rule implementation check: fires inside `isRecord(item)` for any present value, and `required: false` keeps absent keys quiet — no double-finding (rejected rules carry no `type`, so `validateRule` returns nothing). Coercion removal is complete: `ExtensionContribution.subroutines` and its `coerceContribution` line are gone, and no live consumer of `contribution.subroutines` exists outside the deleted test code.
- AREA.md: none changed in the diff; the per-area path check is a no-op.
- Docs claims unchanged behavior to verify: `extension-composition.md` and `extensions.md` now describe `inputs` merge + `route:` dispatch only — matches live code (no runtime contribution-subroutine path ever existed; handoff-schema already rejects `subroutines` at the handoff layer).

## Findings

### F1 (Fix): meta-create-extension sufficiency Step 2 still validates the rejected `subroutines:` key and never validates `route:`

`.claude/skills/meta-create-extension/subroutines/validation/sufficiency-analysis.md` Step 2 "Validate Inserted Phase Subroutines" (:36-48) tells the agent to path-check "each inserted phase subroutine" as `<partition>/<name>` files — i.e. a `subroutines:` field that the extension validator now rejects (schema `reject: true`, shipped in this leaf). The candidate's `route:` field — the only allowed dispatch selector after this leaf, per `intent-normalization.md:50` — gets no existence check anywhere in the skill.

- Realistic source: an operator runs meta-create-extension after this release and authors an inserted phase with `route: <name>` (the only way to pick subroutines now). Sufficiency analysis validates nothing for it; `route: typo` passes authoring unflagged and only fails later at `hooks:parity` — or an agent following Step 2 literally path-checks entries under a key that can no longer appear in the candidate.
- Consequence today: authoring-time validation is dead on exactly the field this leaf made the sole selector, and the doc teaches a rejected key.
- Criterion hit: done-criterion 5 — meta-create-extension must "claim only structural route resolution for inserted phases"; Step 2 instead claims subroutine path resolution and ignores `route:`. Design 22a listed `sufficiency-analysis.md` in scope; the `:52-74` range was edited but Step 2 (:38-48) was missed.
- Expected repair (small): retitle Step 2 to validate `route:` — check each inserted phase's `route` name against the target skill's `routes:` map (and that `default` exists when omitted), keeping `missing_phase_subroutine`→ e.g. `missing_phase_route` or the same gap_kind naming convention; update checklist line :85 ("selected target") and the stale "referenced skills and subroutines" phrasing in `SKILL.md` :4/:75 as needed.

## Nits

- N1: `fail-subroutines-key` produces `unclassified-phase` findings alongside the two schema findings (its `extension.md` has no coverage table). Harmless — the test asserts only `extension-schema` findings — but a future reader may wonder about the extra noise. Deferred: adding a coverage table would couple the fixture to the contracts checker for zero behavioral gain.
- N2: `phaseSubroutineFindings` retains its old name though it now checks `route` membership only. Cosmetic; renaming churns the diff for nothing.

## Verdict: fix

One doc/coverage gap (F1) with a small repair; all six done-criteria otherwise proven with live tests.

## Re-review (check.fix → check.review), 2026-10-05

Reviewed head moved from `3063b51bc` to `e19708a4f` (repair diff `3063b51bc..e19708a4f`): commits `1a0dd6d28`, `4f733cf57` (B's repairs), `e19708a4f` (A's schema bump for MF1).

### B's repairs re-checked

- F1 (B's size-gate fix): `dev-build-astro/SKILL.md` condensed — removed a stray blank line in frontmatter and inlined the `build-verify` route to one line; file now 500 lines (gate is ≤500). Route content unchanged: still `phases/build-verify` only. `bun run hooks:selftest` re-run by A: **2043 pass, 0 fail, 134 files, 134.52s** — the exact two failures B recorded (`T-LIVE`, `T-LIVE-CLI`) now pass.
- F1 (A's own fix): `sufficiency-analysis.md` Step 2 renamed "Validate Inserted Phase Routes" — resolves `phase.route` (or `default` when omitted) against the canonical skill's `routes:` map, then path-checks the route's listed subroutines; new `missing_phase_route` gap kind; `routed-report.md` and `SKILL.md` updated consistently (`missing_consumer_subroutine` correctly dropped). Doc now claims structural route resolution — closes done-criterion 5 fully.
- A's `e19708a4f` bump: `test:schema-version-bumps` → `unbumped_paths: []`, `confirmation_required: false`.

### Re-run evidence at head `e19708a4f`

- `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts ./.claude/hooks/tests/inject-context.test.ts` — 43 pass, 0 fail.
- `hooks:parity` — 17 pass; `contracts:verify` — ok (pre-existing warnings only); `test:schema-version-bumps` — clean; `hooks:selftest` — 2043/0.
- MF2/MF3 were environment (worktree had no `node_modules`); `bun install` + `test:emdash-kit` 116 pass confirmed at check.fix, no code change involved.

### New findings from repair diff

None blocking. One nit:

- N3: `sufficiency-analysis.md` Step 2's "read the canonical skill's `SKILL.md` at the path returned by Step 1" is loose — Step 1 persists a canonical `name`, not a path. The intended `.claude/skills/<canonical>/SKILL.md` is obvious from context, but the wording could mislead a literal reader. Deferred: no behavioral break; a one-word fix (name → path convention) can ride any later doc pass.

### Verdict: nits

All six done-criteria hold; repairs are correct and complete; only cosmetic items (N1–N3) remain.
