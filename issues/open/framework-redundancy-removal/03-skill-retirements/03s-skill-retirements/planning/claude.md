# Position

The brief is execution-grade and the two operator-settled decisions hold up against live code. Both retirees are confirmed dead weight on live contract surfaces: `domain-routing.md:48` still routes "Code review" to `test-review-code`, `delegation.md:38` uses it as the "Wrong/Right" delegation example, `orchestrator.md:49` lists it as the test-category example, and `orchestrator.md:131` carries the `/admin-review-handoff` command row (`.claude/workflow/orchestrator/domain-routing.md`, `.claude/workflow/orchestrator/delegation.md`, `.claude/workflow/orchestrator.md`). `admin-review-handoff` sits in `SPAWN_UTILITY_ALLOWLIST` at `spawn-gate.ts:41-45` alongside two live admin utilities (`.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`).

The remaining consultant fork resolves cleanly from live evidence:

1. **Spawn-gate test adjustment is a no-op.** `test-spawn-gate-rule.ts` imports `SPAWN_UTILITY_ALLOWLIST` but asserts membership only for `admin-project-status` and rejection of a near-match; no test pins `admin-review-handoff` or the full set (`.claude/hooks/tests/test-spawn-gate-rule.ts:16,354-355`). Removing the allowlist entry needs no test edit — `bun run hooks:verify` is the confirmation, not a code change.
2. **Fixture swap to `test-verify` is mechanically safe.** The pretool-skill baseline cases only need a framework skill name the registry resolves; they assert handoff-gating exit codes, not skill semantics (`.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json`). A grep of `.claude/hooks/infrastructure/enforcement/rules/` finds no branch on `disable-model-invocation`, so `test-verify`'s `disable-model-invocation: true` frontmatter does not change fixture meaning (`.claude/hooks/infrastructure/enforcement/rules/`).
3. **Example replacements should reuse live routed skills, not invent pairings.** `test-audit-deliverable` is a routed testing-domain owner in the same table (`.claude/workflow/orchestrator/domain-routing.md:46`), making it the natural drop-in for both example slots.

One index drift found: the brief cites `reference-index.md:52,197`; the live rows are 54 and 202 (`.claude/docs/reference-index.md:54,202`). Same rows, shifted line numbers — carry the correction into synthesis.

# Recommended Direction

Adopt the brief's four workstreams as written, resolving the open fork as:

- `delegation.md:38`: change "Spawn `test-review-code`" to "Spawn `test-audit-deliverable`" — the row's point is "delegate specialist test work," and `test-audit-deliverable` is the live general-QA domain owner. Do not use `test-verify` here: it is `disable-model-invocation: true` and handoff-driven (`.claude/skills/test-verify/SKILL.md`), which the same table's later rows treat as a separate delegation lane; using it as the plain-spawn example would contradict the table's own taxonomy.
- `orchestrator.md:49`: drop `test-review-code` from the test-category example list, leaving `test-audit-deliverable`. Minimal edit; other category rows carry one to three examples, so a single example is in-pattern (`.claude/workflow/orchestrator.md:43-50`).
- `spawn-gate.ts`: delete the `'admin-review-handoff'` line from `SPAWN_UTILITY_ALLOWLIST`; no test edit required. Verification is `bun run hooks:verify` plus `hooks:typecheck`.
- Domain-routing row: remove the "Code review" row entirely per the operator-settled decision; do not add a prose note about global-lifecycle ownership, since the table lists only skill-routed domains and the acceptance criterion accepts unrouted as an outcome.

Sequence the pass as Workstream C (fixtures/tests) → B (orchestrator/enforcement) → A (folder deletion) → D (docs), so `hooks:verify` stays runnable at each step and the skill folders are deleted only after nothing executable references them.

# Risks

- **Sentence-carrying references in live skills.** `meta-create-skill/subroutines/phases/whole-skill-default.md` and `test-audit-deliverable/libraries/rules/testing.md` use `test-review-code` inside instructive prose; deleting whole sentences could remove a rule, not just an example. Mitigation: substitute a live skill name where the sentence teaches a pattern; delete only where the sentence exists solely to name the retiree.
- **Registry/canonicalization tests use the name as data.** `test-registry-path-normalization.ts:233,342,379` and `test-normalize-agent-canonicalization.ts:20,33-34` resolve the name against the real skill registry, so folder deletion breaks them unless the swap lands in the same change (`.claude/hooks/tests/test-registry-path-normalization.ts`).
- **Doc drift during the pass.** `reference-index.md` line numbers already drifted since materialization; re-grep every purge target at execution time rather than trusting recorded line numbers.
- **`admin-pre-update-check` mention.** The purge there must not touch update-chain behavior — it is an inherited preservation constraint, and the mention is incidental.

# Simpler Alternative

Stub retirement — delete the folders and routing rows but leave fixtures naming a nonexistent skill — is not viable: the pretool-skill fixtures gate on the framework skill registry, so a dead name changes their meaning from "framework skill blocked without handoff" to "non-framework passthrough," silently weakening enforcement coverage. The brief's full purge is already the simplest correct shape. The only simplification I add is recognizing the spawn-gate test change as a no-op, shrinking Workstream B.

# Checklist

- [ ] Retarget the eight harness fixtures to `test-verify`; run `bun run hooks:verify`.
- [ ] Swap the name in `test-registry-path-normalization.ts` and `test-normalize-agent-canonicalization.ts`; update `context-loading-coverage.md`.
- [ ] Remove `domain-routing.md` "Code review" row; swap `delegation.md:38` example to `test-audit-deliverable`; trim `orchestrator.md:49` example list; delete `orchestrator.md:131` command row.
- [ ] Delete `'admin-review-handoff'` from `SPAWN_UTILITY_ALLOWLIST`; confirm no test edit needed via `hooks:verify`.
- [ ] Delete both skill folders.
- [ ] Purge doc mentions (six docs, two skill-internal references, `admin-pre-update-check`, `reference-index.md` rows 54 and 202 — re-grep at execution time).
- [ ] Final repo-wide scan excluding `issues/` returns zero matches for either name; `hooks:typecheck` and `hooks:verify` green.

## Rebuttal Addendum

Codex's independent position is strong on the surfaces I under-verified, and I concede three of its points outright; I hold my ground on one and refine a shared point.

**Conceded: fixture retargeting is not a mechanical name swap.** My position called the `test-verify` swap "mechanically safe" based on `pretool-skill-baseline.json`, which carries only skill names. Codex is right that the task fixtures carry full `test-review-code` handoff payloads — `review_paths`, `review_scope`, and deliverable paths sit in `pretool-task-baseline.json:25-35` — so valid-handoff fixtures must be rewritten to `test-verify`'s schema (`phase_handoff_path` required input, log-only output per its frontmatter), and invalid-handoff fixtures must stay intentionally invalid (`.claude/hooks/tests/harness/fixtures/pretool-task-baseline.json`; `.claude/skills/test-verify/SKILL.md`). This supersedes my "keep exact meaning via name swap" framing: the fixtures' *tested branches* are what must be preserved, not their payload text.

**Conceded: regenerate `context-loading-coverage.md`, do not hand-edit it.** The scanner `scan-context-loading.ts` owns that inventory and it enumerates skills from the live folder tree, so regeneration after folder deletion is the correct move; my checklist's "update references" wording was the weaker instruction (`.claude/hooks/tests/scan-context-loading.ts`; `.claude/hooks/tests/context-loading-coverage.md`).

**Conceded: the `admin-pre-update-check` mention is stale brief inventory.** A fresh scan of `.claude/skills/admin-pre-update-check/` finds no match for either retiree, so the brief's purge item there resolves to nothing; implementation should work from a fresh bounded scan rather than editing a protected update-chain skill on a dead pointer (`.claude/skills/admin-pre-update-check/`). This is a Doc/Code tension the synthesis must record against the brief.

**Held: replace the delegation mistake row, do not delete it.** Codex would delete the first `Common Delegation Mistakes` row entirely. The row's lesson — "orchestrator must not run specialist test work directly" — remains a real mistake after retirement; only the named remedy is dead. Deleting the row removes the table's only testing-domain entry while `domain-routing.md` still routes testing domains to `test-audit-deliverable`, so swapping the remedy to `Spawn `test-audit-deliverable`` keeps the guidance live at the cost of a one-word edit (`.claude/workflow/orchestrator/delegation.md`, `## Common Delegation Mistakes`; `.claude/workflow/orchestrator/domain-routing.md`, `## Testing Domains`).

**Accepted with agreement on the boundary: `test-verify, test-audit-deliverable` as the category examples.** My position kept `test-audit-deliverable` alone; Codex's pairing preserves the row's current two-example shape, and the category table's example column is a name inventory, not a spawn-semantics claim, so `test-verify`'s `disable-model-invocation: true` lane does not mislead there (`.claude/workflow/orchestrator.md`, `## Skill-Category Mapping`). My caution about `test-verify` stands only where spawn semantics are implied — the delegation table and the routing table — and Codex independently reached the same boundary: neither of us routes code review to `test-verify`.

Net: adopt Codex's fixture-schema, coverage-regeneration, and stale-mention corrections; keep my delegation-row replacement; both sides already agree the routing row is removed with no successor, the allowlist entry needs no test edit, and no shim or replacement skill is created.

**Round 2 (operator-requested deeper debate, answering Codex's rebuttal):**

- **Delegation row — I accept Codex's narrowed rewrite and drop my name-only substitution.** Codex is right that swapping only the skill name would falsely crown `test-audit-deliverable` owner of *all* "specialist test work" when its live scope is deliverable QA audit specifically — its frontmatter description validates deliverables against specifications, and `domain-routing.md` assigns it only that domain (`.claude/skills/test-audit-deliverable/SKILL.md`, `description`; `.claude/workflow/orchestrator/domain-routing.md`, `## Testing Domains`). Codex's fallback rewrite — both cells narrowed to "Orchestrator audits a deliverable directly" / "Spawn `test-audit-deliverable`" — satisfies my round-1 concern (keep a live testing-delegation lesson in the mistake table) without the false ownership transfer. That narrowed rewrite is my recommended merged shape; row deletion remains an acceptable second choice.
- **Category example — no remaining disagreement; the fork dissolved by cross-concession.** Codex's rebuttal accepts my single `test-audit-deliverable`; my rebuttal accepted Codex's `test-verify, test-audit-deliverable` pairing. Both are valid; synthesis should pick the single-example form as the smallest edit and treat the choice as cosmetic (`.claude/workflow/orchestrator.md`, `## Skill-Category Mapping`).
- **Fixture schema rule — Codex's mechanism citation verified live.** `validateInputsAgainstManifest` (line 789), `validateVerifiedInputs` (line 843), and `validateHandoffSchema` (line 1353) exist and are wired exactly as Codex describes, so a name-only fixture rename would fail manifest validation before reaching each fixture's tested branch; the schema-coherent rewrite rule is confirmed as the merged plan's requirement (`.claude/hooks/validation/validate-handoff-schema.ts`, `validateInputsAgainstManifest`, `validateVerifiedInputs`, `validateHandoffSchema`).
- **Index drift framing — accepted.** The live `reference-index.md` rows accurately describe the retiring skill folders; the drift is in the brief's frozen line numbers, not the index. Synthesis should cite the rows by the `## Skills` heading and path, not by line number (`.claude/docs/reference-index.md`, `## Skills`).

No open disagreements remain between the two consultant files after this round.

## Addendum Log

- 2026-07-17: Scaffold created at series materialization; independent position pending.
- 2026-07-20: Independent planning position written from the phase brief and live surfaces; open fork resolved (test-audit-deliverable for examples, spawn-gate test change is a no-op, test-verify fixture swap confirmed safe); reference-index line drift (52/197 → 54/202) recorded for synthesis.
- 2026-07-20: Rebuttal addendum written against Codex's independent position; conceded fixture-schema rewrite, coverage regeneration, and stale admin-pre-update-check mention; held the delegation-row replacement.
- 2026-07-20: Round 2 (operator-requested) answering Codex's rebuttal; adopted the narrowed delegation-row rewrite, dissolved the category-example fork, verified the handoff-schema mechanism, accepted the locator-drift framing; no open disagreements remain.
