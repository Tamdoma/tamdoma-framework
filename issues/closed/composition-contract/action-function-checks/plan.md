# Plan: action-function-checks

Direct synthesis (`debate: "no"` in `state.yaml`; `rebuttal: true` applies only when debate ran). Sources: `brief.md`, locked `design.md`, live worktree surfaces. Both `blocked-by` deps are merged: `candidate-binding-check` (`scripts/lib/candidate-binding.js`, `check-candidate-bindings.js`, validator Gate 12 live) and `finished-site-review` (missing-needed-action agent review live). Brief and design agree on all 8 criteria; no conflict to resolve.

## Read-first

- `brief.md`, `design.md` in this leaf folder — scope, binding decisions, spine table.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — shared contract this leaf extends (`checkBinding` options, `refValueResolves`, CTA rule, finding shape).
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — Gate 12 CLI to extend (page loop, inventory, siblings, authority, exit codes).
- `.claude/skills/design-create-compositions/scripts/lib/hero-check.js` — sibling single-purpose check module pattern.
- `.claude/skills/design-create-compositions/kit/contracts.md` (rule 17, Candidate Binding CTA rule), `kit/quickref.md` (CTA-terminal line), `subroutines/build/page-composition.md` (Step 6c, checklist), `subroutines/build/template-composition.md` (Step 4.6, checklist), `subroutines/finalize/composition-validator.md` (Gate 10/12, report, checklist).
- `.claude/skills/_shared/subroutines/validation/form-integration.md` Steps 1 (:24-32), 4 (:63-79), 5 (:81-123), 6a (:138-152) — the reused form stages.
- `.claude/hooks/tests/composition-spine.test.ts`, `fixtures/composition-spine/stages.json`, `fixtures/composition-spine/scripts/capture.ts` — spine stage-9 home and re-record driver.
- `.claude/skills/_shared/business-data-discovery.md` + `dev-build-astro/subroutines/prep/shared-data-prepass.md` contact chrome — business source (`business/info.md` under `business_data_path`, fields `phone`/`email`).
- `.claude/skills/arch-design-landing-wireframe/subroutines/conversion/path-mapping.md` — kept as is, no edits.
- `dev-build-astro/test/hero-small-h1/run.js` — e2e pattern (fixture site + build + serve + Playwright, `run.js` driver).
- `learnings/LESSONS.md` — leaf artifacts in registered checkout, grep-absence self-match (2026-09-27), `bun test ./` prefix.

## Decisions

- **D1 — Rule 17 deleted, not renumbered.** `kit/contracts.md` rule 17 block, `quickref.md` "ends on its CTA" line, `page-composition.md` Step 6c paragraph + checklist line, `template-composition.md` Step 4.6 rule 1 + checklist line, validator Gate 10 item 1 + report CTA line + checklist wording go. Rules 18, 19, 21 keep numbers (20 already absent; gaps precedented). Criterion 6 grep (`rule 17|Rule 17|CTA_TERMINAL_MISSING`) over guidance + validator + verifiers returns nothing; the absence test builds literals via concatenation (2026-09-27 lesson).
- **D2 — One shared replacement sentence (writer/checker share one rule).** The `kit/contracts.md` Candidate Binding CTA-rule paragraph becomes the action-function rule: every action the approved design shows works wherever it sits; label+target kept as pair; no blank/placeholder target; internal routes and fragments resolve; phone/email match the business source; forms per form-integration stages with delivery unproven-not-unwired; conditional actions checked where their condition applies; position and presence follow approved evidence; the composer never invents a closing CTA and reports missing/conflicting evidence in rationale. `quickref.md` and both build docs cite this paragraph in one line each instead of restating it.
- **D3 — Shared link strictness lives in `candidate-binding.js`.** Placeholder targets, fragment resolution and phone/email match extend `checkBinding` (stages 5 and 7 both gain them). Additive options only; no existing rule changes behavior; current stage-5 tests stay green.
- **D4 — Placeholder definition (explicit, tested per token).** A link/form-action target is `placeholder-target` when: the value is bare `#`; or the value (trimmed, lowercased, one leading `#` stripped) is in `{todo, tbd, xxx, placeholder, lorem, lorem-ipsum, changeme, change-me, your-link-here, link-here, insert-link-here, coming-soon, null, undefined, test, example}`; or its host is `example.com|example.org|example.net` (exact or `www.`). Checked on writer link units, href/action literal props, and ref-claimed hrefs. Precedence: placeholder fires instead of `unresolved-ref` for these values. A real fragment (`#` + resolving anchor) never matches this rule.
- **D5 — Fragment resolution against writer headings.** New `checkBinding` option `fragments: Record<normalized-route, string[]>` (slug sets from writer heading slugs via the already-imported `slugifyN1Heading`). Same-page `#frag` resolves against the page's own route entry; `/route/#frag` against that route's entry. Fail (`unresolved-ref`, target names the missing anchor + route) only when the target route is known in the map and lacks the anchor; unknown routes (IA-only, no writer file) pass — unprovable is not broken. `#top` is allowed (HTML top-of-document navigation). External URLs untouched. When `fragments` is absent, legacy lenient behavior stays (back-compat for stage-7 and direct callers).
- **D6 — Phone/email match the business source.** Checked props: names matching `/phone|tel|fax/i` or `/e-?mail/i`, plus any `tel:`/`mailto:` href value. New CLI flags `--phone <v> --email <v>` carry agent-read values from the business profile lane (`business/info.md` via discovery; validator doc instructs the agent). Normalization: strip `tel:`/`mailto:` prefix, trim, lowercase; phone compares digits-plus-leading-`+` only. Mismatch → `contact-mismatch`, target `prop=<p> expected=<n> found=<m>` (business-public values, safe to print), producer `design-create-compositions`. Flags absent → rule skipped silently (same posture as the absent-asset-root prefix gate).
- **D7 — New action layer `scripts/lib/action-check.js`, no duplicate findings.** Exports `checkActionSection({section, binding, inventory, page, componentProps, formsConfig?, conditionResolved?}) → {findings, unverified[]}`. Rules: `action-missing` (declared `cta` role or form-shaped Props with zero action props — no `*href`/`*action`/`*submit` — in `shown`; target carries `condition-resolved` when the section is conditional and its sources are present); `form-provenance` (forms.yaml provided and the action matches zero or 2+ entries, or `source_ref` unresolvable under `--intake-root`). Form presence/blank/fake-href stays with `checkBinding` — each defect fires exactly one rule; the module doc states the split. Conditional sections absent on a page are skipped by the CLI active-filter (existing); optional-absent-pass is proved, not re-implemented.
- **D8 — One CLI.** Extend `check-candidate-bindings.js` with `--phone/--email/--forms-config/--intake-root` flags (positionals unchanged), build the D5 fragment map from already-loaded writer pages, invoke `checkActionSection` in the same per-(page,section) loop, and print `UNVERIFIED <page> <consumerId> delivery-unverified <action>` lines for wired forms without provenance. Exit 1 iff findings > 0; unverified-only exits 0. Forms.yaml absent → unverified record, never a finding. No provider call exists in this CLI.
- **D9 — Validator doc: Gate 10 keeps geo only; new Gate 13 Action Function.** Gate 13 documents the D8 invocation, the rule list (`placeholder-target`, `contact-mismatch`, `action-missing`, `form-provenance`, fragment `unresolved-ref`, `delivery-unverified` record semantics), the per-member-page loop, and the report + checklist additions. `verify-composition-rules-fixtures.js` drops `validateCtaTerminal`, the `CTA_TERMINAL_MISSING` docs assertion and the two negative fixture names; `verify-canonical-section-coherence-fixtures.js` drops the code from its docs list; `aggregation.test.ts` swaps `cta-terminal-negative` for `geo-surface-multiple-negative` (keeps the two-failure aggregation property).
- **D10 — Fixture deletions with reasons + new suites.** Delete `cta-terminal-negative.json` (asserts removed rule 17; absence now legal) and `conditional-cta-negative.json` (same). Add composition-rules positives: early-form contact page (form order 2, details after), hero-only-action page, policy page without sales CTA — all `expectedHalt: null`. New suite `test/action-check-fixtures/` + `test/verify-action-check-fixtures.js` (hero-check precedent) driving the D8 CLI: criteria 2, 3, 4-static, 5 cases. `package.json` gains `test:action-check`.
- **D11 — Spine stage 9 (real).** `stages.json` row 9 becomes the design-table stage-9 name/mode with the `page-assembly prep` stand-in folded into provenance (candidate-binding D10 precedent); the stage-table note and owned-stage list `[2,3,5,6,7,10,11,12]` gain 9. New stage-9 describe in `composition-spine.test.ts`: re-recorded composition yields zero findings on both member pages; mutated-binding negatives per new rule; conditional optional-absent passes; `delivery-unverified` record present for the form case. Forms via mutated bindings (fixture `SectionCta` is link-shaped); no family growth.
- **D12 — Stage-2 re-record, one real composer call.** After U1+U2 land, `bun .../capture.ts --stage 2` through lane consumer `.temp/proof-34b/consumer-action` (candidate-binding lane-fallback precedent; record which dir in `meta.json`). Property proved: no composer-invented closing CTA — every `cta`-role section's action refs approved writer lines or approved literals, and the recording passes stages 5+9 with zero findings. Never hand-patched; `meta.json` carries source, revision, date, capture command. Downstream stage-3/6/10 asserts adapt only if the approved evidence legitimately reshapes the composition, each adaptation recorded with reason.
- **D13 — Browser proof owns what static checks cannot.** New `dev-build-astro/test/action-activation/` mirroring `hero-small-h1/` (fixture Astro `site/` + build + static serve + Playwright spec, trace on, no video, `run.js` driver, `test:e2e:action-activation`): link activation lands on the route and scrolls to the real fragment anchor; form structure + client-side validation + focus order per form-integration Steps 1/6a; rendered action matches the fixture forms.yaml (provenance); request interception asserts zero provider traffic; run records `delivery-unverified` + artifact path. Rendered activation reaching the destination is the one behavior no static check proves.
- **D14 — No whole-suite additions.** Proof uses the leaf's own tests + `checks` commands only; no `merge_checks` beyond what the command runs. Criterion 8 names `hooks:selftest`, so that whole run stays.
- **D15 — Landing pages untouched.** Zero edits under `arch-design-landing-wireframe/`; criterion 7 proved by empty diff + intact `path-mapping` grep.

## Needed interfaces

- `checkBinding(binding, inventory, componentProps, page, {producer, siblings, authority, assetRoot, assetExists, fragments?, businessContact?})` — `fragments` is `Record<route, slug[]>` (normalized routes); `businessContact` is `{phone?: string, email?: string}`. New rules `placeholder-target`, `contact-mismatch`; `unresolved-ref` covers broken fragments only when `fragments` is provided. No export changes to `candidate-binding.js`.
- `checkActionSection({section, binding, inventory, page, componentProps, formsConfig?, conditionResolved?}) → {findings: Finding[], unverified: {page, consumerId, action}[]}` — `formsConfig` is `{entries: {action, source_ref?}[], intakeRoot?: string}` parsed from forms.yaml; `conditionResolved` defaults true. Finding shape matches `checkBinding` (`{page, consumerId, target, rule, producer}`).
- CLI: `check-candidate-bindings.js <composition> <content-root> <component-map> <asset-root> [ia-path] [--phone V] [--email V] [--forms-config P] [--intake-root R]`; stdout finding lines `page consumerId rule target producer` + `UNVERIFIED ...` lines; exit 1 iff findings.
- E2E: `node dev-build-astro/test/action-activation/run.js` exits 0/1, writes trace + report under `.e2e-evidence/`; spec asserts landing URLs, fragment scroll position, validation UI, focus order, forms.yaml match, and zero requests to the fixture provider host.

## Open limitation (preserved)

The script layer cannot catch a dropped literal action inside a non-`cta` section (the gate takes no approved-evidence input) — that is `finished-site-review`'s agent missing-needed-action review, already merged. Fragment checks compare writer-heading slugs; exotic rendered-id mismatches are out of scope (the e2e covers the fixture's real anchors). Phone/email match proves value equality, never that calls or mail arrive.

## Waves

### Wave 1 — modules, guidance, validator (disjoint paths, no shared test resource)

**U1 — check modules + CLI**
Owns: `design-create-compositions/scripts/lib/candidate-binding.js` (extend), `design-create-compositions/scripts/lib/action-check.js` (new), `design-create-compositions/scripts/check-candidate-bindings.js` (extend).
Depends on: nothing.
Work: D3–D8. No test files in this unit (coverage lands in U4/U5 per candidate-binding precedent); must keep `bun run test:composition-rules`, `test:canonical-section-coherence`, `test:hero-check` green.

**U2 — composer guidance**
Owns: `design-create-compositions/kit/contracts.md`, `kit/quickref.md`, `subroutines/build/page-composition.md`, `subroutines/build/template-composition.md`.
Depends on: nothing.
Work: D1–D2 rule removal + replacement wording; no code references beyond the action-function rule name.

**U3 — validator doc + rule-removal in verifiers**
Owns: `design-create-compositions/subroutines/finalize/composition-validator.md`, `scripts/verify-composition-rules-fixtures.js`, `scripts/verify-canonical-section-coherence-fixtures.js`, `test/aggregation.test.ts`, `kit/fixtures/composition-rules/` (delete 2 per D10, add 3 positives per D10).
Depends on: nothing (D8 invocation quoted from this plan, not U1's code).
Work: D1, D9, D10 first half. New positives must pass the edited verifier; geo/orphan/background behavior unchanged.

### Wave 2 — suites, spine, browser (depend on Wave 1 interfaces; ≤3 per wave)

**U4 — action fixture suite + package wiring**
Owns: `design-create-compositions/test/action-check-fixtures/` (new), `design-create-compositions/test/verify-action-check-fixtures.js` (new), `package.json` (both `test:action-check` and `test:e2e:action-activation` lines + `framework:verify` placement).
Depends on: U1 (CLI flags + finding lines).
Work: D10 second half. Cases: missing approved action (`action-missing`), placeholder target per D4 token (each token a case), broken internal link, broken fragment, real fragment pass, unwired form (blank action/submit via `checkBinding` rules), phone/email match + mismatch, form provenance pass/fail/unverified-record, conditional required-missing fail + optional-absent pass. Failure-naming asserts page/consumerId/rule/target/producer.

**U5 — spine stage 9 + stage-2 re-record**
Owns: `.claude/hooks/tests/composition-spine.test.ts`, `fixtures/composition-spine/stages.json`, `fixtures/composition-spine/recordings/stage-2/**`, `fixtures/composition-spine/scripts/capture.ts` (objective text only).
Depends on: U1 (module behavior), U2 (composer guidance for the re-record).
Work: D11–D12. Shared test resource (stage-2 recording) stays inside this unit. Keeps stages 3/6/10/11/12 green.

**U6 — browser e2e**
Owns: `dev-build-astro/test/action-activation/**` (new; must not touch `package.json` — U4 wires it).
Depends on: none (D4/D5/D13 semantics plan-fixed).
Work: D13. Fixture site: one page with route link, real-fragment link, `tel:`/`mailto:` actions matching fixture business contact, and a provider-declared form; spec proves activation + validation + provenance + zero provider traffic + unverified record.

## Done-criteria → proof map

| # | Criterion | Proof command | Failure caught | Size | Rerun trigger |
|---|-----------|---------------|----------------|------|---------------|
| 1 | early form + hero-only + policy pass | `bun run test:composition-rules` (D10 positives) + `bun run test:action-check` positives | presence/order rule remnants | seconds | guidance or verifier change |
| 2 | missing action, placeholder, broken link/fragment, unwired form fail named + routed | `bun run test:action-check` (finding lines assert all five fields) | silent pass, misnamed/misrouted finding | seconds | module or CLI change |
| 3 | phone/email mismatch fails | `bun run test:action-check` contact cases | wrong-number actions shipping | seconds | module or business-flag change |
| 4 | form stages, no provider call in finalize, unverified-not-unwired | `bun run test:action-check` (structure/provenance/unverified) + `bun run test:e2e:action-activation` (browser behavior, zero-traffic interception) | fake-wired forms, live provider calls from finalize | seconds + minutes | module, CLI, or e2e site change |
| 5 | conditional required-missing fails, optional-absent passes | `bun run test:action-check` conditional cases + spine stage-9 conditional case | condition-blind actions | seconds–minutes | module or CLI change |
| 6 | rule 17 + code gone; composer never invents closing CTA | absence grep over owned docs/verifiers + re-recorded stage-2 passes stages 5+9 (`bun run hooks:selftest`) | rule remnants, invented CTA | minutes (re-record: hours, one live model run) | guidance change |
| 7 | landing wireframe path checks kept | `git status --porcelain -- .claude/skills/arch-design-landing-wireframe/` empty + `grep -rn path-mapping` intact | landing regression | seconds | any landing-tree touch (none planned) |
| 8 | stage 9 runs in composition spine selftest | `bun run hooks:selftest` (`composition-spine.test.ts` stage-9 describe green; `stages.json` row 9 `real`) | stage not wired into blocking checks | minutes | module, test, or recording change |

Restart boundaries: the stage-2 re-record runs once after Wave 1 lands and before the final `hooks:selftest`; rerun it only if composer guidance changes again. The e2e fixture build restarts from `run.js` (rebuild + reserve) whenever the e2e site changes. A clean full `hooks:selftest` is required only at the final commit; focused reruns (`test:action-check`, `bun test --isolate ./composition-spine.test.ts`, e2e) prove iteration steps.

## Affected docs (one line each)

Agent-facing: `design-create-compositions/kit/contracts.md` (rule 17 out, action-function rule in CTA paragraph), `kit/quickref.md` (one-line action rule replaces terminal line), `build/page-composition.md` (Step 6c + checklist), `build/template-composition.md` (Step 4.6 + checklist), `finalize/composition-validator.md` (Gate 10 geo-only, new Gate 13, report, checklist).
Human-facing: none — no README/operator guide names rule 17 or the terminal check.

## Blockers / credentials

None. The design names no credential variables; `akrogon status` shows no `Missing:` lines. The re-record runs `claude -p` locally through `capture.ts` with launcher env stripped — no new grants. No provider calls anywhere in this leaf; the e2e asserts zero provider traffic.

## Implementation notes

- 2026-10-09 — `capture.ts` `CONSUMER` constant (currently the `consumer-u4` lane dir) moves to `.temp/proof-34b/consumer-action` for this leaf's re-record (refines D12; same file and unit U5, no ownership change; candidate-binding precedent allows a lane-specific sibling when the shared consumer is raced).
- 2026-10-09 — `capture.ts` stage-2 handoff objective line `The highest-order section must be a non-conditional cta section.` is deleted and replaced with approved-evidence order wording naming the same four-section list as the census (refines D12; keeps stages 3/6/10/11/12 stable since the section list, not the mandate, is their input).
- 2026-10-09 — `candidate-binding.js` additionally exports `resolvePropValues(binding, inventory, componentProps)` (pure, additive) so `action-check.js` resolves form-action values without duplicating ref resolution (refines D7).
- 2026-10-09 — `action-missing` fires on declared-`cta`-role sections only; form-Props-without-action stays with `checkBinding`'s existing `blank-shown` (refines D7; avoids duplicating Props-shape detection — the one-rule-per-defect split is unchanged).
- 2026-10-09 — check.review finding (review-A F1, handed to A by B): phone comparison canonicalizes NANP only — after digit stripping, an 11-digit value starting with `1` drops it, so `+1 (555) 010-0100` equals `(555) 010-0100`; other international prefixes stay strict (B's constraint: a global last-10 compare would conflate non-NANP numbers). Refines D6's normalization sentence; emits digits-only canonical forms in `contact-mismatch` targets.
