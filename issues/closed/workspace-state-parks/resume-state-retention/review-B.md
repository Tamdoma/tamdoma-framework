# Review B: resume-state-retention

Base: `684edc6c8d0e596f9cdedcc00133caf312300f56` (AKROGON_BASE)
Reviewed head: `db241382` (leaf branch `resume-state-retention`)

## Scope reviewed

Full diff `684edc6c8..HEAD` minus issue artifacts (moved to registered checkout): schema, `freshness-predicates.ts`, `validate-spec-path.ts`, SKILL.md, runbook, `skill-dependencies.yaml`, `checksums.json`, tests, three docs.

## Verification evidence

- `bun run hooks:selftest` — 1475 pass / 0 fail (run during implementation; no code change since).
- `bun run hooks:parity` — 36 pass / 0 fail.
- `bun run contracts:verify` — `contracts: ok`.
- `bun run hooks:typecheck` — clean.
- `checksums.json` verified: base had stale entries for `validate-orchestrator-work.ts`/`validate-yaml-frontmatter.ts`; regenerated file hashes match `sha256sum` of unchanged files. Re-running the generator now produces only a `_generated` timestamp diff.
- `validate-spec-path.ts` expansion verified necessary: `orchestrator` is in `FRAMEWORK_OWNED_FAMILIES`; without the allowlist entry `scanLiveWriteLaneReachability` fails `PATH_ALLOWLIST_REJECTED` on `archive_path` (observed, then fixed).

## Findings

### Nits

- **N1 — "park input marks it closed" has no declared input.** SKILL.md Step 3 retires an open item "when the park input marks it closed", but the skill's `inputs:` declares only `workspace`, `parked_handoff_role`, `next_phase_handoff_path`. The closure signal is conversational context, not a declared input. The design uses the same phrase, so this is inherited ambiguity, not a new defect; a future reader may hunt for an input that does not exist.

## Checks against criteria

1. R−S live / S archived with byte-identical fields — test asserts counts and field equality; `simulatePark` mirrors SKILL.md Step 3 verbatim. Pass.
2. Size unchanged after two parks — asserted via `statSync`. Pass.
3. One-byte tamper → `archive_digest` block; no pointer → allow. Pass.
4. 1.2.0 → 1.3.0 + archive; re-grounding selection finds both boundary judgment decisions. Pass.
5. Open item live after ten parks. Pass.
6. Unparsable archive + correct digest → allow; wrong digest → `archive_digest` block. Pass.
7. All three blocking commands exit 0. Pass.

Predicate correctness: absent → ok; null/array/non-object → fail; bad path/digest shape → fail before any read (no traversal); unreadable → fail; mismatch → fail. Runs in the common list for every role including `empty`. No archive body parse — hashing only.

`simulatePark` is a test double of a documented prompt procedure; acceptable per the plan's open limitation and the established contract-test pattern.

## Verdict

`nits` — one inherited wording ambiguity (N1); no Fix findings.
