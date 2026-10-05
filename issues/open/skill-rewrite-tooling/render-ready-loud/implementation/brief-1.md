# Brief 1: render-ready-loud — loud slug reader + tests

## 1. Goal

Make `standardPageSlugs` in `render-ready-core.ts` throw a named `RenderReadyTableError` on a missing marker, missing/malformed classification table, or unparseable row; export it with a path parameter; pin today's seven-slug output in a new test. Plan decisions D1-D9 (see leaf `plan.md`, copied into sections 4-6 below). This is the only unit; no prerequisites.

## 2. Acceptance criteria

Each must hold in the worktree `.claude/hooks/tests/` suite:

1. Variant file without `**Classification rules:**` throws `RenderReadyTableError` with `reason === 'missing-marker'`; message contains the file path.
2. Marker followed by prose then a valid unrelated table throws `missing-table` (table must follow the marker with only blank lines between).
3. Table missing its separator row throws `malformed-table`.
4. Row with 1 or 3 cells, or a reworded uncertainty condition that no named skip and no extraction rule accepts — use `When unsure` — throws `unparseable-row`. (REVISED: `When uncertain about this page` yields slug `when-uncertain-about-this` under the locked regexes, so it cannot throw; that class of reword is caught only by the pin test, matching plan D9.)
5. Marker + header + separator with zero data rows throws `no-slugs`.
6. Valid file whose table contains a `Named template` row and an exact `When uncertain` row parses without error.
7. The real `.claude/skills/arch-create-ia/SKILL.md` via explicit path AND via no-arg default each return `Set{'home','about','pricing','404','privacy','terms','contact'}` asserted against a literal list, not parser output.
8. Fail-first evidence: negative tests run against the export-only intermediate state must show wrong results (empty/partial set or unnamed TypeError), pasted in your report.
9. Criterion-4 guard: `taxonomyParticleViolations` signature and all extraction regexes byte-identical; only the reader's body and signature change.

## 3. Read first

- `.claude/skills/test-content-quality/scripts/render-ready-core.ts` — target file; reader at :56-77, `iaSkillPath` constant :24, call :39.
- `.claude/skills/arch-create-ia/SKILL.md:300-315` — the consumed marker/table. READ ONLY, never edit.
- `.claude/hooks/tests/content-path-matching.test.ts` — pattern to copy for mkdtemp + bun:test style.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- `package.json` — `hooks:selftest` and `test:content-quality` definitions.

## 4. Change list and interfaces

Owns exactly two paths:

- `.claude/skills/test-content-quality/scripts/render-ready-core.ts`
- `.claude/hooks/tests/render-ready-core.test.ts` (new)

Interface (locked by plan D1/D2):

```ts
export class RenderReadyTableError extends Error {
  readonly reason: 'missing-marker' | 'missing-table' | 'malformed-table' | 'unparseable-row' | 'no-slugs';
  readonly path: string;
}
export function standardPageSlugs(skillPath: string = iaSkillPath): Set<string>;
```

Parameter is `skillPath` (avoids shadowing the module constant); the `:39` call stays `standardPageSlugs()`; do NOT export `iaSkillPath`.

Reader semantics after fix:

- Find marker via existing `includes('**Classification rules:**')`. Absent → `missing-marker`.
- After the marker, skip blank lines only. First non-blank line must start with `|` else `missing-table`. Collect contiguous `|` lines.
- Validate rows 1-2: header row splits to exactly 2 trimmed cells; separator cells each match `/^:?-{3,}:?$/` (allows `---`, `:---`, `---:`). Failure → `malformed-table`.
- Each remaining row must split to exactly 2 cells → else `unparseable-row`. Skip rules in order: `pageType.includes('Named template')`; `condition === 'When uncertain'` exact after trim. Any non-skipped row yielding no slug via the EXISTING list-match and `pages?`/`Homepage`-suffix extraction → `unparseable-row`. Keep those regexes and `slugify` unchanged.
- Zero slugs after all rows → `no-slugs`.
- `readFileSync` errors propagate natively, unwrapped.
- Error message: path + condition + offending line text where relevant.

Test file: `mkdtempSync` dir under `os.tmpdir()` with `afterAll` removal; write variant SKILL files there. Assert `RenderReadyTableError` instanceof + `reason`; do not pin exact message prose. Pin test resolves the real file via `new URL('../../skills/arch-create-ia/SKILL.md', import.meta.url)` — verify the relative depth before using. Tests may import `standardPageSlugs` and `RenderReadyTableError`.

Commit split (plan D7):

1. Commit 1: signature change only — `export`, `skillPath` param, `readFileSync(skillPath, ...)`. Existing semantics untouched.
2. Write the test file, run it uncommitted against commit 1, paste the failing output into the report (criteria 1-5 must fail: returns empty/partial Set or throws unnamed TypeError).
3. Commit 2: test file + full reader fix together.

## 5. Do-not, reasons and exceptions

- Do NOT edit `arch-create-ia/SKILL.md` — it is protected consumed text; any change corrupts the pin.
- Do NOT touch `taxonomyParticleViolations`, `extractRenderReadyFields`, regexes or `slugify` — criterion 4 requires identical verdicts.
- Do NOT add header validation beyond D4 shapes or rename reasons — locked decisions.
- Do NOT export the `iaSkillPath` constant — plan D1 decided against it; the proof harness passes explicit paths.
- Do NOT use a shared fixture dir or mutate repo fixtures — temp dir only.
- A plan/section conflict or missing surface → return a MISMATCH with evidence (conflicting requirement, actual code, smallest brief correction), never scope change. Exception: a revised brief from A authorizing it.

Restated: protected text and verdict logic are untouchable; interface is locked; conflicts return as mismatch, only a revised brief reopens them.

## 6. Ordered steps

1. Read section 3 files. Confirm `import.meta.url` path math for the pin test (file at `.claude/hooks/tests/`, target at `.claude/skills/...`).
2. Commit 1 per section 4. `git add` only `render-ready-core.ts`.
3. Write test file (uncommitted). Run `bun test --isolate ./.claude/hooks/tests/render-ready-core.test.ts` → capture red output for report.
4. Implement reader fix. Rerun same command → green.
5. Commit 2: test file + `render-ready-core.ts` fix.
6. Run section 7 command; paste results.
7. Fill section 8 report; return commit IDs.

Advisory size: ~2 files, under ~25 turns.

## 7. Commands

Changed-test command (workers run only this):

```bash
AKROGON_BASE=852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c bun run hooks:parity && bun run contracts:verify
```

Plus the targeted test `bun test --isolate ./.claude/hooks/tests/render-ready-core.test.ts` for red/green evidence.

## 8. Done-when, evidence and report

All 9 criteria green in your worktree; commit IDs returned; pasted command output; no `issues/` paths staged; worktree clean except intended commits.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
