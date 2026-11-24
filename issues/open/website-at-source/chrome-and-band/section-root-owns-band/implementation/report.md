# Implementation report: section-root-owns-band

Slot A, serial-solo (plan waves hold one unit). Base `7751577f726` (`origin/main` at implement; prior planning base `af547cd217`). Committed head `5c96aa68ed62de2367e186f9e3eb86a77769db92`, two commits ahead of base.

## Changed files and reasons

- `50e9511828` (test commit, replays planning `0e192ff048` after rebase): `test/section-root-band.test.ts`, `kit/fixtures/section-root-band/{positive,negative,scope}.html`, `package.json` (`test:section-root-band` + `framework:verify:rest-a` wiring).
- `5c96aa68ed` (product): `scripts/lib/section-root-band.ts` (new check `findSectionRootViolations` reusing `comp-section-scan.js`), `scripts/verify-section-root-band.ts` (Step 9 gate command, halt `SECTION_BAND_OUTSIDE_ROOT` naming the component), `kit/contracts.md` Wrapper Rules (band rule line), `subroutines/phases/whole-skill-default.md` Step 9 (Section Band Gate). `fidelity-gate.md`, `quickref.md`, SKILL.md untouched per D3.
- Doc impact: contracts.md and whole-skill-default.md only; no AREA.md affected (design-create-components carries no AREA.md; the check is a script sibling of existing verify-* files).

## Implementation notes

- Gate lives in one verify script used both as Step 9 command (`--library <path>`) and test surface, per D2/D5; the suite command runs through `bun test` rather than a fixtures self-test, matching `test:token-contrast`'s "verifier + bun test" shape.
- `findSectionRootViolations` uses the parser's source ranges for ancestry (`A.start > W.start && A.start < R.start && A.end > R.start`); closed siblings end before `R.start`, unclosed/self-closing elements end at their open tag — comp-label and decorations pass; scope gated by `comp-section-` prefix AND `class~="comp-wrapper"` (bare `section[id="comp-section-*"][data-section]` markup stays unchecked, fidelity fixture).
- Rebase: planning base `af547cd217` → `origin/main 7751577f72` at implement start; test commit replayed as `50e9511828`, no conflicts (base delta was worker-read-scope only). Final refresh: no movement.

## Commands run

- `bun install --frozen-lockfile --backend=copyfile` — configured setup; `node_modules` was absent at plan.synthesis (first c1 run died on `js-yaml`; see plan.md).
- `akrogon run-check --name c1-band-refusal -- bun test --isolate ./.claude/skills/design-create-components/test/section-root-band.test.ts -t "negative|positive"` → `check c1-band-refusal: 0` on head `5c96aa68ed` (`check-c1-band-refusal-1795479960167-902797.log`).
- `akrogon run-check --name c2-scope -- bun test --isolate ./.claude/skills/design-create-components/test/section-root-band.test.ts -t "scope|committed"` → `check c2-scope: 0` on head `5c96aa68ed` (`check-c2-scope-1795479960811-908224.log`).
- `bun .claude/skills/design-create-components/scripts/verify-section-root-band.ts --library kit/fixtures/section-root-band/negative.html` → `SECTION_BAND_OUTSIDE_ROOT: comp-section-local-area data-section="local-area" nested inside <div>`, exit 1.
- `bun run skills:typecheck` → exit 0.
- `akrogon verify` → `verify leaf 5c96aa68ed62de2367e186f9e3eb86a77769db92: green` (`check-cheap-1795480019545-946390.log`, `check-setup-1795479967536-946390.log`).

## Criterion results

1. **C1 (refuse nested root, name component; pass verified shape + comp-label sibling)** — proven by `negative` + `positive` cases (gate exit 1 naming `comp-section-local-area`; verified shape exit 0). Red shown at planning (missing module, plus discarded breaks). Green on head.
2. **C2 (block/standalone wrappers + bare `section[data-section]` not refused; committed fixture libraries pass)** — proven by `scope` case and committed-libraries scan (9 `_component-library.html` files under `.claude/`, zero violations). Green on head.

## Known limitations

- The rule covers `comp-section-*` `comp-wrapper` elements only, per locked design; C's standing dissent (a section with no band at all) is unaddressed by design.
- `dev-build-astro` build-time re-check is out of scope (rule stays out of `fidelity-gate.md` by design).
- No unverified criteria; no paid calls, no env values needed; no `Test-Change` trailer required (new test file only).
