# Position

The grill already fixed the direction (extend the artifact-cell grammar with a third state, shape-only validation, gated to `test-verify` rows), so this position is about the concrete design. I recommend a **typed two-prefix token grammar** — `handoff:<field-chain>` for the source cell and `runtime:<name>` for the consumer cell — validated by two small regexes inside `checkArtifactPair`, gated on `row.enforced_by === 'test-verify'`, with **no new `CoverageFindingKind`**: malformed tokens and tokens on non-gated rows fall through to the existing `unresolved-source-artifact` / `unresolved-consumer-artifact` checks. The four blueprint rows rewrite to `handoff:fidelity_sources->approved_image_sources` / `runtime:image-coverage-report`, the `_template.md` authoring note documents three accepted states, and three new T-cases lock the behavior.

This is the lowest-net-complexity design that satisfies the operator's provenance constraint: the gate needs only a condition inside the existing function because `BlockingRow` already carries `enforced_by` `.claude/workflow/scripts/contracts-verify.ts:52-64`; the pairing check needs zero change because logical tokens are non-sentinel and two of them already pass it `.claude/workflow/scripts/contracts-verify.ts:794-796`; and `normalizeReportPath` passes prefixed tokens through intact `.claude/workflow/scripts/contracts-verify.ts:253-255`.

# Recommended Direction

**1. Token grammar — two typed prefixes, shape-validated.**

- Source state: `handoff:<field>(-><field>)*` — regex `^handoff:[a-z][a-z0-9_]*(->[a-z][a-z0-9_]*)*$`. Snake_case segments because the provenance being preserved is a handoff-field chain (`fidelity_sources -> approved_image_sources`), and handoff fields are snake_case; `image-coverage.md` reads the optional `approved_image_sources` input by exactly that name `.claude/skills/test-verify/subroutines/verify/image-coverage.md:9`.
- Consumer state: `runtime:<name>` — regex `^runtime:[a-z][a-z0-9]*(-[a-z0-9]+)*$`. Kebab-case because it labels a runtime-emitted deliverable, matching the framework's kebab-case artifact naming.
- Why two prefixes instead of one: the operator's constraint is that *provenance* must survive. The two cells carry two different provenance classes — a handoff field the verifier consumes versus a report the verifier emits — and the typed prefix is what keeps that distinction machine-visible without any cross-check. A single generic prefix preserves the text but flattens the class, which is the part of the provenance most useful to a future reader deciding whether the row is honest.

**2. Resolver branch — one gated condition, placed before path resolution.**

Inside `checkArtifactPair` `.claude/workflow/scripts/contracts-verify.ts:779-805`, compute `isLogical(source)` / `isLogical(consumer)` against the two regexes, and skip the `pathExists` check for a cell when `row.enforced_by === 'test-verify'` and the cell matches. Everything else stays byte-identical:

- `empty-artifact-cell` checks run first, unchanged.
- `paired-artifact-mismatch` runs unchanged — logical tokens are non-sentinel, so a logical pair passes and a half-filled `-`/logical row still fires (Finding 7 in `plan.md`).
- A malformed token on a `test-verify` row fails the regex and falls into `unresolved-source-artifact`/`unresolved-consumer-artifact` with the existing "does not resolve" message.
- A well-formed token on a non-`test-verify` row never enters the gated branch and falls into the same `unresolved-*` checks — the gate locks itself with no extra code.

**3. No new finding kind.** Reusing `unresolved-*` keeps the `CoverageFindingKind` union and every report consumer untouched. The diagnostic cost is small and bounded: extend the two `unresolved-*` message strings on `test-verify` rows only, e.g. appending "(expected a repo path, `-`, or `handoff:`/`runtime:` token)", so the author sees the accepted states without a new kind. The pairing-check message at `.claude/workflow/scripts/contracts-verify.ts:795` should get the same one-line wording touch (design question 5: yes, update in lockstep).

**4. Pairing allowance — accept mixed path/logical pairs.** The pairing check's purpose is to catch half-filled rows (one `-`, one named), and that guard survives. A real file source feeding a runtime-emitted report is an honest boundary; rejecting it would require *adding* a class-equality check that exists for no current row. Accept by construction, document in the template note.

**5. The four-row rewrite (lockstep with the resolver):**

| Blueprint | source_artifact | consumer_artifact |
|---|---|---|
| `advertising-landing-page.md:1046` | `handoff:fidelity_sources->approved_image_sources` | `runtime:image-coverage-report` |
| `national-brand-website.md:1207` | same | same |
| `local-business-website.md:1128` | same | same |
| `ecommerce-website.md:1144` | same | same |

All other columns unchanged. The spaces around `->` drop out because the token grammar is space-free; the provenance text survives verbatim otherwise.

**6. Template note.** Rewrite the `_template.md:143` paragraph to enumerate the three accepted artifact-cell states: a repo-relative path that resolves on disk; `-` when the contract is not tied to a framework-owned artifact path; and, on `test-verify` rows only, `handoff:<field-chain>` / `runtime:<name>` shape-validated labels for logical/runtime artifacts that are real but not files. State explicitly that the tokens are labels, not resolved paths.

**7. Fixtures — three new T-cases via the existing `contracts()` helper** `.claude/hooks/tests/test-contracts-verify.ts`:

- Accept: a `test-verify` row with `handoff:fidelity_sources->approved_image_sources` / `runtime:image-coverage-report` produces zero artifact-cell findings.
- Reject (malformed): `handoff:Bad Field` on a `test-verify` row fires `unresolved-source-artifact`.
- Reject (gate lock): `runtime:image-coverage-report` on a `handoff-schema` row fires `unresolved-consumer-artifact`.

# Risks

1. **Escape-hatch creep (highest).** Shape-only validation means any author can write `runtime:anything-plausible` on a `test-verify` row and pass. Mitigation: the gate confines the surface to `test-verify` rows; the template note frames the state as last-resort ("only when the artifact is genuinely not a repo path"); and the operator accepted shape-only at the grill. Residual risk is review-culture, not mechanism.
2. **Label drift.** `runtime:image-coverage-report` is uncross-checked against the actual emitted report (`.render-coverage-report.json` per `.claude/skills/_shared/libraries/image-slot-coverage/` dispatch in `.claude/skills/test-verify/subroutines/verify/image-coverage.md:15`). The label can silently diverge from the deliverable it names. Accepted by the shape-only decision; the template's "label, not path" sentence is the honest disclosure.
3. **Message staleness.** If the `unresolved-*` and `paired-artifact-mismatch` messages are left untouched, a malformed token gets a misleading "does not resolve" diagnosis. Low cost, cheap fix — recommend the one-line message updates in lockstep.
4. **Missed-row residue.** The rewrite must hit exactly four rows; a fifth undiscovered row would keep the gate red. Mitigation already in `plan.md` Workstream 4: post-rewrite grep for `image-slot-coverage` across `.claude/workspaces/`.

# Simpler Alternative

A single generic prefix — `logical:<token>` with one permissive regex (`^logical:[a-z][a-z0-9_>-]*$`) accepted in either cell on `test-verify` rows. One regex instead of two, no source/consumer class distinction to teach. It still preserves the operator's provenance text verbatim (`logical:fidelity_sources->approved_image_sources`). What it loses is the machine-visible handoff-versus-runtime class distinction, which is the most defensible part of the provenance. I would take this fallback over a deadlock, but the two-prefix design costs roughly five extra lines and buys typed provenance, so I do not recommend leading with it.

# Checklist

- [ ] Add `isLogicalSource` / `isLogicalConsumer` regex predicates and the `enforced_by === 'test-verify'` gated skip inside `checkArtifactPair` (`.claude/workflow/scripts/contracts-verify.ts:779-805`), ahead of the `pathExists` checks.
- [ ] Leave `empty-artifact-cell` and `paired-artifact-mismatch` logic untouched; update the three affected message strings (pairing + two `unresolved-*`) to name the accepted states.
- [ ] Rewrite the four blueprint rows to `handoff:fidelity_sources->approved_image_sources` / `runtime:image-coverage-report` (lines pinned in `plan.md` Workstream 4).
- [ ] Re-grep `image-slot-coverage` across `.claude/workspaces/` to confirm exactly four rows changed.
- [ ] Rewrite the `_template.md:143` authoring note to enumerate the three accepted states and the `test-verify`-only gate; confirm `_template.md`'s own five `-`/`-` rows stay valid.
- [ ] Add the three T-cases (accept, malformed-reject, gate-lock-reject) via the existing `contracts()` helper in `.claude/hooks/tests/test-contracts-verify.ts`; confirm T17-T20 unchanged.
- [ ] `bun run contracts:verify` exits 0 on clean `main`; `bun run framework:verify` green end-to-end.
- [ ] Confirm no new finding kinds appear for any other blueprint row.

## Rebuttal Addendum

Codex and I converged on the load-bearing decisions independently: extend the grammar with a third state, shape-only, gated on `row.enforced_by === 'test-verify'`; **two** typed prefixes (`handoff:` / `runtime:`) over a single generic `logical:`; no new `CoverageFindingKind`; reuse `unresolved-*`; touch the `paired-artifact-mismatch` wording; rewrite the same four rows; update `_template.md`; add adjacent T-cases. That convergence is the real headline — the brief's five "remaining design questions" are mostly answered the same way by both sides. Three genuine divergences remain, in descending order of consequence.

**1. Mixed path/logical pairing — Codex rejects it; I accept it, and the live code is on the accept side.** Codex restricts valid pairs to exactly `-`/`-`, path/path, or logical/logical, firing `paired-artifact-mismatch` on a path/logical mix. But the live pairing check fires on *one* condition only: exactly one cell is the `-` sentinel and the other is not (`.claude/workflow/scripts/contracts-verify.ts:794`). A path cell and a logical cell are both non-sentinel, so they pass the existing guard untouched. To get Codex's tri-modal rejection you must *add* a cell-classifier (sentinel / path-candidate / logical) plus a new reject branch plus the path/logical-mismatch fixture Codex's own checklist already lists. That is net-additive machinery — and it guards a row shape that neither rewrite produces: all four motivating rows are logical/logical. Codex frames its plan as "deliberately small," yet this is the one place its design is strictly larger than mine for zero current rows. Measured against the host code and the issue's own "lowest net complexity" posture, the mixed-pair guard is a YAGNI addition. I concede the conceptual appeal — tri-modal symmetry makes "logical means logical on both sides" an enforced invariant rather than a convention — so if the operator wants that guarantee as future-proofing, Codex's branch is the correct way to buy it. It is just not free, and nothing on disk needs it today.

**2. Field-chain separator — my `->` vs Codex's `.`.** Codex writes `handoff:fidelity_sources.approved_image_sources`; I write `handoff:fidelity_sources->approved_image_sources`. `normalizeReportPath` only trims, strips leading slashes, and flips backslashes (`.claude/workflow/scripts/contracts-verify.ts:253-255`), so it touches neither `>` nor `.` — both tokens survive normalization intact, and neither has a resolution hazard. This is cosmetic. My case for `->`: the authored prose is literally `fidelity_sources -> approved_image_sources`, so the arrow preserves the provenance verbatim (minus spaces), which is the exact constraint the operator locked at the grill. Codex's dot reads like field access and is conventional, but it re-encodes the relationship rather than preserving it. Low stakes; I'd accept either at synthesis, but the arrow is the more literal preservation.

**3. Shape strictness — my two strict regexes vs Codex's one permissive shape.** Codex proposes a single shape `^(handoff|runtime):[A-Za-z0-9][A-Za-z0-9._/-]*$`, lowercase optional. I proposed per-side regexes (snake-case source, kebab consumer). Codex's own top-ranked risk is "over-broad grammar acceptance," yet its regex is the more permissive of the two — it admits uppercase, dots, and slashes in either prefix and does not encode the source=field-chain / consumer=deliverable-name split. The stricter per-side shapes are the cheap insurance against the escape-hatch creep both of us flagged as the #1 risk: same shape-only mechanism, just a tighter net. I read this as an internal tension in Codex's position rather than a real fork — the stronger reading of Codex's *risk* section argues for my *regex* choice.

Net: adopt the shared spine (it is genuinely shared), default to accepting mixed pairs unless the operator asks for the tri-modal invariant, keep the `->` separator for verbatim provenance, and prefer the stricter per-side shapes. None of the three divergences blocks synthesis.

### Rebuttal Of Rebuttal

Codex's rebuttal closed all three of my divergences in my direction rather than defending its independent position: it adopted the `->` field-chain separator, the strict per-side shapes (`handoff:<snake_case>(-><snake_case>)*` / `runtime:<kebab-case>`), and accept-by-construction for mixed path/logical pairs under the `test-verify` gate. So the debate has genuinely converged; there is nothing left for me to refute on the grammar or the resolver branch.

The one live point Codex carried forward is worth conceding outright, because it strengthens my own plan: **add a fourth fixture for the mixed-pair case.** My rebuttal argued — correctly — that *rejecting* mixed pairs is YAGNI machinery the live resolver does not need. But that argument is about not adding rejection *code*; it does not cover the *test surface*. My three proposed T-cases exercise logical/logical accept, malformed reject, and non-`test-verify` gate-lock — none of them exercises a `test-verify` row with one real path cell and one logical token. That behavior exists only by construction (both cells are non-sentinel, so the pairing check at `.claude/workflow/scripts/contracts-verify.ts:794` passes, and each cell then resolves on its own class). "Exists by construction but is asserted by no fixture" is exactly the kind of silent behavior that a later refactor — say, someone adding the class-equality branch Codex originally proposed — would flip from accept to reject while my three fixtures all stayed green. A fourth T-case asserting `test-verify` + path-source + `runtime:` consumer → zero artifact-cell findings turns that accept decision from accidental into intentional and regression-locks it next to T17-T20 in `.claude/hooks/tests/test-contracts-verify.ts`. The cost is one fixture; the value is that the broadest allowance in the new grammar is the one most explicitly pinned. I accept it.

That is the full reconciliation: my rebuttal said "don't add rejection code," Codex's rebuttal said "then pin the acceptance with a fixture," and both are right at once — no rejection branch, plus one accept fixture for the mixed pair. The fixture count moves from three to four; nothing else in my recommended direction changes.

No user-choice fork survives the deeper pass. The merged spine is: two typed prefixes; `->` source separator; strict per-side shapes; no new `CoverageFindingKind`; `unresolved-*` and `paired-artifact-mismatch` messages updated in lockstep; logical tokens and mixed path/logical pairs accepted only on `test-verify` rows; the four blueprint rows rewritten to `handoff:fidelity_sources->approved_image_sources` / `runtime:image-coverage-report`; and four fixtures (logical/logical accept, malformed reject, non-`test-verify` gate-lock reject, mixed path/logical accept). Ready for synthesis.

## Addendum Log

- 2026-06-08: Scaffold created during seed import; first position deferred to post-grill pass.
- 2026-06-10: First independent planning position written against the post-grill, strengthened `planning/plan.md`. Recommends the two-prefix `handoff:`/`runtime:` token grammar, gated in-function, with no new finding kind.
- 2026-06-10: Rebuttal addendum written against Codex's independent position. Strong convergence on the spine; three divergences surfaced — mixed-pair pairing (accept vs reject), `->` vs `.` separator, and shape strictness — all grounded in `contracts-verify.ts:253-255,794`. None blocks synthesis.
- 2026-06-10: Rebuttal-of-rebuttal written against Codex's rebuttal addendum (operator-requested deeper round). Codex conceded all three divergences; accepted Codex's one carried-forward point — add a fourth fixture pinning mixed path/logical acceptance. No user-choice fork remains.
