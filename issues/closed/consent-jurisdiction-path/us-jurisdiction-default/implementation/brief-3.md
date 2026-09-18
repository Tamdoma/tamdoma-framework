# Brief 3: consent-jurisdiction fixture suite + package.json script

## 1. Goal

Build the leaf `us-jurisdiction-default` executable check (plan D6): a
single bun command that exercises the analyze-requirements Step 2 consent
rules on both entry paths over positive and negative fixtures. Worktree:
`/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/us-jurisdiction-default`.

## 2. Numbered acceptance criteria

1. `bun run test:consent-jurisdiction` exists in `package.json` and runs
   `bun .claude/skills/arch-create-analytics-config/test/run-fixtures.ts`.
2. Fixture `supplied-absent-regions-eu-signals`: supplied requirements with
   no `regions` key and EU audience evidence halts `MISSING_INPUT`
   unattended (criterion 4a).
3. Fixture `supplied-absent-regions-us-only`: supplied requirements with no
   `regions` key and US-only evidence produces `regions: [us]`,
   `required: false`, `mode: none`, `default: granted` (criterion 4b).
4. Fixture `supplied-empty-regions`: `regions: []` yields consent-required,
   `default: denied` (criterion 4c).
5. Fixture `supplied-us-clarity`: `regions: [us]` with `providers.clarity:
   true` yields `default: denied` (criterion 4d).
6. Fixture `supplied-absent-regions-attended-optin`: absent `regions`, no
   US-only evidence, blocking question answered "Opt-in regions" ->
   `regions: [eu]`, `default: denied`.
7. Derived-path fixtures `derived-california-only` (0c answer "California
   only" -> `regions: [us_ca]`, `default: granted`) and `derived-no-answer`
   (0c fallback -> `regions: []`, `default: denied`) prove the check runs on
   the derived path.
8. The runner asserts `analyze-requirements.md` still contains the
   jurisdiction-check markers `MISSING_INPUT`, `[us]`, `info.md`,
   `audience.md`, `segments.md` (doc-drift guard).
9. `bun run test:consent-jurisdiction` prints per-case PASS and exits 0;
   `bun run hooks:parity && bun run contracts:verify` green with
   `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d`.

## 3. Read-first list

- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` — Step 0c map :152-158 and Step 2 as landed by brief 1 (the rules being mirrored)
- `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` — existing self-test/fixture pattern to copy (cases table, `runFixture`, `expectStatus`)
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` — existing `test/` runner convention
- `issues/open/consent-jurisdiction-path/us-jurisdiction-default/plan.md` — D6 + Implementation notes (registered checkout, read-only)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

New files only, plus one `package.json` script line:

- `.claude/skills/arch-create-analytics-config/test/run-fixtures.ts` —
  single-file bun runner, `node:fs`/`node:path`/`JSON.parse` only, no new
  dependencies. Mirrors the Step 2 rules:

```ts
type ConsentOutcome = { mode: 'none' | 'simple_banner' | 'external_cmp'; default: 'granted' | 'denied'; regions: string[]; required: boolean };
type Expected = { halt: 'MISSING_INPUT' } | { consent: ConsentOutcome };
```

  Mirror functions: `deriveRequirements(promptAnswer)` (0c map + 0d build),
  `classifySignals(signalTexts)` (US-only heuristic below),
  `jurisdictionCheck(signals, attended, promptAnswer)` (D2 rule),
  `step2(requirements, signals, attended, promptAnswer)` (D2/D3 rule
  including `clarity_risk`/`ad_tag_risk` and the existing mode/default
  derivation: required + no explicit mode -> `simple_banner`/`denied`;
  not required -> `none`/`granted`).

  Fixture layout `test/fixtures/consent-jurisdiction/<case>/`:
  `requirements.json` = the `analytics_requirements` object (absent file =
  derived path); `signals/*.md` = business-signal texts (absent dir = no
  evidence); `attended` = empty flag file (blocking question answered);
  `prompt_answer` = one Step 0c option label; `expected.json` = `Expected`.

  US-only heuristic (plan implementation note): US indicators (`US`, `USA`,
  `United States`, `America`, US state names) present AND non-US indicators
  (`EU`, `Europe`, `UK`, `United Kingdom`, `Brazil`, `GDPR`, `LGPD`,
  `Canada`, `international`, `global`, `worldwide`) absent; no signals =
  not US-only.

  Cases (all seven from section 2) each get a fixture dir. Runner iterates a
  cases table, prints `[PASS]`/`fixture <name> expected ...` like the copied
  pattern, then runs the doc-marker assertions on
  `subroutines/prep/analyze-requirements.md` relative to the repo root.

- `package.json`: add `"test:consent-jurisdiction": "bun .claude/skills/arch-create-analytics-config/test/run-fixtures.ts"` in the scripts block (keep alphabetical-ish placement near the other `test:` entries).

## 5. Do-not, reasons and exceptions

- Do not edit `analyze-requirements.md`, `config-schema.yaml`, or any doc
  surface — briefs 1 and 2 own them; this brief only reads them.
- Do not add the script to `framework:verify:core` — not required by the
  criterion; minimal diff.
- Do not add dependencies or a test framework — the runner is plain bun TS
  with asserts/exit codes, matching the copied pattern.
- Do not weaken expected outcomes to make a case pass — a red case means the
  mirror or the doc rule is wrong; return a mismatch with evidence instead.
  The exception is a revised brief from B authorizing that change. These
  exclusions exist because the design is locked and sibling briefs own the
  other surfaces.

## 6. Ordered steps

1. Read the read-first files; copy the runner pattern.
2. Write `run-fixtures.ts` with the mirror functions and cases table.
3. Write the seven fixture directories.
4. Add the `package.json` script.
5. Run `bun run test:consent-jurisdiction` — green (criteria 2-8). If a case
   is red because the doc rule and brief disagree, return a mismatch.
6. Run the changed-test command (criterion 9).

Advisory size: ~9 files, under 30 turns.

## 7. Commands

```bash
export AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d && bun run hooks:parity && bun run contracts:verify
```

Plus the deliverable command `bun run test:consent-jurisdiction`. Run from
the worktree root. No other suite; B runs the full suite separately.

## 8. Done-when, evidence and report

Runner, fixtures, and script exist; both commands pasted green with
per-case PASS output. Limitations and unverified criteria remain explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
