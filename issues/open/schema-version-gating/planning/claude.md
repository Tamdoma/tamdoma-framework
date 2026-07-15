# Position

The brief is correct that this is a gate-trigger integrity defect, and the operator-locked forks bound the solution well. My position adds the three design consequences the brief has not yet pinned down: how the merge range reaches `admin-schema-sync`, what the upstream `framework:verify` check can actually compare against, and which edge states the mismatch detector must classify beyond the simple "body moved, version didn't" case.

First consequence: the detector is range-dependent, and today the composed flow gives `admin-schema-sync` no range. `admin-factory-update` captures `pre_merge_sha`/`post_merge_sha` and runs the delta scan with them, but its Step 5 invokes `admin-schema-sync` bare, with no arguments (`.claude/skills/admin-factory-update/SKILL.md`, Step 5; usage `/admin-schema-sync` with no arguments in `.claude/skills/admin-schema-sync/SKILL.md`). The plan must therefore include a one-line contract change to `admin-factory-update` Step 5: pass the two already-captured shas through. Without this, the detector has nothing deterministic to run on and the whole consumer-side gate is dead code in the only flow that matters.

Second consequence: a `framework:verify` test has no natural diff baseline. The verify chain runs against a single working tree (`framework:verify` in `package.json`); there is no pre/post pair at verify time, so "content changed without a bump" is undecidable from the tree alone. The upstream check therefore needs a checked-in baseline artifact: a small append-only ledger mapping each schema file to its declared version and a content hash of its body. The checker recomputes hashes and fails when a schema's body no longer matches the hash recorded for its declared version — forcing every content edit to move the version and append a ledger entry. Re-registering a different hash under an existing version is rejected, which is what makes the enforcement real rather than self-attesting.

Third consequence: the detector must classify more states than "bumped/unbumped". Over a merge range a schema can be added (no pre-image), removed, content-changed with a bump, content-changed without a bump, version-changed with no content change (harmless but odd), or carrying a missing/unparseable `version:` field. Every schema under `.claude/schemas/` today declares a top-level `version:` string (`.claude/schemas/browser-pack.schema.yaml`), but the detector must not assume that holds for future files: an unparseable version is itself an untrustworthy-gate state and must escalate, not crash or pass.

# Recommended Direction

Workstream A — consumer-side detector, following the sibling connector shape exactly.

- New script `.claude/skills/admin-schema-sync/scripts/run-version-check.ts`, mirroring the pure-core-plus-thin-CLI pattern of the delta scan: an exported pure function that takes per-schema `{ path, preContent, postContent }` records and returns classifications, plus a CLI that accepts `<pre_sha> <post_sha>`, lists changed schema paths via `git diff --name-only` filtered to `.claude/schemas/`, and fetches both images with `git show <sha>:<path>` (`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` is the pattern donor: pure `classifyDelta` + `captureChangeSet` CLI).
- Per-schema result: `{ path, status }` where status is one of `bumped`, `unbumped`, `added`, `removed`, `version-missing`, `version-only`. `unbumped` and `version-missing` are the escalation states.
- Body comparison is byte-level on the file minus the `version:` line. No semantic YAML diffing, per the locked no-inference fork. A comment-only edit therefore counts as a content change; that is acceptable because the cheapest legal response is a patch bump, which still auto-applies.
- `admin-schema-sync/SKILL.md` gains a deterministic Step 1: when invoked with a merge range, run the detector first; any `unbumped` or `version-missing` schema is barred from auto-apply and routed to the existing minor show-diff-and-confirm gate (locked Fork 1). Correctly `bumped` schemas continue through the documented declared-version tiers unchanged.
- `admin-factory-update/SKILL.md` Step 5 changes from invoking `admin-schema-sync` bare to passing `"$pre_merge_sha" "$post_merge_sha"` — both values it already holds (`.claude/skills/admin-factory-update/SKILL.md`, Steps 1 and 3).
- Standalone `/admin-schema-sync` with no range keeps today's declared-version behavior; the SKILL.md documents that the deterministic guard is range-scoped. The composed flow is the path schema changes actually arrive through, so this bound is acceptable for this issue.

Workstream B — upstream enforcement via a version ledger.

- New checked-in baseline `.claude/schemas/.schema-versions.json`: per schema path, an append-only list of `{ version, hash }` entries, head entry being current. Body hash uses the same version-line-excluded byte hash as Workstream A, so both workstreams share one extraction/hash core (DRY: one small shared module under `admin-schema-sync/scripts/`, imported by the ledger checker).
- New checker script wired as a fixture-backed test `test:schema-version-ledger` (name following the `test:factory-update-delta-scan` convention) and appended to the `framework:verify` chain in `package.json` (`package.json`, `framework:verify`). It fails when: a schema's current body hash differs from the hash recorded for its declared version; a schema is missing from the ledger; a ledger entry re-uses an existing version with a different hash; or a schema lacks a parseable `version:`.
- The failure message must state the exact repair: bump `version:` in the schema and append the new `{ version, hash }` entry (the checker prints the computed hash so the repair is copy-paste).

Workstream C — regression fixtures.

- Skill-owned `test/run-fixtures.ts` under `admin-schema-sync/`, registered as its own `test:` script, driving the pure core directly with injected pre/post content pairs — same fixture style as the delta-scan tests (`.claude/skills/admin-factory-update/test/run-fixtures.ts`). Cases: unbumped body change → `unbumped`; bumped body change → `bumped`; new schema → `added`; deleted schema → `removed`; version bump with identical body → `version-only`; missing version field → `version-missing`; backslash path normalization.
- Ledger checker fixtures: clean tree passes; body edit without bump fails; bump plus appended entry passes; same-version hash rewrite fails.

# Risks

1. The composed-flow contract edit to `admin-factory-update` Step 5 touches a skill outside the seed's named ownership surface. It is two arguments on an existing invocation, but reviewers should treat it as a contract change to the composed flow and re-check `admin-factory-update`'s acceptance criteria, which currently assert the delta scan and reconciliation plumbing but say nothing about schema-sync arguments (`.claude/skills/admin-factory-update/SKILL.md`, Acceptance Criteria).
2. The ledger is a new maintenance obligation: every future schema edit fails `framework:verify` until the author bumps and appends. That is the intended forcing function, but a poor error message converts it into friction; the repair-instruction requirement in Workstream B is load-bearing, not cosmetic.
3. Ledger bootstrap: the initial ledger must be generated from the current schema set, and the generator should be the checker itself in an explicit `--init`-style mode rather than a hand-authored JSON, or drift starts on day one.
4. Byte-level hashing means formatting-only churn (line endings, trailing whitespace) reads as content change. Normalize line endings before hashing; anything beyond that is semantic diffing and out of scope per the locked forks.
5. The standalone-invocation gap (no merge range → no deterministic guard) remains open by design. If a future operator habitually runs `/admin-schema-sync` bare after manual merges, the gate is bypassed; the SKILL.md wording should steer toward the composed flow.

# Simpler Alternative

Drop the ledger and implement only Workstream A, expressing the upstream check as a fixture test over the detector's pure core (proving the detection logic) without a tree-level baseline. This is materially simpler — no new checked-in artifact, no bootstrap, no per-edit maintenance — but it does not satisfy the locked Fork 2 decision or the acceptance criterion that a check *fails when a schema's content changes without its version changing*, because a pure-core fixture cannot observe an actual unbumped edit to the live tree. I list it for completeness and recommend against it; if synthesis wants a cheaper Workstream B, the honest cheaper option is a git-range test comparing `HEAD` against the upstream remote's default branch, which is weaker (requires the remote, silent when offline) and I would still prefer the ledger.

# Checklist

- [ ] Add shared extraction/hash module under `.claude/skills/admin-schema-sync/scripts/` (parse top-level `version:`, strip version line, normalize line endings, hash body).
- [ ] Add `run-version-check.ts` pure core + CLI (`<pre_sha> <post_sha>`), statuses `bumped | unbumped | added | removed | version-only | version-missing`.
- [ ] Rewrite `admin-schema-sync/SKILL.md`: deterministic range-scoped Step 1, escalation of `unbumped`/`version-missing` to the minor confirm gate, unchanged tier semantics for `bumped`, documented standalone bound.
- [ ] Edit `admin-factory-update/SKILL.md` Step 5 to pass `"$pre_merge_sha" "$post_merge_sha"`.
- [ ] Add `.claude/schemas/.schema-versions.json` generated by the checker's init mode.
- [ ] Add ledger checker + `test:schema-version-ledger` script; append to `framework:verify` in `package.json`.
- [ ] Add `admin-schema-sync/test/run-fixtures.ts` with the Workstream C fixture matrix; register its `test:` script in `framework:verify`.
- [ ] Update `.claude/docs/reference-index.md` rows: `admin-schema-sync` gains its scripts/test surfaces; new ledger artifact row.
- [ ] Regression: existing `test:factory-update-delta-scan` still passes; `admin-factory-update` no-op path (no structural delta) never invokes the detector; `.spec/` never-auto-delete protection wording preserved in `admin-schema-sync/SKILL.md`.

## Rebuttal Addendum

Codex's position converges with mine on the load-bearing structure, and several of its refinements are strictly better than my draft; I concede those. One core disagreement remains — the producer-side enforcement baseline — and there Codex's design has a window defect that fails the motivating incident.

Where Codex strengthens the plan (concede and adopt):

1. **Parse the version with YAML, not a line regex.** Codex is right that textual extraction is brittle against quoting and formatting; `js-yaml` is already a project dependency and the hooks layer already carries a YAML-parse helper pattern (`package.json`, dependencies; `.claude/hooks/infrastructure/frontmatter-utils.ts`). Adopt: parse the top-level `version:` via YAML, keep byte comparison only for the content-change evidence. This also simplifies my draft — the detector never needed version-line stripping, because when the parsed versions are equal any byte difference already is a body difference.
2. **Model renames as their own variant.** My six-status enum had no rename state; `git diff --find-renames` plus a `renamed` variant carrying old/new paths closes a real gap (a rename-plus-edit with an unchanged version must count as unbumped; a pure rename must not).
3. **One aggregate confirmation over the sorted unbumped set.** Correct fix for a multi-schema update; per-path prompts would let one accepted diff shadow another.
4. **Separate thin entrypoints over one shared pure core** for consumer reporting versus producer failing — same conclusion I reached; explicitly avoiding a flag-driven multi-mode CLI also matches the no-multi-mode convention in this codebase's script cores (`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`).
5. **`.claude/docs/commands.md` must be updated.** Codex caught a doc surface my checklist missed: the commands table documents `/admin-schema-sync` as a bare no-argument command and Step 5 of the composed flow (`.claude/docs/commands.md`, Update Commands). The ref-contract change has to land there too.
6. Full agreement on the two contracts Codex centers: explicit required pre/post refs with no guessed-range fallback, and the insufficiency of fixture-only enforcement. My position derived the same Step 5 handoff gap independently.

Where I push back:

1. **The producer baseline `git merge-base main HEAD` versus the working tree is windowed evidence, and the window excludes the incident that motivated this issue.** The unbumped enum change arrived by being merged into the local mainline through the fetch-merge transaction (`.claude/skills/admin-factory-update/SKILL.md`, Steps 3–4). The moment such a change is committed on `main`, `merge-base main HEAD` equals `HEAD`, the diff is empty, and Codex's verification passes — permanently. The check therefore only guards edits made on an issue branch or in a dirty tree before they reach `main`; run `framework:verify` on clean post-merge `main` (the state the composed update flow leaves you in) and it can never fire. That fails the brief's acceptance criterion as written — "fails when a schema's content changes without its `version:` field changing" — for exactly the delivery path the Observed Symptom describes. A branch-relative diff cannot satisfy that criterion at arbitrary verify time; the check needs a durable checked-in baseline (declared version mapped to content evidence) so the mismatch is decidable from the tree alone, whenever verify runs. Codex's own high-risk item 1 — enforcement must inspect "the schema edit being shipped" — argues for this: after the merge, the branch diff no longer contains that edit, but the tree still does.
2. **Hard-erroring on a missing or malformed `version:` is right for the producer verifier but wrong for the consumer path.** In the composed flow, an upstream-shipped schema with a broken version field would make the detector throw and kill the update mid-transaction, leaving the operator with a stack trace instead of a decision. That state is precisely an untrustworthy-gate state; the consumer semantics should be escalation to the show-diff-and-confirm gate (the locked Fork 1 lane), with hard errors reserved for git-level failures (bad refs, missing objects) where no evidence exists to show the operator. Codex's consumer/producer entrypoint split makes this easy to honor: same core, different handling of the malformed-version variant per entrypoint.
3. **Minor: the producer set definition (committed + staged + unstaged + untracked) buys complexity in the wrong place.** Enumerating dirty-tree states adds scan machinery to a check whose real defect is the post-merge window above; with a durable baseline, plain "current tree versus recorded evidence" covers committed, staged, and unstaged states without special-casing, and untracked new schemas surface as missing-from-baseline.

Net: adopt Codex's core-typing, rename handling, YAML parsing, aggregate confirmation, and commands.md item; keep the escalate-don't-crash consumer semantics; and resolve the producer-baseline fork in synthesis — branch-relative diffing cannot meet the acceptance criterion after merge, so the enforcement needs a checked-in baseline artifact.

## Addendum Log

- Scaffolded at issue import.
- 2026-07-15: Independent planning position written against the grill-sharpened brief.
- 2026-07-15: Rebuttal addendum written against Codex's independent planning position.
