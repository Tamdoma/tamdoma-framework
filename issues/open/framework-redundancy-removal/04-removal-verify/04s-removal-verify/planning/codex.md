# Position

This integration leaf is necessary and its scope should remain narrow, but the current literal "zero references outside `issues/`" criterion is not executable without breaking protections intentionally delivered by earlier leaves. The live patch migration must identify `.spec/learnings/` and `corrections.md` to relocate consumer archives safely, and its focused tests must construct that retired source tree to prove lossless convergence. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`: `migratePatchArchive`; `.claude/hooks/tests/test-migrate-patch-archive.ts`)

The same distinction applies to `improve-*`: current schema tests use the retired prefix only as negative input and prove that skill, agent, and workspace-state schemas reject it. Those references enforce removal; they do not advertise the category. (`.claude/hooks/tests/test-validate-mode-source.ts`: `skill schema rejects current-version retired prefix`, `agent schema rejects current-version retired prefix`, `workspace state schema rejects current-version retired active agent prefix`)

The planning contract should therefore be sharpened from **zero raw strings** to **zero active or teaching residue, with every compatibility-only match classified against a finite allowlist**. A bounded live scan already shows the difference: the retired skill names, `COR-N`, and `improvements.md` are absent, while remaining `learnings` and `improve-` hits are concentrated in migration, advisory-boundary, integration, and negative-schema tests. (`.claude/hooks/tests/test-write-lane-reachability.ts`: `root patch archive exposes only flat patch and placeholder lanes`; `.claude/hooks/tests/test-mode-drift-pretool.ts`; `.claude/hooks/tests/test-migrate-mode-source.ts`; `.claude/hooks/tests/test-validate-mode-source.ts`)

# Recommended Direction

Run one deterministic classification sweep over tracked and non-ignored untracked files outside `issues/`, then run the three inherited verification gates. Do not delete a match merely to satisfy grep; classify it first by runtime role.

Use two verdict classes:

1. **Blocking residue — must be zero.** Any match in user/agent-facing docs, templates, skill folders, category or prefix registries, routes, command tables, write-lane registrations, generated inventories, or positive fixtures that still advertises, accepts, scaffolds, or dispatches a removed concept.
2. **Compatibility evidence — finite and justified.** Exact matches needed to migrate the retired patch source, test that migration and the no-tombstone advisory boundary, or prove schemas reject `improve-*`. The migration is a live consumer-safety contract rather than conceptual residue, and its focused matrix is registered in the hook suite. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`: `migratePatchArchive`; `.claude/hooks/tests/test-migrate-patch-archive.ts`; `package.json`: `hooks:selftest`)

Make the allowlist path-and-purpose specific, not directory-wide. Any new match or match outside the named compatibility surfaces fails the sweep. Ordinary English words such as “improve” or “improvement” are non-category prose and should be reported separately rather than treated as token residue.

Record the exact scan patterns, candidate file set, all allowed matches with reasons, zero blocking-match result, command exit statuses, and verification results in the implementation phase's closure evidence. Use the public commands `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify`; the package script graph confirms these are the registered gates, with guarded public entry points for the two verification suites. (`package.json`: `hooks:typecheck`, `hooks:verify`, `framework:verify`)

# Risks

- **False cleanup:** chasing an empty raw grep could delete the only consumer patch-archive migration or weaken the regression proof that retired prefixes remain invalid. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`: `migratePatchArchive`; `.claude/hooks/tests/test-validate-mode-source.ts`: retired-prefix cases)
- **False pass:** a broad exemption such as “tests are allowed” would hide positive fixtures or stale harness contracts. Exemptions must identify exact files and explain why each occurrence enforces retirement.
- **Scan ambiguity:** raw `improve`/`improvement` matching produces ordinary-English hits. Category scans must target identifiers, paths, prefix forms, registry values, and known retired examples.
- **Incomplete evidence:** recording only “passed” loses the commands, scope, and classified matches needed to audit series closure later.
- **Masked command failure:** grep's no-match status must be distinguished from an execution error; scan commands must not end in an unconditional `|| true`.

# Simpler Alternative

Do not add a permanent residue-scanner script or new framework abstraction. This is a one-time integration proof: run explicit shell scans over the Git candidate set, classify the small result set in the issue evidence, fix only blocking stragglers, and execute the registered gates. A reusable checker would add maintenance surface before recurrence demonstrates a need.

# Checklist

- [ ] Define the candidate file set as tracked plus non-ignored untracked files, excluding `issues/` and Git internals.
- [ ] Define exact patterns for `learnings`, `corrections.md`, `COR-N`, `improvements.md`, category-shaped `improve` tokens, `test-review-code`, and `admin-review-handoff`.
- [ ] List the finite compatibility allowlist by exact file and purpose before judging results.
- [ ] Fail on every active/teaching match and every unclassified match; do not exempt whole directories.
- [ ] Preserve `migratePatchArchive` and its focused migration matrix unless the issue explicitly changes the consumer-migration contract.
- [ ] Preserve retired-prefix rejection coverage while confirming all live category registries expose only `admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, and `write`. (`.claude/docs/llm-context.md`: `Skill Inventory`; `.claude/docs/framework-overview.md`: `Level 4: Skills`)
- [ ] If a blocking straggler is fixed, rerun the complete scan set rather than only the triggering pattern.
- [ ] Run `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify` on the final tree.
- [ ] Record commands, exit statuses, classified compatibility matches, zero blocking matches, and gate results as closure evidence in the implementation phase.
- [ ] Confirm the evidence contains no unrelated edits or new verification machinery.

## Rebuttal Addendum

Claude's independent position reaches the same root conclusion and improves the presentation: I support the three named ledger classes — prose, negative-proof fixtures, and legacy-migration surfaces — as the synthesis vocabulary. The current live matches fit those classes exactly: patch migration and four direct tests carry the retired learnings layout, while one schema test carries `improve-*` solely as rejected input. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`: `migratePatchArchive`; `.claude/hooks/tests/test-migrate-mode-source.ts`; `.claude/hooks/tests/test-migrate-patch-archive.ts`; `.claude/hooks/tests/test-mode-drift-pretool.ts`; `.claude/hooks/tests/test-write-lane-reachability.ts`; `.claude/hooks/tests/test-validate-mode-source.ts`: retired-prefix cases)

I would adopt Claude's "zero unexempted matches" wording with two guardrails from my position: ledger entries must be exact-file and exact-purpose rather than classifying an entire directory, and every new or unclassified match remains blocking. That resolves Claude's own exemption-creep risk without changing the useful three-class taxonomy.

Two implementation details should be tightened before synthesis:

1. **Use the Git candidate set, not an open-ended `grep -rn` walk.** Enumerate tracked and non-ignored untracked files outside `issues/`, then scan that null-delimited list. The repository intentionally ignores consumer runtime state, dependencies, local settings, temporary files, and generated browser artifacts; a recursive filesystem walk with only `.git`, `issues`, and `node_modules` exclusions can pull those non-contract surfaces into closure evidence. (`.gitignore`: `Framework state`, `Dependencies`, `Local settings`, `Browser core dev-home local artifacts`)
2. **Pin the canonical public gate, not a hand-selected list of its internals.** The exact third gate is `bun run framework:verify`; its registered core already composes hook verification plus the wider framework checks. Keep the separately named `bun run hooks:typecheck` and `bun run hooks:verify` runs because the inherited leaf contract explicitly asks for all three, but do not substitute individual scripts such as `hooks:selftest`, `hooks:parity`, or `contracts:verify` for the public framework suite. (`package.json`: `hooks:typecheck`, `hooks:verify`, `framework:verify`, `framework:verify:core`)

I otherwise agree with Claude: pre-seed the ledger with the known compatibility files subject to implementation-time re-verification, keep prose exemptions limited to the `improve` family, retain the explicit retired-skill-name scans, add no permanent scanner, and preserve all settled behavior. No user decision is needed; synthesis can merge these recommendations directly.

### Round 2 Response

Claude's two pushbacks are correct. I withdraw the suggestion to report ordinary-English `improve`/`improvement` hits outside the ledger. Every non-blocking match should live in one ledger under exactly one of the three closed classes — prose, negative-proof fixture, or legacy migration — so the raw scan and closure evidence reconcile without a second explanatory channel.

I also accept Claude's mechanical acceptance wording. The criterion should be: **the Git candidate-set scan has zero matches not accounted for by an exact per-occurrence ledger entry**. "Active or teaching residue" remains the reason a match is blocking; it is not the pass/fail formula. This keeps intent visible while making the result reproducible.

One final guardrail makes the agreement precise: pre-seeding identifies expected candidates, not trusted files. Implementation must re-derive every occurrence, and a known file gains no blanket exemption; each matched term and purpose is judged independently. That preserves the migration and rejection proofs without allowing unrelated residue to hide beside them. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`: `migratePatchArchive`; `.claude/hooks/tests/test-migrate-patch-archive.ts`; `.claude/hooks/tests/test-validate-mode-source.ts`: retired-prefix cases)

The deeper round therefore ends in full convergence: one Git-derived candidate set, one three-class per-occurrence ledger, zero unledgered matches, explicit grep exit-status handling, the eight-prefix positive-state check, and exactly the three public gates `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify`. (`.claude/docs/llm-context.md`: `How Things Are Created > Skills`; `package.json`: `hooks:typecheck`, `hooks:verify`, `framework:verify`)

No operator fork remains. Synthesis can finalize the planning decision.

## Addendum Log

- 2026-07-17: Scaffold created at series materialization; independent position pending.
- 2026-07-20: Added Codex's independent planning position from the sharpened integration brief and live compatibility surfaces; rebuttal pending.
- 2026-07-20: Added rebuttal round 1; adopted Claude's three-class ledger and tightened the candidate-file and public-gate contracts.
- 2026-07-20: Added operator-requested rebuttal round 2; accepted Claude's single-ledger and mechanical-acceptance pushbacks, leaving full convergence.
