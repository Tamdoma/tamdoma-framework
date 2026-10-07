# check.review — slot A

Base: `09f8b8047` · Reviewed head: `5159ac9a9` · Diff: 32 files, +702/−116, six commits.

## Verification evidence

- `AKROGON_BASE=09f8b8047 bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only, unrelated files).
- `bun test default-browser-policy.test.ts batch-scripts.test.ts` — 52 pass, 0 fail.
- Proof artifacts inspected: `implementation/proof-5159ac9/report.md` + transcripts. Both halves pass: `Skill(arch-create-analytics-config)` child and `Skill(meta-batch-slot-1)`→`dev-assemble-batch` worker each show WebSearch + WebFetch `tool_use` with non-error `tool_result` under `--allowedTools Skill`, session pin `claude-sonnet-5-5`/`high`. Worker log: `Turns: 3`, `Coverage: complete`.
- Emitted `batch-handoff.json` carries `subject_identity` verbatim; child transcript shows the rendered `## Subject identity` section.
- `default-browser-policy.ts` instruction lane (`scanInstructionTextFile`, `collectInstructionSurfaceFiles`) fully removed; snapshot re-recorded, `filesScanned` still counts the prescription fixture; both MCP schemas still scanned.
- `WebFetch` declared on all 15 SKILL.md files + `make-batch-slots.sh` + `_template` comment. No stale "WebFetch forbidden" text remains (grep across docs/workflow).
- Test-Change trailers on `fde05c44a`, `b5f98357f`, `83c0fa269` match the changed test files; all changes are additions or brief-cited expectation updates.

## Done-criteria verdict

1. Unban + clean scan — met (fde05c44a, tests green).
2. Tool declarations — met (e6a7d2caf).
3. Live proof — met at head 5159ac9a9 (artifacts above).
4. subject_identity transport — met (83c0fa269 emit + b5f98357f render, validator still VALID).
5. Turn shape — met (b5f98357f; `Turns: 3` observed live).

## Nits

- **N1 — checksums.json dropped `validation/validate-handoff-schema.ts`.** The entry was stale at base (hash 40eec8…, actual df5d3d…, file unchanged by this leaf), so removal isn't wrong data; but silently dropping rather than refreshing reduces pinned coverage for a validator. Reproduction: `git diff base..HEAD -- .claude/hooks/checksums.json` shows the removed line. Deferred because the pre-existing 33-file drift makes any surgical update arbitrary — full regen is repo-level cleanup outside this leaf's scope. Promotion evidence: a rule that checksums.json must cover every hook `.ts` file.
- **N2 — criterion 3's "(Sonnet 5.5)" applied to session pin, not the slot fork.** Proof dispatched `dev-assemble-batch` through `meta-batch-slot-1` (opus group) because `slot-worker-pin-mismatch` blocks sonnet slots for an opus-pinned worker; observed live as a pretool block on session 3c6ee9f9. Concern: a reader could argue the criterion named the slot group. Deferred because the hook invariant makes the literal reading unreachable without re-pinning `dev-assemble-batch`, a behavior change outside the plan's decisions. Promotion evidence: the operator ruling the parenthetical means the slot group.
- **N3 — `SubjectIdentityEntry.name`/`resolution` typed optional.** `context-build.ts` renders `name: undefined`/`resolution: undefined` for malformed entries. Deferred: upstream authors own the shape (documented in handoff-schema.md and code comment), no validation gate exists, and no realistic producer emits malformed entries today. Promotion evidence: a schema validator for `subject_identity` or a real malformed manifest.

## Operator actions

None.

## Verdict

`nits` — all five done-criteria verified; no defect with a concrete consequence today.
