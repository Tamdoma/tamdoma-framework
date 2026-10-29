# Plan: binding-checks

Synthesis for `plan.synthesis`, slot A. Sources: `brief.md`, `design.md`, live checkout
`/home/ivan/.akrogon/worktrees/framework/binding-checks`. Run shape: **serial-solo** — every
product change lives in two files and both fixes touch `candidate-binding.js`, so no two
units can share a wave; A implements this plan itself, no workers.

Env: no credentials named by brief or design; `akrogon status binding-checks` prints no
`Missing:` lines and `env_names` is empty. No blockers.

## Read first

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `EXTERNAL_SCHEME`
  (line ~163), `refValueResolves` (~430), `looksLikeRef` (~500), `propsMisfit` (~508), the
  `propValues` misfit loop (~868), `module.exports` (~1060).
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — local
  `EXTERNAL_SCHEME_RE` (line ~87) and its two uses in `leafTargetVerdict` (~606) and
  `checkLeafTargets` (~642); the synthesized-ref `checkBinding` call drops `props-misfit`
  and the `valueBinding` literal pass keeps shape judgment on real values (~974).
- `.claude/skills/_shared/libraries/binding-resolution/index.js` — `propBinding`,
  `resolvePropValue` (refs resolve to joined text; this is what fakes object/array/scalar
  shape at composition time).
- `.claude/hooks/tests/composition-spine.test.ts` — stage-5 `checkBinding` harness
  (`buildInventory`, `checkBinding`, `loadComponentProps`, `hasFinding`, `pageArg`).
- `.claude/skills/dev-build-astro/test/check-extracted-entries/{pass-full,fail-props-misfit}/`
  — fixture layout contract; `verify-check-extracted-entries-fixtures.ts` runner.
- `learnings/LESSONS.md` — shared-detector input preparation: each caller's gate differs;
  the scheme test now has one definition consumed at four sites.

## Decisions

- **D1**: `EXTERNAL_SCHEME` in `candidate-binding.js` becomes `/^[a-z][a-z0-9+.-]*:\S/i` and
  is added to `module.exports`. `check-extracted-entries.js` deletes `EXTERNAL_SCHEME_RE`,
  destructures `EXTERNAL_SCHEME` from the existing `candidate-binding.js` require, and
  switches both uses (`leafTargetVerdict`, `checkLeafTargets`). The local `:\S` copy was
  already the intended rule (#288); merging changes `check-extracted-entries` behavior only
  through the shared name, not semantics. `looksLikeRef` gains the `\S` tail, which is the
  only behavioral change: literal non-target props holding prose like "Dvojnica: muhara" or
  "Essential: $9/mo" stop matching. `refValueResolves` behaves identically: "Dvojnica:
  muhara" was already `bad` through the not-`/` route check, and real schemes keep
  matching `:\S`.
- **D2**: In `checkBinding`, the `propValues` misfit loop skips props whose
  `propBound[prop].kind !== 'literal'`. The membership loop (bound/shown prop names absent
  from `componentProps`) is untouched, so a ref to an undeclared prop still reports.
  `resolvePropValue`, `resolvePropValues`, `action-check` and the `valueBinding` literal
  pass are unchanged — extraction keeps judging real values.
- **D3**: One implementation order inside the leaf's own diff: scheme unification then the
  misfit gate. Not a wave dependency — a single unit commits both.
- **D4** (open question answered): every `checkBinding`/`propsMisfit` consumer was listed.
  `check-candidate-bindings.js` (~513) and `check-extracted-entries.js` (~921) pass real
  component bindings; `check-extracted-entries` already drops `props-misfit` on its
  synthesized-ref call and re-judges through its `valueBinding` literal pass, so no caller
  relies on a ref shape misfit. Tests: `composition-spine.test.ts` asserts `props-misfit`
  only for literal bindings and undeclared prop names; `landing-composition.test.ts` has no
  misfit expectation on refs. No test expects a ref shape misfit, so nothing is deleted.

## Checklist (waves)

Every wave holds exactly one unit (both fixes share `candidate-binding.js` and the same
test file): serial-solo, A implements the plan itself.

- **W1 · U1 — leaf implementation.** Owns:
  `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`,
  `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`.
  Tests already committed (56ff8f77b): `composition-spine.test.ts` new cases,
  `binding-checks.test.ts`, fixtures `colon-prose/` and `object-prop/`.
  Criteria: 1–5. Depends on: nothing.
  - [x] tests red on base for repaired reports (C1, C3, C4), green for controls (C2, C5)
  - [ ] product diff applied; all five criteria green; no other stage-5 regressions

## Criteria → observations

### C1 — literal "Word: text" produces no `unresolved-ref` (composition + extraction)

- Observation: `checkBinding` on a literal `heading`/`label` prop value "Dvojnica: muhara"
  / "Essential: $9/mo" returns `[]`; the check-extracted-entries fixture `colon-prose`
  (heading carries the colon) exits 0 with no findings.
- Boundary: `checkBinding` literal-prop `checkValue` via `looksLikeRef`; the real
  `check-extracted-entries.js` CLI through the fixture runner.
- Before/after: before — `unresolved-ref` on `heading=Dvojnica: muhara`; after — none.
- Catches: the #448 false report.
- Commands:
  - `bun test ./.claude/hooks/tests/composition-spine.test.ts -t 'literal "Word: text" heading'`
  - `bun run test:check-extracted-entries`
- Red on base: `check plan-c1-colon-literals: 1` — findings included
  `unresolved-ref heading=Dvojnica: muhara` and `unresolved-ref label=Essential: $9/mo`;
  `check plan-c1c5-fixtures: 1` — `colon-prose ... plumbing intro unresolved-ref
  heading=Dvojnica: muhara dev-extract-batch`.
- Size: seconds. Rerun trigger: any change to `looksLikeRef`, `EXTERNAL_SCHEME`,
  `checkBinding`'s literal pass, or `checkLeafTargets`; both commands are
  model-free/replay-free (unit test + fixture runner), no recording.

### C2 — real bad targets still fail; supported schemes still pass

- Observation: `ftp:files` on a non-target literal prop and `Dvojnica: muhara` on `ctaHref`
  still produce `unresolved-ref`; existing cases cover `javascript:`/`data:`/`//`/`..`/
  `tel:`-empty and the https/tel/mailto/sms positives.
- Boundary: same literal pass; `refValueResolves` scheme branch.
- Catches: over-tightening or removing the scheme rule.
- Commands:
  - `bun test ./.claude/hooks/tests/composition-spine.test.ts -t 'prose and bad targets stay apart'`
  - `bun test ./.claude/hooks/tests/composition-spine.test.ts -t 'unsafe links and external media remain|writer links and CTA literals accept'`
- Green on base (control): `check plan-c2-scheme-boundary: 0`.
- Reachable violation shown red (temp edit, discarded): dropping `EXTERNAL_SCHEME.test`
  from `looksLikeRef` made the `ftp:files` negative fail —
  `check plan-c2-tempedit-scheme-dropped: 1`. "Supported schemes pass" is unreachable by
  D1: https/tel/mailto/sms take earlier branches in `refValueResolves` and never reach
  `EXTERNAL_SCHEME`; the `Dvojnica: muhara` href stays `bad` through the not-`/` route
  check the scheme test cannot affect (design C map).
- Size: seconds. Rerun trigger: any `refValueResolves`/`targetVerdict` ordering change.

### C3 — scheme rule defined once, consumed from the export

- Observation: `candidate-binding.js` exports `EXTERNAL_SCHEME` (RegExp,
  `ftp:files`→true, `Dvojnica: muhara`→false, `mailto:`→true) and
  `check-extracted-entries.js` source contains no `a-z][a-z0-9+.-]*:` literal and no
  `EXTERNAL_SCHEME_RE`, while containing `EXTERNAL_SCHEME`.
- Boundary: source-level structural test plus the exported symbol itself.
- Catches: a second scheme-regex copy being reintroduced (the exact #288 miss).
- Command: `bun test ./.claude/hooks/tests/binding-checks.test.ts`.
- Red on base: `check plan-c3-single-scheme: 1` — export `undefined`, and the source
  still holds `EXTERNAL_SCHEME_RE = /^[a-z][a-z0-9+.-]*:\S/i`.
- Size: seconds. Rerun trigger: any new scheme literal or module-edited exports.

### C4 — ref bindings produce no `props-misfit`; real findings survive

- Observation: refs to `{season: Fact}` (object), `items: Array<{name:string}>`
  (itemFields), `count: number`, `ok: boolean` props return `[]`; a ref to an undeclared
  prop still reports `props-misfit`; a dangling ref still reports `unresolved-ref` and no
  `props-misfit`.
- Boundary: `checkBinding` over `buildInventory` with a real `loadComponentProps`-parsed
  Props interface.
- Before/after: before — four `props-misfit` findings (season, items, count, ok); after —
  zero findings.
- Catches: the #455 false report.
- Commands:
  - `bun test ./.claude/hooks/tests/composition-spine.test.ts -t 'ref bindings skip literal shape'`
  - `bun test ./.claude/hooks/tests/composition-spine.test.ts -t 'prop outside the component Props map'`
- Red on base: `check plan-c4-ref-shape-skip: 1` — four `props-misfit` findings on ref-bound
  props. Dangling leg passes on base (no shape misfit for empty resolved value) and stays.
- Reachable violations shown red (temp edits, discarded): gating the **membership** loop
  on `kind !== 'ref'` made "ref to undeclared prop still reports" fail —
  `check plan-c4-tempedit-membership: 1` (the D2 gate sits only on the `propValues` loop,
  so this is the placed-correctly guard). "Dangling still reports" is unreachable by D2:
  `unresolved-ref` for dangling refs is emitted by `danglingRefs` earlier in
  `checkBinding`, outside any code the gate touches.
- Size: seconds. Rerun trigger: any change to the misfit loops or `propBinding` kinds.

### C5 — literal wrong shape still reports; real objects pass extraction

- Observation: literals `{season: 'just text'}`, `{items: [{name:''}]}`, `{count: 'many'}`
  each report `props-misfit`, matching-shape literals return `[]`; the `object-prop`
  fixture's pass run (real `{season: {…}}` object) exits 0 and its fail run (string for
  object prop) prints `props-misfit season`, exit 1.
- Boundary: `propsMisfit` literal branch via `checkBinding`; extraction stage's real-value
  `valueBinding` pass via the fixture runner.
- Catches: the gate accidentally exempting literals — the violation the fix could introduce.
- Commands:
  - `bun test ./.claude/hooks/tests/composition-spine.test.ts -t 'literal wrong shapes still report'`
  - `bun run test:check-extracted-entries`
- Green on base (control): `check plan-c5-literal-misfits: 0`; `object-prop` fixture passed
  inside `check plan-c1c5-fixtures: 1` (only `colon-prose` failed).
- Reachable violation shown red (temp edit, discarded): `kind === 'literal'` `continue`
  (skipping literals instead of refs) made the literal wrong-shape case fail —
  `check plan-c5-tempedit-literalskipped: 1`.
- Size: seconds. Rerun trigger: any change to the misfit loop gate or `propsMisfit`.

## Verification summary

- Whole spine file: `bun test --timeout=30000 ./.claude/hooks/tests/composition-spine.test.ts`.
  Base reads 97 pass / 2 fail (`check plan-spine-baseline: 1`) and both failures are this
  leaf's new red cases — the file has no other baseline red. After the fix it must read
  99/99.
- Fixture suite: `bun run test:check-extracted-entries` — all cases green.
- New file: `bun test ./.claude/hooks/tests/binding-checks.test.ts` — green.
- Cheap gate covers hooks:typecheck/lint over the touched `.js` files via `checks.cheap`
  at merge; nothing here adds a `merge_checks` line.

## Docs

No doc affected: both files' header comments describe behavior, not the regex literal;
`candidate-binding.js`'s `checkBinding` doc names rules by name, and the single-scheme
definition is internal. `kit/contracts.md` documents the binding schema, not checker
internals.
