# Position

The brief's diagnosis is correct and complete: this is an input-type mismatch, not a validator bug. The prep variant of the deploy skill declares `output_dir` and `root_directory` as `type: path` (`.claude/skills/dev-cf-workers-deploy/SKILL.md:57-62`), which routes them through `validatePathInput` — path-security screening plus `fs.existsSync(resolveRepoPathField(value))` against the monorepo root (`.claude/hooks/validation/validate-handoff-schema.ts:699-711`, `.claude/hooks/infrastructure/paths.ts:137-160`). Both fields are consumed as strings describing Cloudflare's server-side clone: `output_dir` flows verbatim into `wrangler.jsonc` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:249` → `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts:105`), and `root_directory === "/"` is the skill's own documented repo-root convention (`deploy-core.ts:182-183`) that path-security categorically rejects. The mislabel is structural: no value can satisfy both the validator and Cloudflare.

The operator-locked direction — retype both fields to `type: string` with descriptor-semantics descriptions, accept deploy-core's preflight halts as the local guard for `root_directory`, defer any general descriptor type — is the right call and I found nothing in the live code that undermines it. Two confirmations worth recording:

1. The retype is behavior-complete on its own. `validateStringInput` enforces non-empty string (`validate-handoff-schema.ts:713-716`), and `requiresVerification` keys on `entry.type === 'path' || entry.source === 'deliverable'` (`validate-handoff-schema.ts:803-805`), so the retype automatically drops both fields from forced `verified_inputs` with no validator edit.
2. The lost gate-time check was not protecting anything real. For `root_directory`, the gate resolved the value against the monorepo root while the actual local consumer resolves it against `project_root` (`deploy-core.ts:226`) — the gate was checking the wrong filesystem location even when it passed. `assertArtifactAuthority` halts with `INVALID_CONFIG` before any external mutation if the finalizer pair or `package.json` is missing (`deploy-core.ts:225-243`).

# Recommended Direction

Execute the retype exactly as scoped, and place the regression coverage in a dedicated test file following the existing hooks-test conventions.

- **Manifest edit:** flip the two `type: path` lines to `type: string` in the `prep` variant only, and rewrite both descriptions to state they are Cloudflare Workers Builds descriptors resolved inside Cloudflare's clone of the connected repo (`SKILL.md:57-62`). Keep description length and tone consistent with sibling entries.
- **Test placement:** a new standalone Bun test file under `.claude/hooks/tests/` (suggested name: `test-validate-handoff-deploy-descriptors.ts`), modeled on `test-validate-handoff-schema-invariants.ts`, which already demonstrates the exact fixture pattern needed: `createTempProjectRoot`, copy the live `.claude/skills` subtree into the temp root, then call `validateHandoffSchema(handoff, 'dev-cf-workers-deploy')` against the real manifest (`.claude/hooks/tests/test-validate-handoff-schema-invariants.ts:11-25`). Testing against the real copied manifest — not a synthetic fixture manifest — is the point: it locks the shipped `SKILL.md` declaration itself.
- **Test assertions (all four from the brief):** documented-values prep handoff validates; non-existent `project_root` still fails; empty-string `output_dir`/`root_directory` still fail; neither retyped field is forced into `verified_inputs`.
- **Index hygiene:** the `reference-index.md` rows touched by this issue describe the skill and validator at a level that the retype does not contradict; no index edit is required unless the row text names the fields' types (spot-check at implementation time).

# Risks

- **Low — fixture realism:** the passing-handoff test must fill every required prep input (15 fields including `zone_id`, `custom_domains`, `canonical_host`) and satisfy the remaining genuine `type: path` checks (`project_root`, `project_config_path`) with real temp files. Mitigation: the temp-project-root harness already exists for exactly this; the cost is fixture verbosity, not design risk.
- **Low — verified_inputs coupling:** other enforcement layers might independently expect these two fields in `verified_inputs`. I found no such consumer on the surfaces opened this pass; the forcing function is `requiresVerification` alone (`validate-handoff-schema.ts:803-805`). If implementation finds a second consumer, it must be surfaced, not patched around.
- **Negligible — later misuse:** a future non-`"/"` `root_directory` mistake surfaces at deploy-core preflight instead of the dispatch gate. Operator-accepted; the halt is pre-mutation and explicit (`deploy-core.ts:226-231`).

# Simpler Alternative

There is no simpler correct alternative. The two candidate "simpler" moves are both rejected for cause: fabricating a local `dist/` to satisfy the existence check trades a hard stop for a wrong `assets.directory` in production config, and relaxing `validatePathInput` globally weakens a load-bearing guard for every real local input. The retype *is* the minimal change — two manifest lines plus a test. The only further trim would be skipping the description rewrite, which saves two lines but leaves the manifest lying about the fields' semantics; the operator explicitly locked the descriptions in.

# Checklist

- [ ] Edit `SKILL.md` prep variant: `output_dir` `type: path` → `type: string`; description states Cloudflare Workers Builds descriptor semantics (`.claude/skills/dev-cf-workers-deploy/SKILL.md:57-59`).
- [ ] Edit `SKILL.md` prep variant: `root_directory` `type: path` → `type: string`; description states Cloudflare Workers Builds descriptor semantics and the `"/"` repo-root convention (`SKILL.md:60-62`).
- [ ] Verify `project_root` untouched in all three variants; verify no other entry anywhere in the manifest declares either field.
- [ ] Add `.claude/hooks/tests/test-validate-handoff-deploy-descriptors.ts` on the `test-validate-handoff-schema-invariants.ts` fixture pattern (temp project root, copied `.claude/skills`).
- [ ] Assert: fully-filled prep handoff with `root_directory: "/"`, `output_dir: "dist"` → `valid: true`.
- [ ] Assert: same handoff with `project_root` pointing at a non-existent local path → `valid: false` with the existence error.
- [ ] Assert: empty-string `output_dir` or `root_directory` → `valid: false` via `validateStringInput`.
- [ ] Assert: validation does not demand `verified_inputs` membership for the two retyped fields.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`; confirm the new test is picked up by the verify runner.
- [ ] Spot-check the `reference-index.md` rows for the deploy skill and validator; edit only if row text names the old types.
- [ ] Preservation: no edits to `validate-handoff-schema.ts`, `paths.ts`, `path-security.ts`, `deploy-core.ts`, or `cf-workers-deploy/index.ts`.

## Rebuttal Addendum

Codex's independent position and mine agree on every production-change fact: the retype is `prep`-only, behavior-complete without validator edits, and the preserved guards are exactly the ones worth preserving. Codex additionally grounded two supporting contracts I had not cited, and both verify live: the skill-local deploy schema already declares both fields as JSON strings (`.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json:53-54`), and the input-manifest doc carries the `Type Reference` / `Path Security Rules` vocabulary Codex leans on (`.claude/docs/input-manifests.md`). That strengthens the shared case: the manifest is the *only* layer that ever called these fields paths.

**I concede the test-placement fork to Codex.** My position proposed a new `test-validate-handoff-deploy-descriptors.ts` on the temp-project-root pattern and assumed the verify runner would pick it up. That assumption is wrong on live evidence: `hooks:selftest` is an explicit per-file command chain in `package.json`, so a new test file requires new wiring, and `test-input-manifest-vocabulary.ts` is already registered there (`package.json` `hooks:selftest`). That file also already does precisely what the regression needs — it builds live `dev-cf-workers-deploy` handoffs, validates them through `validateHandoffSchema` against the real registry manifest, and owns a `.spec/`-rooted fixture helper (`.claude/hooks/tests/test-input-manifest-vocabulary.ts` `deployHandoff`, `createFixture`, `FIXTURE_ROOT_RELATIVE`). Extending it is the lower-net-complexity placement and still locks the shipped manifest, which was the substantive point of my proposal. My temp-project-root suggestion bought isolation the vocabulary file demonstrably does not need for this purpose.

Two refinements I'd carry into synthesis, neither a disagreement:

1. **Assert diagnostics, not just `valid`.** Codex's own risk note is right and should be promoted into the plan checklist: the failing cases must assert the specific expected error text (existence error for `project_root`, non-empty-string error for the descriptors), so an unrelated fixture defect cannot masquerade as a pass (`.claude/hooks/validation/validate-handoff-schema.ts` `validatePathInput`, `validateStringInput`).
2. **Prep fixture files are real requirements.** The prep handoff fixture must create `project_root` and `project_config_path` under the existing `FIXTURE_ROOT_RELATIVE` root, since the vocabulary test validates against the live repo rather than a temp copy; the existing `createFixture` helper is the right place to extend (`.claude/hooks/tests/test-input-manifest-vocabulary.ts` `createFixture`).

No fork remains that needs a user call. Synthesis should adopt Codex's test placement and otherwise merge the two positions' identical production plan.

Round 2, answering Codex's rebuttal addendum directly (operator-requested deeper debate). Codex's rebuttal argued against my dedicated-file proposal on three grounds — explicit `hooks:selftest` enumeration, a needless reference-index row, and ownership belonging to the typed-input vocabulary file. I had already reached the same conclusion in my round-1 rebuttal from the same evidence, so this is convergence, not a surviving disagreement: the vocabulary file is the placement (`package.json` `hooks:selftest`; `.claude/hooks/tests/test-input-manifest-vocabulary.ts` `deployHandoff`, `createFixture`).

Codex's factual correction to my risk note is accepted and verified: the live `prep` variant carries seventeen required entries, not the fifteen I wrote (`.claude/skills/dev-cf-workers-deploy/SKILL.md` `inputs.variants[deploy_action=prep].required`, 17 `key:` entries counted live this pass). Codex's accompanying design point is the durable lesson and should be written into the plan: the test must derive fixture completeness from the live manifest contract rather than hard-coding any count, so future manifest edits cannot silently rot the fixture. With that, every point in Codex's rebuttal is either accepted or already conceded; nothing remains for a further round, and the phase is synthesis-ready with no user fork.

## Addendum Log

- Scaffolded at import from portable seed `issues/open/deploy-descriptor-path.md`.
- Initial independent planning position written against the grilled planning brief; phase confirmed `P-draft` via lifecycle read.
- Rebuttal addendum written against Codex's independent position; test-placement fork conceded to Codex on live `package.json` and vocabulary-test evidence.
- Round-2 rebuttal (operator-requested deeper debate) answering Codex's rebuttal addendum: full convergence on placement, prep required-entry count correction (17) verified and accepted.
