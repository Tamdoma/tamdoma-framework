# Map A, truthful-gates, 2026-11-22

Framework main 9c9a9f63d7. Buffalo walk base 1533d719d7 plus uncommitted `.claude/` diff (22 files, +289/-140).

## 1. Seed status on main

- #812 unchanged. `run-verification-gates.ts` `unrecordedGates` filters by `gateBindingMatches`; with no applicable gate `missing` is empty and `main` prints "<skill> gates recorded for attempt …" and returns 0, dropping "executed:" when `result.ran` is empty. `dev-build-astro/verification-gates.json`: 18 gates on `default, build-verify, page-assembly-finalize`, `form-declarations` on `build-verify` only; none on `apply-change`, `site-annotations`, `rebuild`, `analytics`. `targeted/apply-change.md` Constraints: "Do not run the full pipeline DAG". SKILL.md "Last step, run gates" is the same line in 7 skills, so the false success reaches every route no gate binds in any of them.
- #813 unchanged. `composition-page-map-resolver.js` `pageImports` regex `/import\s+(\w+)\s+from\s+['"]([^'"]+\.astro)['"]/g`; Check 16 in `composition-checks.js` emits "missing import for …". `typescript` ^5.9.3 is a root devDependency and already parses source in `verify-emdash-seed.ts`, `verify-emdash-queries.ts`. page-data-by-script keeps page files importing components, so Check 16 is not moot.
- #814 unchanged. `markdown-leak-walker/index.js` `LEAK_PATTERNS` has no blockquote rule. Text comes from parse5 text nodes, so `&gt;` is already decoded to `>` before matching (A, medium confidence: parse5 decodes entities in text nodes by spec).
- #824 unchanged. `verify-content-specimen.js` requires `id="comp-rich-text"` then `class="content-specimen"`, then details/summary and 10 element types. Run from prose only: `post-build-gate.md` "Subroutine checks … not gate-list entries", `fidelity-gate.md`, `whole-skill-default.md`. Producer side: `design-create-components/subroutines/phases/whole-skill-default.md` Step 8 "Add Content Specimen" with no id; `libraries/component-taxonomy.md` item 11. `run-internal-gate-function-proof.ts` builds a `comp-rich-text` fixture; `gate-route-binding-replay.test.ts` lists it as a known non-gate verifier. `test-audit-deliverable/libraries/rules/design.md` "Content Specimen Present" is a second, model-read rule.
- #809 unchanged on main. Walk diff touches `verify-variant-parity.ts` (+107 lines), `kit/contracts.md`, `component-construction.md`, `post-build-gate.md`, 6 new fixtures. Item 8 not covered.
- #810 unchanged. `write-policy.ts` `collectContributions` reads only caller-passed `analytics`, `forms`, `fontDelivery`, `embeds`, each resolved by `resolveInput` against `--project`. Walk diff adds `findEmbedNotes(project)` and removes `--embed`. Font part: the Astro project already carries `font-delivery.json` at its root (Buffalo `website/font-delivery.json`; `verify-astro-architecture.js` Check 21 reads it; `client-handover.test.ts` lists it as a site file). So the compiler can find fonts by file name in the project, like embed notes, with no new input. main changed `write-policy.ts`/`verify-csp-freshness.ts` 7 times since the walk base (`headers-cache-region`), so the embed port is a reapply, not a patch.
- #825 unchanged. `resolveOutput` joins relative `--out-headers`/`--out-policy` to the project; `setup.md` "Pre-build CSP policy" passes `[output_path]` in all three. Buffalo shows the stray `website/website/csp-policy.json` and `website/website/public/_headers`.
- #811 unchanged. `tailwind-integration.md` rule "custom utilities inside `@layer utilities`", the Runtime Binding block `@layer utilities { … text-role-* }`, then `prose-headings:text-role-heading`. Duplicated in `tailwind-integration-reference.md` (its own `@layer utilities` block and the same prose line). Buffalo site: `@utility text-role-*` in `website/src/styles/app.css`; the `.prose`/`.h2` clash fix not located (A, low confidence).

## 2. Gate inventory touched

Registry (`verification-gates.json`): 19 gates, single source of truth per `post-build-gate.md` "Gate list". Run outside it from prose: `verify-variant-parity.ts` (post-build-gate item 1), `verify-csp-freshness.ts` (Content Safety), `verify-metadata-boundary.js` and `verify-content-specimen.js` ("Subroutine checks"), `verify-mockup-fidelity.js` (fidelity-gate). These are run by an agent, recorded by nobody, and a red one is logged as a "known gap" (#824 evidence). P5.

- keep and move into the registry: variant parity (after #809), CSP freshness (a mismatch must stop the build, today it does only if the agent obeys prose).
- delete with its layer: content specimen (#824). The specimen is a design-library property; dev-build-astro is the wrong owner, and the producer never wrote the wrapper it requires, so it has never been green on a framework-made library.
- not inspected: metadata-boundary, mockup-fidelity (B or C may cover).

## 3. Forks

F1 #812 no applicable gate. (a) runner prints "no gate binds route <r> for <skill>; nothing checked" and exits 0; (b) the same message, exit non-zero (blocks `apply-change`, whose contract forbids the full gate run); (c) bind gates to `apply-change`. A picks a: truthful, no new gate cost. Risk: agents read exit 0 as verified; removed by the message naming "nothing checked" and the log recording it. (c) is a design change beyond the seed; a later build-verify already runs the gates.

F2 #824. (a) delete `verify-content-specimen.js`, its three prose calls, the fixture rows and the replay-test list entry; (b) producer writes `comp-rich-text`; (c) move it to design-create-components' own gate. A picks a: removes a check that never passed; the specimen stays a library section the reviewer reads. Risk: a library loses styled md() samples; the model-read design rule still asks for it.

F3 #810 font and #825 paths. (a) compiler finds `font-delivery.json` and `csp-embed-*.json` in the project root by name, flags removed; outputs default to `<project>/public/_headers` and `<project>/csp-policy.json` with the out flags removed; (b) flags stay, a missing declared input fails; (c) relative outputs resolve against cwd. A picks a: one entry point that finds its own inputs (signpost 3a), removes the caller mistake class for both seeds. Analytics and forms inputs live in `.spec/` deliverables, not the project: open whether they also move to discovery (B/C).

F4 #813. (a) parse frontmatter with the TypeScript parser, any import declaration whose specifier is the component file counts; (b) wider regex. A picks a: one right answer, no regex arms for multiline or `* as`.

F5 #814. (a) blockquote rule in `LEAK_PATTERNS`: a text node line starting with `> ` or `>` followed by a space and an opening quote mark; (b) data-side rule: a field rendered inline that holds a line starting `>` fails at build; (c) both. A leans a with a hand-written breadcrumb negative; mid-line `> "` is the seed's case.

F6 #809. Port items 1 to 7 from the walk diff against main (N3). Item 8: (a) drop `code-selectors` for selectors absent on the mockup (already in the diff) and let the client-review change own `_variant-code/` updates; (b) a check comparing `_variant-code/` to site components. A leans a: parity checks what the mockup owns, the site may diverge after client review.

F7 #811. (a) guide registers role classes with `@utility`, one copy in `tailwind-integration.md`, reference points to it; carried CSS clash removed by importing `variant.css` after the typography plugin with `.prose` rules scoped or by not registering the plugin when the mockup owns `.prose`. Low confidence on the clash fix; needs a compile and computed-style probe.

## 4. Removals

`verify-content-specimen.js` and its prose; `--embed`, `--font-delivery`, `--out-headers`, `--out-policy` flags and their prose in setup.md, build-verify.md, post-build-gate.md, csp-security-guide.md; the duplicate `@layer utilities` blocks in two guide files; the regex in `pageImports`.

## 5. Proof

All script-only: runner with a route no gate binds; Check 16 on the three import forms; leak walker on the Buffalo amherst dist page and a breadcrumb page (committed copies); CSP compile on a Buffalo project copy with fonts and an embed and relative paths; parity fixtures from the walk diff; Tailwind v4 compile of the guide CSS plus one Playwright computed-style read of a `.prose .h2`. No paid re-record (no model-facing input changes except guide prose read by the builder; the builder is not recorded for this).

## 6. Pitfalls

Message read as success (F1 wording plus log line). Font discovery picking a stale file (the project file is the build's own input, same as Check 21). Breadcrumbs failing (negative case). Ported diff drifting from main (reapply per file, main's tests green). Prose callers still passing removed flags (flag removal makes them exit 2 loudly).

## 7. Leaf split

- gate-runner-no-gate (#812), free.
- check16-import-parse (#813), free.
- leak-blockquote (#814), free.
- specimen-delete (#824), free.
- csp-finds-inputs (#810 embed and font, #825), free; embed part ports the walk diff, N3 holds it (A's reading: the font and path parts are new work; one leaf because they share the entry point).
- parity-mockup-owned (#809), free, N3.
- tailwind-v4-guide (#811), free, N3.

## 8. Needs

None new. N3 covers #809, #810, #811.
