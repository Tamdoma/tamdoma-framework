# Brief 6: contract/input hard-break boundary + negative tests (U6)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/residue-triage-u6`
Wave record: lands first: U1 (imports `recordHardBreak`). Owns the paths in section 4. Shared test resource: none.

## 1. Goal

Plan D5 (contract/input site) and the criterion-4 negative case: the `handoff-schema` enforcement rule records a structured hard-break fact when it refuses, and every hard-break category is reported but never offered or accepted.

## 2. Numbered acceptance criteria

1. A handoff refused by the `handoff-schema` rule records one `contract-input` hard-break fact with category, detail, phase and dispatch; a passing handoff records none.
2. Triage marks all four categories (contract-input, context-delivery, execution, effort) `acceptable: false` and includes them in the report with location/effect/evidence.
3. An acceptance attempt for each of the four is refused naming the id, writing nothing.
4. Classification ignores names: a checker literally named like a hard break (e.g. `effort-veto-check`) stays triage-eligible.
5. `hooks:parity` stays green with the rule's new write (fact writes go to the sandbox in tests; idempotent per brief-1 keying).
6. One deliberate break of new behavior (e.g. skip the rule's fact call) turns its test red.

## 3. Read-first list

- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` (refuse sites).
- `.claude/hooks/infrastructure/residue-triage.ts` (landed U1: `recordHardBreak`, `buildTriageProblems`, `recordAnswer`).
- `.claude/hooks/tests/enforcement-parity.test.ts` (how rules run in parity).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`, `.claude/hooks/tests/residue-hard-break.test.ts` (new).

Changes: on every refuse path, call `recordHardBreak('contract-input', {category: 'invalid-contract-or-input', detail: <the refusal reason>, phase, dispatch})` before returning the block result; pass-through paths unchanged. Criterion 2–3 tests seed one fact per category (calling `recordHardBreak` directly for the three foreign boundaries) then drive `buildTriageProblems` + `recordAnswer`. Consumed U1 output: `recordHardBreak` signature and idempotency key.

## 5. Do-not, reasons and exceptions

- Do not touch other rules, the runner, state writers, close, reconcile, the CLI or instructions. Reason: other units own them. Exception: none.
- Do not change the rule's verdicts, only add the fact write. Reason: parity must stay green. Exception: if the engine forbids state writes in rules, return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Do not infer hard breaks from names or stderr anywhere. Reason: locked decision. Exception: same mismatch rule.
- Restated: one rule plus one test because waves share the lane; verdicts unchanged because parity binds them; return a mismatch with evidence rather than widening scope, unless a revised brief from A authorizes it.

## 6. Ordered steps

1. Write `.claude/hooks/tests/residue-hard-break.test.ts` first (criteria 1–4, 6); run red.
2. Add the fact call on refuse paths per section 4.
3. Run the new test green, section 7 (criterion 5).
4. Update only your own `checksums.json` entries via the snippet, never full regen.

Advisory size: about 2 files and under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=af72f4f4e746dfa52c9b81c1da2358737ad86911
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test ./.claude/hooks/tests/residue-hard-break.test.ts
bun run hooks:typecheck
```

Checksum snippet (repo root, paths relative to `.claude/hooks/`):

```sh
bun -e "import {createHash} from 'node:crypto'; import * as fs from 'fs'; const p='.claude/hooks/checksums.json'; const d=JSON.parse(fs.readFileSync(p,'utf8')); for (const f of process.argv.slice(2)) { d.files[f]=createHash('sha256').update(fs.readFileSync('.claude/hooks/'+f)).digest('hex'); } d._generated=new Date().toISOString(); fs.writeFileSync(p, JSON.stringify(d,null,2));" <rel-paths...>
```

## 8. Done-when, evidence and report

Done when criteria 1–6 pass and section 7 is green. Report links each criterion to its test. Commits changing existing test files carry `Test-Change:` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
