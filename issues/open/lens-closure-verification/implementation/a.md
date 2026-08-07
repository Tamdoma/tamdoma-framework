# Position

Planning D1-D13 is executable against the live surfaces, and D1/D2/D6/D7/D8/D10 need no reinterpretation — the parser, the boundary loader, and the audit partition are exactly where the decisions say they are. Five execution-level problems must be settled before the first edit, and none of them reopens a planning decision.

**1. The verification commands the plan relies on are not run by this repo's pipeline.**
Every W1-W3 and W6 `Verify:` line is `bun test integrations/tests/<file>`. No package.json script runs that suite. `framework:verify:core` reaches the integrations tree only through `integrations:verify`, which is `bun integrations/verify.ts` — a structural check that asserts doc files exist, that `integrations/README.md` does not exist, that each declared command file exists, and that `_runner.ts` imports only `integrations/<name>/index` (`integrations/verify.ts`). It executes no test. The only place `bun test integrations/tests` appears in the repo is a manual instruction in `integrations/docs/add-integration.md:15`. So the gate this issue exists to build would land in a suite that `bun run framework:verify` never exercises: a later change could delete `authorizeClosure`'s evidence check and the repo would stay green. This is the single highest-value execution item and it is one line of package.json.

**2. D4's format regex breaks both existing test suites, not just the shipped fixture.**
W6 schedules regeneration of `.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json`, whose fingerprints are `"aa11"`, `"bb22"`, `"cc33"`, `"dd44"`. But the in-repo test manifests carry the same pathology: `integrations/tests/lens-verify-closures.test.ts:38` uses `fingerprint: 'proof-b'`, and `integrations/tests/lens-closure-proof.test.ts` asserts returned proof references with `fingerprint: 'valid-2'` in two separate tests (`integrations/tests/lens-closure-proof.test.ts:286`, `:333`). Enforcing `/^[0-9a-f]{64}$/` at parse turns every one of those into a parse failure. The fixture sweep is repo-wide across both suites plus the shipped connector fixture, and it must be a single commit-ordered step, not a W6 afterthought.

**3. `deliverable_dir` is already fully wired in the handoff schema; `annotations_path` is not.**
D9 reads as if new inputs must be added. In fact `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` already declares `deliverable_dir` as an input property and already requires it under the `connectors/resolve` and `connectors/verify-closures` conditionals. `connectors/resolve.md` already declares it required in frontmatter and simply never forwards it in the Step 3 dispatch line (`.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`). So D9's real schema work is narrower than stated, and one genuinely new key is missing: the D5 snapshot path. The schema's `inputs` object is `additionalProperties: false`, so an undeclared key is a hard validation failure, and the leaf frontmatter and the schema are cross-checked by the handoff-contract test lane (`.claude/hooks/tests/test-input-manifest-vocabulary.ts`, `test-handoff-schema-subroutine-contracts.ts`). Adding the key in only one of the two places fails `bun run hooks:verify`.

**4. `verify-closures` cannot be policed by the connector-lane rule, and should not be made policeable.**
`COMMAND_OWNERS` in `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` is typed `satisfies Readonly<Record<LensWriteCommand, readonly string[]>>`, and `LENS_WRITE_COMMANDS` does not contain `verify-closures` (`integrations/lens/write-commands.ts`). The rule's `classifyLensWrite` returns null for any command outside that list, so `--deliverable-dir` on `verify-closures` is structurally unreachable by the rule. D9's "every new path flag" therefore binds `resolve` only. Adding `verify-closures` to `LENS_WRITE_COMMANDS` to close the gap would be wrong: it issues one GET (`integrations/lens/commands/verify-closures.ts`) and the write lane also drags in the `--agent-acknowledged-write` gate. State the asymmetry in the plan instead of engineering around it.

**5. D13 has no implementation work anywhere in the planning checklist, and its named reuse target does not fit.**
No W1-W8 item carries `Basis: D13`. Worse, the reuse instruction does not hold against the live surface: `extractMetaSlice` is declared `function extractMetaSlice(distPath)` and walks HTML files under a directory (`.claude/skills/_shared/libraries/meta-slice/index.js:50`, exported at `:72`) — it is not a function over a fetched HTML string. It is also CommonJS under `.claude/`, which `integrations/lens/commands/verify-closures.ts` may not import without violating the exact boundary D11 exists to protect and the acceptance criterion "No file under `integrations/` imports from `.claude/`". D13 as written is not implementable in the integration tree.

**What is *not* a problem, contrary to a plausible reading of D6.**
D6 requires each `edit_evidence.paths` entry to be a member of the round's `touched_files`, and W6 wants an escaping fixture that resolves via the writer deliverable. Those are compatible: the mockup producer's round-block template already emits `"touched_files": ["final.html", "[writer deliverable relative path when content was applied]"]` (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:188`). No producer change is needed to make membership satisfiable.

# Recommended Direction

**Sequence in three landings, ordered by what unblocks what.**

**L0 — Make verification real, then rewrite fixtures.**
Add `"test:integrations": "bun test integrations/tests"` to package.json and chain it into `framework:verify:core` immediately after `integrations:verify`. Then sweep every fingerprint literal in `integrations/tests/lens-closure-proof.test.ts`, `integrations/tests/lens-verify-closures.test.ts`, and `.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json` to real 64-hex digests, and replace the shipped fixture's `"Refined headline"` with an actual replacement string. L0 lands green *before* any parser change, so the D4 regex in L1 is the only thing that can turn it red.

**L1 — The evidence gate (D1, D2, D3, D4, D6, D7, D8, D10).**
This is the client-facing repair and it has no cross-tree dependency. `edit_evidence` parsing and path validation go in `closure-proof.ts` beside the existing `parseEntry` helpers; the pure substance verifier takes the entry plus a `ReadonlyMap<string, string>` of observed content so `closure-proof.ts` keeps its current zero-`node:fs` shape; `authorizeClosure` calls it before `proofReference`. The file reads, resolution, containment re-assertion, and UTF-8 decodability check go in `closure-proof-input.ts`, which already owns `fs.readFile` and the typed remediation map (`integrations/lens/commands/closure-proof-input.ts`). `verify-closures.ts` replaces its two-array partition with four. Ship the four D8 codes with distinct remedies.

**L2 — Library relocation, fingerprint recomputation, snapshot plumbing (D5, D11).**
Destination: repo-root `shared/annotation-fingerprint/index.ts`. Repo top level is currently `.claude/`, `integrations/`, `issues/` only, so `shared/` is a new top-level directory — justified because no existing location is importable from both trees: `.claude/skills/_shared/libraries/` is unreachable from `integrations/` by the D11 boundary, `integrations/_internal/` is integration-private, and `.claude/shared/` holds design assets. Add `"shared/**/*.ts"` to `tsconfig.hooks.json`'s `include`, because `hooks:typecheck` (`tsc --noEmit -p tsconfig.hooks.json`) is the only project-mode `tsc` that `framework:verify:core` actually runs. Note the state this corrects: `tsconfig.skills.json` includes `.claude/skills/**/*.ts` and therefore nominally covers the library today, but no script runs `tsc -p tsconfig.skills.json` — `skills:typecheck` is an explicit five-file list that omits it — so the fingerprint recipe is type-checked by nothing at present.

For D5, the snapshot flag is `--annotations-snapshot`, and the durable artifact it names is `<subject-review-dir>/round-NNN/annotations.json`, the byte-identical copy-out that `connectors/pull` exists to produce precisely because `.temp/integrations/lens/<project-id>/annotations.latest.json` is overwritten every run (`.claude/skills/dev-lens-connector/subroutines/connectors/pull.md`). Add `annotations_path` to the handoff schema's `inputs` properties and to the `connectors/resolve` conditional's `required` list, add it to `connectors/resolve.md` frontmatter inputs, forward it in Step 3, and extend `validateResolveManifest` to cross-check it exactly as it cross-checks `--applied-annotations` today.

**D13: convert to a reporting-only item with a real mechanism, or record it as deferred.**
Since `extractMetaSlice` is unusable from `integrations/`, the honest options are (a) fetch the served page in `verify-closures.ts` and run the same literal presence check the local path uses — no HTML parsing, no new parser, no `.claude/` import — reporting `servedSurfaceChecked: true|false` and per-annotation served results without ever blocking; or (b) record D13 as deferred with the reason. I recommend (a): the check this issue defines is literal presence, and applying the identical literal check to the fetched body needs no parser at all, which satisfies `open-site-round.md` step 2's "do not replace this check with a new HTML regex parser" prohibition on its own terms.

# Risks

1. **D10's authorization requirement is a hard cutover for in-flight rounds.** Any manifest already on disk lacks `edit_evidence`, so every applied entry in every existing round becomes unresolvable the moment L1 lands. That is the intended behavior, but it means an operator mid-review must re-run the producer to regain closure. The rollout note must say this in plain terms and name the recovery path (re-run the producer round; do not hand-edit the manifest).

2. **The producers are prose and cannot be tested.** W5 changes two markdown subroutines. Nothing executes them. If the producers do not actually emit `edit_evidence`, the only observable symptom is that every resolve halts with `LENS_CLOSURE_EVIDENCE_MISSING` at the client's expense. Mitigation: the regenerated connector fixture at `.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json` is the closest thing to a producer conformance test, and `bun run test:lens-connector` runs it inside `framework:verify:core`. It must carry the full realistic shape, not a minimal one.

3. **D3's `needs_operator` rule silently reduces throughput.** Every applied design edit with no derivable literal anchor stops auto-resolving. Neither producer currently has a step that fails closed on "no anchor derivable," so the risk is a producer that emits `edit_evidence` with an empty-ish or fabricated `present` to keep the round moving. The parse-time rejection of an empty `present` array (D2) catches the empty case; it does not catch a fabricated one. Accept and record.

4. **Symlink refusal is platform-sensitive.** The repo runs on Windows (`comparablePath` lowercases resolved paths on `win32` in `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts`). A containment test built on POSIX symlink semantics may not exercise anything on the developer's actual platform. Use `fs.realpath` on the resolved path and compare against the realpath'd deliverable root, which behaves on both, and keep the symlink fixture skippable rather than failing on a platform that cannot create one unprivileged.

5. **A four-way partition changes an artifact consumers may already read.** `verify-closures.latest.json` currently emits `resolvedWithProof` and `resolvedWithoutSuppliedProof` (`integrations/lens/commands/verify-closures.ts`). Splitting `resolvedWithProof` into three renames a key that no longer exists. Grep for consumers before the rename and state in the plan whether the old key is dropped outright.

6. **Adding `test:integrations` to `framework:verify:core` may surface unrelated failures.** The suite has not gated anything; `integrations/tests/` also holds `hyperframes.test.ts`, `seo-spider*.test.ts`, and `runner.test.ts`. If any of those is currently red or environment-dependent, L0 stalls on work this issue does not own. Run the suite first; if it is not green, scope the new script to the two lens closure files and record the narrowing explicitly rather than silently.

# Simpler Alternative

Drop D13 entirely and land L0+L1 only, deferring L2 to its own issue.

D5 and D11 together are the expensive half: a new top-level directory, a tsconfig change, a pinned-prose move across two producers, a new handoff key with schema-plus-frontmatter-plus-enforcement fan-out, and a new command flag. None of it is needed to close the failure that motivated the issue. A client received `resolved` annotations whose edits were absent; `edit_evidence` alone stops that. Fingerprint recomputation catches a different failure — a manifest entry pointing at the wrong annotation — which nobody reported and which the producer's own re-entry diff already handles at `whole-skill-mockup-refine.md` Step 4.

D4's format regex is the exception and stays in L1: it is unconditional, offline, needs no relocation, and its cost is the fixture sweep L0 performs anyway.

I am not recommending this over the three-landing sequence, because D11 was an explicit operator decision on 2026-08-07 and the operator locked "fingerprint becomes an actually-checked field." I record it because if execution stalls, L0+L1 is a coherent, shippable, acceptance-satisfying subset, and L2 is a clean seam — not a half-finished change.

# Checklist

### E0 — Verification wiring and fixture sweep (lands first, green before any parser change)

- [ ] Run `bun test integrations/tests` and record the pre-change result. If not green, narrow the new script to the lens closure files and state the narrowing in the plan. `Basis: D1` `Verify: bun test integrations/tests` output captured in the implementation log.
- [ ] Add `"test:integrations": "bun test integrations/tests"` to package.json and chain it into `framework:verify:core` after `integrations:verify`. `Basis: D1` `Verify: bun run test:integrations` passes and the script name appears in the `framework:verify:core` chain.
- [ ] Replace every non-hex fingerprint literal in `integrations/tests/lens-closure-proof.test.ts` (including the `fingerprint: 'valid-2'` proof-reference assertions) with real 64-hex digests. `Basis: D4` `Verify: bun test integrations/tests/lens-closure-proof.test.ts`.
- [ ] Replace `fingerprint: 'proof-b'` and any sibling literals in `integrations/tests/lens-verify-closures.test.ts`. `Basis: D4` `Verify: bun test integrations/tests/lens-verify-closures.test.ts`.
- [ ] Regenerate `.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json`: real 64-hex fingerprints, `applied_text` set to an actual replacement string, `edit_evidence` on both applied entries, `touched_files` covering every evidence path. `Basis: D2, D3, D4` `Verify: bun run test:lens-connector`.

### E1 — Parser and authorization (`integrations/lens/closure-proof.ts`)

- [ ] Add optional `edit_evidence` to `AppliedAnnotationsEntry`; `$schema` stays `applied-annotations-v1`. `Basis: D2, D10` `Verify: bun test integrations/tests/lens-closure-proof.test.ts` — manifests with and without the field both parse.
- [ ] Parse `edit_evidence` through the existing `requireNonEmptyString` / `parseStringArray` helpers in the same style as `parseEntry`; reject an empty `present` array. `Basis: D2` `Verify: same command; a `present: []` fixture throws `LENS_CLOSURE_PROOF_INVALID`.`
- [ ] Reject absolute paths, `..` segments, and backslashes in `edit_evidence.paths`; require membership in the enclosing round's `touched_files`. `Basis: D6` `Verify: same command; separate fixtures for `../../etc/passwd`, `/abs/path`, `a\b`, and a non-member path each throw.`
- [ ] Enforce `/^[0-9a-f]{64}$/` on `fingerprint` and `previous_fingerprint`. `Basis: D4` `Verify: same command; a `"aa11"` fixture throws.`
- [ ] Extend `LensClosureProofErrorCode` with the four D8 codes. `Basis: D8` `Verify: same command asserts each `error.code` by value.`
- [ ] Add the pure substance verifier taking the entry plus `ReadonlyMap<string, string>` of observed content; no `node:fs` import enters this module. `Basis: D1` `Verify: bun test integrations/tests/lens-closure-proof.test.ts` unit case with an in-memory map, plus `rg "node:fs" integrations/lens/closure-proof.ts` returning nothing.`
- [ ] `authorizeClosure` requires `edit_evidence` for `applied_design` / `applied_content` and calls the verifier before `proofReference`. `Basis: D1, D10` `Verify: same command; a legacy entry without evidence throws `LENS_CLOSURE_EVIDENCE_MISSING`.`
- [ ] `ClosureProofReference` gains the verified paths. `Basis: D1` `Verify: same command asserts the returned reference shape including the new field.`

### E2 — Boundary I/O (`integrations/lens/commands/closure-proof-input.ts`)

- [ ] Parse `--deliverable-dir` with the same `LENS_CLOSURE_PROOF_REQUIRED` shape `loadClosureProofInput` already uses for `--applied-annotations`. `Basis: D9` `Verify: bun test integrations/tests/lens-closure-proof.test.ts` — omitting the flag throws `LENS_CLOSURE_PROOF_REQUIRED` carrying the annotation id.
- [ ] Resolve each evidence path under the deliverable root, re-assert containment on the `fs.realpath` result against the realpath'd root, read bytes into the observed-content map. `Basis: D6` `Verify: same command; an out-of-root symlink is refused before any read (fixture skipped when the platform cannot create one, with the skip logged).`
- [ ] Route read failures through `LensClosureProofError` as `LENS_CLOSURE_EVIDENCE_UNREADABLE`, reusing `REMEDIATION_BY_COMMAND`. `Basis: D8` `Verify: same command with a missing evidence file asserts the code and the offending path.`
- [ ] Reject evidence files whose bytes do not decode as UTF-8; never fall through to a pass. `Basis: D2, D8` `Verify: same command with a binary evidence file on an `applied_content` entry asserts refusal.`

### E3 — Commands

- [ ] `resolve.ts`: accept `--deliverable-dir`, pass observed content into `authorizeClosure`, fail before the PATCH. `Basis: D1, D9` `Verify: bun test integrations/tests/lens-closure-proof.test.ts` asserts the recorded request list contains no PATCH on an evidence failure.
- [ ] `verify-closures.ts`: accept `--deliverable-dir`; replace `resolvedWithProof` / `resolvedWithoutSuppliedProof` with the four D7 partitions, each carrying its own `meaning` string in the payload's `meaning` object. `Basis: D7, D9` `Verify: bun test integrations/tests/lens-verify-closures.test.ts` asserts all four partitions and each `meaning` byte-exactly.
- [ ] Grep for consumers of the removed `resolvedWithProof` key before deleting it; record the result. `Basis: D7` `Verify: rg "resolvedWithProof" --glob '!issues/**' returns only the changed command and its test.`
- [ ] Keep `verify-closures.latest.json` deterministic: fixed partition order, annotations still sorted by id as `verify-closures.ts` does today. `Basis: D7` `Verify: same command asserts byte-identical output across two runs.`

### E4 — Connector leaves, handoff schema, enforcement

- [ ] `connectors/resolve.md` Step 3: add `--deliverable-dir "<deliverable_dir>"` to the dispatch line — the input is already declared required in frontmatter and never forwarded. Document the four D8 halt codes and their remedies. `Basis: D9` `Verify: the dispatch line names every flag `integrations/lens/commands/resolve.ts` requires; inspect side by side.`
- [ ] `connectors/verify-closures.md`: forward `deliverable_dir`; document the four partitions. `Basis: D7, D9` `Verify: same inspection against `integrations/lens/commands/verify-closures.ts`.`
- [ ] Record in the plan that `verify-closures` is outside `LENS_WRITE_COMMANDS` and therefore outside connector-lane enforcement by construction, and that this is deliberate. `Basis: D9` `Verify: the statement appears in the implementation plan and matches `integrations/lens/write-commands.ts`.`
- [ ] `integration-write-non-canonical.ts`: extend `validateResolveManifest` to cross-check `--deliverable-dir` against `handoff.inputs.deliverable_dir` using the existing `comparablePath` comparison. `Basis: D9` `Verify: bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-integration-write-non-canonical.ts` with a mismatched-deliverable case asserting a block.

### E5 — Producers

- [ ] `apply-site-annotations.md`: emit `edit_evidence` per applied entry over Astro source owners only, never `dist/`; capture the pre-edit locator in Step 3 before the edit lands. `Basis: D2, D3` `Verify: the subroutine's manifest example carries `edit_evidence` with both `present` and `absent`.`
- [ ] `apply-site-annotations.md` Step 4: replace "Confirm the built routes corresponding to every applied entry contain the intended change" with the statement that `edit_evidence` is the machine-checked residue of that confirmation. `Basis: D1` `Verify: Step 4 no longer asserts an unenforceable confirmation.`
- [ ] `whole-skill-mockup-refine.md` Step 8: emit `edit_evidence` covering `final.html` and, for `applied_content`, the writer deliverable already listed in the template's `touched_files`; `present` must contain `applied_text` verbatim. `Basis: D2, D3` `Verify: the Step 8 round-block example shows both fields and the cross-check.`
- [ ] Both producers: state that an applied entry with no derivable literal anchor is `needs_operator`. `Basis: D3` `Verify: the sentence appears in both classification steps.`
- [ ] `apply-site-annotations.md` Step 2: correct the entry-versus-round scope wording so `base_file`, `page_scope`, and `touched_files` read as round-scoped. `Basis: D2` `Verify: the wording matches `parseRound` in `integrations/lens/closure-proof.ts`.`

### E6 — Fingerprint library relocation (D11)

- [ ] Create repo-root `shared/annotation-fingerprint/` and move `index.ts` there with byte-identical recipe content. `Basis: D11` `Verify: bun run test:mockup-refine` and `bun run test:lens-connector` produce identical digests to the pre-move run.
- [ ] Add `"shared/**/*.ts"` to `tsconfig.hooks.json`'s `include`, and state in the plan that `hooks:typecheck` is the only project-mode `tsc` inside `framework:verify:core` (`skills:typecheck` is an explicit file list that does not cover the library today). `Basis: D11` `Verify: bun run hooks:typecheck` covers the new path.
- [ ] Update the sole executable importer `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts:9`. `Basis: D11` `Verify: bun run test:mockup-refine` green.
- [ ] Move the pinned-owner declaration in `whole-skill-mockup-refine.md` Step 2 (line 124, "The executable owner of this recipe is `scripts/verify-refine-fixtures.ts`") and the path citation in `apply-site-annotations.md` Step 1 to the new location. `Basis: D11` `Verify: rg "_shared/libraries/annotation-fingerprint" returns nothing outside issue artifacts.`
- [ ] Confirm no file under `integrations/` imports from `.claude/`. `Basis: D11` `Verify: rg "\.claude/" integrations --type ts returns only the string literal in `integrations/verify.ts`.`

### E7 — Snapshot recomputation (D5, after E6)

- [ ] Add `annotations_path` to the handoff schema's `inputs` properties (the object is `additionalProperties: false`) and to the `connectors/resolve` conditional's `required` array. `Basis: D5, D9` `Verify: bun run test:lens-connector` and `bun run test:handoff-fixtures`.
- [ ] Add `annotations_path` to `connectors/resolve.md` frontmatter `inputs.required` and forward it as `--annotations-snapshot` in Step 3. `Basis: D5, D9` `Verify: bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-input-manifest-vocabulary.ts` and `test-handoff-schema-subroutine-contracts.ts`.
- [ ] `resolve.ts`: read the snapshot, recompute the fingerprint via the relocated library, compare to the entry's `fingerprint`. `Basis: D5, D11` `Verify: bun test integrations/tests/lens-closure-proof.test.ts` — a mismatching entry throws `LENS_CLOSURE_PROOF_MISMATCH`; a matching one authorizes.
- [ ] Document in `connectors/resolve.md` that the snapshot is the durable `round-NNN/annotations.json` copy-out, never `.temp/.../annotations.latest.json`. `Basis: D5` `Verify: the prose matches `connectors/pull.md` Step 2's copy-out contract.`
- [ ] Extend `validateResolveManifest` to cross-check `--annotations-snapshot` against `handoff.inputs.annotations_path`. `Basis: D9` `Verify: .claude/hooks/tests/test-integration-write-non-canonical.ts` with a mismatched-snapshot case asserting a block.

### E8 — D13 served-surface reporting (resolve before execution)

- [ ] Replace D13's `extractMetaSlice` reuse with the literal presence check already built for the local path, applied to the fetched served body — or record D13 as deferred with the reason. `extractMetaSlice(distPath)` walks a directory and is CommonJS under `.claude/`, so it is neither signature-compatible nor importable from `integrations/`. `Basis: D13` `Verify: `.claude/skills/_shared/libraries/meta-slice/index.js:50` signature confirms the mismatch; the implementation plan records the chosen path.`
- [ ] If implemented: served-surface results appear in the resolve payload and the audit and never block. `Basis: D13` `Verify: bun test integrations/tests/lens-closure-proof.test.ts` — a served-fetch failure still authorizes when local evidence holds.

### E9 — Preservation and documentation

- [ ] Duplicate-id rejection, duplicate-round rejection, latest-round-only resolve, the disposition enum, the required-field-by-disposition map, and the `--agent-acknowledged-write` gate all still hold. `Basis: D10` `Verify: bun run hooks:verify` and `bun test integrations/tests`.
- [ ] A manifest with no `edit_evidence` still parses; only `authorizeClosure` refuses it. `Basis: D10` `Verify: bun test integrations/tests/lens-closure-proof.test.ts`.
- [ ] Rollout note: every existing on-disk round becomes unresolvable at L1; recovery is re-running the producer round, never hand-editing the manifest. `Basis: D10` `Verify: the note appears in the implementation plan's rollout section.`
- [ ] Update `.claude/docs/reference-index.md` rows for every changed surface, including the library's new path. `Basis: D1, D7, D9, D11` `Verify: rg for the old library path in the index returns nothing; each changed file's row describes its new behavior.`

## Rebuttal Addendum

### Rebuttal Round 1

Slot B and I independently reached the same three headline conclusions — repo-root `shared/` as the D11 destination, the planning checklist's `Verify:` lines being wrong for `integrations/` surfaces, and D10's missing rollout note. Those are settled. What follows is where B's position needs correcting, and where it is right and mine was silent.

**Conceded outright.**

- **B's E4 is a real gap in my checklist.** `buildAuditClosureProofIndex` sorts rounds descending and takes the first applied entry per id, so every annotation is judged against its newest applied round (`integrations/lens/closure-proof.ts`). D7's four partitions are only stable on multi-round work because of that, and nothing asserts it. B's two-round same-id fixture belongs in the plan; my E3 has no equivalent item.
- **B's R-B4 sharpens my containment item.** I specified `fs.realpath` plus a realpath'd root but never named the case-normalization. `comparablePath` resolves then lowercases on `win32` before comparing (`.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts`), and this repo runs on `win32`. The containment compare must use that same normalization, and B's mixed-case acceptance fixture is worth having.
- **B's R-B6 gate-versus-filter distinction is better than my wording.** "Restrict matching to decodable files" implemented as a filter yields an empty candidate set and an `absent`-only entry then passes vacuously. Gate, do not filter.
- **B's E5 error-message point improves my Risk 1.** I stated the cutover; B's addition that `LENS_CLOSURE_EVIDENCE_MISSING` should name the producing subroutine the way `HALT: MISSING_APPLIED_ANNOTATIONS` does (`.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md` Step 1) is what makes the remedy actionable mid-batch.
- **B's S2 atomicity is right and my E0/E1 split is wrong on one point.** The regenerated fixture must carry `edit_evidence`, whose shape only exists once the parser lands, so the fixture regeneration and the parser are one commit. My E0 correctly separates the *fingerprint* sweep (which needs no new shape) but wrongly puts `edit_evidence` fixture regeneration there too. Split E0 into the fingerprint-literal sweep (before) and the `edit_evidence` fixture work (with the parser).
- **B's reference-index rows are correct, and there is a third.** Rows 94 and 342 carry the old library path; row 102, `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md`, also lists it in its related-surface column (`.claude/docs/reference-index.md`).

**R-A1 (high) — B's `tsconfig.fingerprint.json` copies a precedent that this repo's verification never runs.**
The structural claim is accurate: `tsconfig.ahrefs.json` does enumerate a `_shared/libraries` library plus named cross-skill consumers under `ES2022`/`ESNext`/`bundler`/`strict`/`types: ["bun"]`. What B did not check is whether that config is ever executed. `ahrefs:typecheck` exists as a script and `framework:verify:core` does not chain it — the chain includes `test:ahrefs-env-runner` and `test:ahrefs-client` and stops there (`package.json`). So the cited precedent is a dead config, and a fifth config added the same way inherits exactly that. Two acceptable resolutions, and the plan must pick one explicitly: add `tsconfig.fingerprint.json` **and** chain a `fingerprint:typecheck` script into `framework:verify:core`; or add `shared/**/*.ts` to `tsconfig.hooks.json`'s `include`, which is the only project-mode `tsc -p` the chain actually runs (`hooks:verify:core` → `hooks:typecheck`; `skills:typecheck` is a bare-flag explicit file list, not a project config). I prefer the second for the library itself. B's extra idea of pulling `integrations/lens/**/*.ts` under type-checking is a genuine gain worth keeping either way — it is the first coverage any Lens integration file would have — but it only counts if the config runs.

**R-A2 (high) — four of B's `Verify:` lines are hollow, which is the defect B's own E2 exists to eliminate.**
B verifies index-row updates and the relocation sweep with `bun run docs:audit-drift`. That script is `bun issues/.scripts/audit-reference-index-drift.ts --self-test` (`package.json`), and `runCli` returns immediately after `runSelfTest()`, which runs three in-memory fixture assertions and never opens the working tree's `.claude/docs/reference-index.md` (`issues/.scripts/audit-reference-index-drift.ts`). It cannot detect a stale row. The real audit form is `--worktree-slug <slug>`, which derives base/head from the issue branch. Replace every `Verify: bun run docs:audit-drift` with `bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug lens-closure-verification`.

**R-A3 (high) — the relocation silently drops the library out of index-audit scope; neither of us caught this.**
The drift audit's scopes come from `grounding.indexed_scopes` in `issues/config.yaml`: `.claude/docs/`, `.claude/skills/`, `.claude/workflow/`, `.claude/hooks/`, `.claude/schemas/`, `.claude/shared/`, `.claude/workspaces/`. Repo-root `shared/` is not among them, and neither is `integrations/`. So moving the library to `shared/annotation-fingerprint/` classifies as a rename out of indexed scope — the audit's own self-test pins that case as an index-row *removal* — and the library is never index-audited again at its new path. Fix, one line: add `shared/` to `grounding.indexed_scopes`, and state in the plan whether `integrations/` should join it or stay deliberately unindexed. Without this, W7's index obligation becomes permanently unenforceable for the very file D11 moves.

Related index drift found in the same pass: row 342 already lists `integrations/lens/closure-proof.ts` as a related surface of the fingerprint library, but `closure-proof.ts` neither imports nor checks the fingerprint recipe today (`integrations/lens/closure-proof.ts`). The index asserts a relationship the code does not have; D5 is what will finally make it true. Record it as a tension rather than quietly letting the move paper over it.

**R-A4 (high) — R-B1's severity and its fix are both wrong; the check already fails closed.**
B says a raw `absent` literal is "trivially not-present in `final.html` — the assertion passes without evidence." Walk the actual rules. `absent` must hold across **all** listed paths, so a surface that still carries the raw original fails the entry; vacuity on the HTML surface can only ever be redundant, never rescuing. And `present` is matched in at-least-one path while D3 requires it to contain `applied_text` verbatim — so if a producer lists only `final.html` for a string carrying `&`, the HTML holds `&amp;`, `present` matches nowhere, and the entry throws `LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT`. The failure mode is a correct edit spuriously refused, not a false edit accepted. That is medium, not high, and it inverts the fix.

So reject B's primary remedy — "producers derive `absent` per surface, escaped for HTML, raw for the writer deliverable." It adds a producer obligation nothing can machine-check, creates a new way to be wrong (an escaped literal emitted for a path that needs the raw form), and changes no accept/reject outcome. Adopt B's own fallback as the sole rule: for `applied_content`, `edit_evidence.paths` must include the writer deliverable. It costs nothing — the mockup round-block template already emits `"touched_files": ["final.html", "[writer deliverable relative path when content was applied]"]` (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:188`), so D6's membership requirement is satisfiable with no producer change. Escaping is a content-edit problem only: `applied_design` anchors are class names, attribute values, tokens, and asset URLs, none of which are entity-escaped.

B's proposed fixture stays, with its assertion inverted: assert the resolve fails when only `final.html` is listed — but as a `present` failure, which is what the code will actually produce.

**R-A5 (medium) — B's execution order never establishes a baseline, because B assumes a suite that is not gated.**
B's E2 lists `bun test integrations/tests/*.test.ts` as the honest behavior commands. Correct, and still unrun: `framework:verify:core` reaches the integrations tree only through `integrations:verify`, which is `bun integrations/verify.ts` — doc-file existence, the absent `integrations/README.md`, declared command files, and `_runner.ts`'s import boundary, with no test execution (`integrations/verify.ts`). The single mention of `bun test integrations/tests` anywhere in the repo is a manual instruction at `integrations/docs/add-integration.md:15`. B's ordering therefore starts with the relocation and never proves the closure suite was green beforehand, so the first red result after the parser change is unattributable. Wire `test:integrations` into `framework:verify:core` and record the pre-change result before step 1.

**R-A6 (medium) — B's S5 schema item is under-specified where it matters.**
"Add the new required inputs to `lens-connector-handoff.schema.json`" reads as if `deliverable_dir` is new. It is not: it is already a declared `inputs` property and already `required` under both the `connectors/resolve` and `connectors/verify-closures` conditionals, and `connectors/resolve.md` already declares it required in frontmatter and simply never forwards it in the Step 3 dispatch line. The one genuinely new key is the D5 snapshot path. Three specifics the plan needs: `inputs` is `additionalProperties: false`, so an undeclared key is a hard validation failure; the leaf frontmatter and the schema are cross-checked by `.claude/hooks/tests/test-input-manifest-vocabulary.ts` and `test-handoff-schema-subroutine-contracts.ts`, so a one-sided addition fails `bun run hooks:verify`; and the durable artifact the flag names is `<subject-review-dir>/round-NNN/annotations.json`, never `.temp/integrations/lens/<project-id>/annotations.latest.json`, which `connectors/pull` Step 2 exists to copy out of precisely because the runner overwrites it every run.

**R-A7 (medium) — "cross-check every new path flag" cannot bind `verify-closures`.**
`classifyLensWrite` returns null for any command outside `LENS_WRITE_COMMANDS`, and that list has no `verify-closures`; `COMMAND_OWNERS` is typed `satisfies Readonly<Record<LensWriteCommand, readonly string[]>>` (`.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts`, `integrations/lens/write-commands.ts`). Enforcement binds `resolve` only. Do not close the gap by promoting `verify-closures` into the write lane — it issues one GET (`integrations/lens/commands/verify-closures.ts`) and the write lane also imposes the `--agent-acknowledged-write` gate. State the asymmetry in the plan.

**R-A8 (low) — D13: B's deferral is defensible, but for a weaker reason than the one that decides it.**
R-B7's network-risk argument is sound as far as it goes. The decisive fact is that D13's named reuse is not implementable at all: `extractMetaSlice(distPath)` walks HTML files under a directory rather than taking a fetched body (`.claude/skills/_shared/libraries/meta-slice/index.js`), and it is CommonJS under `.claude/`, so importing it from `integrations/lens/commands/verify-closures.ts` breaks the exact boundary D11 exists to protect and the acceptance criterion that no file under `integrations/` imports from `.claude/`. Either defer D13 with that reason recorded, or implement it as the same literal presence check applied to the fetched body — no parser, no import, no boundary violation. What synthesis cannot do is carry D13 forward as written: it currently has no implementation item in either checklist, so the fidelity join fails on it unless it is implemented or explicitly superseded.

### Rebuttal Round 2 — fork `F1-absent-escaping`

**Concession first: R-A4's severity inversion is wrong, and slot B's scenario is reachable.**

I argued that `absent`'s all-paths quantifier means "a surface that still carries the raw original fails the entry," so vacuity on the HTML surface "can only ever be redundant, never rescuing." That holds only when the replaced original contains no character HTML escapes. When it contains one, the raw literal is not what the unchanged `final.html` carries, so the all-paths quantifier passes over that surface without testing it. The redundancy I claimed is conditional on the literal, and the condition fails exactly in B's case. I withdraw the severity downgrade.

**Answer to question 1 — yes, it authorizes a resolve, and membership alone does not stop it.**

Take `paths: ["final.html", "content/home.md"]`, both members of the round's `touched_files` per the template at `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:188`. Original `Fish & Chips`, replacement `Seafood Platter`. The producer writes the writer deliverable and skips the HTML working copy, violating Step 7's dual write-back (`whole-skill-mockup-refine.md:154-163`) — the exact producer failure this issue exists to catch.

- `present = ["Seafood Platter"]`, at-least-one: found in `content/home.md`. Passes.
- `absent = ["Fish & Chips"]`, all-paths: gone from `content/home.md`; `final.html` still holds `Fish &amp; Chips`, so the raw literal is not there either. Passes.
- `authorizeClosure` returns a proof reference. `final.html` — the deliverable the client actually sees — never changed.

Membership of the writer deliverable in `paths` is what makes `present` succeed here; it does not make the HTML surface get checked. My round-1 disposition ("adopt B's own fallback as the sole rule") is therefore insufficient on its own. B's diagnosis stands; my correction of it does not.

What survives from R-A4 is the opposite-direction case, and it is not in dispute: with the escapable character in the *replacement* and only `final.html` listed, `present` matches nowhere and a correct edit is spuriously refused. Both directions are real. They are the same defect seen from two sides — the checker compares raw literals against a surface that stores them escaped — and any fix that addresses only one direction leaves the other.

**Answer to question 2 — per-surface derivation is not the smallest fix, and it is not the fix I recommend. Normalize at the matching boundary.**

Rule out the cheaper candidates the brief names:

- *Change the `absent` quantifier.* It is already all-paths. Nothing weaker helps, and nothing stronger exists.
- *Require `present` to match in every path for `applied_content`.* This closes the missing-HTML-edit case (the unchanged `final.html` would not contain the replacement) but reintroduces R-A4's spurious refusal as the normal case rather than the edge case: any replacement containing `&`, `<`, `>`, `"`, `'`, or a character the producer emits as a numeric reference now fails on the HTML path for every correct edit. It trades a false accept for a systematic false refuse.
- *Per-surface derivation* (B's primary remedy). It works, at the cost of a producer obligation no code can check, applied by an LLM-run prose subroutine, with a new failure mode in each direction (escaped literal on a raw-form path, raw literal on an escaped-form path). It also has to be restated separately for `applied_design` — see question 4.

The smallest fix that closes both directions is to make the matcher surface-agnostic instead of making the producer surface-aware: **match each literal against two views of every evidence file — the raw bytes and an entity-decoded view.** `present` succeeds if a literal occurs in either view of at least one listed path. `absent` fails if a literal occurs in either view of any listed path. Quantifiers in D2 are unchanged; D3's `applied_text`-verbatim cross-check is unchanged; the producer contract shrinks to "emit the literals as they read in the source you edited," which is what a producer can actually do.

Re-run the worked example under this rule: the decoded view of the unchanged `final.html` contains `Fish & Chips`, `absent` fails on that path, and the entry throws `LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT`. Re-run R-A4's example: the decoded view of `final.html` contains the replacement, `present` matches, the correct edit is not refused. One rule, both directions, no producer obligation added.

**The decoder already exists in this repo and must not be written twice.** `decodeHtml` at `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts:17` handles `&nbsp;`, `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&#39;`, and both numeric forms, and it is executable and gated: `validators:verify-mockup-coverage-fixtures` runs `verify-fixtures.ts` inside the `framework:verify:core` chain (`package.json:64`, `:78`). It is also the repo's existing answer to precisely this question — "does this writer-deliverable text appear in the paired mockup HTML" — which is the cross-surface check `test-verify/subroutines/verify/mockup-content-coverage.md` performs. Reusing its entity table rather than inventing a second one is the DRY answer, and it means the closure gate and the coverage verifier cannot disagree about what `&amp;` means.

It is under `.claude/`, so `integrations/lens/` may not import it (D11, and the acceptance criterion that no file under `integrations/` imports from `.claude/`). The destination already exists in this issue's plan: D11 creates a repo-root shared-code location. Extract `decodeHtml` there as `shared/html-entities/index.ts` in the same landing as the fingerprint library, import it from both `mockup-extractor.ts` and the new closure verifier, and let `validators:verify-mockup-coverage-fixtures` serve as the move's regression gate. This adds one file to an already-scheduled relocation and creates no new pattern.

Three boundaries on the reuse:

- Take `decodeHtml` only. Do **not** reuse `normalizeText` (`.../mockup-paragraph-coverage/scripts/lib/normalizer.ts:3`): it lowercases, collapses whitespace, and strips outer punctuation. Those are correct for prose-coverage matching and wrong here — they would make `absent` under-strict and would destroy case-sensitive `applied_design` anchors such as class names, token names, and asset URLs.
- Take no part of `extractMockupCorpus`. It parses with `node-html-parser` and removes `script`, `style`, `noscript`, and `template` (`mockup-extractor.ts:6-15`). The closure verifier does pure string work on file bytes, with no DOM parse — which also keeps it inside `connectors/open-site-round.md` step 2's prohibition on a second HTML parser.
- Apply the decoded view to every evidence file, not to a path-extension allowlist. There is no reliable file-type taxonomy here (`apply-site-annotations.md` evidence paths are Astro source owners, not HTML), and a two-view match needs none.

Residual risk, accepted and recorded: a markdown deliverable that legitimately contains the literal text `&amp;` decodes to `&`, so an `absent` literal containing `&` could fail on a surface that no longer carries the original. That is a spurious refusal, not a false accept — the gate fails closed, and the remedy is the producer re-running the round.

**Answer to question 3 — two pieces of machine-checkable residue, plus one the normalization removes the need for.**

1. *Parse-time path completeness for `applied_content`.* Require `edit_evidence.paths` to contain every member of the enclosing round's `touched_files`. This is checkable in `parseEntry` against data already in the same round object (`touched_files` is round-scoped at `integrations/lens/closure-proof.ts:34`, `:159`), it needs no file reads, and it is the enforceable form of "include the writer deliverable" — stronger, because it also refuses the mirror omission where a producer lists only the writer deliverable and leaves `final.html` unchecked. For the mockup producer `touched_files` is exactly `["final.html", "<writer deliverable>"]`, so the rule is the intended pair. One risk to record: a round touching several writer deliverables forces every `applied_content` entry to claim all of them, and shared boilerplate across two deliverables could produce a spurious `absent` failure. If synthesis judges that risk real, the weaker checkable form is: `paths` must contain at least one non-`.html`/`.htm` member and every `.html`/`.htm` member of `touched_files`.
2. *The shipped connector fixture.* `.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json` is regenerated anyway (E0/E1) and `test:lens-connector` runs inside `framework:verify:core` (`package.json:78`). It must carry the escaping case concretely: an `applied_content` entry whose `absent` literal contains `&`, over a `final.html` fixture holding the escaped form. That is the only executable conformance surface either producer has.
3. *The obligation itself.* Under normalization there is no per-surface producer rule left to police — the producer emits raw source literals, which is what it already does. That is the decisive argument for this fix over B's: it converts an unpoliceable prose obligation into checker code, which is the same move D1 makes against Finding 2's unenforced Step 4 prose. B's remedy repeats the pattern this issue exists to break.

What cannot serve as residue: `test-verify`'s `mockup-content-coverage` subroutine. It runs in the producer's lane at Step 10, not the closure lane, it is invoked by prose, and it matches normalized prose paragraphs rather than literals, so it neither gates a resolve nor tests what `edit_evidence` asserts.

**Answer to question 4 — yes, and the same rule covers it with no separate statement.**

The brief is right that neither slot addressed it, and it defeats part of my R-A4 claim that "`applied_design` anchors are class names, attribute values, tokens, and asset URLs, none of which are entity-escaped." Class names and token names are not escaped. Attribute values are: an asset URL carrying a query string is written `src="/img/hero.avif?v=2&amp;w=800"` in HTML, so a raw `absent` literal `?v=2&w=800` is vacuously absent from an unchanged `final.html` in exactly the way B described for content. `&lt;` and `&quot;` inside attribute values are reachable the same way.

Under the two-view rule this needs no additional decision text: the decoded view of `final.html` carries the raw URL and `absent` bites. Under per-surface derivation it would need its own producer statement for `applied_design` — one B's remedy does not contain, and one that is harder to write, because the design producer's anchors span both escaped surfaces (attribute values, URLs) and unescaped ones (class and token names) inside the same file. Add one fixture: an `applied_design` entry whose `absent` is a query-string asset URL, asserting refusal against an unchanged `final.html`.

**Disposition.**

- `absent` stays raw-form and producer-derived; per-surface derivation is rejected, on the ground that it is unpoliceable, not on the ground that the hole is not real.
- The verifier matches every literal against both the raw and entity-decoded views of each evidence file; `present` at-least-one path, `absent` all paths, both quantifiers unchanged.
- `decodeHtml` is extracted to the repo-root shared location D11 already creates and imported by both trees; `normalizeText` and the DOM parse are not reused.
- For `applied_content`, `edit_evidence.paths` must contain every member of the round's `touched_files`, checked at parse.
- Two fixtures land: escaped `absent` on a content edit, escaped query-string `absent` on a design edit; both assert `LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT`.
- Checklist impact: E1 gains the two-view matcher and the paths-completeness parse rule; E6 gains the `decodeHtml` extraction and the `mockup-extractor.ts` import update, gated by `validators:verify-mockup-coverage-fixtures`; E0/E1's fixture work gains the two escaping fixtures.

## Fidelity Audit

### Attempt 1 — `drift`

**Audited implementation-plan revision:** `implementation/plan.md` as of the `## Addendum Log` entry "2026-08-07 - Implementation synthesis written by slot B", carrying execution decisions E1-E10 and checklist sections S1-S8.

**Evidence:** `planning/plan.md` (D1-D13, Findings 1-12, acceptance criteria), `implementation/plan.md`, and `advisory-quality-standards.md`. Slot B's implementation position was not read.

**Forward join — every active `D` has implementation work and verification.**

| Decision | Implementation work | Verification |
| --- | --- | --- |
| D1 | S3 verifier, `authorizeClosure`, `ClosureProofReference`; S1 gating | present |
| D2 | S3 parse shape, empty-`present` rejection, two-view matching | present |
| D3 | S3 escaping fixtures; S7 producer statements | **partial — see M1, M2** |
| D4 | S1 sweep, S3 regex | present |
| D5 | S6 snapshot recomputation and prose | present |
| D6 | S3 path rules, S4 containment | present |
| D7 | S5 four partitions, newest-round semantics | present |
| D8 | S3 code extension, S4 `UNREADABLE` routing | present |
| D9 | S6 schema/leaf, S7 enforcement | present |
| D10 | S3 optional parse, S8 preservation, `## Rollout` | present |
| D11 | S2 all four binding constraints | present |
| D12 | S8 acceptance-criteria item | present |
| D13 | S6 served-surface item | **contradicted — see M3** |

**Reverse join — every executable implementation item cites an active `D`.** Satisfied. All 46 checklist items across S1-S8 carry a `Basis:` naming active decision IDs, and all carry a `Verify:` clause. No item cites a superseded or invented ID. Two items lean on D1 for verification-infrastructure work (S1's script wiring and baseline capture) rather than for gate placement; that is a wide reading of D1, not a contradiction of it, and it is not recorded as a mismatch.

**Mismatches.**

**M1 — D3's `applied_text` cross-check has no code enforcement, and the plan asserts it as already settled.**
D3 states that for `applied_content`, `present` "must contain `applied_text` verbatim" and that "the two fields cross-check, and a producer cannot describe one edit and anchor another." E3 says "D3's `applied_text`-verbatim cross-check is unchanged," but that check does not exist in code today and no S1-S8 item implements it. The only checklist appearance is S7's producer item — "`present` must contain `applied_text` verbatim" — whose `Verify:` inspects the Step 8 round-block example. That places the cross-check in prose the producer is asked to honor, which is the exact failure class D1 exists to remove and planning Finding 2 names as the root cause. Smallest repair: one S3 parse-or-verify item asserting `present` contains `applied_text` for `applied_content` entries, with a fixture whose `present` anchors a different string than `applied_text` and throws.

**M2 — `absent` is not required for applied dispositions, so the gate degrades to presence-only.**
D3's heading is "`absent` is required wherever a pre-edit locator exists," and for `applied_content` it states "`absent` must carry the replaced original." S3 rejects an empty `present` array (D2) and never constrains `absent`. An entry with `absent: []` therefore parses and authorizes on `present` alone — the presence-only anchor planning Finding 5 rejects outright ("'This string is in the file' is satisfied by a string that was already there"). E4's path-coverage rule does not cover this: it constrains which paths are listed, not whether a removal assertion exists. Smallest repair: one S3 item rejecting an empty or absent `absent` array for `applied_design` and `applied_content` at parse, with the anchorless case routed to `needs_operator` per D3's third clause, plus a fixture.

**M3 — E9 contradicts D13's reuse clause without recording a supersession.**
D13 says "Where local-versus-served comparison is wanted, reuse `.claude/skills/_shared/libraries/meta-slice/index.js` `extractMetaSlice`." E9 says "No HTML parser, no `.claude/` import, no `extractMetaSlice`," and S6's item implements the rejection. E9's *reason* is correct and I reached the same conclusion independently: `extractMetaSlice(distPath)` walks a directory rather than taking a fetched body, it is CommonJS under `.claude/`, and importing it from `integrations/` breaks planning's own acceptance criterion that no file under `integrations/` imports from `.claude/`. D13 is internally inconsistent with that criterion. But the fidelity contract is bidirectional: an executable item may not contradict an active `D`, and this one does. The synthesizer flagged E4 for this audit and did not flag E9, which is the item that actually diverges. Smallest repair: record the supersession explicitly — an `## Addendum Log` entry in `implementation/plan.md` marking D13's `extractMetaSlice` reuse clause superseded, naming the acceptance-criterion conflict as the reason, with D13's blocking-behavior and reporting requirements carried forward unchanged. This is plan-level bookkeeping under the Decision Identity Rule, not a planning amendment; D13's substance is preserved.

**M4 — four applicable Tier-1 advisory dimensions are omitted without basis.**
`## Quality Constraints` incorporates seven Tier-1 dimensions (Complexity, Nesting, Signature width, DRY, Dead code, Elegance, Execution speed) and disclaims the four Tier-2 bands with a stated basis. It omits four Tier-1 dimensions that do have applicable surfaces in this diff: Readability (cognitive complexity, threshold 15), Function size (at most 50 physical lines), Maintainability Index, and Churn and clones. Every one of them applies to the new TypeScript functions in `closure-proof.ts` and `closure-proof-input.ts`, and Churn-and-clones bears directly on this plan's largest structural move — two files extracted into `shared/` with their call sites rewritten, which is exactly the copied-versus-moved-lines and single-call-site-abstraction question that dimension measures. The reference's applicability rule is that a dimension which cannot apply is recorded as `not applicable to this diff` with a one-line basis; silent omission is neither incorporation nor disclosure. Smallest repair: add the four dimensions to `## Quality Constraints` as named constraints, or record each as not applicable with its basis.

**Not mismatches, recorded so the next audit does not relitigate them.**

- **E4's parse-time path coverage** strengthens D2/D3/D6 without contradicting them and was flagged by the synthesizer. It adds a refusal planning did not decide, and I accept it: the `.html`-member form is the one I recommended in round 2 after the stronger form's dead end, and the built-site vacuity case is correctly reasoned. The corresponding new acceptance criterion is consistent with planning's.
- **E3's two-view matching** preserves D2's quantifiers verbatim and adds no producer obligation. Faithful.
- **E2's new tsconfig plus chained script** satisfies D11's fourth binding constraint, which required implementation planning to state which config covers the new path.
- **E6's `indexed_scopes` correction and E1's suite gating** are execution surfaces planning did not name; both are declared in `## Scope`, and neither contradicts a decision.
- **The `## Rollout` section** discharges D10's cutover obligation, which planning left to implementation.

**Verdict: `drift`.** First drift. `state.yaml` stays at `I-synth`. The mismatch list above routes to slot B for implementation-plan repair and a fresh audit. M1 and M2 need new checklist items; M3 and M4 need recorded text. None of the four requires reopening a planning decision.

### Attempt 2 — `faithful`

**Audited implementation-plan revision:** `implementation/plan.md` as of the `## Addendum Log` entry "2026-08-07 - Fidelity repair round 1, slot B, against slot A's attempt-1 `drift` verdict", carrying execution decisions E1-E11 and checklist sections S1-S8 (55 executable items).

**Evidence:** `planning/plan.md` (D1-D13, Findings 1-12, acceptance criteria), `implementation/plan.md`, and `advisory-quality-standards.md`. Slot B's implementation position was not read.

**Attempt-1 mismatch disposition.**

| Mismatch | Repair landed | Verified against |
| --- | --- | --- |
| M1 — `applied_text` cross-check unenforced | E11 bullet 1 makes it a parse-time refusal; S3 item asserts a `present` anchoring a different string throws `LENS_CLOSURE_PROOF_INVALID`; S7's producer item now states the obligation is refused at parse rather than requested in prose; acceptance criterion added | D3 clause 1 |
| M2 — `absent` unconstrained, gate degrades to presence-only | E11 bullet 2 requires a non-empty `absent` for both applied dispositions; S3 item asserts `absent: []` and omitted `absent` each throw, with `needs_operator` still parsing without evidence; shipped-fixture item tightened so the fixture satisfies E11 rather than being grandfathered; acceptance criterion added | D3 clauses 1-3, planning Finding 5 |
| M3 — E9 contradicting D13 with no recorded supersession | `## Addendum Log` entry dated 2026-08-07 marks D13's `extractMetaSlice` reuse clause superseded, names the acceptance-criterion conflict as the reason, and carries D13's never-blocks / built-site-scope / report-in-payload-and-audit substance forward; E9 states the same; D13 stays active and keeps its ID | Decision Identity Rule; D13 |
| M4 — four Tier-1 dimensions omitted without basis | `## Quality Constraints` adds Readability, Function size, Maintainability, and Churn and clones as named constraints, each naming its surface and its smallest remedy | `advisory-quality-standards.md` Tier 1 and `## Applicability` |

All four repairs land where the mismatch was, and none reopens a planning decision.

**Forward join — every active `D` has implementation work and verification.**

| Decision | Implementation work | Verification |
| --- | --- | --- |
| D1 | S3 pure verifier, `authorizeClosure` gate, `ClosureProofReference`; S1 suite gating and baseline | present |
| D2 | S3 parse shape and empty-`present` rejection; S4 raw/decoded content map | present |
| D3 | E11 parse refusals with S3 items; S3 escaping fixtures; S7 producer statements and the anchorless-`needs_operator` sentence | present |
| D4 | S1 three-file literal sweep and fixture regeneration; S3 regex | present |
| D5 | S6 schema key, leaf forwarding, recomputation, durable-snapshot prose | present |
| D6 | S3 path rules; S4 realpath containment with `win32` normalization | present |
| D7 | S5 four partitions, newest-round semantics, determinism, `resolvedWithProof` consumer grep | present |
| D8 | S3 code extension; S4 `UNREADABLE` routing and the UTF-8 gate | present |
| D9 | S6 schema and leaf frontmatter; S7 leaves and `validateResolveManifest` | present |
| D10 | S3 optional parse; S8 preservation; `## Rollout` | present |
| D11 | S2 all four binding constraints plus `tsconfig.fingerprint.json`, its chained script, and the `indexed_scopes` correction | present |
| D12 | S8 item; acceptance-criteria residual-gap bullet | present |
| D13 | S6 served-surface item; E9 supersession recorded | present |

**Reverse join — every executable implementation item cites an active `D`.** Satisfied across all 55 items in S1-S8. Every item carries both `Basis:` and `Verify:`, every cited ID is in the active D1-D13 set, and no item cites an `E` identifier as its basis or names a superseded clause. Verification is command-backed on every executable surface; the prose surfaces (producer subroutines, connector leaves, index rows, the `verify-closures` asymmetry statement) name the artifact state to inspect and the condition that makes it correct, which is what the checklist bar requires of a non-executable surface.

No item contradicts its cited decision. The three additive strengthenings — E4's parse-time path coverage, E11's two refusals, and E1/E6's execution surfaces planning did not name — sit inside D2/D3/D6/D10's intent, are declared in `## Scope` or the `## Decision` preamble, and produce acceptance criteria consistent with planning's.

**Advisory quality standards incorporated as execution constraints.** All eleven Tier-1 dimensions appear in `## Quality Constraints` with a named surface and a smallest remedy: Signature width and Complexity/Nesting on the verifier, Readability and Function size on `parseEntry` and the boundary loader, Maintainability on the two growing files, DRY and Churn-and-clones on the `shared/` extractions, Dead code on the new exports and the removed `resolvedWithProof` key, Elegance on the four error codes, Execution speed on the decode-once rule. Tier-2 Agent Markdown is incorporated for the producer and leaf edits. Python, CSS, HTML/accessibility, and Web performance are disclaimed with a stated basis, which the reference's `## Applicability` rule permits. The standards remain advisory: judging the written code against them is `implement-issue` and `check-issue` work, not this audit's.

**Verdict: `faithful`.** The bidirectional join holds, the four attempt-1 mismatches are repaired at their source, and the applicable advisory standards are incorporated as named execution constraints. No mismatches. This discharges the fidelity gate for `I-synth -> I-ready`.

## Addendum Log

- 2026-08-07 - Slot A implementation fidelity audit attempt 2: `faithful`. All four attempt-1 mismatches repaired at source — M1 and M2 became E11's parse-time refusals with S3 items, fixtures, and acceptance criteria; M3 became a recorded D13 supersession that retires no ID; M4 completed the Tier-1 constraint set. Forward and reverse joins both hold across 55 checklist items. Evidence limited to `planning/plan.md`, `implementation/plan.md`, and `advisory-quality-standards.md`.
- 2026-08-07 - Scaffold created during portable seed import.
- 2026-08-07 - Slot A implementation fidelity audit attempt 1: `drift`. Four mismatches — D3's `applied_text` cross-check and `absent` requirement both unenforced in code (M1, M2), E9 contradicting D13's `extractMetaSlice` reuse clause without a recorded supersession (M3), and four applicable Tier-1 advisory dimensions omitted without basis (M4). Evidence limited to `planning/plan.md`, `implementation/plan.md`, and `advisory-quality-standards.md`.
- 2026-08-07 - Slot A implementation rebuttal round 2 written against the frozen fork brief `F1-absent-escaping`; R-A4's severity downgrade withdrawn, per-surface `absent` derivation still rejected, two-view entity-decoded matching proposed instead, grounded in fresh reads of `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts`, `.../lib/normalizer.ts`, `whole-skill-mockup-refine.md` Steps 7-8, `integrations/lens/closure-proof.ts`, and `package.json`'s `framework:verify:core` chain.
- 2026-08-07 - Slot A implementation rebuttal round 1 written against slot B's independent position; five corrections and one severity inversion grounded in fresh reads of `package.json`'s verify chain, `tsconfig.ahrefs.json`, `issues/.scripts/audit-reference-index-drift.ts`, `issues/config.yaml` `grounding.indexed_scopes`, and `.claude/docs/reference-index.md` rows 94/102/342.
- 2026-08-07 - Slot A independent implementation position written from `implementation/plan.md`, the inherited `planning/plan.md` decisions D1-D13, and a live pass over the closure path, both producers, the connector leaves, the handoff schema, the enforcement rule, both integration test suites, the four tsconfigs, and package.json's verification chain.
