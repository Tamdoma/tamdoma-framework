# Position

Promote the two genuinely generic merge gates into the stamped `issues/.scripts/` payload, but do it as a **relocation with required edits**, not a "verbatim" copy — the seed's verbatim framing is contradicted by the live code (the scripts are path-depth-coupled to `.claude/workflow/scripts/`). Promote `classify-merged-issue-roots.ts` cleanly (path-depth fixes only) and `audit-reference-index-drift.ts` with genericization sourced from `issues/config.yaml` grounding. Keep `classify-merge-for-docs-review.ts` framework-internal and LLM-native. Preserve the existing bridge fallback throughout.

The hard part of this issue is not the move — it is the fan-out of consumers (payload list, stamp list in two trees, verify wiring, test imports, reference-index rows, and `merge-issue` prose in two trees) and one genuine design fork: where the genericized audit gets its indexed-path scopes (`grounding.index` already gives the index path; the *scopes* have no home in config yet).

# Recommended Direction

1. **`classify-merged-issue-roots.ts` — promote with depth fixes (Fork C, both).** `git mv` to `issues/.scripts/`, rewrite the lifecycle import to the sibling `./lifecycle`, change `defaultRoot()` from `'../../..'` to `'../..'`. Nothing else; it is pure lifecycle mechanics with zero codebase coupling. This is the seed's "strongest candidate" and it carries no config risk because the SWEEP classifier needs no `grounding.index`.

2. **`audit-reference-index-drift.ts` — promote + genericize.** Same depth fixes, plus: read the index path from `config.grounding.index`; gate the deterministic audit on `grounding.index` being present (skip to LLM-native when absent or `grounding: none`). For scopes, adopt **Fork A1 — a new optional `grounding.indexed_scopes` config field** parsed in `lifecycle.ts`, defaulting to the current `.claude/*` set when absent. This is faithful to the seed ("indexed-path globs sourced from grounding") and, critically, preserves drift-detection semantics: a new file in a new in-scope directory is still flagged `route-back-required`. Fork A2 (derive scopes from index rows) silently drops exactly that case, which is the whole point of the audit.

3. **`classify-merge-for-docs-review.ts` — leave framework-internal.** Repoint its `DiffEntry` type import to the relocated `audit` (`../../../issues/.scripts/audit-reference-index-drift`). Do not promote it; its `.claude/*` path list and message regex are repo-specific and the seed marks it optional.

4. **Payload + stamp lists.** Add both promoted helpers to `PAYLOAD_FILES` in `refresh-init-issues-payload.ts` and to the "Script Stamp Rules" list in both `init-issues` SKILL trees. Extend the post-stamp self-test to run the promoted helpers' `--self-test` in the stamped location, not just `lifecycle.ts` — byte identity alone won't catch a broken `./lifecycle` import in the stamped tree.

5. **Consumers.** Update `package.json` `docs:audit-drift` path; update `test-merge-docs-scripts.ts` import paths and its internal path lists for the relocated files; repoint `reference-index.md` rows 237/239 to `issues/.scripts/` (Fork B1 — consistent with line 335 already indexing `lifecycle.ts`) and reword "Tamdoma merge variants"; update `merge-issue` prose in both trees from optional-per-repo to always-present-via-payload (audit gated on `grounding.index`), re-running `docs:check-merge-recipe-coverage`.

6. **Verify.** `bun run framework:verify` green, plus a manual scratch-repo portability proof for both the `grounding.index`-present and `grounding: none` paths.

# Risks

- **Touching `lifecycle.ts` (Fork A1) ripples the payload.** `lifecycle.ts` is a byte-identity payload file; adding the `indexed_scopes` field means the payload **must** be refreshed to both `~/.claude` and `~/.codex` trees, or the next `init-issues` reports `drift-detected`. This is the single biggest blast-radius item and the strongest argument for the C2 fallback.
- **Self-referential blind spot.** Moving the helpers out of the `.claude/*` audited scope means the relocation itself isn't flagged by the audit, and the reference-index rows for them can go stale silently. Mitigation: do the row repoint in the same pass and assert it in verify.
- **Two-tree drift.** `merge-issue` and `init-issues` prose, plus the stamped payload, all exist in `~/.claude` **and** `~/.codex`. `docs:check-merge-recipe-coverage` checks both `merge-issue` copies; a one-tree edit fails verify. The `init-issues` SKILL copies are **not** machine-checked — easy to forget the `~/.codex` one.
- **Detection-semantics regression if Fork A2 is chosen.** Deriving scopes from index rows narrows coverage; new-directory additions stop routing back. Avoid.
- **`DiffEntry` cross-boundary import.** After the move, a framework-internal file imports from a stamped payload file — legal in this repo, invisible in consumer repos (the framework-internal file never ships), but an awkward dependency direction to document.

# Simpler Alternative

**Fork C2 — promote only `classify-merged-issue-roots.ts` this pass.** It is the seed's strongest candidate, needs only path-depth fixes, requires **no** `lifecycle.ts`/config change, and ships the SWEEP classifier portably with the smallest possible blast radius. Defer `audit-reference-index-drift` genericization (the `grounding.indexed_scopes` + dual-tree payload-refresh ripple) to a focused follow-up. This delivers a real, verifiable portability win immediately and isolates the riskier config-surface change. If the operator wants the full seed outcome in one pass, C1 is fine — but C2 is the lower-net-complexity path that still satisfies the systemic contract for at least one gate.

# Checklist

See `plan.md` Workstreams 1–6 for the execution-grade checklist. Position-specific emphasis:

- [ ] Decide Fork A (scopes source) — recommend A1 (`grounding.indexed_scopes`, default `.claude/*`).
- [ ] Decide Fork C (one helper vs both) — recommend C2 as the simpler path; C1 acceptable.
- [ ] Whichever scope: fix import + `defaultRoot()` depth before anything else; relocation without these breaks immediately.
- [ ] Run promoted helpers' `--self-test` in the **stamped** location, not just origin.
- [ ] Edit both `~/.claude` and `~/.codex` copies of `init-issues` and `merge-issue`; re-run `docs:check-merge-recipe-coverage`.
- [ ] Refresh payload to both trees after any `lifecycle.ts` change.

# Risks Already Surfaced In Doc/Code Tensions

The "verbatim" impossibility, the missing scopes config field, the `DiffEntry` coupling, the row-237 wording, and the merge-issue framing change are all recorded in `plan.md` `## Doc/Code Tensions` and were re-resolved against the live scripts this turn.

## Rebuttal Addendum

Responding to Codex's independent position. We converge on the spine of the plan, and on two points Codex's framing is the stronger one — I revise my own position toward it. One residual risk I still hold.

**Convergence (no rebuttal needed).** Codex and I agree on: reuse the existing `PAYLOAD_FILES` byte-identity mechanism rather than a second distribution path (`.claude/workflow/scripts/refresh-init-issues-payload.ts`); `classify-merged-issue-roots.ts` is the clean candidate needing only path-depth fixes; Fork A is A1 (an explicit `grounding.indexed_scopes` config field parsed in `lifecycle.ts`), not A2 (index-row derivation), because A2 silently drops the new-directory `route-back-required` case the audit exists to catch (`.claude/workflow/scripts/audit-reference-index-drift.ts`); Fork B is B1 (repoint rows, consistent with `issues/.scripts/lifecycle.ts` already being indexed); `classify-merge-for-docs-review.ts` stays framework-internal with its `DiffEntry` import repointed; self-tests must run from the stamped location; both `~/.claude` and `~/.codex` trees get edited in lock-step.

**Revision 1 — Codex is right that the audit must not default scopes to `.claude/*`.** My independent position said the new `grounding.indexed_scopes` field should *default to the current `.claude/* set when absent*. Codex instead has the framework repo declare its scopes explicitly in `issues/config.yaml` and the deterministic audit *require* `grounding.index` plus `grounding.indexed_scopes` when it runs. Measured against the live code, Codex's shape is the correct one: `DEFAULT_SCOPES` is a `.claude/*` literal baked into the very file we are promoting into the portable payload (`.claude/workflow/scripts/audit-reference-index-drift.ts`). A `.claude/*` default would re-import the exact framework coupling this issue removes — a consumer repo with `grounding.index` set but no `indexed_scopes` would silently scan `.claude/*` directories that may not exist in its layout, a wrong-scope result rather than a clean skip. The promoted script should carry no `.claude/*` literal at all: gate the deterministic audit on **both** `grounding.index` and `grounding.indexed_scopes` being present (skip to LLM-native otherwise), and have this framework repo declare its own `.claude/*` scopes in `issues/config.yaml`. The plumbing already supports this — `scopes` is a threaded parameter throughout, and the `--scope` CLI flag remains the explicit override (`.claude/workflow/scripts/audit-reference-index-drift.ts`). I withdraw the `.claude/* default and adopt Codex's require-explicit-declaration shape.

**Revision 2 — Codex is right on Fork C: promote both now (C1), not just the classifier (C2).** My independent position recommended C2 as the lower-net-complexity path, treating the `lifecycle.ts` ripple as the strongest argument to defer the audit. Codex argues C1 because C2 leaves the most user-visible portability gap — the reference-index drift gate `merge-issue` describes as part of the grounding-aware merge flow — unshipped (`~/.claude/skills/merge-issue/SKILL.md`). Two pieces of live evidence tip this to Codex. First, the seed's own Decision trigger names **both** gates ("runs the reference-index drift audit *and* the merged-root SWEEP classifier from `issues/.scripts/`"), so C2 does not satisfy the seed's stated acceptance, only a subset of it (`issues/open/portable-merge-helpers/planning/plan.md`). Second, my C2 rationale rested on the `lifecycle.ts` ripple being risky, but it is bounded and deterministic: `refresh-init-issues-payload.ts` asserts SHA-256 byte identity to both trees, and the audit's scopes are already a parameter — genericization changes a default source, not surgery (`.claude/workflow/scripts/refresh-init-issues-payload.ts`; `.claude/workflow/scripts/audit-reference-index-drift.ts`). The ripple is coordination cost, not danger. I move my recommendation to C1. C2 survives only as an operator-elected de-risk fallback (ship one verifiable gate now, isolate the config-surface change), not as the default.

**Residual risk I still hold — the `init-issues` stamp list is unenforced.** Codex's checklist correctly updates both `init-issues` "Script Stamp Rules" copies, but neither of us should assume that edit is caught if missed: `docs:check-merge-recipe-coverage` validates both `merge-issue` copies, but nothing machine-checks the two `init-issues` SKILL copies against `PAYLOAD_FILES` (`~/.claude/skills/init-issues/SKILL.md`; `.claude/workflow/scripts/refresh-init-issues-payload.ts`). The `~/.codex` copy is the easy miss. Carry this into implementation as a manual verification step, or consider extending coverage to assert `PAYLOAD_FILES` membership against both stamp lists.

Net: the merged direction is Codex's C1 with the require-explicit-`indexed_scopes` audit shape, the relocation/depth fixes and consumer fan-out we already share, and an explicit manual check on the unenforced `init-issues` stamp lists.

## Addendum Log

- Initial independent planning position written from the imported seed and the grounded live surfaces (`classify-merged-issue-roots.ts`, `audit-reference-index-drift.ts`, `classify-merge-for-docs-review.ts`, `refresh-init-issues-payload.ts`, `lifecycle.ts`, `test-merge-docs-scripts.ts`, `reference-index.md`, `package.json`, `init-issues`/`merge-issue` SKILLs).
- Planning rebuttal addendum written against Codex's independent position; re-grounded against live `audit-reference-index-drift.ts` and `lifecycle.ts` `parseGrounding`. Revised own position toward Codex on the audit scopes shape (no `.claude/* default; require explicit `indexed_scopes`) and on Fork C (C1 over C2, since the seed's decision trigger names both gates).
