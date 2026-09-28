# Brief 3 r1: checksum regeneration, surgical (plan F9, D5)

Revision r1 (B, 2026-09-26): C1 as written cannot hold because
`.claude/hooks/checksums.json` is stale at base with 16 unrelated drifted
entries (worker evidence: base e1239972, last regen dbde15c49). A full
regeneration would commit unrelated changes, violating scope rules, and the
file has no test or runtime consumer (verified: nothing reads
`.claude/hooks/checksums.json`; `checksum-utils` uses `.spec/checksums.json`).
So this revision replaces full regeneration with a surgical update of only
the 3 leaf entries using the generator's own exported `generateChecksum`.
The 16 drifted entries stay untouched for their owners.

## 1. Goal

Regenerate `.claude/hooks/checksums.json` as the last hook-tree write and
re-verify the touched suites. Plan D5, F9. Source (brief-1) and tests
(brief-2) are landed; do not modify them.

## 2. Numbered acceptance criteria

- C1: `.claude/hooks/checksums.json` diff touches only the three leaf
  entries: `infrastructure/browser-policy.ts`,
  `validation/classify-spec-bash-mutation.ts`, and the new
  `tests/classify-spec-bash-mutation.test.ts`. `_generated`, `_version`,
  key order of existing entries, and all other hashes stay byte-identical.
  New hashes are produced by the generator's own exported `generateChecksum`
  (sha256 of file bytes), not by hand.
- C2: `bun run hooks:typecheck` passes after regeneration.
- C3: The new test file plus the four suites in section 7 pass after
  regeneration.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (follow it)
- `.claude/hooks/scripts/generate-checksums.ts:1-60` (how the file is produced)
- `.claude/hooks/AREA.md` (checksum rule)

## 4. Change list and needed interfaces

One script, one file: run the section 7 `bun -e` script from the worktree
root. It imports `generateChecksum` from
`.claude/hooks/scripts/generate-checksums.ts`, recomputes only the 3 leaf
entries, and rewrites the JSON with `JSON.stringify(data, null, 2)` and no
trailing newline (the generator's exact format; verified at base). Verify
with `git diff .claude/hooks/checksums.json`: only the 3 entries change. No
other file may change; anything else is a mismatch.

## 5. Do-not, reasons and exceptions

- Do not edit any source or test file: this unit only updates checksums.
  No exception.
- Do not invent hash values or touch non-leaf entries: hashes come only from
  the generator's exported `generateChecksum`. No exception.
- Do not change the plan or an interface on mismatch: return a mismatch naming
  the conflict, the actual code, and the smallest brief correction; the only
  exception is a revised brief from B authorizing the change.
- Restated: surgical script only, generator-computed hashes only, mismatches return to B.

## 6. Ordered steps

1. Run the surgical script (covers C1).
2. Inspect the checksums diff: exactly the three leaf entries (covers C1).
3. Run typecheck and the section 7 commands (covers C2, C3).

Advisory size: 1 file, under 5 turns.

## 7. Commands

From the worktree root `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-scan-spans`:

```
export AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c
bun --eval 'import { generateChecksum } from "./.claude/hooks/scripts/generate-checksums.ts"; import * as fs from "fs"; const p = ".claude/hooks/checksums.json"; const data = JSON.parse(fs.readFileSync(p, "utf8")); for (const f of ["infrastructure/browser-policy.ts", "validation/classify-spec-bash-mutation.ts", "tests/classify-spec-bash-mutation.test.ts"]) { data.files[f] = generateChecksum(`.claude/hooks/${f}`); } fs.writeFileSync(p, JSON.stringify(data, null, 2));'
bun run hooks:typecheck
bun test --isolate ./.claude/hooks/tests/classify-spec-bash-mutation.test.ts
bun test --isolate ./.claude/hooks/tests/browser-policy.test.ts
bun test --isolate ./.claude/hooks/tests/browser-path-policy.test.ts
bun test --isolate ./.claude/hooks/tests/integration-write-non-canonical.test.ts
bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts
```

(`./` prefix is required or bun matches zero tests green. Keep to these
targeted commands; B runs the full suite.)

## 8. Done-when, evidence and report

Done when C1-C3 hold with pasted script output, pasted checksums diff
summary, and pasted passing command output.

Changed files and reasons: .claude/hooks/checksums.json (worktree) — surgical update of the 3 leaf entries (infrastructure/browser-policy.ts and validation/classify-spec-bash-mutation.ts hashes updated; tests/classify-spec-bash-mutation.test.ts appended) via the generator's exported generateChecksum (sha256 of file bytes). No other file touched; _generated, _version, key order, all other hashes byte-identical.
Tests run: bun run hooks:typecheck (pass, no output); bun test --isolate classify-spec-bash-mutation.test.ts (3 pass / 0 fail), browser-policy.test.ts (7 pass), browser-path-policy.test.ts (5 pass), integration-write-non-canonical.test.ts (12 pass), write-lane-reachability.test.ts (39 pass). 66 pass, 0 fail.
Known limitations: none known. The new tests/ entry was appended at the end of the files map (insertion order per the section 7 script), not sorted position; C1 only requires existing key order byte-identical, which holds.
Unverified criteria: none — C1, C2, C3 all verified with command output.
