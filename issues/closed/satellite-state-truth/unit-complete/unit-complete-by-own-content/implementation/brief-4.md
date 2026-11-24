# Brief 4 — U4: verify-network calls the shared check (Wave 2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u4` (detached at the leaf HEAD after Wave 1 lands; A fills in the commit).

## 1. Goal

Plan decision D3 of `plan.md`: `verify-network.ts` `checkPage` replaces its five inline evidence checks with the shared `checkPageEvidence`, keeping every downstream consumer's view identical otherwise.

## 2. Acceptance criteria

1. In `checkPage` (~L630-680 of `verify-network.ts`), keep the page read/parse/`bodyHash` exactly; keep the `evidenceFile` read + `JSON.parse` so `evidence` stays an `EvidenceDoc` for downstream checks.
2. Delete the five inline blocks: the `evidence_missing` adds (missing file + parse failure), `evidence_slug_mismatch`, `meta_description_missing_or_invalid`, `claim_bindings_missing`/`topic_bindings_missing` non-array checks, `generation_missing`; and delete the *evidence* legs of `staleGen`/`staleJudgments` (the `manifest` legs stay verbatim).
3. Insert one call: `const check = checkPageEvidence({slug, evidencePath: evidenceFile, pageBodySha256: bodyHash})`. Map each reason to an emitted item via `add()` with today's codes and per-leg detail text:
   - `evidence_missing` → `'evidence_missing: evidence_missing'`
   - `slug_mismatch` → `'evidence_slug_mismatch: ' + String(check.doc?.slug ?? slug)`
   - `generation_missing` → `'generation_missing: ' + slug`
   - `body_hash_mismatch` → `'body_hash_mismatch: evidence body_sha256 stale: body=' + bodyHash`
   - `anchor_judgment_body_mismatch` → `'anchor_judgment_body_mismatch: evidence anchor_judgments_body_sha256 stale: body=' + bodyHash`
   - `page_unreadable` → unreachable in verify (page already parsed); map it to `'page_unreadable: ' + slug` for completeness.
   - On `!check.ok`, force `evidence = null` for the rest of `checkPage` (schema-invalid docs must not feed `evidence?.claim_bindings`/`anchor_judgments` fallbacks).
4. `staleGen`/`staleJudgments` keep their `manifest` legs so a manifest-stale hash still emits `'manifest body_sha256 stale: body=…'` etc.; a both-stale run now emits the evidence item AND the manifest item (the merged `'evidence,manifest …'` detail disappears — that is the intended new shape the planned T3b test asserts).
5. The two planned tests in `verify-network.test.ts` go red→green: `a schema-invalid placeholder evidence file is one evidence_missing item` and `stamped evidence hashed against another body emits its own body-hash items beside the manifest leg`; the whole file is green (the three remapped expectations — `meta_description`/`topic_bindings`/`claim_bindings` schema-invalid cases — also flip to `evidence_missing` assertions and must pass).
6. `bun run skills:typecheck` stays green.

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u4/.claude/skills/write-satellite-content/scripts/verify-network.ts`:
  - `checkPage` ~L596-760 — the evidence read block and the five checks at ~L630-676, `staleGen`/`staleJudgments` at ~L662-676, the `staleGen.length === 0` gate at ~L744.
  - `add(buckets, site, slug, code, detail)` ~L598, `EmittedCode`/`parseEmittedCode` — emitted codes must parse under `parseEmittedCode`.
  - `EvidenceDoc` ~L226 — kept type for the downstream `evidence` binding.
  - Import block ~L18-75 — add `'../../_shared/libraries/page-evidence'` in the existing `_shared/libraries` import group.
- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u4/.claude/skills/_shared/libraries/page-evidence.ts` — landed Wave-1 interface; read it, don't re-derive.
- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u4/.claude/skills/write-satellite-content/test/verify-network.test.ts` — the two new tests (~L8716-8790 region) and the three remapped expectations (`schema-invalid` named tests).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit alone): `.claude/skills/write-satellite-content/scripts/verify-network.ts`.

Minimal diff (~25 lines net negative): one import, one call, one reason→`add` mapping block, `evidence = null` on failure, deletion of the five inline blocks and the two evidence legs. Everything else in `checkPage` (anchor judgments handling, claim/topic binding block, hub/link/paragraph checks) untouched.

Depends on: U1. Commit A created the worktree at: <filled at wave start>.

## 5. Do-not, reasons and exceptions

- Do not rename emitted codes or invent new ones — `emit`/remedy mapping consumes the `EmittedCode` vocabulary; a stray code throws `unknown check code`.
- Do not drop the `manifest` legs of `staleGen`/`staleJudgments` or merge reasons back into one item — T3b pins the two-item shape.
- Do not restructure `checkPage` (no early return, no reordering of the surviving checks) — tests pin emitted item sets per scenario.
- Do not edit any test — a red planned test once code is correct is a mismatch returned to A.
- Never run `git stash` — shared stash across worktrees. Set work aside via WIP commit then `git reset --soft <creation commit>` into one returned commit.
- Return a mismatch with evidence instead of changing scope; exception: revised brief from A.

Restated: the exclusions pin the findings vocabulary tests and the repair lane read; escape only via revised brief.

## 6. Ordered steps

1. Read the landed `page-evidence.ts`, `checkPage`, and the new tests. (criteria 1-4)
2. Edit `verify-network.ts` per the change list. (criteria 1-4)
3. `bun test --isolate --timeout=240000 ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — whole file green including the flipped tests. (criterion 5)
4. `bun run skills:typecheck`. (criterion 6)
5. Commit the one file.

Advisory size: 1 file, under 10 turns (the test run alone is ~4s).

## 7. Commands

- `bun test --isolate --timeout=240000 ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `bun run skills:typecheck`

## 8. Done-when, evidence and report

- Criteria 1-6 hold; pasted test/typecheck outputs.
- `akrogon run-check --name <label> -- <cmd>` for kept output; cite `check <label>: <exit> <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
