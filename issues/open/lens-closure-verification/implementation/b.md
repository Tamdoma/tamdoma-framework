# Position

The planning decisions D1-D13 are executable as written. Three things block a clean execution start, and all three are things planning explicitly handed to implementation rather than defects: the D11 destination is unnamed, several `Verify:` commands in the planning checklist do not cover the files they are attached to, and the plan carries no rollout note for the moment D10's authorization requirement begins to bite.

**The D11 destination has an exact host precedent, and it is not a new tsconfig-less tree.** The repo already solved "typecheck one shared library plus its cross-tree consumers" once: `tsconfig.ahrefs.json` enumerates `.claude/skills/_shared/libraries/ahrefs-client/**/*.ts` plus three specific consumer paths in two different skills, under `ES2022` / `ESNext` / `bundler` / `strict` / `types: ["bun"]`. That is the same shape D11 needs, so the relocation does not require inventing a config convention — only a new config instance following that one.

**No tsconfig covers `integrations/**/*.ts` today.** `tsconfig.hooks.json` includes `.claude/hooks/**` and `.claude/workflow/**`; `tsconfig.skills.json` includes `.claude/skills/**`; `tsconfig.tests.json` extends hooks and adds only hook tests; `tsconfig.ahrefs.json` enumerates four skills paths. Nothing includes `integrations/`. This matters concretely: the planning checklist verifies the new pure substance verifier in `integrations/lens/closure-proof.ts` with `bun run hooks:typecheck`, and `hooks:typecheck` is `tsc --noEmit -p tsconfig.hooks.json` — a config that does not include that file. That verify line passes without checking anything. Several W1-W3 items inherit the same problem.

**`integrations/` still imports nothing from `.claude/`.** Re-confirmed in this pass: the only `.claude/` occurrence under `integrations/**/*.ts` is the string literal in `integrations/verify.ts` asserting that integration code does not live under `.claude/integrations`, and no relative import escapes the `integrations/` tree. D11's premise holds.

**`resolve.ts` already fails before the PATCH.** `authorizeClosure` is called on the line before `getLensProjectId` and the `PATCH` (`integrations/lens/commands/resolve.ts`), so the acceptance criterion "issues no PATCH on an evidence failure" is preserved by the existing control flow rather than created by this change. The regression test should pin that ordering, not assume the change introduces it.

**Path containment already has a host implementation to copy.** `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` normalizes with `path.resolve` then lowercases on `win32` before comparing. D6's containment check must use the same normalization; this repo runs on `win32`, and a case-sensitive prefix compare would reject legitimate paths and accept some escapes.

# Recommended Direction

## E1 — D11 destination: `shared/annotation-fingerprint/index.ts` plus `tsconfig.fingerprint.json`

Move the library to a new repo-root `shared/` tree — the only placement that satisfies both halves of the operator decision (out of `.claude/`, importable by `integrations/`) without inverting the engine/bridge direction.

Cover it with a new `tsconfig.fingerprint.json` copied structurally from `tsconfig.ahrefs.json`, enumerating exactly three paths:

```
"include": [
  "shared/annotation-fingerprint/**/*.ts",
  ".claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts",
  "integrations/lens/**/*.ts"
]
```

Adding `integrations/lens/**/*.ts` makes this the first config that type-checks any Lens integration file. That is a real gain and it should be claimed honestly as partial: the other integrations stay uncovered, and closing that is not this issue's job.

Rejected alternatives:

- **`integrations/_shared/`** — fits the tree's existing underscore-prefixed non-command convention (`_internal/`, `_runner.ts`), but makes `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts` import out of the skills tree into the bridge tree, inverting the direction `README.md` establishes, and dropping the library from `tsconfig.skills.json` coverage for its skills-side consumer.
- **Leaving it in `.claude/skills/_shared/libraries/`** — the option D11 rejected.
- **Duplicating the recipe** — forbidden by the pinned-recipe rule in `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` Step 2.

Before the move, verify no hook rule keys on a repo-root directory allowlist. A targeted scan of `.claude/hooks/infrastructure/paths.ts` and `.claude/hooks/infrastructure/enforcement/rules/*.ts` found no such allowlist, but that scan was bounded to those surfaces; `.claude/hooks/tests/test-path-security-golden.ts` and `test-verify-script-graph.ts` are the two suites most likely to notice a new root tree, and both must be run before the move is considered done.

## E2 — Correct the verification commands before executing against them

Every W1-W3 item whose surface is under `integrations/` needs its `Verify:` replaced. The honest commands are:

- Behavior: `bun test integrations/tests/lens-closure-proof.test.ts`, `bun test integrations/tests/lens-verify-closures.test.ts`, `bun test integrations/tests/lens.test.ts`.
- Types: `tsc --noEmit -p tsconfig.fingerprint.json`, once E1 lands and includes `integrations/lens/**/*.ts`.
- Registry shape: `bun run integrations:verify`.
- `bun run hooks:typecheck` remains correct only for the W4 enforcement-rule item, which is genuinely under `.claude/hooks/`.

## E3 — Execution order, with the two atomic groups named

The planning `## Dependencies` section states "Fixture regeneration (W6) must precede the D4 format assertion." Executed literally that is impossible: the regenerated fixture must carry `edit_evidence`, whose shape only exists once W1 lands. These are not two ordered steps but one atomic commit.

Ordered execution:

1. **W8 + `tsconfig.fingerprint.json`** — the relocation, its four binding constraints, and the new config. Independently verifiable, touches no closure logic.
2. **W1 + W6 as one commit** — the parser shape, the four error codes, the format assertion, the pure verifier, and the regenerated plus new fixtures together. Splitting them leaves the tree red.
3. **W2** — boundary I/O, containment, UTF-8 gating.
4. **W3** — command flags, the four-way partition, snapshot recomputation.
5. **W4** — connector leaves, handoff schema, enforcement-rule cross-checks. The enforcement change and the flags it guards must land together per D9.
6. **W5** — producer prose.
7. **W7 + reference-index rows** — preservation sweep.

## E4 — Pin the audit's round semantics in the test, not only in prose

`buildAuditClosureProofIndex` sorts rounds descending and takes the first entry per id, so every annotation is evaluated against its **newest** applied round (`integrations/lens/closure-proof.ts`). This is what makes D7's four partitions stable on multi-round work: an entry superseded by a later round is judged by the later round's evidence, not the older one's. That property is load-bearing and currently implicit. `integrations/tests/lens-verify-closures.test.ts` must assert it directly with a two-round fixture where the same id appears in both, or a future refactor of the index will silently turn long-running projects red.

## E5 — Rollout note the plan does not have

D10 makes `edit_evidence` mandatory at authorization the moment W1 ships. Every applied-annotations manifest already written by the current producers lacks the field, so every in-flight round on every client project becomes unresolvable at once. That is the intended semantics, not a bug — but it needs to be stated, because the remedy is "re-run the producer for that round," and the typed error must say so. `LENS_CLOSURE_EVIDENCE_MISSING` should name the producing subroutine the same way `HALT: MISSING_APPLIED_ANNOTATIONS` does in `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md` Step 1, so an operator hitting it mid-batch knows the fix without reading the plan.

# Risks

Severity-ordered.

**R-B1 (high) — `absent` is vacuous on the HTML surface under escaping.** D2 matches `absent` against *all* listed paths. `whole-skill-mockup-refine.md` Step 7 writes one shared replacement string into both `final.html` and the writer deliverable, and any original text containing `&`, `<`, or a typographic quote appears escaped in the HTML and raw in the markdown. A raw `absent` literal is therefore trivially not-present in `final.html` — the assertion passes without evidence — exactly where D3's cross-check is meant to bite. The `present` side is immune because D2 matches it in at-least-one path.

Smallest safe fix: producers derive `absent` per surface, emitting the escaped form for the HTML path and the raw form for the writer deliverable; both are already derivable from the one shared string. Fallback if that proves impractical: state in `whole-skill-mockup-refine.md` that for `applied_content`, `edit_evidence.paths` must include the writer deliverable, so the removal assertion binds on the surface that carries the raw form. Verify: extend W6's escaping fixture so its `absent` literal contains `&` and assert the resolve *fails* when only `final.html` is listed.

**R-B2 (high) — the producers and the authorization requirement must ship together.** Per E5, W1 without W5 makes every new round unresolvable and every old round permanently so. Both producers write this manifest (`.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md`, `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`), and a round produced by the updated mockup producer but resolved for a built-site subject whose producer was not updated fails identically. Verify: `bun run test:lens-connector` and `bun run test:mockup-refine` both green with fixtures carrying `edit_evidence`, in the same change.

**R-B3 (high) — moving the library can break more than the four constraints D11 names.** The four are the pinned-owner prose, the sole importer, the prose citation, and tsconfig coverage. Not named: `.claude/docs/reference-index.md` row 342 for the library and row 94 for `verify-refine-fixtures.ts` both carry the old path in their related-surface columns; `bun run docs:audit-drift` exists as a script and may fail on a moved path; and the library currently sits inside a tree that `test-library-injection.ts` and `test-shared-promotion-automation.ts` exercise. Verify: `bun run hooks:selftest`, `bun run docs:audit-drift`, and `bun run integrations:verify` all green after the move and before any closure-logic change.

**R-B4 (medium) — containment must be resolved, not string-compared, and must handle `win32`.** `edit_evidence.paths` come from a file on disk. Parse-time rejection of `..`, backslashes, and absolute paths is necessary but not sufficient: a symlink inside the deliverable root can still point outside it. The check must `path.resolve`, then `fs.realpath`, then compare with the same `win32` lowercasing used at `integration-write-non-canonical.ts`. Verify: fixtures for `../../etc/passwd`, an absolute path, and a symlink escape, each asserting refusal before any read, plus one asserting a legitimate mixed-case path on `win32` is accepted.

**R-B5 (medium) — the four new error codes must be distinguishable inside a continue-then-HALT batch.** `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md` Step 3 loops N single-id dispatches and continues through failures, reporting the failed ids at the end. If the evidence failures surface as generic errors, a mixed batch — one stale file, one missing evidence, one unreadable path — produces one undifferentiated halt. Verify: `bun test integrations/tests/lens-closure-proof.test.ts` asserts each code by value, never by message substring, matching the existing typed-code convention in `integrations/lens/closure-proof.ts`.

**R-B6 (medium) — UTF-8 gating must fail loudly.** D2's literal matching is meaningless against image bytes, and image swaps are a real `applied_design` case via `target.replacement_image(s)`. W2 already requires restricting matching to decodable files and failing when none decode. The trap is implementing that as a filter rather than a gate: filtering silently yields an empty candidate set, and an `absent`-only entry would then pass vacuously. Verify: a fixture with an image evidence file and no decodable sibling asserts refusal, not success.

**R-B7 (low) — D13's served-surface fetch adds network to a command whose blocking path is now offline.** Everything else in the resolve path after this change is deterministic and offline. A non-blocking served fetch that hangs still stalls a batch of N. It needs a bounded timeout and must never convert a passing resolve into a failure. Verify: assert the resolve result carries the served field as reported-only, and that an unreachable host does not change the resolve outcome.

# Simpler Alternative

Ship E1-E4 and defer D13's served-surface reporting to a follow-up.

D13 is the only decision in the set that adds a network dependency, a second HTML-reading path decision, and a timeout policy, and it is explicitly non-blocking — nothing in `## Acceptance Criteria` depends on it except by inclusion. Dropping it from this change removes R-B7 entirely and shortens the surface under test, while every client-visible guarantee in `## Done Means` still lands: the resolve refuses unsubstantiated claims, and the audit names them.

I do not recommend deferring anything else. D5's snapshot recomputation looks deferrable because D11 gates it, but D11 is now an operator-settled decision with a concrete destination, so deferring D5 would trade a settled dependency for an unsettled criterion.

# Checklist

**S1 — Relocation (no closure logic touched)**

- [ ] Create `shared/annotation-fingerprint/index.ts` with byte-identical recipe content. `Basis: D11` `Verify: bun run test:mockup-refine` produces digests identical to the pre-move run.
- [ ] Add `tsconfig.fingerprint.json` modeled on `tsconfig.ahrefs.json`, including the new library path, `verify-refine-fixtures.ts`, and `integrations/lens/**/*.ts`. `Basis: D11` `Verify: tsc --noEmit -p tsconfig.fingerprint.json` exits clean.
- [ ] Update the sole executable importer at `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts:9`. `Basis: D11` `Verify: bun run test:mockup-refine`.
- [ ] Move the pinned-owner declaration in `whole-skill-mockup-refine.md` Step 2 and the path citation in `apply-site-annotations.md` Step 1. `Basis: D11` `Verify: no prose in either producer names the old path.`
- [ ] Update `.claude/docs/reference-index.md` rows for the library and its consumers. `Basis: D11` `Verify: bun run docs:audit-drift`.
- [ ] Run the root-tree sensitivity sweep. `Basis: D11` `Verify: bun run hooks:selftest` and `bun run integrations:verify` green.

**S2 — Parser, codes, and fixtures (one commit)**

- [ ] Add optional `edit_evidence` with the D2 shape; reject empty `present`; reject absolute, `..`, and backslash paths; require `touched_files` membership. `Basis: D2, D6, D10` `Verify: bun test integrations/tests/lens-closure-proof.test.ts`.
- [ ] Enforce `/^[0-9a-f]{64}$/` on `fingerprint` and `previous_fingerprint`. `Basis: D4` `Verify: same command; the `"aa11"` fixture throws.`
- [ ] Add the four D8 codes and the pure substance verifier taking an in-memory content map; no `node:fs` in `closure-proof.ts`. `Basis: D1, D8` `Verify: same command asserts each code by value; tsc --noEmit -p tsconfig.fingerprint.json`.
- [ ] `authorizeClosure` requires `edit_evidence` for applied dispositions and runs the verifier before building the reference; the error names the producing subroutine. `Basis: D1, D10` `Verify: same command; a legacy entry throws `LENS_CLOSURE_EVIDENCE_MISSING` naming a producer.`
- [ ] Regenerate the shipped fixture with real digests, real `edit_evidence`, and an `applied_text` that is the actual replacement string; add the negative, legacy, escaping, image, and traversal fixtures. `Basis: D2, D3, D4` `Verify: bun run test:lens-connector` and the closure-proof suite.

**S3 — Boundary I/O**

- [ ] Parse `--deliverable-dir` with the existing `LENS_CLOSURE_PROOF_REQUIRED` shape. `Basis: D9` `Verify: bun test integrations/tests/lens-closure-proof.test.ts`.
- [ ] Resolve, realpath, and containment-check each evidence path with `win32` lowercasing matching `integration-write-non-canonical.ts`; refuse symlink escapes before reading. `Basis: D6` `Verify: same command with traversal, absolute, symlink, and mixed-case fixtures.`
- [ ] Gate literal matching on UTF-8 decodability and fail explicitly when no evidence file decodes. `Basis: D2, D8` `Verify: same command with the image fixture asserts refusal.`

**S4 — Commands**

- [ ] `resolve.ts`: accept `--deliverable-dir` and the durable snapshot path; recompute the fingerprint from `shared/annotation-fingerprint`; keep `authorizeClosure` ahead of the PATCH. `Basis: D1, D5, D9` `Verify: bun test integrations/tests/lens.test.ts` asserts no PATCH on evidence failure and on fingerprint mismatch.
- [ ] `verify-closures.ts`: accept `--deliverable-dir`; replace the two-way partition with D7's four; one `meaning` string per partition. `Basis: D7, D9` `Verify: bun test integrations/tests/lens-verify-closures.test.ts` asserts all four partitions and exact `meaning` bytes.
- [ ] Assert the newest-round evaluation semantics with a two-round same-id fixture. `Basis: D7` `Verify: same command.`
- [ ] Keep `verify-closures.latest.json` byte-stable across runs. `Basis: D7` `Verify: same command asserts identical bytes twice.`

**S5 — Leaves, schema, enforcement**

- [ ] Forward `deliverable_dir` and the snapshot path in `connectors/resolve.md` Step 3; document the four halt codes and their remedies. `Basis: D9` `Verify: every flag in the dispatch line matches the argument parsing in `integrations/lens/commands/resolve.ts`.`
- [ ] Forward `deliverable_dir` in `connectors/verify-closures.md`; document the four partitions. `Basis: D7, D9` `Verify: same inspection against `verify-closures.ts`.`
- [ ] Add the new required inputs to `lens-connector-handoff.schema.json`. `Basis: D9` `Verify: bun run test:lens-connector` and `bun run test:handoff-fixtures`.
- [ ] Extend `validateResolveManifest` to cross-check every new path flag against its handoff input. `Basis: D9` `Verify: bun run hooks:typecheck` and `bun .claude/hooks/tests/test-integration-write-non-canonical.ts` with a mismatched-deliverable case.

**S6 — Producers**

- [ ] Both producers emit `edit_evidence` per applied entry, with `absent` derived per surface (escaped for HTML, raw for the writer deliverable). `Basis: D2, D3` `Verify: each producer's manifest example shows both fields and the per-surface derivation.`
- [ ] `apply-site-annotations.md` Step 4: replace the unenforceable confirmation prose with the statement that `edit_evidence` is its machine-checked residue; emit evidence over Astro source owners only, never `dist/`. `Basis: D1, D2` `Verify: Step 4 asserts no unenforceable confirmation and names no `dist/` path.`
- [ ] `whole-skill-mockup-refine.md` Step 8: `present` must contain `applied_text` verbatim; `paths` must include the writer deliverable for `applied_content`. `Basis: D3` `Verify: the Step 8 example shows the cross-check.`
- [ ] Both producers state that an applied entry with no derivable literal anchor is `needs_operator`. `Basis: D3` `Verify: the sentence appears in both classification steps.`
- [ ] Correct the entry-versus-round scope wording in `apply-site-annotations.md`. `Basis: D2` `Verify: the wording matches `parseRound`.`

**S7 — Preservation and closeout**

- [ ] Duplicate-id and duplicate-round rejection, latest-round-only resolve, the disposition enum, the `already_applied` diff, the changed-fingerprint rule, the `--agent-acknowledged-write` gate, and connector-lane enforcement all still hold. `Basis: D10` `Verify: bun run hooks:verify` plus the full `integrations/tests/` suite.
- [ ] A manifest with no `edit_evidence` still parses; only authorization refuses it. `Basis: D10` `Verify: bun test integrations/tests/lens-closure-proof.test.ts`.
- [ ] `.claude/docs/reference-index.md` rows updated for every changed surface. `Basis: D1, D7, D9, D11` `Verify: bun run docs:audit-drift` and no row points at a moved path.`
- [ ] Confirm no file under `integrations/` imports from `.claude/`. `Basis: D11` `Verify: rg "\.claude/" integrations --type ts` returns only the `integrations/verify.ts` string literal.

## Rebuttal Addendum

### Rebuttal Round 1

Slot A's five execution-level problems are all real; I checked each against the live surface and every one holds. Its item 1 is the most valuable finding in either position and it outranks my E2. But the fix slot A proposes for it is wrong as written, its own fallback for that fix does not work, and its tsconfig destination leaves every line of code this issue adds outside every type-check project. Those three, plus one correction against my own E1, are the substance below.

**Conceded, with the sweep widened — the integrations suite is not gated (A item 1, A item 2).**
Confirmed: `package.json` has no script containing `bun test integrations/tests`, and `framework:verify:core` reaches the tree only through `integrations:verify` (`bun integrations/verify.ts`), which asserts file existence and import shape and executes no test. My E2 corrected *which* commands the plan's `Verify:` lines should name; slot A corrected the prior question of whether any of them run in CI at all. Both are needed and A's comes first.

The fixture sweep is wider than A states. A names `integrations/tests/lens-closure-proof.test.ts` and `integrations/tests/lens-verify-closures.test.ts`. A third file carries the same pathology: `integrations/tests/lens.test.ts:437` (`fingerprint: 'proof-1'`) and `:465` in the returned proof-reference assertion. Within the closure-proof file the literals are `'old-1'`, `'audit-1'` (`:57`, `:58`), `'valid-2'` (`:68`, `:164`, `:286`, `:332`), `'old-2'` (`:69`), and `'x'` / `'y'` (`:185`, `:197`, `:198`). The D4 regex breaks all three files.

**Challenge (high) — `bun test integrations/tests` makes `framework:verify:core` depend on unrelated issue worktrees.**
Bun treats that argument as a path filter, not a directory. Run from the repo root it matches 663 tests across 32 files, including `issues/worktrees/transport-auth-conflation/integrations/tests/lens.test.ts`, and reports 11 failures — every one of them from that worktree copy, not the main tree. Chaining that string into `framework:verify:core` would make the repo's headline gate red or green according to whatever in-flight issue worktrees happen to exist under `issues/worktrees/`, which the lifecycle creates and deletes routinely.

The path-anchored form is correct: `bun test ./integrations/tests/` matches 163 tests across 8 files, main tree only. Smallest safe fix: the new script is `"test:integrations": "bun test ./integrations/tests/"`, and the plan states the anchoring reason so a later simplification does not drop the `./` and the trailing slash. Verify: `bun run test:integrations` reports 8 files, and creating a scratch worktree under `issues/worktrees/` does not change the file count.

**Challenge (high) — A's fallback for its own risk 6 does not work; the main tree is already red inside the file this issue changes.**
A's E0 item says: run the suite first, and "if not green, narrow the new script to the lens closure files and state the narrowing." Narrowing cannot help here. The main tree's single failure is `integrations/tests/lens-closure-proof.test.ts:290`, `Lens resolve closure boundary > passes one canonical resolve through the spawned hook and runner with PATCH proof`, failing at `expect(hook.status).toBe(0)` with received `2` — the spawned `pretool-bash-astro-init.ts` blocks the canonical resolve command. That is exactly the connector-lane enforcement boundary D9 and E4/S5 extend, and `.claude/docs/reference-index.md:629` pairs `test-integration-write-non-canonical.ts` with this very test file as its contract fixture.

So the pre-existing failure is not adjacent work this issue can scope around; it sits on the path the issue must modify, and it is the strongest possible confirmation of A's item 1 — an ungated suite rotted precisely where it mattered. E0 must own diagnosing and repairing it, with the fix landing before the gate is chained. Verify: `bun test ./integrations/tests/lens-closure-proof.test.ts` green before any parser change.

**Challenge (high) — A's tsconfig destination type-checks the one file that is moving and none of the files being written.**
A proposes adding `"shared/**/*.ts"` to `tsconfig.hooks.json`'s `include`. That config includes `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts` only, so after the change exactly one new file is covered: the moved fingerprint library. Every line this issue actually writes — the `edit_evidence` parser, the four error codes, the pure substance verifier, the boundary containment and UTF-8 gate, the four-way partition — lands under `integrations/lens/`, which no tsconfig in the repo includes. A's own E1 checklist reflects this: it verifies the new verifier with the test suite and an `rg` for `node:fs`, and never type-checks it. The position that correctly insists verification must actually run leaves the type half of that verification at zero.

There is also a config mismatch. `tsconfig.hooks.json` is `target ES2020` / `module commonjs` / `moduleResolution node` with no `types`; the library is ESM (`import { createHash } from 'node:crypto'`) consumed by Bun ESM callers. The host precedent for exactly this shape — one shared library plus named cross-tree consumers — is `tsconfig.ahrefs.json`: `ES2022` / `ESNext` / `bundler` / `isolatedModules` / `types: ["bun"]`. My E1 stands: a new config on that model, including `integrations/lens/**/*.ts`.

**Self-correction against my own E1 — a new tsconfig alone is an orphan, and A's diagnosis is why.**
A's item 1 generalizes past the test suite, including to my own recommendation. `ahrefs:typecheck` (`tsc --noEmit -p tsconfig.ahrefs.json`) is defined in `package.json` and appears nowhere in `framework:verify:core`; so does `test:migrate-deploy-workers:typecheck`. `test-verify-script-graph.ts` enforces only wrapper/guard shape and the one `hooks:typecheck:state-fixtures` inclusion — it does not enforce script reachability, which is why those two rot unnoticed. A's related observation is also confirmed: `skills:typecheck` is an explicit five-file `tsc` invocation, so `tsconfig.skills.json` is itself run by nothing and the fingerprint library is type-checked by nothing today.

Amended E1: `tsconfig.fingerprint.json` **plus** a `fingerprint:typecheck` script **plus** an explicit link into the `framework:verify:core` chain, beside `test:integrations`. Without the third part my recommendation reproduces the defect A found. Verify: `bun run framework:verify:core` string contains both new script names; `bun run fingerprint:typecheck` exits clean.

`.claude/docs/reference-index.md` has rows for `tsconfig.hooks.json`, `tsconfig.skills.json`, and `tsconfig.tests.json` (`:706`-`:708`) and no row for `tsconfig.ahrefs.json` — index drift, recorded below. A new config needs its row in the same change.

**Conceded — D9's schema work is narrower than the plan implies (A item 3).**
Confirmed in `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`: `deliverable_dir` is declared at `:16` and already required under both the `connectors/resolve` (`:121`) and `connectors/verify-closures` (`:130`) conditionals. The leaf declares it and never forwards it; the schema needs no change for it. The one genuinely new key is the D5 snapshot path. My S5 item "add the new required inputs to `lens-connector-handoff.schema.json`" is too loose and adopts A's narrowing, including A's `annotations_path` naming and its point that `inputs` is `additionalProperties: false`, so the schema and the leaf frontmatter must change together or `bun run hooks:verify` fails.

**Conceded — `verify-closures` cannot be policed by the connector-lane rule (A item 4).**
`LENS_WRITE_COMMANDS` in `integrations/lens/write-commands.ts` lists `resolve`, `rotate-key`, `ensure-project`, `ensure-domain`, `ensure-mockup-host`, `ensure-review-link`, `ensure-site-domain`, `upload`, `refresh-mockup-host` — no `verify-closures`. My S5 says "cross-check every new path flag against its handoff input," which is unsatisfiable for the audit command. A is also right that adding it to the write list to close the gap would be worse: it would drag the `--agent-acknowledged-write` gate onto a read-only command. Adopt A's wording — state the asymmetry in the plan.

**Conceded — D13's named reuse target does not fit (A item 5), and my R-B7 understated it.**
`extractMetaSlice(distPath)` walks HTML files under a directory and is exported through `module.exports` in a CommonJS `.js` file (`.claude/skills/_shared/libraries/meta-slice/index.js:50`, `:72`). It is neither signature-compatible with a fetched HTML string nor importable from `integrations/` without breaking the acceptance criterion D11 exists to protect. I treated D13 as implementable-but-risky and recommended deferring it; A shows the planning decision's mechanism is not implementable as written, which is a stronger claim and correct.

Both of us independently named D13 as the one deferrable decision. A's option (a) — apply the same literal presence check to the fetched body, no parser, report-only — is the better resolution than deferral, because it needs no new machinery. It must carry my R-B7 constraint: a bounded timeout, and an unreachable host never converting a passing resolve into a failure. Verify: an unreachable served host leaves the resolve outcome unchanged, asserted in `integrations/tests/lens-closure-proof.test.ts`.

**Where A's position leaves my risks unanswered.**
A's "not a problem" paragraph addresses D6 membership satisfiability, not R-B1. Confirmed at `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:188` that the round template's `touched_files` already lists the writer deliverable — which is what makes my R-B1 fallback (require the writer deliverable in `edit_evidence.paths` for `applied_content`) free to adopt. R-B1 itself stands: `absent` matched against all paths is vacuous on the escaped HTML surface, and nothing in A's position addresses it. R-B2 (producers and authorization must ship together) and R-B6's filter-versus-gate trap are likewise unanswered; A's risk 2 reaches the producer-untestability problem but not the shipping-order requirement.

**Where A improves on my position beyond the concessions above.**
A's risk 4 is better than my R-B4 on one point: keep the symlink fixture skippable on a platform that cannot create one unprivileged, rather than failing there. Adopt. A's E3 item to grep for consumers of the removed `resolvedWithProof` key before deleting it is a real preservation step my S4 omits. Adopt. And A's command form for the enforcement test — `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-integration-write-non-canonical.ts` — matches how `hooks:selftest` actually invokes it in `package.json`; my S5 wrote the bare form. Adopt A's.

**Ordering, unchanged.**
A's L0 places the regenerated connector fixture's `edit_evidence` before the parser that defines its shape. The hex-digest and `applied_text` halves of the sweep genuinely can precede the parser and should. The `edit_evidence` half cannot be validated by anything until E1/S2 lands — `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts:502` consumes the manifest through `enumerateResolvableIds` and applies no schema, so writing evidence in early is inert rather than red, and inert is the problem: it invites shape drift with no signal. My E3 grouping stands — parser and evidence fixtures in one commit, digest sweep before both.

**Index drift observed this pass** (added to `## Addendum Log`, and to be carried into the synthesized plan's `## Doc/Code Tensions`): `.claude/docs/reference-index.md:342` lists `integrations/lens/closure-proof.ts` as a related surface of the fingerprint library, but no file under `integrations/` imports it — that missing import is the D11 problem, and the row reads as if it already exists. `tsconfig.ahrefs.json` has no index row at all while its three sibling configs do (`:706`-`:708`).

### Rebuttal Round 2

Fork `F1-absent-escaping`. I withdraw R-B1's primary remedy. Per-surface `absent` derivation is a producer obligation with no machine-checkable residue — the exact failure class Finding 2 names in `issues/open/lens-closure-verification/planning/plan.md`, and the reason D1 put the gate in code rather than prose. Slot A was right to reject it. But its stated alternative — writer-deliverable membership as the sole rule — does not close the hole, and A's own counter-scenario is real. Both scenarios are the same defect seen from opposite ends: literal matching against a serialized surface without normalizing the serialization. One code change kills both.

**1. Under writer-deliverable membership alone, does a content edit that landed only on the writer deliverable authorize a resolve?**

Yes, in a reachable subset of cases. Against the D2 quantifiers as written: `present` is at-least-one, so the writer deliverable satisfies it alone; `absent` is none-of-the-listed-paths, and it fails to bite on `final.html` exactly when the replaced original contains a character the HTML surface serializes as an entity reference. The hole is conditional, not universal — an original of `Old headline` is raw in both surfaces, so `absent` catches the stale HTML correctly. An original of `Fish & Chips` is not. Membership is necessary and I keep it; it is not sufficient.

Slot A's mirror scenario is equally reachable: an `applied_text` containing `&`, listed against `final.html` only, matches nowhere and refuses a correct edit. D3 forces `present` to contain `applied_text` verbatim, and `applied_text` is Step 7's one shared replacement string (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` Step 8), so the producer cannot dodge it by rewording. A false accept and a false refuse, from one unhandled serialization difference.

Neither scenario is repo-observable today. A bounded scan for `*.html` outside `issues/worktrees/` matched no files, and no `.ts` surface anywhere in the tree escapes or decodes entities; `integrations/lens/closure-proof.ts` has no `edit_evidence` field and its `parseEntry` carries only `id`, `fingerprint`, `disposition`, `reason`, `previous_fingerprint`, `applied_text`, `section_ids`. Both rules are prospective, and both slots are predicting how a producer will serialize a string. That asymmetry is itself the argument: a rule that requires the producer to predict serialization is weaker than one that removes the prediction.

**2. Is per-surface derivation the smallest fix?**

No. Normalization is smaller, and it is code rather than prose.

Adopt: before literal matching, the pure substance verifier decodes entity references in evidence content whose path carries a markup extension — `.html`, `.htm`, `.astro`, `.svelte` — covering the five predefined references and numeric character references. Decode only; never re-encode. Producers then emit one raw literal per anchor, identical for every surface, derived from the one shared replacement string they already hold.

With normalization, the quantifier surgery the brief asks about becomes safe and is worth taking: for `applied_content`, raise `present` from at-least-one to **every** listed path. D2's at-least-one exists solely because the shared string appears escaped in HTML and raw in markdown; once both decode to the same bytes, the reason is gone. That inverts the incentive — listing a path becomes a strengthening act instead of a weakening one, so a producer that lists `final.html` and skipped it fails on `present` even before `absent` is consulted. `absent` keeps its none-of-the-listed-paths quantifier unchanged.

Rejected alternatives, with reasons:

- *Quantifier change alone, no normalization.* All-paths `present` without decoding makes slot A's false-refusal scenario worse, not better: every `applied_text` containing `&` fails against the HTML path. It is strictly wrong without the decode.
- *Widening `absent` to the round's whole `touched_files` set.* Tempting because it defeats under-listing without any producer obligation, and I considered recommending it. It breaks on the built-site producer: `apply-site-annotations.md` records "all changed project-relative files in `touched_files`" at round scope, so a shared original string legitimately surviving in a sibling file another entry touched would refuse a correct edit. It also forces containment validation onto `touched_files`, which Finding 9 records as unvalidated today. Cost exceeds the gain.
- *Per-surface derivation.* Unenforceable, and it creates a two-directional failure mode — an escaped literal emitted for a raw surface, or the reverse.

Honest cost of normalization: decoding widens `present` slightly, since a match may exist in decoded text that is not in the file bytes. For `absent` the direction is conservative — more refusals, never fewer. It needs one fixture asserting the widening is intended rather than incidental.

**3. What machine-checkable residue holds the producer to the chosen rule?**

Most of it stops being a producer obligation. Normalization and the all-paths `present` quantifier are code in the verifier; nothing in `whole-skill-mockup-refine.md` or `apply-site-annotations.md` has to be trusted for either.

What stays checkable at parse: D6's `touched_files` membership, already decided; the non-empty `present`, already decided; and D3's cross-check that `present` contains `applied_text` verbatim for `applied_content`, which is a pure manifest-internal comparison needing no file read. Add one more of the same kind: for `applied_content`, `edit_evidence.paths` must include the writer deliverable — my R-B1 fallback, which A adopted, and which the Step 8 template already satisfies at no producer cost since `touched_files` is `["final.html", "[writer deliverable relative path when content was applied]"]`.

What stays unchecked, and should be recorded rather than papered over: whether the producer listed every surface it actually wrote. No manifest-derivable check forces that, because `touched_files` is round-scoped and the manifest carries no per-entry surface set. Making it checkable means adding per-entry surface structure, which is scope this issue should refuse. The residual is the same class as D12's accepted completeness gap — the check substantiates what the entry claims, not that the entry claimed everything — and it belongs beside D12 in `## Acceptance Criteria`, not in the addendum log only. D7's `resolvedWithUnsubstantiatedProof` partition is the after-the-fact catch, and it only fires for surfaces that were listed.

**4. Does `applied_design` need a corresponding statement for asset-URL anchors carrying a query string?**

Under normalization, no separate statement is needed, and that is the strongest evidence for the code-side fix. An `href` or `src` carrying `?utm_source=a&utm_medium=b` is serialized with `&amp;` in the attribute value; decoding the whole file text restores it before matching, so the producer emits the raw URL exactly as it emits a class name or token — one rule for all four anchor kinds D3 names. Under per-surface derivation, D3 would need an escaping rule per anchor kind, since class names and token names never escape and attribute values and URLs sometimes do. That rule would be prose, unenforceable, and wrong in one direction or the other on every entry it touched.

**Consequences for my own recommendation.**

S6's first item — "`absent` derived per surface (escaped for HTML, raw for the writer deliverable)" — is withdrawn and replaced by: both producers emit one raw literal per anchor, and the verifier normalizes. S2's substance-verifier item gains the decode step, still with no `node:fs` in `closure-proof.ts` since decoding is pure. The four D8 codes are unchanged: the escaped-original case now fires `LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT` on real evidence rather than passing vacuously, which is the code behaving as D8 intended.

Verification the synthesis must carry:

- A fixture whose replaced original is `Fish & Chips` and whose `final.html` still holds `Fish &amp; Chips` asserts refusal with `LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT`. `Verify: bun test ./integrations/tests/lens-closure-proof.test.ts`.
- A fixture whose `applied_text` contains `&` and `"`, landed on both surfaces, asserts a successful resolve with both paths listed — replacing W6's current escaping fixture, which asserts success via the writer deliverable alone and would encode the hole as intended behavior. `Verify: same command.`
- A fixture listing `final.html` and the writer deliverable where only the writer deliverable was edited asserts refusal on `present`. `Verify: same command.`
- An `applied_design` fixture whose anchor is an asset URL with a query string asserts the raw URL matches the escaped attribute value. `Verify: same command.`
- A non-markup evidence path — the writer deliverable's `.md` — is not decoded; a literal `&amp;` genuinely present in markdown must still match itself. `Verify: same command.`

## Fidelity Audit

Not owned by slot B for this issue; slot B synthesizes the implementation phase, so the audit belongs to slot A.

## Addendum Log

- 2026-08-07 - Scaffold created during portable seed import.
- 2026-08-07 - Slot B independent implementation position written against planning decisions D1-D13.
- 2026-08-07 - Slot B implementation rebuttal round 1: conceded A's ungated-suite finding, the widened fixture sweep, the narrowed D9 schema work, the `verify-closures` enforcement asymmetry, and D13's unusable reuse target. Challenged A's `bun test integrations/tests` command form (matches issue worktrees), A's narrowing fallback (the main-tree failure is inside a lens closure file), and A's `tsconfig.hooks.json` destination (covers no new code). Self-corrected E1 to add a gated typecheck script. Index drift recorded for `.claude/docs/reference-index.md:342` and the missing `tsconfig.ahrefs.json` row.
- 2026-08-07 - Slot B implementation rebuttal round 2 on fork `F1-absent-escaping`: withdrew R-B1's per-surface producer derivation, confirmed both slots' scenarios reachable, and recommended entity-reference normalization in the pure verifier plus all-paths `present` for `applied_content`, keeping the writer-deliverable membership rule. Producer under-listing recorded as a residual gap of the D12 class.
