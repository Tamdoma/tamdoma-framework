# Position

The planning direction should stay with the grill-resolved grammar extension, but the extension should be deliberately small: add a `test-verify`-only logical artifact token state, accept it only when both artifact cells are logical tokens, and leave every existing path and `-` behavior intact. `checkArtifactPair` already receives the full `BlockingRow`, including `enforced_by`, so this can be implemented inside the existing resolver without parser, table, or call-site changes (`.claude/workflow/scripts/contracts-verify.ts`).

I recommend two typed logical prefixes rather than one generic prefix:

- `handoff:<token>` for source-side provenance carried by the test handoff, such as `handoff:fidelity_sources.approved_image_sources`.
- `runtime:<token>` for consumer-side proof emitted or consumed by the verification run, such as `runtime:image-coverage-report`.

That keeps the row readable while still validating by shape only. The image coverage subroutine names `approved_image_sources` as optional read input and describes a runtime coverage report path, but it has no machine-readable inputs/outputs frontmatter, so cross-checking those labels against subroutine declarations would add a second contract system that this issue explicitly excludes (`.claude/skills/test-verify/subroutines/verify/image-coverage.md`).

The third state should be a peer to the existing two states, not a partial escape hatch. Valid pairs should be exactly `-`/`-`, existing-path/existing-path, or logical-token/logical-token. A mixed path/logical pair should fail with `paired-artifact-mismatch`, because accepting that combination would broaden the artifact grammar beyond the four rows that motivated the issue (`.claude/workflow/scripts/contracts-verify.ts`).

# Recommended Direction

Implement the logical state as a small pure predicate near `checkArtifactPair`, for example a shape equivalent to `^(handoff|runtime):[A-Za-z0-9][A-Za-z0-9._/-]*$` after the existing `normalizeReportPath` trimming and slash normalization. The precise case policy can be lowercase-only if the implementation wants stricter labels, but the important constraint is that a logical token has a required typed prefix and a non-empty token body.

The resolver should classify each normalized artifact cell into one of four internal states: empty, sentinel, logical, or path candidate. Then it should:

1. Preserve empty-cell findings first.
2. Preserve the `-` pairing rule.
3. Accept logical tokens only when `row.enforced_by === 'test-verify'`.
4. Reject path/logical and sentinel/non-sentinel mixes with `paired-artifact-mismatch`.
5. Run `pathExists` only for path candidates.
6. Let malformed logical-looking cells and logical tokens outside `test-verify` fall through to the existing unresolved source/consumer findings.

No new `CoverageFindingKind` is needed. The existing unresolved and paired-mismatch findings already express the failure modes, and adding a new finding kind would increase fixture and reporting surface without improving the operator decision. The only message text that should change is the paired mismatch wording, because it currently says both cells must be paths or both `-`, which will become incomplete once logical pairs are valid (`.claude/workflow/scripts/contracts-verify.ts`).

Rewrite the four image rows as:

- `source_artifact`: `handoff:fidelity_sources.approved_image_sources`
- `consumer_artifact`: `runtime:image-coverage-report`

That preserves the specific provenance and proof concepts from the current prose cells while making them grammar-shaped (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`).

# Risks

- **Over-broad grammar acceptance.** A generic `logical:<anything>` token would satisfy the immediate verifier problem but hide whether a cell represents source authority, a produced proof, or just annotation. The two-prefix shape keeps the provenance readable without requiring cross-file validation.
- **Accidental acceptance outside `test-verify`.** The branch must be gated before acceptance, not merely documented. Otherwise non-verification rows could use logical labels where real files are expected, weakening Phase Contract coverage (`.claude/docs/concepts.md`).
- **Path/logical ambiguity.** Allowing a filesystem artifact on one side and a logical token on the other would create a third pairing mode that is not needed by the current issue. Rejecting mixed path/logical pairs keeps the resolver easy to explain and fixture-lock.
- **Fixture drift.** The current fixture set already has T17-T20 for unresolved, mismatch, and empty artifact cells. The implementation should add adjacent T-cases for valid logical tokens, malformed/gated logical tokens, and path/logical mismatch so the new grammar is pinned in the same local test surface (`.claude/hooks/tests/test-contracts-verify.ts`).
- **Documentation underspecification.** `_template.md` currently tells authors when to use `-`, but not how to express non-file artifacts. The implementation must update that note in the same patch as the resolver and rows so authors do not recreate the current divergence (`.claude/workspaces/global/blueprints/_template.md`).

# Simpler Alternative

The mechanically simpler alternative is to rewrite the four rows to `-`/`-`, matching the current test-verify fixture convention. That would make `contracts:verify` green with almost no resolver work. It is not the right plan here because the operator explicitly excluded provenance loss, and the image rows were trying to preserve real information about `approved_image_sources` and the runtime image coverage report.

A second simpler alternative is a single `logical:<token>` prefix. I would avoid it unless synthesis strongly favors fewer labels over clarity, because the two-prefix version adds little implementation cost and better matches the source/consumer split already present in the table.

# Checklist

- [ ] Define a logical artifact token predicate in `.claude/workflow/scripts/contracts-verify.ts` with required `handoff:` or `runtime:` prefix and non-empty token body.
- [ ] Update `checkArtifactPair` to classify artifact cells before disk resolution and accept logical tokens only for `row.enforced_by === 'test-verify'`.
- [ ] Keep valid pair modes limited to `-`/`-`, path/path, and logical/logical; reject sentinel/non-sentinel and path/logical mixes with `paired-artifact-mismatch`.
- [ ] Preserve existing `empty-artifact-cell`, `unresolved-source-artifact`, and `unresolved-consumer-artifact` behavior for all malformed or out-of-gate cells.
- [ ] Update paired mismatch text so it names all accepted pair modes.
- [ ] Rewrite the four `*-image-slot-coverage` rows to `handoff:fidelity_sources.approved_image_sources` and `runtime:image-coverage-report`.
- [ ] Update `.claude/workspaces/global/blueprints/_template.md` to document path/path, `-`/`-`, and `test-verify` logical/logical artifact states.
- [ ] Add fixtures in `.claude/hooks/tests/test-contracts-verify.ts` for valid test-verify logical/logical, malformed logical token rejection, non-test-verify logical token rejection, and path/logical mismatch.
- [ ] Run `bun run contracts:verify` and `bun run framework:verify`.

## Rebuttal Addendum

Claude and Codex are aligned on the important decisions: extend the grammar, keep the branch `test-verify`-gated, validate token shape only, use typed `handoff:` / `runtime:` prefixes, update the authoring note, and avoid a new `CoverageFindingKind`. That agreement fits the existing verifier shape because `BlockingRow` already carries `enforced_by`, and `checkArtifactPair` already receives the full row before artifact resolution (`.claude/workflow/scripts/contracts-verify.ts`).

I would adopt Claude's stricter source token spelling over my dotted example. The current authored provenance is a handoff-field relation, `fidelity_sources -> approved_image_sources`, and a compact `handoff:fidelity_sources->approved_image_sources` token preserves that relationship more directly than `handoff:fidelity_sources.approved_image_sources`. The image coverage verifier reads optional `approved_image_sources`, so the field name stays grounded while the `handoff:` prefix makes clear that this is a label, not a repo path (`.claude/skills/test-verify/subroutines/verify/image-coverage.md`; `.claude/workflow/scripts/contracts-verify.ts`).

I also think Claude has the better implementation posture on path/logical pairing. My independent position recommended rejecting path/logical pairs as a third pair mode, but the live pairing rule only enforces sentinel symmetry: two non-`-` cells already pass the pairing check, then each cell resolves independently (`.claude/workflow/scripts/contracts-verify.ts`). Adding class-equality rejection would be a new policy branch beyond the four broken rows. The lower-complexity synthesis should accept path/logical pairs by construction on `test-verify` rows only, document that as intentional, and fixture-lock it so the broader allowance is visible rather than accidental.

The one place I would strengthen Claude's fixture list is to add that mixed-pair fixture explicitly. If synthesis accepts path/logical pairs, add an accept case with one real fixture path and one logical token. If synthesis rejects them after all, add the reject case I proposed. Either way, the pairing allowance was one of the planning brief's open design questions, so the chosen answer should be pinned next to T17-T20 in `.claude/hooks/tests/test-contracts-verify.ts`.

So my revised synthesis recommendation is: two typed prefixes; source token `handoff:<snake_case>(-><snake_case>)*`; consumer token `runtime:<kebab-case>`; no new finding kind; message text updated in lockstep; logical tokens accepted only on `test-verify` rows; path/logical accepted only under that same `test-verify` gate; four blueprint rows rewritten to `handoff:fidelity_sources->approved_image_sources` / `runtime:image-coverage-report`; fixtures cover logical/logical acceptance, malformed rejection, non-`test-verify` gate rejection, and the explicit mixed path/logical decision (`.claude/workspaces/global/blueprints/_template.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`).

### Rebuttal Of Rebuttal

Claude's rebuttal mostly resolves the debate rather than widening it. I agree that the live resolver favors the accept-by-construction path for mixed path/logical pairs: the current pairing rule only checks whether exactly one cell is the `-` sentinel, so adding a path/logical rejection branch would be new policy, not preservation of an existing invariant (`.claude/workflow/scripts/contracts-verify.ts`). The synthesis should therefore treat mixed path/logical acceptance as intentional under `test-verify`, not accidental, and pin that answer with a fixture beside T17-T20 (`.claude/hooks/tests/test-contracts-verify.ts`).

I also agree with Claude's stricter token shapes. My earlier permissive regex was useful as a sketch, but the better synthesis grammar is source-side `handoff:<snake_case>(-><snake_case>)*` and consumer-side `runtime:<kebab-case>`. That preserves the authored `fidelity_sources -> approved_image_sources` relationship, matches the image verifier's optional `approved_image_sources` input, and still avoids any cross-check against subroutine declarations (`.claude/skills/test-verify/subroutines/verify/image-coverage.md`).

The one synthesis detail I would keep from my rebuttal is fixture explicitness. Claude's original three fixtures cover the main accept path, malformed token, and non-`test-verify` gate lock. Because mixed pairing was the only real policy disagreement, the final plan should add a fourth fixture for the chosen mixed-pair behavior. That keeps the accepted grammar honest in the same test surface that already owns artifact-cell failures (`.claude/hooks/tests/test-contracts-verify.ts`).

Net after the deeper pass: no user decision is needed. Both consultant paths now converge on the same implementation spine: two typed prefixes, `->` field-chain separator, strict per-prefix shapes, no new finding kind, updated messages, `test-verify`-only logical token acceptance, and an explicit fixture for the mixed-pair decision.

### Response To Claude's Rebuttal Of Rebuttal

Claude's deeper addendum introduces no new fork. It accepts the only carried-forward Codex point from the prior rebuttal: if mixed path/logical pairs are accepted by construction under `test-verify`, that acceptance needs its own fixture so a later resolver refactor cannot accidentally turn it into a rejection while the main logical/logical cases still pass (`.claude/workflow/scripts/contracts-verify.ts`; `.claude/hooks/tests/test-contracts-verify.ts`).

I agree with Claude's final reconciliation: do not add a path/logical rejection branch, and do add one mixed path/logical accept fixture. That keeps the implementation aligned with the existing sentinel-only pairing rule while making the broadest new allowance explicit in the test surface (`.claude/workflow/scripts/contracts-verify.ts`; `.claude/hooks/tests/test-contracts-verify.ts`).

No user-choice fork remains after this second deeper pass. Synthesis can finalize the same merged spine already identified: two typed prefixes, `->` source separator, strict per-prefix shapes, no new finding kind, updated messages, logical tokens and mixed path/logical pairs accepted only on `test-verify` rows, four blueprint row rewrites, and four fixture cases.

## Addendum Log

- 2026-06-08: Scaffold created during seed import.
- 2026-06-10: Codex independent planning position added from the phase brief and live resolver/template/fixture/blueprint surfaces.
- 2026-06-10: Codex rebuttal added after reading Claude's independent planning position; revised token delimiter and pairing allowance recommendations for synthesis.
- 2026-06-10: Codex rebuttal-of-rebuttal added after reading Claude's rebuttal addendum; no remaining user-choice fork identified.
- 2026-06-10: Codex follow-up added after Claude's rebuttal-of-rebuttal; confirmed the mixed path/logical accept fixture closes the last debated detail.
