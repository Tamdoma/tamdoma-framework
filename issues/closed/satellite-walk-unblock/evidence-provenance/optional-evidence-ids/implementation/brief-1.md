# Sub-brief 1: schemas, stamp, consumer types (plan U1, D1–D3)

## 1. Goal

Make `session_id` and `tool_use_id` optional in the page-evidence and weave-manifest contracts while keeping them declared properties, and make `assemble-page.ts` copy them into the `generation` stamp only when the draft carries them. Plan decisions D1–D3.

## 2. Numbered acceptance criteria

1. `page-evidence.schema.json`: `session_id`/`tool_use_id` removed from `required` at draft root, `properties.generation`, and `$defs/anchor_judgment`; the property declarations stay unchanged. Same for `weave-manifest.schema.json` at `$defs.page.properties.generation` and `$defs.anchor_judgment`.
2. `assemble-page.ts`: `EvidenceDraft.session_id`/`tool_use_id` become optional; `ManifestPageRow.generation` id fields optional; the stamped `generation` is `{ source: 'session', body_sha256: finalHash }` plus each id spread only when `draft.<id> !== undefined`.
3. `content-weaver-contract.ts` `AnchorJudgment` (~:1234): `session_id`/`tool_use_id` optional. `finalize-network.ts` `EvidenceDoc.generation` (~:102) and `ManifestPage.generation` (~:120) id fields optional. `update-units.ts` `ChoiceFile` (~:12-13) ids optional. No other edits to those files.
4. The committed criterion tests pass: the id-less draft test runs `ASSEMBLY_OK` with an id-less `generation` and validating evidence/manifest; every pre-existing test still passes.

## 3. Read-first list

- `.claude/skills/write-satellite-content/data/page-evidence.schema.json` — root `required` (:6-16), `generation` (:81-89), `anchor_judgment` (:95-112)
- `.claude/skills/write-satellite-content/data/weave-manifest.schema.json` — `page.generation` (:83-103), `anchor_judgment` (:168-198)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `EvidenceDraft` (:155-170), `ManifestPageRow` (:178-185), stamp (:699-705)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (:1228-1236)
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` (:100-125)
- `.claude/skills/write-satellite-content/scripts/update-units.ts` (:6-14)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: the two schema JSON files; `assemble-page.ts`; `content-weaver-contract.ts` (`AnchorJudgment` type only); `finalize-network.ts` (two `generation` type literals only); `update-units.ts` (`ChoiceFile` type only). Test files are already committed on the lane — do not touch them.

Prerequisites: none. Shared test resource: none.

Edits are minimal and surgical: `required` arrays lose the two entries at the levels listed; `?` is added to the four TS type sites; the stamp gains two conditional spreads:

```ts
generation: {
  source: 'session',
  ...(draft.session_id === undefined ? {} : { session_id: draft.session_id }),
  ...(draft.tool_use_id === undefined ? {} : { tool_use_id: draft.tool_use_id }),
  body_sha256: finalHash,
},
```

## 5. Do-not, reasons and exceptions

- Do not delete the `session_id`/`tool_use_id` property declarations — `additionalProperties: false` would then reject every existing recorded file (the leaf's criterion 2). Exception: none.
- Do not bump `_schema_version` — this is a loosening under the same version, and these schemas sit outside the `.claude/schemas/` gate. Exception: none.
- Do not edit any test file — tests are committed and locked; a red or wrong planned test returns a mismatch. Exception: none.
- Do not touch `verify-network.ts`, `prepare-briefs.ts`, or instruction `.md` files — another unit owns the docs. Exception: a type error that makes `bun run skills:typecheck` (or the targeted test) red returns a mismatch with the compiler output.
- Restated: keep the properties, keep the version, keep the tests, keep the diff to the owned files; anything else returns a mismatch with evidence.

## 6. Ordered steps

1. Edit `page-evidence.schema.json` (3 required arrays) and `weave-manifest.schema.json` (2 required arrays) — criterion 1.
2. Edit `assemble-page.ts` (`EvidenceDraft`, `ManifestPageRow.generation`, stamp) — criterion 2.
3. Edit `content-weaver-contract.ts`, `finalize-network.ts`, `update-units.ts` type literals — criterion 3.
4. Run `bun install --frozen-lockfile --backend=copyfile` in the worktree (dependencies needed by the test imports), then the commands in section 7 — criterion 4.

Advisory: 7 files, under 30 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t "a draft without session/tool ids assembles"` — must pass
- `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` — full file green
- `bun test ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts` — green
- `bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts -t "AC6.1 syncs the prep manifest"` — green

## 8. Done-when, evidence and report

All four acceptance criteria met; commits made in your worktree on the detached HEAD (`git commit` normally — never touch test files); report the commit IDs and pasted command results via `akrogon run-check --name <label> -- <cmd>` citing each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
