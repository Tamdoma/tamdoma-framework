# Sub-brief 1: action check modules + CLI

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/action-function-checks-u1

## 1. Goal

Extend the shared `candidate-binding.js` contract with placeholder, fragment and phone/email rules, add the `action-check.js` action layer, and extend the Gate 12 CLI with the new flags. Implements plan D3–D8 (module + CLI side).

## 2. Numbered acceptance criteria

1. `placeholder-target`: a link/form-action target is this rule (not `unresolved-ref`) when the value is bare `#`; or trimmed/lowercased with one leading `#` stripped is in `{todo, tbd, xxx, placeholder, lorem, lorem-ipsum, changeme, change-me, your-link-here, link-here, insert-link-here, coming-soon, null, undefined, test, example}`; or its host is `example.com|example.org|example.net` (exact or `www.`). Applies to writer link units, href/action literal props, and ref-claimed hrefs. A real fragment never matches.
2. Fragment resolution: new `checkBinding` option `fragments: Record<normalized-route, slug[]>`; same-page `#frag` resolves against the page's own route entry, `/route/#frag` against that route's entry. Fails as `unresolved-ref` (target names anchor + route) only when the target route is known in the map and lacks the anchor; unknown routes pass. `#top` always passes. External URLs untouched. `fragments` absent → today's lenient behavior unchanged.
3. Phone/email match: new option `businessContact: {phone?, email?}`. Checked props: names matching `/phone|tel|fax/i` or `/e-?mail/i`, plus any `tel:`/`mailto:` href value. Normalization: strip scheme prefix, trim, lowercase; phone compares digits-plus-leading-`+` only. Mismatch → `contact-mismatch`, target `prop=<p> expected=<n> found=<m>`, producer `design-create-compositions`. Option absent → rule skipped.
4. New `action-check.js` exporting `checkActionSection({section, binding, inventory, page, componentProps, formsConfig?, conditionResolved?}) → {findings, unverified[]}`. `action-missing`: declared `cta` role (via `shape` or `content_atoms[]`) or form-shaped Props (has `action`/`submit` prop) with zero action props (`*href`/`*action`/`*submit`, case-insensitive suffix/prefix match) in `shown`; target carries `condition-resolved` when the section is conditional and `conditionResolved` is true. `form-provenance`: `formsConfig` provided and the form action matches zero or 2+ entries, or `source_ref` unresolvable under `intakeRoot`. Wired form without `formsConfig` → `unverified[]` entry `{page, consumerId, action}`, never a finding. Form presence/blank/fake-href stays with `checkBinding`: each defect fires exactly one rule; state the split in the module doc.
5. CLI `check-candidate-bindings.js` keeps its positionals and gains `--phone V --email V --forms-config P --intake-root R`; builds the AC2 fragment map from already-loaded writer pages (heading slugs via `slugifyN1Heading`); invokes `checkActionSection` in the same per-(page,section) loop (conditional sections absent on a page stay skipped); prints `UNVERIFIED <page> <consumerId> delivery-unverified <action>` lines. Exit 1 iff findings > 0; unverified-only exits 0. No provider call exists in this CLI.
6. No existing expectation changes: `bun run test:composition-rules`, `bun run test:canonical-section-coherence`, `bun run test:hero-check`, and `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` all exit 0.

## 3. Read-first

- Leaf `plan.md` D3–D8 and Needed interfaces (copy, don't reinterpret).
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — extend in place; reuse `refValueResolves` call sites, `HREF_PROP`/`LABEL_PROP` gating, `slugifyN1Heading`.
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — page loop, writer-page loading, flag parsing to add.
- `.claude/skills/design-create-compositions/scripts/lib/hero-check.js` — sibling module pattern (JSDoc contract, finding shape).
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns (U1 only):
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (extend; no export changes needed)
- `.claude/skills/design-create-compositions/scripts/lib/action-check.js` (new)
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` (extend)

Finding shape (both modules): `{page, consumerId, target, rule, producer}`. `page` arg: `{slug, routes[]}` — fragment lookup needs the page's own normalized route: derive from `page.routes` member matching `slug`, else `slug` itself; document the derivation. `formsConfig`: `{entries: {action, source_ref?}[], intakeRoot?: string}` parsed from forms.yaml (`forms[].action`, `forms[].source_ref`) with `js-yaml` (already a dependency — the CLI requires it today). Wave: 1 of 2. Must land first: nothing. Shared test resource: none. Consumed by: U4 (CLI behavior), U5 (module behavior).

## 5. Do-not, reasons and exceptions

- Do not touch any other file — U2 owns guidance, U3 owns the validator doc and verifiers, U4/U5 own tests. Return a mismatch with evidence instead.
- Do not add dependencies (`@babel/parser`, `js-yaml` already present).
- Do not change any existing rule's behavior or message format — stages 5/7 depend on them.
- Do not write test files — U4/U5 own coverage; inline `bun -e` self-checks only.
- Reasons: single-owner surfaces keep cherry-picks clean; this unit is a pure library + CLI change. Exception to any: a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the read-first files. (AC all)
2. Implement AC1–AC3 in `candidate-binding.js` behind the two new options. (AC1–3)
3. Write `action-check.js` per AC4. (AC4)
4. Extend the CLI per AC5. (AC5)
5. Self-check via `bun -e` inline requires: one positive inventory+check per new rule and one failing case per new rule; one deliberate-break demo (placeholder token → `placeholder-target` red, then fix to a real route → green), pasted in the report. (AC1–4)
6. Run the CLI against the spine stage-2 recording + fixture family with `--phone/--email` fixture values: expect exit 0 and no `UNVERIFIED` lines (link-shaped CTA, no form). Then run it with a copied composition whose CTA href is `TODO`: expect exit 1 with a `placeholder-target` line. (AC5)
7. Run AC6 no-regression commands + section 7 command. (AC6)

Advisory size: 3 files, ~14 turns.

## 7. Commands

Changed-tests command (run in the worktree):
`AKROGON_BASE=08a6c3a0de7de59c3dccbacaabbee0e68f7523a0 bun run hooks:parity && bun run contracts:verify`

Plus steps 5–7 self-checks. Install first if `node_modules` is absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`.

## 8. Done-when, evidence and report

Three files committed on detached HEAD, AC1–6 hold with pasted outputs, deliberate-break demo pasted. Commit: `feat(action-function-checks): placeholder, fragment, contact and action checks`. No `Test-Change:` trailer (no test-path files touched). Report the four lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
