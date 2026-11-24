# Brief 3 — U3: finalize preflight uses the shared check + remedy text (Wave 2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u3` (detached at the leaf HEAD after Wave 1 lands; A fills in the commit).

## 1. Goal

Plan decisions D4 and D5 of `plan.md`: `finalize-network.ts`'s EVIDENCE_UNSTAMPED preflight stops trusting a mere `generation` field and runs the shared `checkPageEvidence` per keep-set evidence file; `finding-records.ts`'s `generation_missing` remedy points at rerunning `assemble-page.ts`.

## 2. Acceptance criteria

1. In `finalize-network.ts` (~L392-431), inside the existing keep-set file loop, replace the `doc.generation !== undefined → continue` presence test with `checkPageEvidence({slug: <file stem>, evidencePath: join(evidenceDir, file), pageBodySha256: <page body sha or null>})`. `pageBodySha256` (imported from `./content-weaver-contract`) is computed on `pageFile(contentDir, slug)` inside a try/catch → `null` on throw (missing page included).
2. Any file with non-empty `reasons` enters the same three-group routing today's unstamped draft took: manifest-`selected` slug → `rewriteUnits`; else `existsSync(specPath) && existsSync(bodyPath)` → `assembleCommands`; else `missingDrafts`. Groups, ordering, halt shape and recovery text unchanged; the printed unit lines gain the reasons: `'    ' + rewriteUnits.map(u => u + ' (' + reasons + ')').join(', ')` — apply the same reason suffixing to `assembleCommands`' and `missingDrafts`' slug lines.
3. The `readJsonFile<EvidenceDoc>` call in that loop is no longer needed for the stamp test (the shared function re-reads); drop it only if nothing else in the loop uses `doc`. Keep the flat `readdirSync` scan and the keep-set `has(slug)` skip byte-for-byte (nested-slug files keep today's skip — plan D4's known limitation).
4. `finding-records.ts` `generation_missing.remedy` becomes: `"rerun `assemble-page.ts` — it stamps `generation` (source 'session', session_id, tool_use_id, body_sha256) onto the evidence."` (exact string, per design §9).
5. The planned test `a schema-valid evidence file stamped with another body's hash halts EVIDENCE_UNSTAMPED` in `finalize-network.test.ts` goes red→green; the rest of the file stays green. `bun run skills:typecheck` stays green.

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u3/.claude/skills/write-satellite-content/scripts/finalize-network.ts`:
  - Preflight loop ~L392-431 (keepSets, `selected`, rewrite/assemble/missingDrafts grouping, `EVIDENCE_UNSTAMPED` detail block ~L441-470).
  - `loadSite` ~L160-184 (separate concern — unchanged), `pageFile(contentDir, slug)` helper, `readJsonFile`, `EvidenceDoc`.
  - Import block ~L40-60 — add the `page-evidence` import the same style as other `_shared` imports (`'../../_shared/libraries/page-evidence'`); `pageBodySha256` comes from `./content-weaver-contract` (already imports from it or add).
- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u3/.claude/skills/_shared/libraries/page-evidence.ts` — landed Wave-1 interface; read it, don't re-derive.
- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u3/.claude/skills/write-satellite-content/scripts/finding-records.ts` L35.
- `/home/ivan/.akrogon/worktrees/framework/unit-complete-by-own-content-u3/.claude/skills/write-satellite-content/test/finalize-network.test.ts` — the new `a schema-valid evidence file stamped with another body's hash halts EVIDENCE_UNSTAMPED` test (~L640-680) and the existing unstamped test whose shape you must preserve.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit alone): `.claude/skills/write-satellite-content/scripts/finalize-network.ts`, `.claude/skills/write-satellite-content/scripts/finding-records.ts`.

Minimal diff: import line, ~15 lines replaced in the preflight loop (reasons map per slug so the suffix can print — a `Map<string, string[]>` keyed by unit name, or collect `{unit, reasons}` tuples in place of the three string arrays), plus the one-line remedy string. Keep `EVIDENCE_UNSTAMPED` stderr shape: the only permitted delta is the ` (reason1, reason2)` suffix per listed slug.

Depends on: U1. Commit A created the worktree at: <filled at wave start>.

## 5. Do-not, reasons and exceptions

- Do not recurse the evidence dir or change slug derivation (file stem) — nested slugs keep today's skip; widening that is out of scope and would touch sitemap semantics.
- Do not touch `loadSite`, `manifestEntry`, `selectedPageSlugs`, or anything after the halt block — the rest of finalize is uninvolved.
- Do not rename `EVIDENCE_UNSTAMPED` or reword its three group sentences — tests and the recovery flow parse them; only the per-slug reason suffix is new.
- Do not edit any test — red planned tests that stay red once code is correct are a mismatch returned to A.
- Never run `git stash` — shared stash across worktrees. Set work aside via WIP commit then `git reset --soft <creation commit>` into one returned commit.
- Return a mismatch with evidence instead of changing scope; exception: revised brief from A.

Restated: the exclusions keep the halt's recovery contract byte-stable for existing tests while tightening what it refuses; escape only via revised brief.

## 6. Ordered steps

1. Read the landed `page-evidence.ts` and the preflight region. (criteria 1-3)
2. Edit `finalize-network.ts` per the change list. (criteria 1-3)
3. Edit `finding-records.ts` remedy line. (criterion 4)
4. `bun test --isolate --timeout=120000 ./.claude/skills/write-satellite-content/test/finalize-network.test.ts` — new test green, file green. (criterion 5)
5. `bun test --isolate --timeout=120000 ./.claude/skills/write-satellite-content/test/finding-records.test.ts` — green (it asserts remedies via `FINDING_RECORDS` constants). (criterion 4/5)
6. `bun run skills:typecheck`. (criterion 5)
7. Commit both files in one commit.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `bun test --isolate --timeout=120000 ./.claude/skills/write-satellite-content/test/finalize-network.test.ts`
- `bun test --isolate --timeout=120000 ./.claude/skills/write-satellite-content/test/finding-records.test.ts`
- `bun run skills:typecheck`

## 8. Done-when, evidence and report

- Criteria 1-5 hold; pasted test/typecheck outputs.
- `akrogon run-check --name <label> -- <cmd>` for kept output; cite `check <label>: <exit> <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
