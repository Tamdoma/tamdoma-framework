# Brief-1: context-embed bare-YAML rule plus tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-spec-yaml-u1`
Base: `172cdc14cff486b9c2025d1d3c31dfb508b5d625`
All paths below are relative to the worktree root unless absolute.

## 1. Goal

Fix the `context-embed` rule so a `units/*` dispatch with a bare-YAML unit spec (the format `write-content` prep emits) passes embed validation instead of failing closed. Plan decisions: D1 (whole-file bare-YAML parse via shared `parseYamlObject`, no extension switch), D2 (remove the `extractFrontmatter` branch unless the producer grep names a real fenced emitter), D3 (no new block code; malformed reuses `context-embed-spec-unreadable`), D4 (bare-`.yaml` fixtures copied from the prep Step 3 shape).

## 2. Numbered acceptance criteria

- B1-AC1: A `units/*` dispatch whose `unit_spec_path` is bare `.yaml` with `inputs.voice` populated yields zero blocks plus a `context-embed-validated` notice. Fail-first bug evidence: this case MUST fail before the rule change (bare YAML hits the frontmatter path, returns null, blocks `context-embed-spec-unreadable`) and pass after.
- B1-AC2: A spec file containing malformed YAML blocks with code `context-embed-spec-unreadable`.
- B1-AC3: A missing spec file blocks with code `context-embed-spec-unreadable` (existing behavior preserved).
- B1-AC4: `inputs.voice` null while `brand_voice_path` is provided still blocks `context-not-embedded` (embed check unchanged).
- B1-AC5: Producer grep finds no fenced unit-spec emitter and `context-embed.ts` contains no `extractFrontmatter` reference; the return reports the grep command plus result. If the grep DOES name a real emitter, stop and return a mismatch (section 5) instead of keeping the branch.
- B1-AC6: Section 7 commands exit 0.

## 3. Read-first list

- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` (rule; `readUnitSpec` ~49-61)
- `.claude/hooks/infrastructure/frontmatter-utils.ts` (`parseYamlObject`: throws on non-YAML/non-object)
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` (`parseManifest`: the pattern to copy — bare-YAML parse, null on failure, fail-closed block)
- `.claude/hooks/tests/context-embed.test.ts` (existing helper plus fixtures to convert)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Step 3 local-scope template = fixture shape source; Step 5 = bare `[unit_id].yaml` proof)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (follow it)
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

Owns exactly two files; chunks landing first: none; shared test resources: none; consumed output: none.

- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts`: rewrite `readUnitSpec(specPath: string): Record<string, unknown> | null` to resolve via `resolveRulePath`, return null when missing, else `parseYamlObject` on the full file content with the existing try/catch returning null. Drop the `extractFrontmatter`/`isFrontmatterError` import and branch per D2. Touch nothing else in the rule (`getNestedValue`, block codes, notices unchanged).
- `.claude/hooks/tests/context-embed.test.ts`: convert fixtures to bare `.yaml` mirroring the prep Step 3 local-scope shape (`unit_id`, `unit_type`, `output_relpath`, `route`, `inputs` with populated `voice` object plus small `seo`/`business` stubs, `source`, `status: pending`); extend the existing `runContextEmbed` helper for new cases rather than reinventing the invocation shape; keep the rooted-repo-path case on a `.yaml` path; add malformed-YAML (B1-AC2), missing-file (B1-AC3), and voice-null (B1-AC4) cases.
- Needed signatures: `parseYamlObject(content: string): Record<string, unknown>` (throws, shared); `resolveRulePath(inputPath: string): string` (unchanged); `rule.run(invocation, ctx): RuleResult`.

## 5. Do-not, reasons and exceptions

- Do not touch `.claude/hooks/checksums.json`. Reason: B regenerates touched entries surgically as the last write; any edit here goes stale. Exception: none.
- Do not add a new block code. Reason: plan D3 reuses `context-embed-spec-unreadable` for malformed and missing. Exception: a revised brief from B.
- Do not edit docs, AREA files, or any skill markdown. Reason: plan names no affected doc. Exception: a revised brief from B.
- Do not run the full suite (`hooks:selftest`, `hooks:verify`, unscoped `bun test`). Reason: full-suite ownership belongs to B after the final worker. Exception: none.
- Do not change scope or an interface; return a mismatch naming the conflicting requirement, the actual code evidence, and the smallest brief correction. Reason: the plan is the contract. Exception: a revised brief from B authorizing that change.
- Restated: checksums untouched always; new codes, doc edits, and scope or interface changes only on a revised brief from B; full suite never.

## 6. Ordered steps

1. In the worktree, run `bun install` once, then run the producer grep in `.claude/hooks/tests/context-embed.test.ts` scope preparation: `grep -rn "frontmatter" .claude/skills/write-content/subroutines/prep/ .claude/skills/_shared/subroutines/prep/` and `grep -rlnF "[unit_id].yaml" .claude/skills/_shared .claude/skills/write-content`, reading each write-step hit for fenced versus bare emission. (B1-AC5)
2. In `.claude/hooks/tests/context-embed.test.ts`, write the bare-`.yaml` passing case first and run section 7 command (a) to demonstrate red (blocks `context-embed-spec-unreadable`). (B1-AC1)
3. In `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts`, rewrite `readUnitSpec` per section 4. (B1-AC1)
4. In `.claude/hooks/tests/context-embed.test.ts`, convert remaining fixtures and add the B1-AC2/AC3/AC4 cases; run command (a) to green. (B1-AC1..AC4)
5. Run section 7 command (b), the landing gate. (B1-AC6)
6. Commit only the two owned files on the detached worktree and return the commit ID with the section 8 report.
- Advisory size: about 2 files and under 8 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree root. Full suite stays with B.

- (a) Owned-file check, for red/green iteration: `bun test --isolate ./.claude/hooks/tests/context-embed.test.ts`
- (b) Landing gate, run as work lands: `AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when B1-AC1..AC6 hold, only the two owned files are committed, and the return pastes both commands' results plus the producer-grep result. Limitations and unverified criteria stay explicit; no end-to-end artifact beyond the test file is required.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
