# Implementation Brief

Imported seed: `issues/open/lens-closure-verification.md`
Planning brief: `issues/open/lens-closure-verification/planning/plan.md`

## Inherited Intent Snapshot

- `Requested change`: Make the Lens closure path refuse to resolve an annotation unless the claimed edit is verifiably present in the deliverable.
- `Execution outcome sought`: `authorizeClosure` gates every applied-disposition resolve on a deterministic, offline substance check against the deliverable's bytes, and `verify-closures` names every resolved annotation whose evidence does not hold.
- `Why this implementation matters now`: A client received annotations marked `resolved` while the described changes were absent from the live pages. The gap is in the shared closure contract, so it reproduces on every project until the gate is code.
- `Constraints and exclusions`: Verification-only, no quality judgement; systemic contract only, no project content remediation; existing manifest well-formedness and command surface preserved; no `$schema` version bump; no file under `integrations/` imports from `.claude/`.
- `Complexity posture`: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- `Execution trigger`: Planning approved with D1-D13 active. Implementation synthesis complete; awaiting the fidelity audit and implementation-synthesis approval.

## Scope

The surfaces named in the planning brief's `## Scope`, plus four execution surfaces planning did not name and this phase adds:

- `package.json` — a `test:integrations` script and a `fingerprint:typecheck` script, both chained into `framework:verify:core`.
- `tsconfig.fingerprint.json` — new project config covering the relocated library, its skills-side consumer, and the Lens integration commands.
- `issues/config.yaml` — `grounding.indexed_scopes` gains `shared/` so the relocated library stays index-audited.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts` — its module-private `decodeHtml` is extracted to the shared tree and imported back.

## Non-Goals

Unchanged from planning. Additionally, out of scope for this phase: adding `integrations/` to `grounding.indexed_scopes` (it would demand index rows for the whole tree — recorded in `## Doc/Code Tensions`), and repairing any `integrations/tests/` failure outside the Lens closure files.

## Deliverables

- `edit_evidence` parsed, validated, and enforced at authorization, with four typed error codes, and D3's two producer cross-checks — `present` carrying `applied_text`, and a non-empty `absent` — refused at parse rather than requested in prose.
- A pure substance verifier that matches literals against both the raw and entity-decoded views of every evidence file.
- Boundary I/O with resolved-path containment, symlink refusal, and a UTF-8 decodability gate.
- A four-way `verify-closures` partition with byte-fixed `meaning` strings.
- The fingerprint recipe and the HTML entity decoder relocated to a repo-root `shared/` tree importable by both trees, each covered by a config that actually runs.
- Snapshot-based fingerprint recomputation with its handoff key, leaf forwarding, and connector-lane enforcement.
- Both producers emitting `edit_evidence`, with the anchorless-edit consequence stated.
- A gated `integrations/tests/` suite, a repo-wide fingerprint-literal sweep, and fixtures covering every new refusal path.

## Inputs Reviewed

- `planning/plan.md` — decisions D1-D13, findings 1-12, and the four D11 constraints.
- `implementation/a.md` and `implementation/b.md` — both independent positions, both round-1 rebuttals, both round-2 responses to fork `F1-absent-escaping`.
- Live surfaces enumerated in `## Grounding Anchors`, all re-opened during this synthesis pass.
- `advisory-quality-standards.md` — incorporated as named execution constraints in `## Quality Constraints`.

## Findings

1. **The `integrations/tests/` suite gates nothing, and it is already red inside the file this issue changes.** No `package.json` script runs it; `framework:verify:core` reaches the tree only through `integrations:verify`, which is `bun integrations/verify.ts` and executes no test. Baselined this pass: `bun test ./integrations/tests/` runs 163 tests across 8 files with one failure — `lens-closure-proof.test.ts:319` (`expect(hook.status).toBe(0)`, received `2`) inside the test at `:290`, where the spawned pretool hook blocks the canonical resolve command. That is the connector-lane boundary D9 extends, so it is on this issue's path, not adjacent to it.

2. **`bun test integrations/tests` is a path filter, not a directory.** Run from the repo root it also matches `issues/worktrees/*/integrations/tests/`, so the gate would go red or green according to which issue worktrees happen to exist. The path-anchored form `bun test ./integrations/tests/` matches the main tree only.

3. **No tsconfig covers `integrations/**/*.ts`.** `tsconfig.hooks.json` covers `.claude/hooks/**` and `.claude/workflow/**`; `tsconfig.skills.json` covers `.claude/skills/**` but is run by nothing (`skills:typecheck` is an explicit five-file `tsc` invocation); `tsconfig.ahrefs.json` enumerates four skills paths and its `ahrefs:typecheck` script is not in the chain. Only `hooks:typecheck` runs project-mode, via `hooks:verify:core`. So every line this issue writes would land outside type-checking unless a covering config is both created and chained.

4. **The escaping hole is real in both directions, and the repo already owns the fix.** `decodeHtml` at `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts:17` decodes `&nbsp;`, `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&#39;`, and both numeric forms. It is module-private, not exported, and it is executable and gated — `validators:verify-mockup-coverage-fixtures` runs inside `framework:verify:core`. It exists to answer the same cross-surface question the closure gate now asks.

5. **D9's schema work is narrower than planning implies.** `deliverable_dir` is already declared (`lens-connector-handoff.schema.json:16`) and already required under both the `connectors/resolve` (`:121`) and `connectors/verify-closures` (`:130`) conditionals, and `connectors/resolve.md` declares it in frontmatter (`:12`) while the Step 3 dispatch line (`:52`) never forwards it. The one genuinely new key is the D5 snapshot path. `inputs` is `additionalProperties: false` (`:66`), and the leaf frontmatter and schema are cross-checked by `test-input-manifest-vocabulary.ts` and `test-handoff-schema-subroutine-contracts.ts`, so a one-sided addition fails `hooks:verify`.

6. **`verify-closures` is structurally outside connector-lane enforcement.** `LENS_WRITE_COMMANDS` in `integrations/lens/write-commands.ts` has no `verify-closures`, and `classifyLensWrite` returns null outside that list. D9's "every new path flag" binds `resolve` only. Promoting `verify-closures` into the write lane would drag the `--agent-acknowledged-write` gate onto a read-only GET command.

7. **D13's named reuse target does not fit.** `extractMetaSlice(distPath)` walks HTML files under a directory and is exported through `module.exports` in a CommonJS `.js` file (`.claude/skills/_shared/libraries/meta-slice/index.js:50`, `:72`). It is neither signature-compatible with a fetched body nor importable from `integrations/` without breaking the boundary D11 exists to protect.

8. **The relocation drops the library out of index-audit scope.** `grounding.indexed_scopes` in `issues/config.yaml` lists seven `.claude/` paths and nothing else, so a move to repo-root `shared/` classifies as a rename out of indexed scope and the library is never index-audited again. Repo root already carries a non-`.claude` tree (`seo/`), so `shared/` is a new sibling rather than a new kind of thing.

9. **`docs:audit-drift` cannot detect a stale index row.** It is `bun issues/.scripts/audit-reference-index-drift.ts --self-test`, which runs in-memory fixture assertions and never opens the working tree's index. The working audit form is `--worktree-slug <slug>`.

## Judge Synthesis

The two positions converged far more than they diverged. Both slots independently reached repo-root `shared/` as the D11 destination, both found the planning checklist's `Verify:` lines wrong for `integrations/` surfaces, and both found D10's missing rollout note. Slot A's ungated-suite finding is the single highest-value execution item in either position and it outranks slot B's correction of *which* commands to name, because it settles the prior question of whether any of them run. Slot B's widening of that finding — the suite is not merely ungated, it is already red at `lens-closure-proof.test.ts:290`, inside a Lens closure file — is what makes it non-deferrable, and it is confirmed by the baseline run recorded in Finding 1.

Three round-1 disputes resolve against slot A and are taken as slot B wrote them: the `bun test` command form must be path-anchored or the repo's headline gate becomes worktree-dependent (Finding 2); the pre-existing failure cannot be scoped around by narrowing the new script, because it sits on the path this issue modifies; and `tsconfig.hooks.json` is the wrong destination because it covers exactly one new file — the moved library — while every line this issue writes lands under `integrations/lens/`. Slot A's counter to that last point is nonetheless decisive on its own terms: slot B's `tsconfig.ahrefs.json` precedent is a dead config, so a fifth config added the same way inherits the rot. Slot B conceded this against itself in round 1. The merged decision takes both halves — a new config on the ahrefs model *and* a chained script — which is slot A's own first-listed acceptable resolution, and it buys the first type coverage any Lens integration file has ever had.

Everything else in round 1 resolved by concession in one direction or the other and is carried without further argument: the widened fingerprint-literal sweep across three files, the narrowed D9 schema work with `annotations_path` naming, the `verify-closures` enforcement asymmetry, D13's unusable reuse target, the newest-round audit semantics test, `win32` case normalization on the containment compare, the skippable symlink fixture, gate-versus-filter on UTF-8, the error message naming its producing subroutine, the `resolvedWithProof` consumer grep, and the `docs:audit-drift` correction.

Fork `F1-absent-escaping` resolves to a merged answer neither slot held at round 1. Both slots withdrew their round-1 positions in round 2: slot B withdrew per-surface producer derivation as an unpoliceable prose obligation, and slot A withdrew its severity downgrade after confirming slot B's scenario is reachable. Both then proposed the same shape — normalize the serialization in the checker rather than make the producer serialization-aware. Slot A's version is better on two counts and is adopted. It matches each literal against two views of every evidence file rather than decoding a file-extension allowlist, which avoids inventing a path taxonomy that the built-site producer's Astro-source evidence paths would break; and it found the existing `decodeHtml` primitive that slot B asserted did not exist. That absence claim was slot B's own grounding defect — its search patterns missed a function named neither `decode*Entit*` nor `*escapeHtml` — and correcting it changes the answer from "write a decoder" to "extract and reuse one," which is what the host-codebase reuse rule requires. Slot B's decode-only-on-markup-paths variant is rejected.

One piece of slot A's round-2 disposition is taken in its weaker form, and that is this synthesis's own call. Slot A proposed requiring `edit_evidence.paths` to contain *every* member of the round's `touched_files` for `applied_content`, and flagged the risk itself. Walk it against the built-site producer: `touched_files` is round-scoped and holds every changed Astro source owner across all entries, so a shared boilerplate string that legitimately survives in a sibling file another entry touched would fail `absent` for a correct edit — with no remedy, because re-running the producer reproduces it. Slot A's weaker form has no such dead end and targets the surface that actually matters: require every `.html`/`.htm` member of `touched_files` plus at least one non-`.html` member. The mockup round-block template is exactly `["final.html", "<writer deliverable>"]`, so the rule forces the pair; `apply-site-annotations.md` never writes `dist/` into `touched_files`, so no built-site round has an `.html` member and the rule is correctly vacuous there.

Slot B's `present`-in-every-path proposal is dropped. Once `absent` is asserted over a path set that must include the rendered surface, and both views are matched, the missing-HTML-edit case fails on `absent` without touching D2's quantifiers. Keeping D2 exactly as planning wrote it is the smaller change.

## Decision

Execution decisions carry `E` identifiers and cite the planning decisions they execute. No planning decision is amended. E4's parse-time path rule and E11's two refusals are strengthenings inside D2/D3's existing intent, not new decisions. E9 supersedes one clause of D13 — its `extractMetaSlice` reuse suggestion — and that supersession is recorded in `## Addendum Log` with D13's remaining substance carried forward.

**E1 — Make verification real before changing behavior.** `Basis: D1`
Add `"test:integrations": "bun test ./integrations/tests/"` — path-anchored, so `issues/worktrees/` copies are excluded — and chain it into `framework:verify:core` after `integrations:verify`. Diagnose and repair the pre-existing `lens-closure-proof.test.ts:290` failure before chaining; it is the connector-lane boundary D9 extends, not adjacent work. Narrowing the script to dodge it is rejected: the failure is inside a Lens closure file.

**E2 — `tsconfig.fingerprint.json` plus a chained `fingerprint:typecheck`.** `Basis: D11`
A new config modelled structurally on `tsconfig.ahrefs.json` (`ES2022` / `ESNext` / `bundler` / `strict` / `types: ["bun"]`), enumerating `shared/**/*.ts`, `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`, and `integrations/lens/**/*.ts`; plus `"fingerprint:typecheck": "tsc --noEmit -p tsconfig.fingerprint.json"` chained into `framework:verify:core`. A config without a chained script reproduces the `ahrefs:typecheck` rot. If `integrations/lens/**/*.ts` surfaces pre-existing type errors this issue does not own, narrow the include to the four closure files (`closure-proof.ts`, `commands/closure-proof-input.ts`, `commands/resolve.ts`, `commands/verify-closures.ts`) and record the narrowing in the implementation log rather than silently.

**E3 — Two-view literal matching in the pure verifier.** `Basis: D1, D2, D3`
Every literal is matched against both the raw file text and an entity-decoded view of it. `present` succeeds if a literal occurs in either view of at least one listed path; `absent` fails if a literal occurs in either view of any listed path. D2's quantifiers are unchanged; D3's `applied_text`-verbatim cross-check is unchanged in meaning and is given its enforcement surface by E11. The producer contract stays "emit the literals as they read in the source you edited." Per-surface producer derivation is rejected as an unpoliceable prose obligation — the same failure class Finding 2 of the planning brief identifies and D1 exists to remove.

**E4 — Parse-time path coverage for `applied_content`.** `Basis: D2, D3, D6`
In addition to D6's `touched_files` membership, an `applied_content` entry's `edit_evidence.paths` must contain every `.html`/`.htm` member of the enclosing round's `touched_files` and at least one non-`.html` member. This is checkable in `parseEntry` against data already in the same round object and needs no file read. The stronger form — `paths` must equal `touched_files` — is rejected: `touched_files` is round-scoped, so on a multi-entry built-site round a boilerplate string surviving in a sibling file would fail `absent` for a correct edit with no operator remedy.

**E5 — Extract `decodeHtml` to the shared tree; reuse, do not reimplement.** `Basis: D2, D11`
`decodeHtml` moves from `mockup-extractor.ts` to `shared/html-entities/index.ts` in the same landing as the fingerprint library, and both `mockup-extractor.ts` and the closure verifier import it. `validators:verify-mockup-coverage-fixtures` is the move's regression gate. Three boundaries: do not reuse `normalizeText` (it lowercases, collapses whitespace, and strips punctuation — correct for prose coverage, destructive for case-sensitive `applied_design` anchors); do not reuse `extractMockupCorpus` or any DOM parse, which also keeps the verifier inside `connectors/open-site-round.md` step 2's second-parser prohibition; apply the decoded view to every evidence file, with no path-extension allowlist.

**E6 — Repo-root `shared/`, with index scope corrected.** `Basis: D11`
`shared/annotation-fingerprint/index.ts` and `shared/html-entities/index.ts`, with the recipe's bytes unchanged. `grounding.indexed_scopes` in `issues/config.yaml` gains `shared/` in the same change, or the relocated library leaves index-audit coverage permanently. `integrations/` deliberately stays unindexed; that is recorded as a tension, not fixed here.

**E7 — D5 plumbing as `--annotations-snapshot` / `annotations_path`.** `Basis: D5, D9, D11`
The durable artifact is `<subject-review-dir>/round-NNN/annotations.json`, never `.temp/integrations/lens/<project-id>/annotations.latest.json`, which the runner overwrites every run. The key lands in the schema `inputs` and the `connectors/resolve` conditional's `required` array *and* in the leaf frontmatter in the same change, because `inputs` is `additionalProperties: false` and the two surfaces are cross-checked.

**E8 — Enforcement binds `resolve` only, and the asymmetry is stated.** `Basis: D9`
`validateResolveManifest` cross-checks `--deliverable-dir` and `--annotations-snapshot` against their handoff inputs using the existing `comparablePath` comparison. `verify-closures` is outside `LENS_WRITE_COMMANDS` by construction and stays there.

**E9 — D13 becomes report-only literal presence on the fetched body.** `Basis: D13`
No HTML parser, no `.claude/` import, no `extractMetaSlice`. The same literal check the local path uses, applied to the fetched served body, reported in the resolve payload and the audit, with a bounded timeout, never converting a passing resolve into a failure. D13's `extractMetaSlice` reuse clause is superseded here and the supersession is recorded in `## Addendum Log`; D13's never-blocks behavior, its built-site scope, and its report-in-payload-and-audit requirement are carried forward unchanged. Finding 7 is the evidence: `extractMetaSlice(distPath)` walks a directory rather than accepting a fetched body, and it is a CommonJS export under `.claude/`, so reusing it would break planning's own acceptance criterion that no file under `integrations/` imports from `.claude/`.

**E10 — Producers and the authorization requirement ship together.** `Basis: D1, D3, D10`
W1's authorization requirement without W5's producer updates makes every new round unresolvable. Both producers land in the same change, and `LENS_CLOSURE_EVIDENCE_MISSING` names the producing subroutine the way `HALT: MISSING_APPLIED_ANNOTATIONS` does, so an operator hitting it mid-batch knows the remedy without reading this plan.

**E11 — D3's producer cross-checks become parse-time refusals.** `Basis: D2, D3, D10`
D3 states two obligations that the synthesized checklist left in producer prose, which is the failure class D1 exists to remove and planning Finding 2 names as the root cause. Both become parse-time refusals on `edit_evidence`:

- For `applied_content`, `present` must contain the entry's `applied_text` verbatim as one of its literals. `applied_text` is already required for that disposition at parse (`REQUIRED_FIELD_BY_DISPOSITION` in `integrations/lens/closure-proof.ts:13`), so the check reads two fields of the same entry and needs no file read.
- For both applied dispositions, `absent` must be present and non-empty. D3's third clause already routes the residual anchorless edit to `needs_operator`, so an applied entry with no removal assertion is not a case D3 permits — and without this refusal the gate degrades to the presence-only anchor planning Finding 5 rejects.

Both refuse with `LENS_CLOSURE_PROOF_INVALID`, the existing parse-invalid code, and both bind only entries that carry `edit_evidence`, so D10's additive-at-parse guarantee is intact: a legacy manifest without the field still parses and only `authorizeClosure` refuses it. Neither warrants a fifth typed code — the remedy in both cases is the one an operator already has for a malformed manifest: re-run the producer round.

## Quality Constraints

Named execution constraints from `advisory-quality-standards.md`, scoped to the surfaces this plan touches. Advisory: a measured exceedance is reported, not a blocking failure, unless it also proves a regression or a missed plan requirement.

- **Signature width — at most 3 declared parameters.** The pure substance verifier reads the entry, the observed-content map, and nothing else; if a third input becomes necessary, pass one options object rather than widening the signature. `Source: ESLint max-params; Clean Code.`
- **Complexity at most 10 and nesting at most 4 per changed function.** The verifier's shape is a nested iteration (entries → literals → paths → two views); hoist the decoded view per file instead of nesting a fourth level inside the literal loop.
- **Readability — cognitive complexity at most 15 per changed function.** `parseEntry` in `integrations/lens/closure-proof.ts` gains the `edit_evidence` shape parse, the D6 path rules, E4's coverage rule, E11's two refusals, and the D4 regex in one function. That accumulation is the single most likely cognitive-complexity exceedance in the diff; extract the evidence parse into a named `parseEditEvidence` helper rather than growing `parseEntry`'s branch count. `Source: SonarSource Cognitive Complexity.`
- **Function size — at most 50 physical lines per function body.** Same surface, same cause: `parseEntry` and the boundary loader in `closure-proof-input.ts` each absorb several new rules. Split by concern (shape parse, path rules, disposition cross-checks) before either body crosses 50 lines. `Source: ESLint max-lines-per-function.`
- **Maintainability — no red band and no band drop on a changed file.** `closure-proof.ts` and `closure-proof-input.ts` are the two files that grow most; measure each against its pre-change sibling and report a band drop as a disclosure. `Source: Visual Studio Maintainability Index.`
- **Churn and clones — duplication growth must not exceed refactor movement.** E5 and E6 move two libraries into `shared/` and rewrite their call sites; those lines must land as moved, not copied, with the originals deleted in the same change. `shared/html-entities/index.ts` has two named consumers (`mockup-extractor.ts` and the closure verifier) and `shared/annotation-fingerprint/index.ts` has two (`verify-refine-fixtures.ts` and `resolve.ts`), so neither is a single-call-site abstraction. `Source: GitClear 2024/2025.`
- **Execution speed — no unbounded recomputation inside nested loops.** Decode each evidence file once into a raw/decoded pair when the content map is built at the boundary, never per literal per path. No timing budget is declared for the closure path; record that as a low-severity disclosure rather than fabricating one.
- **DRY — zero re-implementation of `decodeHtml`.** E5's extraction is the DRY requirement in decision form; a second entity table anywhere in the change is a clone-family finding.
- **Dead code — zero unused exports.** `shared/html-entities/index.ts` and `shared/annotation-fingerprint/index.ts` each export exactly what a named consumer imports. The removed `resolvedWithProof` key must leave no orphan type or helper behind.
- **Agent Markdown — preserve machine-parsed text byte-for-byte.** The producer edits touch round-block templates, dispatch lines, and disposition enums that fixtures and parsers read. Change only what D2/D3/D5/D9/D11 require; keep one H1, no skipped heading levels, and keep each subroutine body under 500 lines.
- **Elegance — reveal intent, fewest elements.** Four typed error codes exist because each has a distinct operator remedy; do not collapse them, and do not add a fifth for a case an existing code already names.

Not applicable to this diff, with basis: Python, CSS, HTML/accessibility, and Web performance bands — no Python, stylesheet, rendered-markup, or delivered-page surface changes in this plan.

## Dependencies And Execution Order

Four landings. Each is independently verifiable and leaves the tree green.

1. **L0 — Gate the suite, fix the red test, sweep fingerprint literals.** No behavior change to the closure contract. Must be green before L1, or the first red result after the parser change is unattributable.
2. **L1 — Relocation.** `shared/annotation-fingerprint/` and `shared/html-entities/`, the new config and its chained script, the four D11 binding constraints, the `indexed_scopes` correction, and the `mockup-extractor.ts` import update. Touches no closure logic.
3. **L2 — The evidence gate, as one commit.** Parser shape, path rules, the four codes, the two-view verifier, boundary I/O, the command flags, the four-way partition, and every fixture that carries `edit_evidence`. The fixtures cannot be split from the parser: their shape does not exist until it lands, and `verify-connector-fixtures.ts` applies no schema, so evidence written early is inert rather than red — inert is worse, because it invites drift with no signal.
4. **L3 — Leaves, schema, enforcement, producers, preservation sweep.** D9's enforcement change and the flags it guards land together. E7's snapshot work requires L1's relocation.

D13 (E9) may land inside L2 or L3; it blocks nothing.

## Detailed Checklist

### S1 — Verification wiring and fingerprint sweep (L0)

- [ ] Record the baseline: `bun test ./integrations/tests/` currently reports 163 tests across 8 files with one failure at `lens-closure-proof.test.ts:319`. `Basis: D1` `Verify: bun test ./integrations/tests/` output captured in the implementation log before any edit.
- [ ] Diagnose and repair that failure — the spawned `pretool-bash-astro-init.ts` returns status 2 on the canonical resolve command. `Basis: D1, D9` `Verify: bun test ./integrations/tests/lens-closure-proof.test.ts` green.
- [ ] Add `"test:integrations": "bun test ./integrations/tests/"` and chain it into `framework:verify:core` after `integrations:verify`. Record in the plan why the `./` prefix and trailing slash are load-bearing. `Basis: D1` `Verify: bun run test:integrations` reports 8 files, and the script name appears in the `framework:verify:core` chain.
- [ ] Confirm the new script satisfies the verify-script graph contract. `Basis: D1` `Verify: bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-verify-script-graph.ts`.
- [ ] Replace every non-hex fingerprint literal in `integrations/tests/lens-closure-proof.test.ts` — `'old-1'`, `'audit-1'`, `'valid-2'` (including the proof-reference assertions), `'old-2'`, `'x'`, `'y'` — with real 64-hex digests. `Basis: D4` `Verify: bun test ./integrations/tests/lens-closure-proof.test.ts`.
- [ ] Replace `fingerprint: 'proof-b'` and siblings in `integrations/tests/lens-verify-closures.test.ts`. `Basis: D4` `Verify: bun test ./integrations/tests/lens-verify-closures.test.ts`.
- [ ] Replace `fingerprint: 'proof-1'` in `integrations/tests/lens.test.ts` and its proof-reference assertion. `Basis: D4` `Verify: bun test ./integrations/tests/lens.test.ts`.
- [ ] Replace the shipped fixture's `"aa11"`-family fingerprints with real digests and `"Refined headline"` with an actual replacement string; leave `edit_evidence` for L2. `Basis: D4` `Verify: bun run test:lens-connector`.

### S2 — Relocation and shared tree (L1)

- [ ] Create `shared/annotation-fingerprint/index.ts` with byte-identical recipe content. `Basis: D11` `Verify: bun run test:mockup-refine` and `bun run test:lens-connector` produce digests identical to the pre-move run.
- [ ] Extract `decodeHtml` to `shared/html-entities/index.ts` as a named export and import it from `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts`; the entity table's behavior is unchanged. `Basis: D2, D11` `Verify: bun run validators:verify-mockup-coverage-fixtures` green.
- [ ] Add `tsconfig.fingerprint.json` on the `tsconfig.ahrefs.json` model, including `shared/**/*.ts`, `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`, and `integrations/lens/**/*.ts`. `Basis: D11` `Verify: tsc --noEmit -p tsconfig.fingerprint.json` exits clean, or the narrowing from E2 is recorded.
- [ ] Add `"fingerprint:typecheck"` and chain it into `framework:verify:core`. `Basis: D11` `Verify: bun run fingerprint:typecheck` exits clean and the script name appears in the chain.
- [ ] Update the sole executable importer at `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts:9`. `Basis: D11` `Verify: bun run test:mockup-refine`.
- [ ] Move the pinned-owner declaration in `whole-skill-mockup-refine.md` Step 2 and the path citation in `apply-site-annotations.md` Step 1. `Basis: D11` `Verify: rg "_shared/libraries/annotation-fingerprint"` returns nothing outside issue artifacts.
- [ ] Add `shared/` to `grounding.indexed_scopes` in `issues/config.yaml`. `Basis: D11` `Verify: bun issues/.scripts/lifecycle.ts --self-test` green and the relocated library resolves inside an indexed scope.
- [ ] Update `.claude/docs/reference-index.md` rows 94, 102, and 342 for the moved library, and add rows for `tsconfig.fingerprint.json` and `shared/html-entities/index.ts` beside the existing tsconfig rows. `Basis: D11` `Verify: bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug lens-closure-verification`.
- [ ] Run the root-tree sensitivity sweep before considering the move done. `Basis: D11` `Verify: bun run hooks:selftest` and `bun run integrations:verify` green.
- [ ] Confirm no file under `integrations/` imports from `.claude/`. `Basis: D11` `Verify: rg "\.claude/" integrations --type ts` returns only the string literal in `integrations/verify.ts`.

### S3 — Parser, codes, verifier, and evidence fixtures (L2, one commit)

- [ ] Add optional `edit_evidence` to `AppliedAnnotationsEntry` with the D2 shape, parsed through the existing `requireNonEmptyString` / `parseStringArray` helpers; `$schema` unchanged; reject an empty `present`. `Basis: D2, D10` `Verify: bun test ./integrations/tests/lens-closure-proof.test.ts` — manifests with and without the field parse, and a `present: []` fixture throws `LENS_CLOSURE_PROOF_INVALID`.
- [ ] Reject absolute paths, `..` segments, and backslashes in `edit_evidence.paths`; require membership in the enclosing round's `touched_files`. `Basis: D6` `Verify: same command; fixtures for `../../etc/passwd`, `/abs/path`, `a\b`, and a non-member path each throw.`
- [ ] Enforce E4's coverage rule for `applied_content`: every `.html`/`.htm` member of `touched_files` plus at least one non-`.html` member. `Basis: D2, D3, D6` `Verify: same command; a fixture listing only the writer deliverable throws, and a built-site fixture whose `touched_files` has no `.html` member parses.`
- [ ] Enforce D3's `applied_text` cross-check at parse: for an `applied_content` entry carrying `edit_evidence`, one member of `present` must equal `applied_text` verbatim. `Basis: D2, D3, D10` `Verify: same command; a fixture whose `present` anchors a string other than `applied_text` throws `LENS_CLOSURE_PROOF_INVALID`, and the shipped-fixture shape parses.`
- [ ] Enforce D3's removal assertion at parse: for `applied_design` and `applied_content`, `edit_evidence.absent` must be present and non-empty. `Basis: D2, D3, D10` `Verify: same command; a fixture with `absent: []` and a fixture omitting `absent` each throw `LENS_CLOSURE_PROOF_INVALID`, and a `needs_operator` entry with no `edit_evidence` still parses.`
- [ ] Enforce `/^[0-9a-f]{64}$/` on `fingerprint` and `previous_fingerprint`. `Basis: D4` `Verify: same command; an `"aa11"` fixture throws.`
- [ ] Extend `LensClosureProofErrorCode` with the four D8 codes. `Basis: D8` `Verify: same command asserts each `error.code` by value, never by message substring.`
- [ ] Add the pure substance verifier taking the entry plus a `ReadonlyMap` of observed content; match every literal against both the raw and entity-decoded views via `shared/html-entities`; no `node:fs` enters this module. `Basis: D1, D2, D3` `Verify: same command with an in-memory content map, plus `rg "node:fs" integrations/lens/closure-proof.ts` returning nothing.`
- [ ] `authorizeClosure` requires `edit_evidence` for applied dispositions and runs the verifier before building the proof reference; the error names the producing subroutine. `Basis: D1, D10` `Verify: same command; a legacy entry throws `LENS_CLOSURE_EVIDENCE_MISSING` carrying a producer name.`
- [ ] `ClosureProofReference` carries the verified paths. `Basis: D1` `Verify: same command asserts the returned reference shape.`
- [ ] Regenerate the shipped connector fixture with real `edit_evidence` on both applied entries and `touched_files` covering every evidence path; the `applied_content` entry's `present` must carry its `applied_text` verbatim and both applied entries must carry a non-empty `absent`, so the fixture satisfies E11 rather than being grandfathered past it. `Basis: D2, D3` `Verify: bun run test:lens-connector`.
- [ ] Add the escaping fixture for content: `absent` literal contains `&`, `final.html` still holds the escaped original, only the writer deliverable was edited. Asserts `LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT`. `Basis: D2, D3` `Verify: bun test ./integrations/tests/lens-closure-proof.test.ts`.
- [ ] Add the escaping fixture for design: `absent` is a query-string asset URL, unchanged `final.html` carries `&amp;`. Asserts the same code. `Basis: D2, D3` `Verify: same command.`
- [ ] Add the positive escaping fixture: `applied_text` contains `&` and `"`, landed on both surfaces, resolve succeeds. `Basis: D2, D3` `Verify: same command.`
- [ ] Add the negative, legacy, image, and traversal fixtures. `Basis: D1, D6, D7, D10` `Verify: same command plus bun test ./integrations/tests/lens-verify-closures.test.ts` for the legacy partition.

### S4 — Boundary I/O (L2)

- [ ] Parse `--deliverable-dir` with the existing `LENS_CLOSURE_PROOF_REQUIRED` shape. `Basis: D9` `Verify: bun test ./integrations/tests/lens-closure-proof.test.ts` — omitting the flag throws with the existing remediation text and the annotation id.
- [ ] Resolve each evidence path under the deliverable root, re-assert containment on the `fs.realpath` result against the realpath'd root, using the same `win32` lowercasing `comparablePath` applies in `integration-write-non-canonical.ts`. Refuse symlink escapes before any read. `Basis: D6` `Verify: same command with traversal, absolute, symlink, and mixed-case fixtures; the symlink fixture is skipped with a logged reason on a platform that cannot create one unprivileged.`
- [ ] Build the observed-content map once per file as a raw/decoded pair. `Basis: D2` `Verify: same command; the verifier receives the pair and no decode happens inside the literal loop.`
- [ ] Route read failures through `LensClosureProofError` as `LENS_CLOSURE_EVIDENCE_UNREADABLE`, reusing the existing remediation map. `Basis: D8` `Verify: same command with a missing evidence file asserts the code and the offending path.`
- [ ] Gate literal matching on UTF-8 decodability as a gate, never a filter: no decodable evidence file is an explicit failure, not a silent empty candidate set. `Basis: D2, D8` `Verify: same command; an image evidence file on an `applied_content` entry asserts refusal, and an `absent`-only entry over undecodable evidence does not pass vacuously.`

### S5 — Commands (L2)

- [ ] `resolve.ts`: accept `--deliverable-dir`, pass observed content to `authorizeClosure`, keep `authorizeClosure` ahead of `getLensProjectId` and the PATCH — the existing control flow already does this and the test pins the ordering rather than creating it. `Basis: D1, D9` `Verify: bun test ./integrations/tests/lens.test.ts` asserts the recorded request list contains no PATCH on an evidence failure.
- [ ] `verify-closures.ts`: accept `--deliverable-dir`; replace `resolvedWithProof` / `resolvedWithoutSuppliedProof` with D7's four partitions, each with its own `meaning` string. `Basis: D7, D9` `Verify: bun test ./integrations/tests/lens-verify-closures.test.ts` asserts all four partitions and each `meaning` byte-exactly.
- [ ] Grep for consumers of the removed `resolvedWithProof` key before deleting it and record the result. `Basis: D7` `Verify: rg "resolvedWithProof" --glob '!issues/**'` returns only the changed command and its test.
- [ ] Assert the newest-round evaluation semantics with a two-round same-id fixture: `buildAuditClosureProofIndex` sorts rounds descending and takes the first entry per id, which is what keeps the four partitions stable on multi-round work. `Basis: D7` `Verify: bun test ./integrations/tests/lens-verify-closures.test.ts`.
- [ ] Keep `verify-closures.latest.json` deterministic: fixed partition order, annotations still sorted by id. `Basis: D7` `Verify: same command asserts byte-identical output across two runs.`

### S6 — Snapshot recomputation and served-surface reporting (L3)

- [ ] Add `annotations_path` to the handoff schema `inputs` properties and to the `connectors/resolve` conditional's `required` array. `Basis: D5, D9` `Verify: bun run test:lens-connector` and `bun run test:handoff-fixtures`.
- [ ] Add `annotations_path` to `connectors/resolve.md` frontmatter inputs and forward it as `--annotations-snapshot` in the Step 3 dispatch line, in the same change as the schema. `Basis: D5, D9` `Verify: bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-input-manifest-vocabulary.ts` and `test-handoff-schema-subroutine-contracts.ts`.
- [ ] `resolve.ts`: read the snapshot, recompute the fingerprint via `shared/annotation-fingerprint`, compare to the entry's `fingerprint`. `Basis: D5, D11` `Verify: bun test ./integrations/tests/lens-closure-proof.test.ts` — a mismatching entry throws `LENS_CLOSURE_PROOF_MISMATCH`, a matching one authorizes.
- [ ] Document in `connectors/resolve.md` that the snapshot is the durable `round-NNN/annotations.json` copy-out, never `.temp/.../annotations.latest.json`. `Basis: D5` `Verify: the prose matches `connectors/pull.md`'s copy-out contract.`
- [ ] Implement D13 as the same literal presence check applied to the fetched served body — no parser, no `.claude/` import — reported in the resolve payload and the audit, with a bounded timeout. `Basis: D13` `Verify: bun test ./integrations/tests/lens-closure-proof.test.ts` — an unreachable served host leaves the resolve outcome unchanged, and the served field is present as reported-only.

### S7 — Leaves, enforcement, producers (L3)

- [ ] `connectors/resolve.md` Step 3: forward `--deliverable-dir` — already declared required in frontmatter at `:12` and never forwarded at `:52`. Document the four D8 halt codes and their remedies. `Basis: D9` `Verify: every flag in the dispatch line matches the argument parsing in `integrations/lens/commands/resolve.ts`.`
- [ ] `connectors/verify-closures.md`: forward `deliverable_dir`; document the four partitions. `Basis: D7, D9` `Verify: same inspection against `integrations/lens/commands/verify-closures.ts`.`
- [ ] Extend `validateResolveManifest` to cross-check `--deliverable-dir` and `--annotations-snapshot` against their handoff inputs using the existing `comparablePath` comparison. `Basis: D9` `Verify: bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-integration-write-non-canonical.ts` with mismatched-deliverable and mismatched-snapshot cases each asserting a block.
- [ ] Record in this plan that `verify-closures` is outside `LENS_WRITE_COMMANDS` and therefore outside connector-lane enforcement by construction, and that promoting it would impose the `--agent-acknowledged-write` gate on a read-only command. `Basis: D9` `Verify: the statement appears in `## Decision` E8 and matches `integrations/lens/write-commands.ts`.`
- [ ] `whole-skill-mockup-refine.md` Step 8: emit `edit_evidence` covering `final.html` and, for `applied_content`, the writer deliverable; `present` must contain `applied_text` verbatim and `absent` must carry the replaced original; literals are raw source form, never per-surface escaped. State that both obligations are refused at parse under E11, so the prose documents a machine-checked contract rather than asking for trust. `Basis: D2, D3` `Verify: the Step 8 round-block example shows both fields, the cross-check, and a non-empty `absent`.`
- [ ] `apply-site-annotations.md`: emit `edit_evidence` per applied entry over Astro source owners only, never `dist/`; capture the pre-edit locator before the edit lands, because a non-empty `absent` is refused at parse under E11 and cannot be reconstructed after the edit. `Basis: D2, D3` `Verify: the subroutine's manifest example carries `edit_evidence` with a non-empty `present` and a non-empty `absent`.`
- [ ] `apply-site-annotations.md` Step 4: replace the unenforceable confirmation prose with the statement that `edit_evidence` is its machine-checked residue. `Basis: D1` `Verify: Step 4 asserts no unenforceable confirmation.`
- [ ] Both producers: state that an applied entry with no derivable literal anchor is `needs_operator`. `Basis: D3` `Verify: the sentence appears in both classification steps.`
- [ ] Correct the entry-versus-round scope wording in `apply-site-annotations.md` so `base_file`, `page_scope`, and `touched_files` read as round-scoped. `Basis: D2` `Verify: the wording matches `parseRound` in `integrations/lens/closure-proof.ts`.`

### S8 — Preservation and closeout

- [ ] Duplicate-id and duplicate-round rejection, latest-round-only resolve, the disposition enum, the required-field-by-disposition map, the `already_applied` re-entry diff, the changed-fingerprint `needs_operator` rule, the `--agent-acknowledged-write` gate, and connector-lane enforcement all still hold. `Basis: D10` `Verify: bun run hooks:verify` and `bun run test:integrations` green.
- [ ] A manifest with no `edit_evidence` still parses; only authorization refuses it. `Basis: D10` `Verify: bun test ./integrations/tests/lens-closure-proof.test.ts`.
- [ ] Record the residual completeness gap in the acceptance criteria, not only the addendum log. `Basis: D12` `Verify: `## Acceptance Criteria` carries the residual-gap bullet naming the unclosed site-wide-scope failure.`
- [ ] `.claude/docs/reference-index.md` rows updated for every changed surface, and the missing `tsconfig.ahrefs.json` row added alongside the new `tsconfig.fingerprint.json` row. `Basis: D1, D7, D9, D11` `Verify: bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug lens-closure-verification` and no row points at a moved path.
- [ ] Run the full chain once before handoff. `Basis: D1` `Verify: bun run framework:verify` green.

## Rollout

D10 makes `edit_evidence` mandatory at authorization the moment L2 ships. Every applied-annotations manifest already on disk lacks the field, so every in-flight round on every client project becomes unresolvable at once. That is the intended semantics, not a regression.

The recovery path is re-running the producer round so it emits `edit_evidence`. Hand-editing a manifest is never the remedy: the fingerprint format contract (D4) and the path coverage rule (E4) both reject a hand-assembled entry, and a hand-written `present` literal is exactly the unverified claim this issue exists to stop.

`LENS_CLOSURE_EVIDENCE_MISSING` must name the producing subroutine in its message, so an operator hitting it mid-batch reads the remedy from the error rather than from this document. `connectors/resolve.md` Step 3 loops N single-id dispatches and continues through failures, so a mixed batch — one stale file, one missing evidence, one unreadable path — must produce three distinguishable codes rather than one undifferentiated halt.

## Acceptance Criteria

- A resolve for an applied disposition fails, and issues no PATCH, when an `edit_evidence` assertion does not hold against the deliverable.
- A resolve for an applied disposition succeeds when every assertion holds, including when the literal appears entity-escaped on the rendered surface and raw in the writer deliverable.
- An `applied_content` entry whose evidence omits the round's rendered `.html` surface is refused at parse.
- An `applied_content` entry whose `present` does not carry its `applied_text` verbatim is refused at parse.
- An applied entry whose `edit_evidence` carries an empty or missing `absent` is refused at parse, so no applied disposition can resolve on a presence-only anchor.
- An applied entry with no `edit_evidence` cannot authorize a resolve, and a manifest containing one still parses.
- `verify-closures` distinguishes all four D7 states with fixed `meaning` strings.
- `fingerprint` and `previous_fingerprint` are format-enforced at parse and recomputed at resolve against the durable pull snapshot.
- No file under `integrations/` imports from `.claude/`; the fingerprint recipe and the entity decoder each have exactly one definition.
- `bun run framework:verify` executes the `integrations/tests/` suite and type-checks both the shared tree and the Lens closure commands.
- The check makes no subjective quality assessment: it decides only whether named literals are present or absent in named files.
- Every existing shape check remains enforced.
- Both producers emit `edit_evidence` and state the anchorless-edit consequence.
- **Residual gap, accepted (D12):** the check substantiates the claim as written. An edit that landed everywhere it named while never naming a class of pages it should have still passes. The motivating "site-wide edit missed a class of pages" failure is not closed by this issue.
- **Residual risk, accepted (E3):** a deliverable that legitimately contains the literal text `&amp;` decodes to `&`, so an `absent` literal containing `&` can fail on a surface that no longer carries the original. The gate fails closed; the remedy is re-running the producer round.

## Done Means

`bun run integration lens resolve` refuses to mark an annotation resolved unless the named literals are actually present in, and the replaced literals actually gone from, the files the entry names — on whichever surface stores them, escaped or raw — and the closure audit can name every resolved annotation whose evidence does not hold. `bun run framework:verify` fails if any of that stops being true.

## Grounding Anchors

- `integrations/lens/closure-proof.ts` - `parseEntry` field set, `parseRound`'s round-scoped `touched_files`, `LensClosureProofErrorCode`, `authorizeClosure`, `buildAuditClosureProofIndex`.
- `integrations/lens/commands/resolve.ts` - resolve chokepoint and argument surface.
- `integrations/lens/commands/verify-closures.ts` - the two-way partition and its `meaning` object.
- `integrations/lens/commands/closure-proof-input.ts` - command-boundary loader and typed remediation map.
- `integrations/lens/write-commands.ts` - `LENS_WRITE_COMMANDS`, which has no `verify-closures`.
- `integrations/verify.ts` - the structural integrations check that runs no tests.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts` - the module-private `decodeHtml` entity table E5 extracts.
- `.claude/skills/_shared/libraries/annotation-fingerprint/index.ts` - the pinned fingerprint recipe D11 relocates.
- `.claude/skills/_shared/libraries/meta-slice/index.js` - `extractMetaSlice(distPath)` and its CommonJS export, the D13 reuse target that does not fit.
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` - Step 7 dual write-back, Step 8 round-block template and `touched_files` pair.
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` - round-scoped source-owner mapping and the `dist/` exclusion.
- `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md` - frontmatter `deliverable_dir` and the dispatch line that omits it.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` - declared inputs, the two conditionals, and `additionalProperties: false`.
- `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` - `validateResolveManifest`, `classifyLensWrite`, and `comparablePath`'s `win32` lowercasing.
- `.claude/docs/reference-index.md` - rows 93-95, 102, 342, and 706-708 for the surfaces this plan moves or adds.
- `package.json` - the `framework:verify:core` chain, `hooks:verify:core` to `hooks:typecheck`, `skills:typecheck`'s explicit file list, the unchained `ahrefs:typecheck`, and `docs:audit-drift`'s `--self-test` form.
- `issues/config.yaml` - `grounding.indexed_scopes`, which omits `shared/`.

## Doc/Code Tensions

- `.claude/docs/reference-index.md:342` lists `integrations/lens/closure-proof.ts` as a related surface of the fingerprint library, but no file under `integrations/` imports it today. The index asserts a relationship the code does not have; D5 is what makes it true. Resolved by this plan's S6.
- `tsconfig.ahrefs.json` has no index row while its three sibling configs do (`:706`-`:708`). S8 adds it alongside the new `tsconfig.fingerprint.json` row.
- `docs:audit-drift` is named as if it audits the index; it runs `--self-test` only and never opens the working tree's index. Resolved term: the auditing form is `--worktree-slug <slug>`, and every index `Verify:` line in this plan uses it.
- `grounding.indexed_scopes` covers only `.claude/` paths, so a repo-root `shared/` tree is outside index-audit coverage. Resolved by S2. `integrations/` remains deliberately unindexed; closing that would demand index rows for the whole integration tree and is not this issue's job.
- Slot A's round-2 claim that the repo top level is `.claude/`, `integrations/`, and `issues/` only is inaccurate: a `seo/` tree also exists at root, verified this pass. `shared/` is therefore a new sibling of an existing non-`.claude` tree, not a new kind of top-level entity. This strengthens D11's destination rather than weakening it.
- `connectors/resolve.md` declares `deliverable_dir` required in frontmatter and never forwards it in the dispatch line — the leaf and the runner disagree about what the command receives. Resolved by S7.

## Addendum Log

- 2026-08-07 - Implementation scaffold created during portable seed import; awaiting planning synthesis and approval.
- 2026-08-07 - Round-2 classification: `required`. One real fork survived round 1 — `F1-absent-escaping`. Every other round-1 disagreement resolved by concession or convergence and is carried into synthesis without a round: the ungated `integrations/` suite and its command form, the widened fingerprint-literal sweep, the pre-existing `lens-closure-proof.test.ts:290` failure, the tsconfig destination and its chaining requirement, `docs:audit-drift`'s self-test-only form, `grounding.indexed_scopes` missing `shared/`, the narrowed D9 schema work, the `verify-closures` enforcement asymmetry, and D13's unusable reuse target.
- 2026-08-07 - Fork `F1-absent-escaping` resolved and closed. **Question:** must a producer derive `absent` literals per surface — escaped for HTML, raw for the writer deliverable — or is requiring the writer deliverable in `edit_evidence.paths` sufficient on its own? **Slot B round 1, quoted:** "A raw `absent` literal is therefore trivially not-present in `final.html` — the assertion passes without evidence — exactly where D3's cross-check is meant to bite." **Slot A round 1, quoted:** "The failure mode is a correct edit spuriously refused, not a false edit accepted... Adopt B's own fallback as the sole rule: for `applied_content`, `edit_evidence.paths` must include the writer deliverable." **Consequence:** whether a content edit that landed on the writer deliverable but not in `final.html` authorizes a resolve. **Disposition:** both slots withdrew their round-1 positions in round 2 and independently proposed checker-side normalization. Merged as E3 (two-view raw/decoded matching, D2 quantifiers unchanged), E5 (extract and reuse the existing `decodeHtml` rather than write a second entity table), and E4 (parse-time path coverage in slot A's weaker `.html`-member form, because the stronger `paths` ⊇ `touched_files` form creates an unrecoverable spurious refusal on multi-entry built-site rounds). Per-surface producer derivation is rejected as unpoliceable prose. Slot B's round-2 claim that no entity decoder exists in the repo was a grounding defect corrected by slot A's find at `mockup-extractor.ts:17`.
- 2026-08-07 - Implementation synthesis written by slot B. E4's parse-time coverage rule strengthens D2/D3 without amending them; flagged here for the fidelity audit. Advisory quality standards incorporated as named execution constraints in `## Quality Constraints`; Python, CSS, HTML/accessibility, and Web performance bands omitted as having no applicable surface. Baseline recorded: `bun test ./integrations/tests/` is 163 tests across 8 files with one failure at `lens-closure-proof.test.ts:319`.
- 2026-08-07 - **D13's `extractMetaSlice` reuse clause superseded by E9.** D13's sentence "Where local-versus-served comparison is wanted, reuse `.claude/skills/_shared/libraries/meta-slice/index.js` `extractMetaSlice`" is not executable as written: `extractMetaSlice(distPath)` walks a directory rather than accepting a fetched body, and it is a CommonJS export under `.claude/`, so importing it from `integrations/lens/` would break planning's own acceptance criterion that no file under `integrations/` imports from `.claude/`. The clause is superseded; D13's remaining substance — served-surface fetch for built-site rounds, reported in the resolve payload and the audit, never blocking — is carried forward unchanged by E9 and S6. D13 itself stays active; no planning amendment is required and no decision ID is retired.
- 2026-08-07 - Fidelity repair round 1, slot B, against slot A's attempt-1 `drift` verdict. All four mismatches accepted, none disputed. M1 and M2 land as E11 plus two S3 parse items, one tightened shipped-fixture item, and two corrected producer items, because both obligations were sitting in producer prose — the failure class D1 exists to remove. M3 lands as the supersession entry above. M4 lands as four added Tier-1 constraints in `## Quality Constraints` — Readability, Function size, Maintainability, and Churn and clones — so all eleven Tier-1 dimensions are now either incorporated with an applicable surface or disclaimed with a basis. Two acceptance criteria added for E11's refusals. No planning decision amended.
