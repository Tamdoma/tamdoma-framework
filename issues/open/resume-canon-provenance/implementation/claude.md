# Position

The approved planning brief settles *what* to encode. Execution risk now lives almost entirely in **ordering and blast radius**, not in design, and the live test harness makes that concrete in a way the planning brief could not see.

The resume-state suite copies the live schema file into its temp project root before any test runs, and its fixture builder defaults every artifact to `schemaVersion '1.0.0'` (`.claude/hooks/tests/test-resume-state-contract.ts`, fixture bootstrap and `writeResumeState`). The validator derives `currentVersion` by reading that copied schema's own `version:` field (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, `getSchemaVersion`). Those two facts couple the schema `version:` bump to the entire suite: bumping `version:` to `1.1.0` while the validator still enforces `docVersion !== currentVersion` turns nearly every resume test red at once, because every fixture is `1.0.0` and the check returns before any other validation runs (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, `validateFrontmatter`).

The corollary matters more. If the accepted-version set lands *together with* the bump but without exempting resume-state from the generic legacy branch, `compareVersions("1.0.0", "1.1.0")` is `-1`, `isLegacy` becomes true, and the branch returns `{ errors: [] }` before required fields, patterns, and nested items are checked (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, `validateFrontmatter`). I checked what the existing suite does in that state rather than assuming: three current tests do catch it — `blocks schema-invalid resume artifact`, `blocks resume-state nested last_green_verdicts datetime errors`, and `blocks resume-state nested open_items_register category errors` all assert blocks that the legacy branch would convert into allows (`.claude/hooks/tests/test-resume-state-contract.ts`). So the trap is not silent. But it is **only detectable after the bump**, because before the bump no accepted version sorts below `currentVersion` and the legacy branch is unreachable for resume-state. The planning brief's highest-priority new test — malformed `1.0.0` digest still blocks — is therefore a *pin on an already-covered behavior*, not the discovery mechanism. That is worth landing anyway; it names the intent explicitly instead of leaving it as a side effect of two unrelated nested-field tests.

That gives the execution order its shape: **the validator change must land before the schema bump**, in its own commit, while `currentVersion` is still `1.0.0` and the legacy exemption is dormant. Then the bump activates the exemption under a suite that is already asserting the right things.

I also found one omission in the approved checklist that would make the whole issue inert if executed literally. `.claude/skills/admin-create-resume-state/SKILL.md` Step 3 hardcodes the literal `_schema_version: "1.0.0"` in its required-frontmatter list. The checklist says to add `decisions_register` to that list but never says to change that literal. Executed as written, the parking skill keeps emitting `1.0.0` artifacts forever, the version gate keeps exempting them from the `decisions_register` requirement, and no register is ever authored — every deterministic test passes and the issue delivers nothing. (`.claude/skills/admin-create-resume-state/SKILL.md`, Step 3: Write Resume State)

Two more surfaces the planning brief does not name. First, `.claude/hooks/tests/test-write-lane-reachability.ts` carries a second live resume-state frontmatter fixture, `VALID_RESUME_STATE`, pinned at `_schema_version: "1.0.0"` with no `decisions_register`; it is a free cross-harness proof that legacy artifacts still validate, and it goes red under any unconditional requiredness (`.claude/hooks/tests/test-write-lane-reachability.ts`, `VALID_RESUME_STATE`). Second, the schema version bump is policed by a gate that `hooks:verify` does not run: `test:schema-version-bumps` diffs `.claude/schemas/` against the merge base and requires a parseable top-level `version` on every changed schema (`.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts`; `.claude/skills/admin-schema-sync/scripts/analyze-schema-versions.ts`, `extractVersion`). `hooks:verify` resolves to `hooks:verify:core`, which runs typecheck, selftest, parity, libraries, and mojibake scans only (`package.json`, `hooks:verify` / `hooks:verify:core`). Verifying with `bun run hooks:verify` alone will not exercise the schema gate.

# Recommended Direction

Six commits, each individually green, in this order. Commits 1 and 2 are adjacent and never separated by other work.

**Commit 1 — validator, no schema change.** Three surgical edits inside `validateFrontmatter`, plus three module constants:

```ts
const RESUME_STATE_SCHEMA = 'resume-state.schema.yaml';
const RESUME_STATE_ACCEPTED_VERSIONS = ['1.0.0', '1.1.0'];
const VERSIONS_WITHOUT_DECISIONS_REGISTER = ['1.0.0'];
```

1. Replace the equality check with set membership that preserves both existing message branches:

```ts
const isResumeState = schemaFile === RESUME_STATE_SCHEMA;
if (isResumeState && (docVersion === undefined || !RESUME_STATE_ACCEPTED_VERSIONS.includes(docVersion))) {
  errors.push(
    docVersion === undefined
      ? 'Missing required field: _schema_version'
      : `_schema_version: must be one of [${RESUME_STATE_ACCEPTED_VERSIONS.join(', ')}], got "${docVersion}"`
  );
  return { errors, warnings, isLegacy: false };
}
```

The explicit `docVersion === undefined` guard is not defensive duplication — `docVersion` is typed `string | undefined` and `Array.includes` will not accept it under the strict config `hooks:typecheck` runs (`package.json`, `hooks:typecheck` → `tsconfig.hooks.json`). Note the message no longer interpolates `currentVersion`; the accepted-set constant becomes the single source of that string.

2. Make the legacy short-circuit unreachable for resume-state, which is the whole point of the commit:

```ts
const isLegacy = !isResumeState && compareVersions(docVersion, currentVersion) < 0;
```

3. Gate the one required field in the existing loop, as a named special case rather than a general mechanism:

```ts
for (const field of schema.required_fields || []) {
  if (isResumeState && field === 'decisions_register'
      && VERSIONS_WITHOUT_DECISIONS_REGISTER.includes(docVersion as string)) continue;
  if (frontmatter[field] === undefined) errors.push(`Missing required field: ${field}`);
}
```

Keying the skip on a named constant rather than an inline `'1.0.0'` literal gives `resume-dispatch-semantics` two explicit, paired extension points instead of one, so a future `1.2.0` cannot accidentally inherit the exemption.

In the same commit, update the one assertion this breaks: `blocks resume artifact with legacy schema version` asserts `_schema_version: must be "1.0.0"` verbatim against a `0.9.0` fixture (`.claude/hooks/tests/test-resume-state-contract.ts`). Assert the stable prefix `_schema_version: must be one of` rather than the full formatted list, so the sibling's set extension does not re-break it.

**Commit 2 — schema.** Add `decisions_register` to `fields` with `item_fields` `decision` (string), `authority` (enum, three values), `evidence` (string), `touches_boundary` (boolean, `required: false`); add it to `required_fields`; bump `version:` to `"1.1.0"`; widen the `_schema_version` field enum `values:` to `["1.0.0", "1.1.0"]`. All four in one commit — the producer gate rejects a changed schema whose top-level `version` did not move.

On the double check: after commit 1, a resume-state document outside the accepted set returns early and never reaches the field-level enum loop, so the widened `values:` list can never actually *fail* a resume-state document. Widening it is still mandatory — left at `["1.0.0"]`, every valid `1.1.0` artifact fails at `.claude/hooks/validation/validate-yaml-frontmatter.ts`, `validateFrontmatter` enum check. Because the redundancy makes it look deletable, pin it with a test that a plain `1.1.0` artifact validates.

**Commit 3 — tests.** All new deterministic cases from the approved checklist, written against the now-live `1.1.0` schema. Extend `writeResumeState`'s options with a `decisionsRegisterYaml` field and reuse the existing `yamlArrayField` helper rather than adding a parallel builder (`.claude/hooks/tests/test-resume-state-contract.ts`, `writeResumeState` / `yamlArrayField`). Leave the builder's `'1.0.0'` default in place — that default is what keeps the legacy-acceptance path continuously exercised by every unrelated test in the file.

**Commit 4 — parking skill.** Step 3: change the literal to `_schema_version: "1.1.0"`, add `decisions_register` with the classification obligation, the three evidence forms, the `touches_boundary` stamp, and the anti-laundering prohibition. Step 5: classification counts. Note that `.claude/hooks/tests/test-resume-state-contract.ts` copies this SKILL.md into its temp root for the log-write test, so a frontmatter mistake here surfaces in the resume suite, not only in `skills:scan`.

**Commit 5 — runbooks.** Both insertions renumber, and the approved brief states placements without saying so. In `## Resume After Compact`, inserting between steps 4 and 5 renumbers the existing steps 5 and 6 to 6 and 7 (`.claude/workflow/orchestrator/compact-boundary-resume.md`). In `## Session Resume Protocol`, step 4 is the parked-handoff verification and step 8 presents resume options, so the new step lands immediately after step 4 and renumbers the existing steps 5 through 9 to 6 through 10 — including the step-8 resume-options presentation the report must precede (`.claude/workflow/orchestrator/startup.md`, `## Session Resume Protocol`). Grep for cross-references to these step numbers before renumbering.

**Commit 6 — fixtures and index.** Seed-failure fixture alongside the eight existing ones, following their naming pattern (`.claude/skills/admin-create-resume-state/kit/fixtures/`), plus the reference-index row correction.

# Risks

- **Executing the checklist literally leaves the parking skill on `1.0.0`.** Highest-severity risk in this issue: every gate stays green and nothing is delivered. Fix: the Step 3 literal is a named checklist line, and commit 3 includes an assertion that the skill's documented version string is an accepted version carrying `decisions_register`.
- **Landing commits 1 and 2 out of order, or 2 alone.** Turns the suite red wholesale and invites a "fix the tests" reflex that could reintroduce the legacy branch. Fix: adjacency, and never bump the schema in a commit that does not already contain the legacy exemption.
- **Verifying with `hooks:verify` only.** The schema gate and the index-drift auditor live outside it. Fix: the verification block below names each command.
- **Renumbering `Resume After Compact` breaks an external reference.** Prose steps are referenced by number elsewhere in the workflow tree. Fix: grep before renumbering; it is a two-minute check that prevents a stale pointer.
- **The `decisions_register` skip keyed on a bare string literal.** A future `1.0.1` or the sibling's version would silently inherit or lose the exemption. Fix: `VERSIONS_WITHOUT_DECISIONS_REGISTER` as a named constant next to the accepted set.
- **`_schema_version` enum widening looks like dead code and gets reverted later.** Fix: a test that a `1.1.0` artifact validates pins it.
- **Prose-lane drift.** The runbook re-grounding step has no predicate behind it by explicit exclusion, so the only durable proof is the language assertion in commit 3. If that assertion is written loosely (matching a single word), it will pass against a rewritten runbook that dropped the obligation. Assert the specific obligations: absence-means-true, the three report contents, and the halt consequence.

# Simpler Alternative

Drop the version-gated required-field skip entirely: leave `decisions_register` out of `required_fields`, and let the existing `item_fields` validation catch malformed entries when the array is present. This removes the only edit to the generic required-fields loop, so the other five schemas that share `validateFrontmatter` carry zero risk, and it removes `VERSIONS_WITHOUT_DECISIONS_REGISTER` and its extension-point coupling with the sibling issue.

The cost is precise: a `1.1.0` park that omits the register entirely would validate, and the anti-laundering clause would become prose-only with no hook behind it. The approved brief explicitly requires "A `1.1.0` artifact missing `decisions_register` entirely blocks," so I do not recommend this — but it is the honest cheaper shape, and it is the fallback if the required-fields loop edit proves to have reach into the other schemas that this pass did not anticipate.

# Checklist

- [ ] Commit 1 — validator
  - [ ] Add `RESUME_STATE_SCHEMA`, `RESUME_STATE_ACCEPTED_VERSIONS`, `VERSIONS_WITHOUT_DECISIONS_REGISTER` constants.
  - [ ] Replace the equality check with set membership; keep both message branches; keep the explicit `undefined` guard for strict typing.
  - [ ] Change `isLegacy` to `!isResumeState && compareVersions(...) < 0`.
  - [ ] Add the version-gated skip inside the required-fields loop.
  - [ ] Update `blocks resume artifact with legacy schema version` to assert the prefix `_schema_version: must be one of`.
  - [ ] `bun run hooks:typecheck` and `bun run hooks:verify` green with the schema still at `1.0.0`.
- [ ] Commit 2 — schema (all four edits atomic)
  - [ ] `decisions_register` in `fields` with the four item fields; `touches_boundary` carries `required: false`.
  - [ ] `decisions_register` in `required_fields`.
  - [ ] `version:` → `"1.1.0"`.
  - [ ] `_schema_version` enum `values:` → `["1.0.0", "1.1.0"]`.
  - [ ] Item descriptions record the three evidence forms and absent-means-`true`.
  - [ ] `bun run test:schema-version-bumps` and `bun run test:schema-version-gate` green.
  - [ ] `bun run hooks:verify` green — confirms the legacy exemption holds under the bump.
- [ ] Commit 3 — deterministic tests
  - [ ] Extend `writeResumeState` options with `decisionsRegisterYaml`; reuse `yamlArrayField`; keep the `'1.0.0'` default.
  - [ ] `1.0.0` artifact with malformed `next_phase_handoff_digest` still blocks.
  - [ ] `1.0.0` artifact with no `decisions_register` validates and dispatches.
  - [ ] `1.1.0` artifact validates (pins the widened enum).
  - [ ] `1.1.0` with bad `authority` blocks naming `decisions_register[0].authority`.
  - [ ] `1.1.0` entry omitting `touches_boundary` validates.
  - [ ] `1.1.0` missing `decisions_register` blocks.
  - [ ] `1.2.0` still hard-fails.
  - [ ] Runbook language assertions: absence-means-`true`, the three report contents, the halt consequence — asserted as specific phrases, not single words.
  - [ ] Assertion that the parking skill's documented `_schema_version` literal is an accepted version that carries `decisions_register`.
- [ ] Commit 4 — parking skill
  - [ ] **Step 3 literal `_schema_version: "1.0.0"` → `"1.1.0"`.**
  - [ ] `decisions_register` added to Step 3's required frontmatter list with the classification obligation.
  - [ ] Three evidence forms; `touches_boundary` stamp with unclear-resolves-to-true; anti-laundering prohibition.
  - [ ] Step 5 verification notes carry classification counts.
  - [ ] Halt codes unchanged.
- [ ] Commit 5 — runbooks
  - [ ] Grep the workflow tree for numbered references to `Resume After Compact` steps 5-6 and `Session Resume Protocol` steps 5-9 before renumbering.
  - [ ] Re-grounding step inserted between steps 4 and 5 in `compact-boundary-resume.md`; steps 5-6 renumber to 6-7; report contents, halt consequence, bounded `1.0.0` legacy rule.
  - [ ] Mirrored immediately after step 4 in `startup.md`; steps 5-9 renumber to 6-10, keeping the report ahead of the resume-options presentation.
  - [ ] `freshness-predicates.ts` untouched.
- [ ] Commit 6 — fixtures and index
  - [ ] Seed-failure fixture matching the naming pattern of the eight existing fixtures.
  - [ ] Fixture README records that it proves shape and runbook obligation, not semantic rejection.
  - [ ] `validate-yaml-frontmatter.ts` reference-index row: "strict resume-state versioning" → accepted-version-set wording.
  - [ ] Spot-check the schema, skill, runbook, and test rows.
- [ ] Verification block (run all; `hooks:verify` alone is insufficient)
  - [ ] `bun run hooks:typecheck`
  - [ ] `bun run hooks:verify`
  - [ ] `bun run test:schema-version-bumps`
  - [ ] `bun run test:schema-version-gate`
  - [ ] `bun run skills:scan`
  - [ ] `bun run docs:audit-drift` — confirm whether its `--self-test` mode audits live index rows or only the auditor before relying on it for the index row.
- [ ] Preservation constraints
  - [ ] `VALID_RESUME_STATE` in `test-write-lane-reachability.ts` stays at `1.0.0` and stays passing.
  - [ ] `blocks resume artifact missing schema version` message text unchanged.
  - [ ] All six predicate names unchanged in failure messages.
  - [ ] Digest, path, timestamp, `proceed` verification untouched.
  - [ ] `selected_extension_ids` recovery rule untouched.
  - [ ] `resume-state.md` never mutated during resume.

## Rebuttal Addendum

Codex's independent position is correct on the mechanism and on every schema-shape risk. It is wrong on one thing that matters — its verification block — and it under-specifies three edit sites where an execution brief has to be literal or the work goes inert. I also concede one point against my own position.

**Concession first: Codex's malformed-`1.0.0` digest canary is stronger than I credited.** My position called it "a pin on already-covered behavior." I re-checked the mechanism this pass and that undersells it. `next_phase_handoff_digest` carries a `pattern` field rule in the schema (`.claude/schemas/resume-state.schema.yaml`, `next_phase_handoff_digest`), and the field-rule loop is precisely what the generic legacy branch returns before reaching (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, `validateFrontmatter`). Codex is also right that the dispatch lane inherits that verdict: `predicateResumeStateArtifact` calls `validateYamlFrontmatter` and fails the readiness chain whenever `allowed` is false, and it is the first predicate `evaluateResumeReadiness` runs (`.claude/hooks/validation/freshness-predicates.ts`, `predicateResumeStateArtifact` and `evaluateResumeReadiness`). The three existing tests I named assert validator-level blocks; Codex's canary is the only proposed case that traverses validator → predicate → dispatch result. Adopt it, and adopt Codex's framing that it names the preservation contract directly.

**But Codex's step 5 must say which kind of malformation.** "The dispatch result for the malformed-`1.0.0` digest regression" is ambiguous across two distinct mechanisms. A digest that is well-formed but does not match the parked handoff is caught by `predicateParkedHandoffDigest`, which recomputes the sha256 itself and never consults the validator — that path is completely unaffected by the legacy short-circuit and would pass under the bypass (`.claude/hooks/validation/freshness-predicates.ts`, `predicateParkedHandoffDigest`). Only a digest string that violates `^sha256:[a-fA-F0-9]{64}$` exercises the field-rule loop the bypass skips (`.claude/schemas/resume-state.schema.yaml`, `next_phase_handoff_digest`). Written as a mismatch, Codex's designated correctness gate proves nothing about the risk it was designed to catch. The execution brief must specify a pattern-violating digest value.

**The real defect: Codex's step 7 verification cannot police Codex's step 2.** Step 7 ends at the focused resume-state test, `bun run hooks:typecheck`, and `bun run hooks:verify`. Step 2 bumps the schema's top-level `version:`, and Codex's own risk list names the sibling `resume-dispatch-semantics` schema-version collision — yet `hooks:verify` resolves to `hooks:verify:core`, which runs typecheck, state-fixture typecheck, selftest, parity, library verification, mojibake scan, image-prop wiring, and handoff fixtures, and includes neither `test:schema-version-bumps` nor `test:schema-version-gate` (`package.json`, `hooks:verify` / `hooks:verify:core`). Those gates are what actually enforce that a changed schema under `.claude/schemas/` moved its `version` (`.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts`). Codex's step 7 also asks for a `.claude/docs/reference-index.md` row repair without running `docs:audit-drift`, and edits `.claude/skills/admin-create-resume-state/SKILL.md` in step 3 without running `skills:scan`. Three of Codex's seven steps touch surfaces its verification never checks. This is not a stylistic gap — a green `hooks:verify` here reads as "safe to land" while the schema gate has not run.

**Codex step 3 states the obligation but not the edit site.** "Require newly authored parks to use `1.1.0`" is the correct requirement. Its executable form is a single literal — `` `_schema_version: "1.0.0"` `` inside the Step 3 required-frontmatter list (`.claude/skills/admin-create-resume-state/SKILL.md`, `### Step 3: Write Resume State`). Stating the requirement without naming that literal is exactly the shape that produced the omission in the approved planning checklist, and it fails silently: the producer keeps emitting `1.0.0`, the version gate keeps exempting it, every test stays green, and the issue delivers nothing. An execution brief must carry the literal edit plus a deterministic assertion that the documented version is an accepted version carrying `decisions_register`.

**Codex step 4 finds both insertion points and stops one step short.** Codex is right that the compact runbook presents the cue immediately after verification while startup presents options before its recovered-state summary, so both need insertion rather than an appended note (`.claude/workflow/orchestrator/compact-boundary-resume.md`, `## Resume After Compact`; `.claude/workflow/orchestrator/startup.md`, `## Session Resume Protocol`). Both lists are explicitly numbered, so insertion renumbers: compact steps 5-6 become 6-7, startup steps 5-9 become 6-10. Numbered step references are a cross-reference surface in the workflow tree; the brief needs a grep-before-renumber item or it will leave stale pointers.

**Codex's position does not name `VALID_RESUME_STATE`.** A second live resume-state frontmatter fixture sits outside the resume suite at `_schema_version: "1.0.0"` with no register (`.claude/hooks/tests/test-write-lane-reachability.ts`, `VALID_RESUME_STATE`). Codex's preservation items cover the six predicates and the digest/path/timestamp/proceed behavior but not this fixture, and any unconditional `decisions_register` requirement turns it red in a harness Codex's step 7 focused test never runs.

**On ordering, I narrow my own claim.** Codex prefers validator and schema as one applied unit; I proposed them as two adjacent commits. Codex is right that both are always-green — a combined commit is not an unsafe tree state, so this is not a safety fork. The difference is regression isolation: landing the validator alone while `currentVersion` is still `1.0.0` proves the change is behavior-preserving for every existing artifact with the exemption dormant, so a failure after the bump can only come from the bump (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, `getSchemaVersion`). That is a real but bounded benefit and I do not think it warrants escalation. What is not negotiable, and what Codex and I already agree on, is that the two must never be separated by other work, and that the schema's four edits are atomic — the producer gate rejects a changed schema whose top-level `version` did not move, so field additions cannot land in a commit before the bump (`.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts`). Synthesis should treat commit granularity as guidance and adjacency plus schema atomicity as contract.

**Confirmed agreements worth carrying into synthesis.** Codex's boundary-default risk is exactly right and I verified the same surface: nested `item_fields` are required unless `required: false` is explicit, so omitting it from `touches_boundary` inverts the approved absent-means-true contract (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, nested `item_fields` requiredness). Codex's over-broad-exemption risk is right: the skip must be the single `decisions_register` field, never the loop. Codex's "double rejection" risk is right that the `_schema_version` enum must widen, though after the accepted-set early return a resume-state document can never reach that enum check to fail on it — which is why it needs a passing-`1.1.0` test to keep it from looking deletable. And Codex's first checklist item is correct and load-bearing: `implementation/plan.md` is still a pure scaffold with every section reading "Pending", so synthesis authors it rather than amends it.

## Addendum Log

- Scaffold created at issue import.
- Independent Claude implementation position added from the approved planning synthesis and a live pass over the validator, schema, both resume test harnesses, the parking skill, the schema-version producer gate, and the package verify graph.
- Implementation rebuttal round 1 adopted Codex's dispatch-lane canary with a malformation-kind correction, rejected its verification block as unable to police its own schema bump, and narrowed the commit-granularity claim to adjacency plus schema atomicity.
