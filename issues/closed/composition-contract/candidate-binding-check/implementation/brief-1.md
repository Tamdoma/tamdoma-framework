# Sub-brief 1: candidate-binding check module + CLI

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/candidate-binding-check-u1

## 1. Goal

Create the shared function-check module that candidate bindings and extracted entries are validated against, plus the inventory builder over writer sources, plus one CLI entry the finalize validator invokes. Implements plan decisions D1 (input shapes), D3 (one module), D4 (inventory), D5 (rules), D6 interface side.

## 2. Numbered acceptance criteria

1. `buildInventory(normalizedSources)` returns `{ sources: <id>[] , units: [{ id, kind, source_ref }], relations: [{ kind, from, to }] }` where units come from parsing writer markdown ONLY — HTML comments, the `<!-- METADATA -->` tail and authoring markers are excluded — and relations cover: `price-of` (markdown table row pairing a service/cell with a price-looking cell containing digits+currency or `$`), `step-order` (ordered-list items chained in order), `link-target` (markdown `[text](href)` → href), `caption-of` (italic line or `Caption:`/`caption:` line immediately following an image `![]()` or `media_path` reference).
2. `checkBinding(binding, inventory, componentProps, page)` returns findings `{ page, consumerId, target, rule, producer }` covering exactly: `unbound-unit` (an inventory unit of a `binding.sources` member claimed by no `binding.props` ref), `broken-relation` (a unit bound while its relation partner is unbound, or two related units bound to mismatched targets — caption bound to a different image than its `caption-of` partner), `n1-unresolved` (a source shared by `binding.shared_with` consumers where this binding's slice key does not uniquely match exactly one H3 unit, or two bindings claim the same unit), `props-misfit` (resolved prop value fails `componentProps` shape: scalar expected gets array, array item missing a declared field, non-array value for an `items[]`-style prop), `blank-shown` (a `binding.shown[]` prop resolves to missing/blank/empty array on this page), `unresolved-ref` (a prop value or relation target that is a link/asset/path failing to resolve: `javascript:`/`data:`/`../`/external URL rejected; internal links must resolve to a `page.routes` member; `media_path` must start `/.spec/` or `/public/`).
3. CTA rule: when `componentProps` declares link CTA fields (an `href`-like required pair) both label and target props must be bound and the target resolvable; when it declares form fields (`action`, submit label) a `ctaHref`-style prop carrying a non-route literal is `unresolved-ref` (fake href fails).
4. `loadComponentProps(astroSource)` parses an `.astro` file's `interface Props` via `@babel/parser` (already a dependency; see `dev-build-astro/scripts/lib/composition/section-contract.js` for the load pattern) into `{ name: { required: boolean, shape: 'scalar'|'array'|'object' } }`, tolerating absence (returns `{}`).
5. CLI `check-candidate-bindings.js <composition-json> <content-root> <component-map-json>` exits 0 with no findings and 1 printing one line per finding `page consumerId rule target producer`; conditional sections absent from a page's sources are skipped for that page, never produce unbound-unit.
6. All functions are pure CommonJS exports, no side effects, matching sibling modules in `dev-build-astro/scripts/lib/composition/`.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/candidate-binding-check/plan.md` — D1, D3–D6 and Implementation notes.
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` — CommonJS style, `loadSectionShapeContract` babel pattern, `normalizeRequiredFieldValue`, `declaredSectionRoles`.
- `.claude/skills/dev-build-astro/scripts/lib/composition/content-authority.js` — `normalizeContentAuthority`, `consumerId` signatures.
- `.claude/skills/dev-build-astro/scripts/lib/composition/n1-source.js` — `customN1MatchHeadings`, `slugifyN1Heading`, `normalizeN1MatchText`.
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — `parseSections` (markers `<!-- section: id -->` .. `<!-- /section -->` or next marker), `splitUnits`, `resolveSharedSourceSlices` for the N:1 semantics to mirror.
- This skill's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns (all new files):
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`

Binding shape (D1): `{ consumer_id, sources: string[], component, props: { <prop>: { ref: "<source-id>" | "<source-id>#<unit-or-h3-slug>" } | { literal: <any> } }, shown: string[], shared_with?: string[] }`. `shared_with` lists other consumer IDs sharing one or more of `sources` (N:1); `checkBinding` uses it for `n1-unresolved`.

`componentProps`: `{ <propName>: { required?: boolean, shape?: 'scalar'|'array'|'object' } }` — the caller supplies it; `loadComponentProps` builds it from an .astro Props interface.

`page` argument: `{ slug: string, routes: string[] }` — `routes` is the known internal route set for `unresolved-ref` checks; `page` string is carried into findings.

`producer` is a parameter of `checkBinding` (default `'design-create-compositions'`) stamped on every finding — extraction callers pass their own producer name.

CLI details: load composition JSON, iterate `contentArea.sections[]` (template) or `sections[]` (custom), normalize each with `normalizeContentAuthority` from the dev-build-astro lib (require it via relative path `../../dev-build-astro/scripts/lib/composition/content-authority.js`), resolve `consumerId`, parse writer files under `content_root` for listed sources per `composition.pages[]` (template) or the single `page` (custom) — writer files are `content-root/**/<slug>.md`; skip conditional sections whose sources are all absent on a page; resolve component props via `loadComponentProps` of the `astroComponent` file when it exists under the component map's directory, else `{}`; print findings, exit non-zero on any.

## 5. Do-not, reasons and exceptions

- Do not edit any file outside the two owned paths — other units own the readers and docs. Exception: return a mismatch with evidence instead.
- Do not add dependencies — `@babel/parser` is already in the repo (section-contract.js uses it).
- Do not build the spine test or fixtures — U4 owns them.
- Do not implement the validator gate wording — U2 owns the doc.
- Do not add per-page route databases; `page.routes` is supplied by the caller.
- Reasons: single-owner surfaces keep the cherry-picks clean; the module is a pure library whose only runner today is the CLI and the spine test. Exception to any: a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the read-first files. (AC all)
2. Write `candidate-binding.js` with `buildInventory`, `checkBinding`, `loadComponentProps` (AC1–AC4).
3. Write the CLI wrapper (AC5).
4. Self-check from the worktree root: run
   `bun -e 'const m=require("./.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js"); ...'`
   exercising one positive inventory+check and one of each finding rule on inline strings (AC1–AC4 sanity; the real test set lives in U4's spine describe).
5. Run the CLI against `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/templates/service.json` with `content-root` = `fixtures/composition-spine/family/content` and the fixture component map; it will report missing `binding` fields — that is expected pre-recording: assert it emits one clear error line per section lacking `binding` (treat absent `binding` as a `binding-missing` finding variant or hard error line; pick one and document in the report).

Advisory size: 2 files, ~40 turns.

## 7. Commands

Changed-tests command (run in the worktree):
`AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8 bun run hooks:parity && bun run contracts:verify`

Plus the self-checks in step 4–5. Install dependencies first: `bun install --frozen-lockfile` in the worktree if `node_modules` is absent.

## 8. Done-when, evidence and report

Both files committed in the worker worktree on detached HEAD, the self-check prints findings correctly per rule, the CLI behaves per AC5, and the changed-tests command exits 0. Commit message: `feat(candidate-binding): shared function-check module and CLI`. Report the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
