# Plan: emitter-crosscheck

Repair the dead emitter cross-check in `checkMetaContentCoverageSpec` (`.claude/skills/test-verify/scripts/verify-spec-contracts.ts`): the extraction pattern never matches the `CODE:` template strings the emitter pushes, and `undefined`/empty extraction silently skips. Debate converged on A's missing-input handling plus B's push-anchored extraction.

## Decisions

- **D1 — Extraction pattern:** `/\.push\(\s*([`'"])(META_[A-Z0-9_]+)(?=:|\1)/g`, capture group 2. Faithful to the design's "a string the emitter pushes": the `.push(` anchor excludes declared-but-unpushed strings (B's probe: `const note = "META_H1_EMPTY:"` yields `[]` under B's pattern, `['META_H1_EMPTY']` under A's), and `\1` requires the matching closing quote. The quote boundary also excludes `META_CONTENT_FIXTURE_ROOT` inside `H1_META_CONTENT_FIXTURE_ROOT` (`verify-h1-meta-content.js:44`).
- **D2 — One shared extractor:** `export function emittedMetaCodes(source: string): string[]` (sorted unique) in `verify-spec-contracts.ts`, used by `checkMetaContentCoverageSpec`. The inventory test pins a literal list through this production extractor — no duplicated regex.
- **D3 — Missing input fails at check level (A's design):** `emitterSource` stays `string | undefined`; `undefined` pushes a failure and an empty extraction pushes a failure. `runAll` needs no change — `readOr(emitterPath)` already passes `undefined` on a missing file. One failure site only: `runAll` adds no second emitter branch (A's R3).
- **D4 — Counterexamples are literal text** passed to the exported checker; `verify-h1-meta-content.js` and `meta-content-coverage.md` are never edited (not owned).
- **D5 — Tests stay in `spec-contracts.test.ts`**, additions inside the `meta-content-coverage` and `runAll` describes only (sibling leaf `spec-mutation-anchors` owns other regions of this file).
- **D6 — Required `runAll` missing-file regression (B):** temp dir containing a copy of the real hook and no emitter → `runAll(tempDir)` returns a failure specific to the emitter (assert `.some(f => f.includes('emitter'))`; the copied hook keeps the hook readable so the emitter failure is isolated). cwd stays at the checkout so `readSpec`/corpus paths still resolve; fixture removed in `finally`. Direct `undefined` coverage at check level stays too, but does not substitute: only the `runAll` case proves the runner wires the emitter file into the check.

## Interfaces

- `emittedMetaCodes(source: string): string[]` — new export, sorted unique code list.
- `checkMetaContentCoverageSpec(spec: string, emitterSource?: string): string[]` — signature unchanged; semantics change: `undefined` and zero extracted codes are failures.
- `runAll(repoRoot = '.'): string[]` — unchanged code; new failure path reachable via missing emitter file.

## Checklist

All work lands in one unit — the checker edit and test edits are the same file pair and the proof protocol interleaves them (red run needs new tests, green run needs fixed checker). No wave split possible; implementer runs the sequence A1–A5 in order.

**Unit U1 — checker repair + regression tests + four-part proof**

Owns: `verify-spec-contracts.ts`, `spec-contracts.test.ts`. No shared test resources, no prerequisite units.

1. **A1 — Red-first tests:** add to `spec-contracts.test.ts` (meta-content describe):
   - real spec + emitter text with `` `META_H1_BOGUS:${...}` `` push → `not.toEqual([])` and a failure entry containing `META_H1_BOGUS`;
   - real spec + code-free text (`'const x = 1;'`) → `not.toEqual([])`;
   - real spec + `undefined` → `not.toEqual([])`;
   - paired-removal: H1 FAIL declaration **and** repairs row removed together → failure naming `META_H1_EMPTY` (proves the cross-check fires independently of fail/repair consistency);
   - string-shape coverage: prefix-bearing backtick and single-quote pushes, a code with closing quote and no payload, and the non-pushed `const note = "META_X:"` distinguishing case (must not enter the inventory);
   - runAll describe: D6 temp-root fixture (real hook copy, no emitter) → emitter-specific failure.
   Run `bun test ./.claude/skills/test-verify/test/spec-contracts.test.ts` **before** editing the checker; record each new test's red result (old check returns `[]` — that is 4a's "old test passes falsely" leg). Baseline floor: 17 tests / 19 expects; existing tests must stay green here.
   *Import sequencing (B's A1):* the `emittedMetaCodes` import/inventory assertion lands with the checker edit in A2 so a missing export cannot block the pre-fix run.
2. **A2 — Checker edit:** replace the `emitterSource !== undefined` block (~`:141-146`) with D1–D3 shape; add the `emittedMetaCodes` export. No other function touched; `runAll` body unchanged.
3. **A3 — Green + inventory pin:** add `emittedMetaCodes(emitterSource)` `toEqual(['META_H1_DUPLICATE', 'META_H1_EMPTY'])`; re-run the file — all green, real spec/emitter case still `[]`.
4. **A4 — Wider runs:** `bun test ./.claude/skills/test-verify/test/`, `bun run test:verify-spec-contracts`, `bun run hooks:parity`, `bun run contracts:verify`.
5. **A5 — Report:** record the four-part proof with the command and observed result for each leg (old accepts bogus/empty/missing counterexamples — the red run — ; new rejects naming `META_H1_BOGUS`; new accepts real pair; counts 17→new test count, assertions up, never below 19). If the red run cannot be re-performed post-fix (e.g., after a rebase), B's fallback: probe an isolated temp copy of the checker at the inspected baseline revision — not a hand-written old regex.

**Docs:** one line — no agent or human doc is affected (both positions agree; the checker file's own comment block needs no update).

## Verification map

| Done-criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Bogus code caught, named | `bun test ./.claude/skills/test-verify/test/spec-contracts.test.ts` | Extraction drift, skip regression | seconds | any checker/test edit |
| 2. Real pair green, exact set pinned | same file | Over-match (e.g., `META_CONTENT_FIXTURE_ROOT`), under-match | seconds | pattern or emitter edit |
| 3. Empty text / missing file fail | same file (check-level cases + D6 runAll case) | Silent-skip reintroduction, `runAll` wiring loss | seconds | checker or runAll edit |
| Regression surface | `bun test ./.claude/skills/test-verify/test/` | Neighboring suite breakage | seconds | any owned-file edit |
| End-to-end runner | `bun run test:verify-spec-contracts` | Real-file wiring, spec drift | seconds | any owned-file edit |
| Configured checks | `bun run hooks:parity && bun run contracts:verify` | Repo-level contract drift | minutes | before handoff |

No `merge_checks` or whole-suite requirement added beyond the configured `test` check above.

## Open limitation (explicit, locked)

The `.push` matcher is lexical, not an AST inventory: it can match a commented-out push example and requires literal first-argument strings. The pinned real inventory plus the no-code refusal bound this within the current emitter shape (B's R1; accepted in rebuttal, does not reopen scope).

## Read-first list

- `issues/open/skill-rewrite-tooling/emitter-crosscheck/{brief,design}.md` + `positions-A.md`, `positions-B.md`, `rebuttal-A.md`, `rebuttal-B.md`
- `.claude/skills/test-verify/scripts/verify-spec-contracts.ts` (`checkMetaContentCoverageSpec` `:116-146`, `runAll` `:170-190`)
- `.claude/skills/test-verify/test/spec-contracts.test.ts` (meta-content describe, runAll describe; `emitterSource` const at top)
- `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js` (`:27`, `:30`, `:44`)
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` (H1 rows `:96-97`, `:116-117`)
- `package.json` (`test:meta-content-coverage`, `test:verify-spec-contracts`)
- `learnings/LESSONS.md` + `learnings/history/2026-09-29-missing-guard-evidence-must-fail.md`, `learnings/history/2026-10-03-bun-hidden-test-path.md` (the `bun test` `./`-prefix rule applies to every command above)
- `docs/reference-index.md`

No secrets, model calls, or outside calls (design: "No model call, no outside call, no secrets").
