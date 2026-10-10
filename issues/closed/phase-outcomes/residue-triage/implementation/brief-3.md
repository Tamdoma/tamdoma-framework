# Brief 3: gate runner keep-all + delivery fact (U3)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/residue-triage-u3`
Wave record: lands first: U1 (imports its state writers and `recordHardBreak`). Owns the paths in section 4. Shared test resource: none.

## 1. Goal

Plan D4 and D5 (context-delivery site). `runVerificationGates` in `.claude/hooks/posttool/skill-completion.ts` records every failing check with untruncated evidence instead of stopping at the first, reports unrun checks as unknown, and records a hard-break fact on a non-pass context-delivery verdict. Live sites: `failGate` ~684–693 (`.slice(0, 2000)` at :690), emit previews `.slice(0, 500)` at ~924/~995, per-gate `return failGate` at ~736–999, resolve-on-pass at ~935–937 and ~1008–1010, runner-error fallback at ~1020–1035, delivery-verdict site at ~132.

## 2. Numbered acceptance criteria

1. A run with two failing script gates records two per-finding gate entries (same gate file, distinct finding ids), each holding the full gate output with no truncation; before/after proof shows the second failure lost on base and kept after (real bug fix, design calls it out).
2. A gate skipped by route/phase binding is recorded as a `kind: unknown` triage problem, never as passed.
3. A passing re-run resolves only its own finding entries; other findings stay pending.
4. A non-pass `checkContextDelivery` verdict records one `context-delivery` hard-break fact; a pass records none.
5. Existing `verification-gates` and `gate-route-binding` tests pass, updated only where they assert the old stop-at-first or truncation behavior, each such change with a `Test-Change:` trailer citing brief criterion 5.
6. One deliberate break of new behavior (e.g. restore one `.slice`) turns its test red.

## 3. Read-first list

- `.claude/hooks/posttool/skill-completion.ts` (`failGate`, `runVerificationGates`, delivery site at ~132).
- `.claude/hooks/infrastructure/residue-triage.ts` (landed U1: `recordHardBreak`, `buildTriageProblems`).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (landed U1 per-finding writers).
- `.claude/hooks/tests/verification-gates.test.ts` (runner fixture pattern to copy).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/tests/residue-gate-runner.test.ts` (new), plus existing gate test files only under criterion 5.

Changes: collect per-gate results in a loop instead of `return failGate` on first failure; remove every `.slice` on gate output stored or asserted (keep log-line previews only if the stored record keeps full bytes — simplest is removing all slices); per-finding `finding_id` = gate id + output hash when the gate names no finding; resolve-on-pass clears that gate's entries; binding-skipped gates append `unknown` problems via `buildTriageProblems`; delivery site calls `recordHardBreak('context-delivery', ...)` on non-pass verdicts. Consumed U1 output: per-finding writers, `recordHardBreak`, triage-problem shape.

## 5. Do-not, reasons and exceptions

- Do not touch state writers, rules, `advance-phase.ts`, reconcile or instructions: U1/U4/U6/U2 own them. Reason: disjoint waves. Exception: none.
- Do not bound stored gate output (no truncation, no preview-only record). Reason: brief criterion 5. Exception: return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Do not rewrite existing gate tests wholesale; change only assertions contradicting criterion 5. Reason: minimal diff. Exception: same mismatch rule.
- Restated: runner file only because waves share the lane; full evidence because the brief demands it; return a mismatch with evidence rather than widening scope, unless a revised brief from A authorizes it.

## 6. Ordered steps

1. Write `.claude/hooks/tests/residue-gate-runner.test.ts` first (criteria 1–4, 6). Capture before-proof: run the two-failure case against base code showing the second failure lost, then implement and show it kept.
2. Rewrite the runner loop per section 4; add the delivery-site fact call.
3. Update existing gate tests only per criterion 5, with trailers.
4. Run the new test green, existing gate tests green, section 7.
5. Update only your own `checksums.json` entries via the snippet, never full regen.

Advisory size: about 3 files and under 16 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=af72f4f4e746dfa52c9b81c1da2358737ad86911
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test ./.claude/hooks/tests/residue-gate-runner.test.ts
bun run hooks:typecheck
```

Checksum snippet (repo root, paths relative to `.claude/hooks/`):

```sh
bun -e "import {createHash} from 'node:crypto'; import * as fs from 'fs'; const p='.claude/hooks/checksums.json'; const d=JSON.parse(fs.readFileSync(p,'utf8')); for (const f of process.argv.slice(2)) { d.files[f]=createHash('sha256').update(fs.readFileSync('.claude/hooks/'+f)).digest('hex'); } d._generated=new Date().toISOString(); fs.writeFileSync(p, JSON.stringify(d,null,2));" <rel-paths...>
```

## 8. Done-when, evidence and report

Done when criteria 1–6 pass with before/after evidence pasted and section 7 green. Report links each criterion and the bug fix to its test. Commits changing existing test files carry `Test-Change:` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
