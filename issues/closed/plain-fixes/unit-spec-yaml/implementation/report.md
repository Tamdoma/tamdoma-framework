# Implementation report: unit-spec-yaml

Base: `172cdc14cff486b9c2025d1d3c31dfb508b5d625`
Head: `4c1646e4b`
Branch commits (oldest first): `df92451eb` (rule plus tests, worker u1), `56e44f31b` (B surgical checksums), `f573ab1a5` (pipeline-order fixture, worker u2), `4c1646e4b` (B surgical checksum).

## Changed files and reasons

- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` — `readUnitSpec` parses the whole file as bare YAML via shared `parseYamlObject`; dropped the `extractFrontmatter` branch and import (plan D1-D3). No other rule logic touched.
- `.claude/hooks/tests/context-embed.test.ts` — fixtures converted to bare `.yaml` mirroring the prep Step 3 shape via a `unitSpecYaml` builder; added malformed-YAML, missing-file, and voice-null cases; rooted-path case kept on `.yaml` (plan D4, AC2).
- `.claude/hooks/tests/rule-pipeline-order.test.ts` — unit-spec fixture converted from fenced `.md` to bare `.yaml` after the full suite exposed it as the one consumer of the dead convention. Assertions untouched.
- `.claude/hooks/checksums.json` — surgical entry updates for the three touched files via exported `generateChecksum`, as the last write (plan D5). No other entries changed.
- No doc edited: no agent or human doc describes `readUnitSpec`'s parse path.

## Producer grep (criterion 1 evidence)

Re-run verbatim; result: no fenced unit-spec emitter exists.

- `grep -rn "frontmatter" .claude/skills/write-content/subroutines/prep/ .claude/skills/_shared/subroutines/prep/` → one hit, `extract-unit-specs.md:165`, which reads input wireframes, not spec emission.
- `grep -rlnF "[unit_id].yaml" .claude/skills/_shared .claude/skills/write-content` → `unit-spec-generation.md` (Step 3, bare), `extract-unit-specs.md` (Step 5, bare), `write-content/SKILL.md` (index reference only).
- `grep` for `extractFrontmatter` in `context-embed.ts` after the change: no matches (exit 1).

## Commands run with results

Worker u1 (brief-1):
- `bun test --isolate ./.claude/hooks/tests/context-embed.test.ts` — red before rule change (bare `.yaml` blocked `context-embed-spec-unreadable`, 3 fail / 2 pass); green after: 5 pass, 0 fail.
- `AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625 bun run hooks:parity && bun run contracts:verify` — exit 0 (parity 17/0, contracts ok).

Worker u2 (brief-2):
- `bun test --isolate ./.claude/hooks/tests/rule-pipeline-order.test.ts` — red before (fail `22 -> 23 -> 24`, Expected 0 / Received 1 block); green after: 3 pass, 0 fail.
- Landing gate — exit 0 (parity 17/0, contracts ok).

B final verification at head `4c1646e4b`:
- `bun run hooks:typecheck` — exit 0.
- `bun run hooks:selftest` — exit 0: 1880 pass, 0 fail across 122 files (first run was 1879/1 with the pipeline-order failure; repaired via brief-2 wave and rerun green).
- `AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625 bun run hooks:parity && bun run contracts:verify` — exit 0 (parity 17/0, contracts ok; pre-existing `malformed outputs_written` warnings on `test-audit-backlink-portfolio` subroutines, unrelated).

Artifact paths: briefs at `implementation/brief-1.md` and `implementation/brief-2.md` under the leaf folder. Worker u1 noted an untracked red-run log inside its (now removed) worktree only.

## Known limitations

- The unreadable block does not distinguish a missing file from malformed YAML; both report `context-embed-spec-unreadable` with the path (plan open limitation, preserved by D3).
- Worker u2's `bun install` reordered one entry in `bun.lock`; the worker reverted it as unowned and re-verified green. Final diff has no lock change.

## Unverified criteria

None. AC1 (bare-`.yaml` dispatch passes; grep names no producer), AC2 (malformed and missing block unreadable; voice-null still fires `context-not-embedded`), AC3 (targeted tests exit 0, recorded above), AC4 (typecheck, parity, contracts, selftest exit 0) all verified.
