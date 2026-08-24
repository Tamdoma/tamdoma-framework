# Implementation Brief: anonymize-contrast-carrier-conflict

Series: `issues/open/anonymizer-pipeline-integrity/SERIES.md` — parent intent, series-wide acceptance and constraints, sibling leaves.
Planning brief: `../planning/plan.md` — the shared brief this debate answered.

## Inherited Intent Snapshot

- **Requested change:** Anonymizer hashes the `bg-surface-*`/`text-role-*` semantic carrier classes the downstream contrast audit requires; reserve the carrier vocabulary from class hashing via one contract both skills read, and exempt reserved carriers in the verifier's residual-primitive check.
- **Execution outcome sought:** A carrier-bearing site anonymized end-to-end reaches a measured contrast verdict instead of `CONTRAST_BACKGROUND_UNRESOLVED`, with the reserved vocabulary declared once, consumed by both `dev-anonymize-dom` and `test-audit-satellite-network`, and locked by a regression fixture.
- **Why this implementation matters now:** Every network run following the documented phase order halts at the audit phase because phase 12 destroys the vocabulary phase 13 requires.
- **Constraints and exclusions:** No weakening of class hashing for non-carrier classes; no removal or weakening of the audit's carrier requirement; no pre-anonymization auditing; no one-off literal reservations.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger:** Planning had to settle where the shared carrier contract lives, how the anonymizer's reservation consumes it, and how the verifier's residual-primitive check distinguishes reserved carriers from unhashed primitives.
- **Execution trigger:** Execution begins once this brief carries the contract's location and shape, the reservation site, and the verifier exemption. Implementation additionally waits for sibling leaf `anonymizer-document-assumption` to merge (serial dependency).

## Scope

`.claude/skills/_shared/schemas/semantic-carrier-contract.ts` (new), `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`, `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`, `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`, `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts`, and one new `.claude/skills/dev-anonymize-dom/test/carrier-reservation.test.ts`.

## Non-Goals

Parser selection, SVG root preservation (leaf 01), the `stylesheets_resolvable` check (leaf 03), the audit's colour math and WCAG thresholds, `dev-build-astro` kit templates, network identity wiring, and the prose carrier declarations in `dev-build-astro/libraries/tailwind-integration.md`, `design-create-components/kit/contracts.md`, `design-create-compositions/kit/contracts.md`, and `design-create-design-system/libraries/tailwind-colors.md`.

## Inputs Reviewed

`planning/a.md` (claims a-C1..a-C8, round-1 rebuttal), `planning/b.md` (claims b-C1..b-C5, round-1 rebuttal), `planning/alignment.yaml` (rows A1..A8), and the live surfaces named under `## Ground First`.

## Decisions

### D1 — Match semantics for reservation and verifier exemption

| Source | Decision | Choice | Why | Risk |
| --- | --- | --- | --- | --- |
| a-F3 | Match semantics for reservation and verifier exemption | Prefix match, one shared predicate on both sides | A prefix reservation with a closed-set exemption lets a near-miss carrier survive hashing and then fail `primitive_classes_absent` | If the two sides use different predicates, `bg-surface-x` trades `CONTRAST_BACKGROUND_UNRESOLVED` for a verifier halt |
| b-F3 | Invalid prefix-matching carrier | Preserve through anonymization and reject in audit | Keeps reservation prefix-based and closed vocabulary fail-closed | Verifier-only rejection would duplicate audit suffix policy |

### D2 — Whether `contrast-core.ts` changes

| Source | Decision | Choice | Why | Risk |
| --- | --- | --- | --- | --- |
| a-F4 | Whether `contrast-core.ts` changes | Imports the two enumerations from the shared module; validation logic untouched | Satisfies "declared once" without touching audit behavior | If the enumerations stay inlined, the vocabulary lives in two executable places and drifts on the next value addition |
| b-F1 | Shared contract contents | Export reserved prefixes and closed suffix tuples | Both consumers need one vocabulary, but anonymization must remain prefix-based | Exporting only prefixes leaves audit suffixes duplicated |

### D3 — Where the carrier contract is declared

The contract is one TypeScript module at `.claude/skills/_shared/schemas/semantic-carrier-contract.ts`, exporting the two reserved prefixes, the two closed role tuples, the two anchored value patterns derived from those tuples, and one `isSemanticCarrierToken` prefix predicate. Evidence: a-C1, b-C1 — `_shared/schemas/section-shape-contract.ts` is the host's existing home for a closed vocabulary consumed cross-skill, and `_shared/libraries/` holds behavioral modules. Consequence: both consumers import it by relative path, the established cross-skill pattern (`dev-cf-pages-deploy/scripts/deploy-core.ts` imports `../../_shared/libraries/cf-workers-deploy`). No `.md` sibling is added; the carrier prose already exists in four documents and a fifth copy is the defect, not the fix. Uncontested (alignment A4, response `adopt`).

### D4 — Where the reservation applies inside `hashCssClasses`

`ordered` stays the full discovery order. One filtered list, `mappableOrdered`, is derived from it once by removing `isSemanticCarrierToken` tokens, and `mapping`, `classTokenSnapshot`, and `counts.class_tokens_mapped` all derive from `mappableOrdered`. No rewrite site changes. Evidence: a-C2, a-C3, b-C2 and b's round-1 amendment — `ordered` has exactly three consumers in `hashCssClasses` and every rewrite path resolves through `mapping[token] ?? token`, so a token absent from `mapping` passes through unchanged everywhere. Losing option: b-F2 as originally tabled, "filter only mapping construction", which leaves carriers in the emitted snapshot and inflates `class_tokens_mapped`; slot B withdrew it in round 1. Ruling on alignment row A1.

### D5 — Regression strategy and where the end-to-end case runs

One new `carrier-reservation.test.ts` in `dev-anonymize-dom/test/`, fed by a new `buildCarrierDistFixture` export added to the existing `_fixtures/build-dist-fixture.ts`. The end-to-end case runs in that same file by calling `validateStaticSemanticCarrier` on the anonymized HTML. Evidence: a-C8, b-C5 — the existing `buildDistFixture` body is consumed by every suite in `dev-anonymize-dom/test/`, so adding carriers to it edits twenty suites' input to serve one; extending the module rather than the body satisfies b-C5's "no parallel fixture framework" without that mutation. Losing option: the audit-harness placement slot A's round-1 rebuttal argued for, on the stated ground that reaching a contrast verdict needs a headless browser. That ground is wrong: `audit-core.ts:assertStaticContrastCarrier` raises `CONTRAST_BACKGROUND_UNRESOLVED` from `validateStaticSemanticCarrier` over page HTML read off disk, with no browser in the path, so the boundary is exercisable from one `bun test` file. Ruling on alignment row A6 as adopted-with-correction.

### D6 — Cross-site fingerprint instrumentation

None in this leaf. Reserved carriers are network-wide identical strings; no existing network check scores class tokens (`audit-core.ts` scores `design_system_uniqueness` on `design_system_slug` equality), and cross-site comparison is out of the anonymizer hot path by contract. Evidence: a-C7. Consequence: the exposure is recorded as a constraint on future reservation requests, and `per-site-determinism.test.ts` remains the preservation check. Uncontested (alignment A5, response `adopt`).

## Ground First

- [x] `.claude/skills/_shared/schemas/section-shape-contract.ts` — the `as const` vocabulary plus derived-type module shape D3 requires the new contract to follow.
- [x] `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:hashCssClasses` — the `counts` → `ordered` → `mapping` / `classTokenSnapshot` / `counts.class_tokens_mapped` chain D4 edits. Confirm live that `ordered` has no fourth consumer before filtering.
- [x] `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` — `primitiveClassPattern` and `htmlResiduals`, the residual-primitive test D1 exempts.
- [x] `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` — `SurfaceRole`, `TextRole`, `surfaceRoles`, `textRoles`, and `validateStaticSemanticCarrier`. The carrier vocabulary appears there as types, as arrays, as bare prefix literals inside the validator, and as two anchored regexes; D2 replaces all of those, not only the two regexes.
- [x] `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts:buildDistFixture` and `:defaultConfig` — the builder D5 extends and the shared HTML body D5 forbids mutating.
- [x] `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts` — the `runPipeline` + `verifyPostAnonymization` test idiom the new suite reuses.

## Execution Packets

### Packet P1 — Declare the carrier contract, reserve it in the anonymizer, and lock it with a regression suite

grade: contract
Basis: D1, D3, D4, D5, D6
acceptance: llm-reviewed

#### Context

`hashCssClasses` hashes every discovered class token, so `bg-surface-*` and `text-role-*` are destroyed at build phase 12 and the audit at phase 13 halts on `CONTRAST_BACKGROUND_UNRESOLVED`. This packet declares the vocabulary once, reserves it at the single derivation that feeds the mapping and the ledger, exempts it in the verifier so preserving it does not trade one halt for another, and adds the suite that fails if a future change hashes a carrier.

#### Ground first

- [x] `.claude/skills/_shared/schemas/section-shape-contract.ts` — module shape to imitate: `as const` data, derived `type` aliases, derived lookup built with `Object.fromEntries`.
- [x] `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:hashCssClasses` — the `ordered` derivation and its three consumers.
- [x] `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:htmlResiduals` and `:primitiveClassPattern`.
- [x] `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts:buildDistFixture` and `:defaultConfig`.
- [x] `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts` — the fixture-plus-pipeline test idiom.

#### Checklist

- [x] Create `.claude/skills/_shared/schemas/semantic-carrier-contract.ts`. Export named `SEMANTIC_SURFACE_PREFIX` and `SEMANTIC_TEXT_PREFIX` constants, then derive `SEMANTIC_CARRIER_PREFIXES` (`['bg-surface-', 'text-role-'] as const`), `SEMANTIC_SURFACE_ROLES` (`['base', 'card', 'elevated'] as const`), `SEMANTIC_TEXT_ROLES` (`['body', 'heading', 'muted', 'link', 'inverse'] as const`), the derived types `SurfaceRole` and `TextRole`, the two anchored patterns `SEMANTIC_SURFACE_CLASS_PATTERN` and `SEMANTIC_TEXT_CLASS_PATTERN` from those tuples rather than written as literals, and `isSemanticCarrierToken = (token: string): boolean => SEMANTIC_CARRIER_PREFIXES.some((prefix) => token.startsWith(prefix))`. No `.md` sibling.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`, import `isSemanticCarrierToken` from `../../_shared/schemas/semantic-carrier-contract`.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:hashCssClasses`, leave the `ordered` sort untouched and insert one derivation after it. Before shape: `const mapping = Object.fromEntries(ordered.map(([token], index) => [token, ...]))`. After shape: `const mappableOrdered = ordered.filter(([token]) => !isSemanticCarrierToken(token));` then `mapping` maps over `mappableOrdered`. Repoint the two returned fields the same way: `classTokenSnapshot: mappableOrdered.map(([token]) => token)` and `counts: { class_tokens_mapped: mappableOrdered.length }`.
- [x] Change no rewrite function in `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` — `rewriteClassValue`, `rewriteCssClasses`, `rewriteSelectorClasses`, `rewriteDocumentClasses`, `rewriteSvgClasses`, `rewriteJsClasses` all stay byte-identical; a token absent from `mapping` already passes through via `mapping[token] ?? token`.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`, import `isSemanticCarrierToken` from `../../_shared/schemas/semantic-carrier-contract` and change the residual token test inside `:htmlResiduals` only. Before shape: `.some((token) => primitiveClassPattern.test(token))`. After shape: `.some((token) => primitiveClassPattern.test(token) && !isSemanticCarrierToken(token))`. Leave `primitiveClassPattern` itself unchanged.
- [x] In `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts`, add an exported `buildCarrierDistFixture(name: string, siteSeed?: string): Promise<FixturePaths>` beside `buildDistFixture`, reusing `defaultConfig` and the same `.temp/dev-anonymize-dom-tests/<name>` root layout. It writes two pages: `index.html` with `class="bg-surface-unknown text-role-body"` on `<body>` plus `bg-red flex`, `bg-surface-card card`, `text-role-heading`, an `<svg class="icon bg-surface-elevated">`, and an inline script calling `setAttribute` with `bg-surface-base` and `card`; and `audit-page.html` with a fully valid carrier set (`bg-surface-base text-role-body` on `<body>`, `bg-surface-card card`, `text-role-heading`). Its stylesheet declares `.bg-red`, `.flex`, `.card`, `.icon` and every carrier class used. Do not modify `buildDistFixture`'s HTML body, its stylesheet, or `structuralFixtureHtml`.
- [x] Create `.claude/skills/dev-anonymize-dom/test/carrier-reservation.test.ts` with the verbatim source in `#### Acceptance`.

#### Constraints

- Reserve by contract-declared prefix only. Do not add per-incident literals, and do not widen the exemption in `htmlResiduals` past `isSemanticCarrierToken`.
- Do not change `primitiveClassPattern`, any rewrite function, or the `ordered` sort comparator.
- Do not edit `buildDistFixture`'s emitted HTML or CSS; twenty suites consume it (D5).
- Advisory quality constraint — DRY: after this packet no carrier prefix literal remains in `hash-css-classes.ts` or `verify-post-anonymization.ts`; the contract module is the single source. Zero re-inlined single-source constants.
- Advisory quality constraint — dead code: every export of the new module has a consumer by the end of P2. `SEMANTIC_SURFACE_CLASS_PATTERN` and `SEMANTIC_TEXT_CLASS_PATTERN` are consumed by P2, not here; do not delete them as unused mid-cycle.
- Advisory quality constraint — complexity: the changed functions stay at or under cyclomatic complexity 10; the edits above add one predicate call each and must not add a branch.

#### Acceptance

Authored test path: `.claude/skills/dev-anonymize-dom/test/carrier-reservation.test.ts`

Synthesis probe (already run in this pass, against the same bodies at `.temp/carrier-probe/`): `bun test ./.temp/carrier-probe/carrier-reservation.probe.test.ts` — all four bodies loaded and executed; all four failed red on the reserved-carrier assertions, reproducing the leaf's defect, including `validateStaticSemanticCarrier` reporting `expected exactly one semantic surface class, found 0` on the anonymized page. The probe tree is removed; the verbatim source below is what lands.

Gate: `bun test ./.claude/skills/dev-anonymize-dom/test/carrier-reservation.test.ts`

Reader-judged clause (why this packet is `llm-reviewed`, not `machine-covered`): the export names and module shape in D3 are a naming and API-shape contract P2 depends on; the tests exercise `isSemanticCarrierToken` but cannot decide that the module follows the `section-shape-contract.ts` shape or that the two pattern exports are derived from the tuples rather than written as literals.

Verbatim source:

```ts
import { expect, test } from "bun:test";
import { readFile, writeFile } from "fs/promises";
import { isSemanticCarrierToken } from "../../_shared/schemas/semantic-carrier-contract";
import { validateStaticSemanticCarrier } from "../../test-audit-satellite-network/scripts/contrast-core";
import { hashCssClasses } from "../scripts/hash-css-classes";
import { runPipeline } from "../scripts/run-pipeline";
import { verifyPostAnonymization } from "../scripts/verify-post-anonymization";
import { buildCarrierDistFixture } from "./_fixtures/build-dist-fixture";

test("carrier tokens are reserved from the rename mapping and the class ledger", async () => {
  const fixture = await buildCarrierDistFixture("carrier-reservation", "seed-carrier");
  const config = JSON.parse(await readFile(fixture.configPath, "utf8"));
  const result = await hashCssClasses(fixture.distPath, "seed-carrier", config, false, "carrier-reservation");

  expect(Object.keys(result.mapping).filter(isSemanticCarrierToken)).toEqual([]);
  expect(result.classTokenSnapshot.filter(isSemanticCarrierToken)).toEqual([]);
  expect(result.counts.class_tokens_mapped).toBe(result.classTokenSnapshot.length);
  expect(result.mapping["bg-red"]).toBeDefined();
  expect(result.mapping["card"]).toBeDefined();
  expect(new Set(Object.values(result.mapping)).size).toBe(Object.keys(result.mapping).length);
});

test("carriers survive anonymization in html, css, svg and inline scripts while non-carriers are hashed", async () => {
  const fixture = await buildCarrierDistFixture("carrier-survival", "seed-carrier-survival");
  const config = JSON.parse(await readFile(fixture.configPath, "utf8"));
  const result = await hashCssClasses(fixture.distPath, "seed-carrier-survival", config, false, "carrier-survival");

  const html = await readFile(`${fixture.distPath}/index.html`, "utf8");
  const css = await readFile(`${fixture.distPath}/_astro/style.abc123.css`, "utf8");

  expect(html).toContain("bg-surface-base");
  expect(html).toContain("text-role-heading");
  expect(html).toContain("bg-surface-unknown");
  expect(html).not.toContain("bg-red");
  expect(html).toContain(`class="${result.mapping.icon} bg-surface-elevated"`);
  expect(html).toContain(`setAttribute("class", "bg-surface-base ${result.mapping.card}")`);
  expect(css).toContain(".bg-surface-base");
  expect(css).not.toContain(".bg-red{");
});

test("the verifier exempts reserved carriers and still rejects unhashed primitives", async () => {
  const fixture = await buildCarrierDistFixture("carrier-verify", "seed-carrier-verify");
  await runPipeline(fixture.handoffPath);
  await verifyPostAnonymization(fixture.distPath, {
    artifactRoot: `${fixture.root}/07-build`,
    ledgerPath: fixture.ledgerPath,
  });

  const html = await readFile(`${fixture.distPath}/index.html`, "utf8");
  expect(html).toContain("bg-surface-card");

  await writeFile(`${fixture.distPath}/index.html`, html.replace("<main ", "<main class=\"bg-red\" "));
  await expect(
    verifyPostAnonymization(fixture.distPath, { artifactRoot: `${fixture.root}/07-build`, ledgerPath: fixture.ledgerPath })
  ).rejects.toThrow("VERIFY_FAILED");
});

test("the anonymized carrier-bearing dist reaches a measured static carrier verdict", async () => {
  const fixture = await buildCarrierDistFixture("carrier-audit", "seed-carrier-audit");
  const config = JSON.parse(await readFile(fixture.configPath, "utf8"));
  await hashCssClasses(fixture.distPath, "seed-carrier-audit", config, false, "carrier-audit");

  const anonymized = await readFile(`${fixture.distPath}/audit-page.html`, "utf8");
  expect(validateStaticSemanticCarrier(anonymized)).toEqual([]);

  const unknown = await readFile(`${fixture.distPath}/index.html`, "utf8");
  expect(validateStaticSemanticCarrier(unknown).length).toBeGreaterThan(0);
});
```

Note the `./` path prefix: `bun test .claude/...` matches no files in this repo, and `bun test ./.claude/...` is required.

#### Done

`bun test ./.claude/skills/dev-anonymize-dom/test/` is green — the four new cases plus every pre-existing suite, `css-class-rewrite-correctness`, `idempotency`, `output-determinism`, `per-site-determinism`, and `post-anonymization-validation` included.

### Packet P2 — Make the audit consume the shared vocabulary

grade: contract
Basis: D1, D2, D3
after: P1
acceptance: llm-reviewed

#### Context

`contrast-core.ts` declares the carrier vocabulary a second time — as `SurfaceRole` / `TextRole` type aliases, as `surfaceRoles` / `textRoles` arrays, as bare `'bg-surface-'` / `'text-role-'` prefix literals inside `validateStaticSemanticCarrier` and its text-utility guard, and as two anchored value regexes. Until it imports P1's module the vocabulary lives in two executable places and drifts on the next role addition, and the leaf's "declared once" acceptance criterion is unmet.

#### Ground first

- [x] `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` — every site listed in `## Ground First` for this file. Enumerate the live occurrences before editing; the brief's line references are snapshot-relative and live reality wins.
- [x] `.claude/skills/_shared/schemas/semantic-carrier-contract.ts` as landed by P1 — the exact export names to import.
- [x] `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:evaluatorCarrierPasses` — the existing carrier expectations that must not change: valid nested carriers produce no finding, a carrier crossing produces one, `bg-surface-brand text-role-custom` produces two, a raw `text-red-500` produces one, arbitrary `text-[...]` sizes produce none and arbitrary `text-[color:...]` values produce one.

#### Checklist

- [x] In `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`, import `SEMANTIC_CARRIER_PREFIXES`, `SEMANTIC_SURFACE_ROLES`, `SEMANTIC_TEXT_ROLES`, `SEMANTIC_SURFACE_CLASS_PATTERN`, and `SEMANTIC_TEXT_CLASS_PATTERN` from `../../_shared/schemas/semantic-carrier-contract`.
- [x] In `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`, replace the local `SurfaceRole` and `TextRole` type aliases with re-exports of the shared derived types, so `ContrastTokenModel` and every `Record<SurfaceRole, ...>` in that file keep resolving unchanged.
- [x] In `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`, replace the `surfaceRoles` and `textRoles` array literals with the shared tuples, spread into mutable arrays only where the existing code requires a mutable array type.
- [x] In `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`, replace the two inline anchored regexes inside `validateStaticSemanticCarrier` with `SEMANTIC_SURFACE_CLASS_PATTERN` and `SEMANTIC_TEXT_CLASS_PATTERN`.
- [x] In `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`, replace the bare `'bg-surface-'` and `'text-role-'` prefix literals in `validateStaticSemanticCarrier`'s ancestry search and class filters, and in the text-utility guard that exempts `text-role-` from raw-colour detection, with the shared prefix constants.
- [x] In `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`, change no branch, no finding shape, no `unresolvedReason` string, no colour parsing, and no threshold.

#### Constraints

- Audit policy stays in the audit. Do not move `validateStaticSemanticCarrier`, its finding construction, or any threshold into the shared module (D2).
- Do not change `run-fixtures.ts` expectations. If a fixture outcome moves, the edit changed behaviour and is wrong.
- Advisory quality constraint — DRY: after this packet, `grep -rn "bg-surface-\|text-role-" --include=*.ts .claude/skills/` returns matches only in `semantic-carrier-contract.ts`, in test fixture HTML, and in the anonymizer suite's assertions. Zero re-inlined single-source constants.
- Advisory quality constraint — dead code: every export of `semantic-carrier-contract.ts` now has at least one consumer.

#### Acceptance

Synthesis probe: `bun run test:audit-satellite-network` — the harness runs today and is the baseline this packet must not move.

Gate: `bun run test:audit-satellite-network` passes with the same case list and no new failures, and `bun test ./.claude/skills/dev-anonymize-dom/test/carrier-reservation.test.ts` stays green (it imports `validateStaticSemanticCarrier` from this file).

Reader-judged clause (why `llm-reviewed`): "the vocabulary is declared once" is a cross-file coherence claim no test asserts, and the type re-export shape is an API decision a reader must check.

#### Done

`bun run test:audit-satellite-network` green, `bun test ./.claude/skills/dev-anonymize-dom/test/` green, and no carrier prefix or role list declared outside `semantic-carrier-contract.ts` in executable code.

## Constraints

- The leaf touches one repository. Install trees and deployed skill copies are post-merge deploy targets, not edit targets in this worktree.
- Sibling boundaries hold: no parser-selection or SVG root-preservation work (leaf 01), no change to `stylesheets_resolvable` (leaf 03), no `dev-build-astro` template edits, no audit colour math or WCAG threshold changes.
- The four prose documents that also declare the carrier vocabulary are deliberately untouched; repointing them is documentation deduplication outside this leaf.
- Execution waits on sibling leaf `anonymizer-document-assumption` merging first.
- No cross-site fingerprint instrumentation (D6). Reserved carriers are network-wide identical strings and this leaf accepts that exposure; a future widening of the reserved set past the carrier vocabulary needs its own measure.

## Verification

- Mid-cycle, after each packet: `bun run quality:maintainer:diff`.
- P1: `bun test ./.claude/skills/dev-anonymize-dom/test/`.
- P2: `bun run test:audit-satellite-network`, plus a P1 re-run.
- Type resolution across the new cross-skill imports: `bun run hooks:typecheck`.
- Full quality gate at first `C-ready` and again at merge.
- Walk-through: build the carrier fixture, run `hashCssClasses` over it, read `audit-page.html` back, and call `validateStaticSemanticCarrier` on it. Expected observable result today, reproduced by this pass's synthesis probe: two findings, `expected exactly one semantic surface class, found 0` and `expected exactly one semantic foreground role class, found 0`. Expected after P1: an empty finding array, which is the measured verdict the leaf exists to reach.

## Acceptance Criteria

- The reserved vocabulary is declared once, in `.claude/skills/_shared/schemas/semantic-carrier-contract.ts`, and consumed by both `dev-anonymize-dom` and `test-audit-satellite-network`.
- Carrier tokens are absent from `mapping` and `classTokenSnapshot` and are not counted in `class_tokens_mapped`, while every non-carrier token keeps a distinct deterministic hash.
- Carriers survive anonymization in class attributes, stylesheets, selectors, SVG, and inline scripts, with no rewrite-site change.
- `verify-post-anonymization` passes reserved carriers and still fails a genuine unhashed primitive.
- A carrier-bearing anonymized page reaches a measured static carrier verdict instead of `CONTRAST_BACKGROUND_UNRESOLVED`; a page carrying `bg-surface-unknown` still reaches the audit and is rejected there, not by the verifier.
- A future change that hashes a carrier class fails `carrier-reservation.test.ts`.

## Done Means

Both packets complete, both gates green, `bun run hooks:typecheck` clean, and the walk-through above produces an empty finding array on the anonymized valid-carrier page.

## Risks And Open Questions

- `contrast-core.ts` declares the vocabulary in more shapes than D2's merged wording implies — types, arrays, bare prefix literals, and two regexes. P2's checklist enumerates all of them; a partial replacement leaves the "declared once" criterion unmet while every test still passes.
- Reserving carriers shifts every non-carrier token's hash index, because `mapping` indexes by position in the filtered list. That is intended and invisible per-site, but any snapshot fixture pinning a specific `_prefix_n` value would move. No such fixture exists in the current suite; confirm live during P1.
- No open questions requiring an operator choice.

## Grounding Anchors

- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` - `hashCssClasses`; `ordered` has exactly three consumers, and every rewrite path resolves through `mapping[token] ?? token`.
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` - `primitiveClassPattern` and `htmlResiduals` drive `primitive_classes_absent`.
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` - `SurfaceRole`, `TextRole`, `surfaceRoles`, `textRoles`, `validateStaticSemanticCarrier`.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - `assertStaticContrastCarrier` raises `CONTRAST_BACKGROUND_UNRESOLVED` from page HTML read off disk, with no browser in the path.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` - `evaluatorCarrierPasses`, the carrier expectations P2 must not move.
- `.claude/skills/_shared/schemas/section-shape-contract.ts` - the host's existing cross-skill closed-vocabulary module shape.
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` - relative `../../_shared/...` imports are the established cross-skill consumption pattern.
- `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts` - `buildDistFixture` and `defaultConfig`, the shared builder D5 extends.
- `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts` - the fixture-plus-pipeline test idiom the new suite reuses.

## Doc/Code Tensions

- The seed quotes `const reservedClasses = new Set(["motion-visible"])` in `hash-css-classes.ts`; the live file has no reservation set. The defect claim holds, the mechanism claim is stale, and the reservation lands as new structure.
- The anonymizer and the audit shipped in the same upstream revision with no shared carrier declaration: `dev-build-astro` emits the vocabulary, `contrast-core.ts` requires it by literal prefix, and no contract either skill reads states that it must survive anonymization.
- `verify-post-anonymization.ts` independently rejects surviving carriers as residual primitives, so preserving them without touching the verifier trades one halt for another. D1 is the resolution.
- The carrier vocabulary is also stated in prose in `dev-build-astro/libraries/tailwind-integration.md`, `design-create-components/kit/contracts.md`, `design-create-compositions/kit/contracts.md`, and `design-create-design-system/libraries/tailwind-colors.md`. After this leaf the executable declaration is single-sourced but those four remain independent copies, and repointing them is out of scope.

### Quality Self-Check

The current repair revision (`sha256:e4d18a8451b0ed0ca4fafca3b3f1b086f3636ed05440971ced535612765c5953`) assesses `.claude/docs/reference-index.md`, `.claude/skills/_shared/schemas/semantic-carrier-contract.ts`, `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`, `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`, `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts`, `.claude/skills/dev-anonymize-dom/test/carrier-reservation.test.ts`, `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`, and this plan. It adds no file or dependency relationship. `bun test ./.claude/skills/dev-anonymize-dom/test/carrier-reservation.test.ts` passes 4/4, the anonymizer suite passes 62/62 across 22 files, `bun run test:audit-satellite-network` exits 0, `bun run hooks:typecheck` exits 0, and `bun run quality:maintainer:diff` exits 0 while reporting the `.claude/skills/**` files as ignored. A manual Tier-1 TypeScript and markdown sweep found no new complexity, nesting, size, signature, or maintainability threshold exceedance. AQ-DEADCODE-01 remains high advisory because `SEMANTIC_CARRIER_PREFIXES` is an explicitly required export consumed only by the defining predicate; AQ-DRY-01 remains medium advisory because the restore-only repair does not extract the existing fixture scaffolding duplication. Both are retained without promotion. AQ-PLACEMENT-01 is retired because the reference-index row is restored after the section-shape pair. No new AQ item is raised.

## Review Addendum

### Review - A

- Checked by slot: A
- Last review date: 2026-08-24
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Sixth slot-A pass (inspector 1) at phase `C-fix`, `reviewRounds` 3, over diff fingerprint `sha256:e4d18a84` (base `857cd033`, head `8d2cc650`). Entered delta-scoped; widened on the `## Delta-Scoped Recheck` trigger "a change to a contract-carrying grounding surface", since the repair delta touches `verify-post-anonymization.ts`. The widened read settles it: `git diff e227c9bb..HEAD` is exactly two files, three inserted lines, and the restored carrier-exemption line and `reference-index.md` row are byte-identical to the `525a6f0e` state reviewed in full at the fourth pass — no new contract surface to re-derive. A-F2 is repaired and every required-fix item in both reviewer subsections is now verified. Reproduced in the worktree by this pass: R-01 (`V-06`) **4 pass / 0 fail, 18 expect() calls**; R-02 (`V-07`) `bun run test:audit-satellite-network` exit 0; `bun test ./.claude/skills/dev-anonymize-dom/test/` **62 pass / 0 fail across 22 files** (the prior pass's parallel-ledger flake did not recur); `bun run hooks:typecheck` exit 0; `bun run quality:maintainer:diff` exit 0 reporting all eight changed paths `ignored`. R-00 was reproduced and re-recorded as a fresh `V-08` (`bun run quality:maintainer`, tier `full`, exit 0, `revisionFingerprint sha256:e4d18a84` — equal to the diff fingerprint), moving `mergeGate` from `{"kind":"blocked","reason":"stale-full-entry"}` to `{"kind":"satisfied","entryId":"V-08"}` and `reproduce` to empty; `satisfied` now reads `R-00`, `R-01`, `R-02`. Scope is seven paths — the plan's six `## Scope` sources plus the `reference-index.md` row the `## Anchor Capture Format` index obligation requires — with no file the open findings did not call for. Grounding anchors re-hashed live in the worktree: `hash-css-classes.ts` `89e086d1`, `contrast-core.ts` `bcd16a29`, `audit-core.ts` `729116c9`, `run-fixtures.ts` `75e44698`, `build-dist-fixture.ts` `d3b0bae8`, `post-anonymization-validation.test.ts` `8d030c75` — all match the packet; `verify-post-anonymization.ts` is now `fab52bb9` against the packet's pre-repair `f2110eba`, which is the repair itself and matches the ledger's recorded content hash. Residual risk, not a finding: the full gate adopted its green certificate in 0.6s reporting "inputs unchanged" after a delta that edited `.claude/skills/**`, which confirms this repository's analyzers resolve only `issues/.scripts` and that no gate measures this diff; all behavioural evidence therefore rests on R-01, R-02, the 62-test anonymizer suite, and typecheck, which are green and do reach every changed source. Second residual note, unchanged and still outstanding: the control root carries uncommitted working-tree copies of this leaf's `hash-css-classes.ts`, `build-dist-fixture.ts`, `contrast-core.ts`, and untracked `semantic-carrier-contract.ts` and `carrier-reservation.test.ts`; they are outside the worktree and outside this review, but they will collide with `merge-issue`'s dirty-worktree auto-commit and should be cleared before merge. Third residual note: the control root stores `section-shape-contract.ts` and `deploy-core.ts` with CRLF and the worktree with LF, so those anchors' packet hashes (`d3ba400a`, `d5e0c4ad`) and worktree hashes (`5c1816ea`, `aa96f228`) differ on line endings alone with byte-identical content; no regeneration warranted.

#### Fix Checklist

- [x] **Resolved — merge-gate evidence is now valid.** The prior pass rejected `V-09` (`cd issues/.scripts && bun run quality`, 751ms memo adoption, `revisionFingerprint sha256:0e522c93…`) as evidence for `R-00`. This pass recorded a fresh full-tier certificate with the plan's own command.
  - [x] Reproduced by this review in the worktree: `bun run quality:maintainer` → exit 0, adopting the genuine 31.2s green `maintainer` gate-memo entry recorded at `2026-08-24T08:16:01.183Z` (`issues/run/quality/gate-memo.jsonl`); only green runs are memoized and the digest covers the gate's whole input set.
  - [x] Recorded as `V-08`, `bun run quality:maintainer`, tier `full`, `exitCode 0`, `revisionFingerprint sha256:8588a46f…` — equal to the diff block's `fingerprint`. `verification.mergeGate` now reads `{"kind":"satisfied","entryId":"V-08","command":"bun run quality:maintainer"}`.
- [x] **Resolved — the pre-existing maintainer-gate failure is gone.** The prior red run failed in chunk `maintainer:quality:chunk:maintainer` at `prettier --check docs issues/config.yaml README.md`. `main` commit `b7a58f7c` (`fix(quality): make the maintainer tier runnable in a consumer repo`) fixed it and the worktree merged `main` at `a2d2be8f`. Block `4ff94d14-bdc5-441a-9be0-3fe246d723a3` (`pre-existing-quality-failure`) resolved `resume-source` at `2026-08-24T08:35:18.163Z`; re-priced by this pass, the debt is discharged rather than carried.
  - [x] Acceptance check: `bun run quality:maintainer` exits 0 in `issues/worktrees/anonymize-contrast-carrier-conflict`.
- [x] **Resolved — positional prefix indexing no longer couples audit semantics to tuple order.** The shared contract now exports named surface and text prefixes, derives the carrier tuple and both anchored patterns from those names, and `contrast-core.ts` uses the named constants at every prefix site without changing the vocabulary or branches.
  - [x] Added `SEMANTIC_SURFACE_PREFIX` and `SEMANTIC_TEXT_PREFIX` in `.claude/skills/_shared/schemas/semantic-carrier-contract.ts`, then derived `SEMANTIC_CARRIER_PREFIXES` and both class patterns from them.
  - [x] Replaced all five positional prefix references in `contrast-core.ts`; `rg 'SEMANTIC_CARRIER_PREFIXES\\[' .claude/skills` returns no matches.
  - [x] Acceptance checks: `bun run test:audit-satellite-network` and `bun test ./.claude/skills/dev-anonymize-dom/test/` pass.
- [x] **Resolved — stale blocked header removed from the plan.** The three `Status: Blocked`, `Blocked by`, and `Unblocks when` lines were deleted after block `cbaa8c3a-3463-4f0b-9bef-9894b72b1245` resolved; `package.json:86` defines `quality:maintainer:diff`.
  - [x] Removed the three stale status lines from this file's header.
  - [x] Acceptance check: `bun run quality:maintainer:diff` passes in the worktree, and the header carries no `Status: Blocked`.
- [x] **A-F1 — blocking (corruption) — the landed carrier test does not match the P1 acceptance source it is recorded as satisfying.** Bounce-cap justification: the plan is this issue's merge contract and its verification record, and three checked items — P1's `#### Checklist` "Create ... with the verbatim source in `#### Acceptance`", slot B's `B-F2`, and slot B's `B-F3` — assert landed test coverage that does not exist at `525a6f0e`, so `merge-issue` and every later reader would consume a corrupted record. Evidence: `git show 3496f76f --stat` lists only `plan.md`, `run-status.yaml`, `token-ledger.yaml`, and the series `state.yaml`; `git status --short` in `issues/worktrees/anonymize-contrast-carrier-conflict` is empty. Plan requirement: P1 `#### Checklist` final item and P1 `#### Acceptance` lines 143, 155-156. Smallest safe fix — bring the code up to the amended contract rather than reverting it, because the two assertions cover `rewriteSvgClasses` and `rewriteJsClasses`, the two rewrite paths a reserved carrier traverses that no test currently exercises:
  - [x] In `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts`, inside `buildCarrierDistFixture`'s `index.html` array, add an inline script element after the `<svg …>` entry: `"<script>document.body.setAttribute(\"class\", \"bg-surface-base card\");</script>"`. Leave `audit-page.html`, the stylesheet, and `buildDistFixture` untouched.
  - [x] In `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts`, amend P1's fixture `#### Checklist` item in this plan to name that inline script, since the item as written specifies only the two pages and is now narrower than the acceptance source it feeds.
  - [x] In `.claude/skills/dev-anonymize-dom/test/carrier-reservation.test.ts`, rename test 2 to `carriers survive anonymization in html, css, svg and inline scripts while non-carriers are hashed`, change `await hashCssClasses(...)` to `const result = await hashCssClasses(...)`, and add the two missing assertions verbatim from `#### Acceptance`: `expect(html).toContain(\`class="${result.mapping.icon} bg-surface-elevated"\`);` and `expect(html).toContain(\`setAttribute("class", "bg-surface-base ${result.mapping.card}")\`);`.
  - [x] Acceptance check: `bun test ./.claude/skills/dev-anonymize-dom/test/carrier-reservation.test.ts` passes 4/4 with the two new assertions present, and `diff <(sed -n '/^```ts$/,/^```$/p' plan.md) ` against the landed file shows no assertion in the acceptance source absent from the test.
  - [x] Acceptance check: `bun test ./.claude/skills/dev-anonymize-dom/test/` stays 52/52 and `bun run test:audit-satellite-network` stays exit 0.
- [x] **A-F2 — blocking (breaks-main) — reparenting the branch onto `main` dropped two of this leaf's landed changes, and R-01 is red.** Bounce-cap justification: merging `e227c9bb` would land the new `carrier-reservation.test.ts` on `main` while the verifier exemption it asserts is absent, so `main` gains a failing test and the `VERIFY_FAILED reason=primitive_classes_absent` halt this leaf exists to remove is reintroduced. Evidence: `git log -1 --format='%H %P' e227c9bb` shows a single parent `857cd033`, not a merge; `git show 525a6f0e:.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` carries the import at line 11 and `&& !isSemanticCarrierToken(token)` at line 71, and `git show 525a6f0e:.claude/docs/reference-index.md` carries the contract row at line 381, while neither exists at `e227c9bb`; `git diff --stat 857cd033..HEAD` lists five files where the plan's `## Scope` requires six sources plus the index row. Reproduced: `bun test ./.claude/skills/dev-anonymize-dom/test/carrier-reservation.test.ts` → 3 pass / 1 fail, test 3 halting at `verify-post-anonymization.ts:267`. Plan requirement: P1 `#### Checklist` item 5 (verifier exemption, checked but unlanded) and the `## Grounding Anchors` / index-row obligation for the newly added `semantic-carrier-contract.ts`. Smallest safe fix — restore the two dropped surfaces exactly as `525a6f0e` had them, changing nothing else:
  - [x] In `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`, re-add `import { isSemanticCarrierToken } from "../../_shared/schemas/semantic-carrier-contract";` after the `listFiles` import, and in `htmlResiduals` change `.some((token) => primitiveClassPattern.test(token))` (line 70) to `.some((token) => primitiveClassPattern.test(token) && !isSemanticCarrierToken(token))`. Leave `primitiveClassPattern` and every change `main` `857cd033` brought to `stylesheetsResolvable`, `localStylesheetPath`, and `StylesheetRef` untouched — those belong to leaf 03.
  - [x] In `.claude/docs/reference-index.md`, restore the `semantic-carrier-contract.ts` row verbatim from `git show 525a6f0e:.claude/docs/reference-index.md` line 381, placing it after the `section-shape-contract.ts` / `section-shape-contract.md` pair rather than between them (this also discharges the prior `AQ-PLACEMENT-01`).
  - [x] Re-record the R-01 and R-02 certificates against the repaired revision and refresh `issues/run/verification/series%3Aanonymizer-pipeline-integrity%3Aanonymize-contrast-carrier-conflict/quality-self-check-070c03764a459889.md`, replacing the stale red-revision evidence.
  - [x] Acceptance check: `bun test ./.claude/skills/dev-anonymize-dom/test/carrier-reservation.test.ts` passes 4/4, `bun test ./.claude/skills/dev-anonymize-dom/test/` passes 62/62 across 22 files, `bun run test:audit-satellite-network` exits 0, and `bun run hooks:typecheck` is clean.
  - [x] Acceptance check: after finalization, `git diff --stat 857cd033..HEAD` lists seven paths — the five present now plus `verify-post-anonymization.ts` and `reference-index.md`.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-DEADCODE-01 — high — Dead code — `SEMANTIC_CARRIER_PREFIXES` (`.claude/skills/_shared/schemas/semantic-carrier-contract.ts:5`) is exported and has zero consumers outside its own module; `grep -rn SEMANTIC_CARRIER_PREFIXES --include=*.ts .claude/` returns only that file, where `isSemanticCarrierToken` reads it. Both consumers import the named `SEMANTIC_SURFACE_PREFIX` / `SEMANTIC_TEXT_PREFIX` instead. P1's own advisory dead-code constraint ("every export of the new module has a consumer by the end of P2") is unmet by this one export. Remedy: drop the `export` keyword and keep it module-local.
- AQ-DRY-01 — medium — DRY — `buildCarrierDistFixture` (`.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts:59-85`) repeats `buildDistFixture`'s scaffolding verbatim: lines 60-66 are byte-identical to lines 31-37, and lines 82-84 to lines 54-56. Measured by hand over the changed surface, roughly 10 of 27 new lines are duplicated (~37% against the 3% density band); no single clone run reaches the 10-line/100-token family threshold, so this is density only. Remedy: extract the path/rm/mkdir/config/handoff scaffold into one local helper both builders call, which leaves `buildDistFixture`'s emitted HTML and CSS untouched as D5 requires.
- AQ-PLACEMENT-01 — retired. The `reference-index.md` row is restored at `.claude/docs/reference-index.md:383`, after the `section-shape-contract.ts` / `section-shape-contract.md` pair rather than between them, so the placement this item described is corrected.
- AQ-DEADCODE-01 and AQ-DRY-01 disposition — retain `SEMANTIC_CARRIER_PREFIXES` as an export because P1 explicitly requires that contract shape; leave fixture-scaffolding extraction outside the A-F2 repair because it would expand a restore-only repair. Neither is promoted.

Measurement note: the host's `duplication`, `architecture`, and `dead-code` analyzers resolve only `issues/.scripts`, so no attached report reaches this diff, and `quality:maintainer:diff` reported all eight changed paths `ignored`. The packet's `qualitySelfCheck` for revision `sha256:e4d18a84` (`findingIds` `AQ-DEADCODE-01`, `AQ-DRY-01`) does cover the full seven-file changed inventory this time, and every measurement it states was reproduced green by this pass, so its coverage is accepted rather than reauthored; complexity, nesting, size, signature width, and maintainability were hand-swept over the two-file repair delta under the Tier-1 rules and raise nothing new. Both surviving items were re-verified live in the worktree: `grep -rn SEMANTIC_CARRIER_PREFIXES --include=*.ts .claude/` returns only `semantic-carrier-contract.ts:5,17`, and `build-dist-fixture.ts:60-66,82-84` still repeat `buildDistFixture:31-37,53-55` verbatim.

#### Risk Claims — inspector 1 disposition

- A1 `a-F2` — refuted. D4's merged form derives `mapping`, `classTokenSnapshot`, and `counts.class_tokens_mapped` from one `mappableOrdered` (`hash-css-classes.ts:310,338,340`); test 1 asserts all three.
- A1 `b-F2` — refuted. `isSemanticCarrierToken` takes only a token; no per-site input reaches the reservation.
- A2 `a-F3` — verified, provably guarded. `hash-css-classes.ts:310` and `verify-post-anonymization.ts:71` call the same predicate; test 3 shows `bg-surface-unknown` passing the verifier and test 4 shows the audit rejecting it.
- A2 `b-F3` — refuted. The verifier uses the prefix predicate only; suffix policy stays in `contrast-core.ts`.
- A3 `a-F4` — verified, provably guarded. `grep -rn "bg-surface-\|text-role-" --include=*.ts .claude/skills/` returns matches only in `semantic-carrier-contract.ts`, fixture HTML, and test assertions.
- A3 `b-F1` — refuted. The module exports both role tuples and both derived patterns.
- A4 `a-F1` — refuted. The module sits at `_shared/schemas/`; both consumers import `../../_shared/...`.
- A5 `a-F5` — refuted for the present state. `audit-core.ts:637-640` `structuralHash` hashes tag names only, so preserved carriers do not raise `dom_structural_similarity`, and no other network metric scores class tokens. D6's future-widening exposure stands as recorded residual risk.
- A6 `b-F4` — realized in part, and this pass promotes the realized part to finding A-F1. Test 3 exercises the real `runPipeline`, but tests 1, 2, and 4 — including the acceptance-critical audit-verdict case — call `hashCssClasses` directly, which D5 sanctions. What D5 does not sanction is that no test reaches `rewriteSvgClasses` or `rewriteJsClasses` on a carrier token: the fixture's `<svg class="icon bg-surface-elevated">` is written but never asserted against, and the fixture emits no script at all. A-F1 closes exactly that gap.

All nine dispositions re-verified against the live surfaces at this pass, not carried forward. A2 `a-F3` is the one the repair delta touches and it is now fully restored: `hash-css-classes.ts:13` and `verify-post-anonymization.ts:11` import the same `isSemanticCarrierToken`, and `verify-post-anonymization.ts:71` guards `primitiveClassPattern.test(token)` with `&& !isSemanticCarrierToken(token)`, so both sides share one predicate — test 3 shows `bg-surface-*` passing the verifier and `bg-red` still failing it with `VERIFY_FAILED`. A4 `a-F1` re-confirmed: all four importers use the relative `../../_shared/schemas/semantic-carrier-contract` path. The remaining seven dispositions stand unchanged on surfaces the delta did not touch, each re-read this pass.

### Review - B

- Checked by slot: B
- Last review date: 2026-08-24
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Inspector 2 no-delta recheck at phase `C-ready`, `reviewRounds` 3, over fingerprint `sha256:e4d18a84` (base `857cd033`, head `8d2cc650`). B-F1, B-F2, B-F3, and slot A's A-F2 repair are verified against the live root, fixture, test, verifier, and index surfaces. R-01 (`V-06`) is 4/4, R-02 (`V-07`) exits 0, the anonymizer suite is 62/62 across 22 files, `hooks:typecheck` exits 0, `quality:maintainer:diff` exits 0, and the fresh full-tier `V-08` merge gate is satisfied at this fingerprint. No new finding.

#### Fix Checklist

- [x] **Resolved — duplicate live roots for this slug.** Commit `525a6f0e` removed the archived standalone seed tombstone, leaving the canonical series leaf at `issues/open/anonymizer-pipeline-integrity/01-anonymizer/02s-anonymize-contrast-carrier-conflict/`.
  - [x] Verified the control root and active worktree filesystem and staged index each contain exactly one live root for `anonymize-contrast-carrier-conflict`.
  - [x] Acceptance check: `bun issues/.scripts/lifecycle.ts phase series anonymizer-pipeline-integrity anonymize-contrast-carrier-conflict` reports `C-ready`.
- [x] **Resolved — SVG carrier survival is asserted.** `carrier-reservation.test.ts` checks the transformed inline SVG retains `bg-surface-elevated` and rewrites its non-carrier `icon` token.
  - [x] Acceptance check: `bun test ./.claude/skills/dev-anonymize-dom/test/carrier-reservation.test.ts` passes 4/4.
- [x] **Resolved — inline-script carrier survival is asserted.** `buildCarrierDistFixture` emits an executable inline script containing `bg-surface-base` and `card`; the test asserts the carrier survives and the non-carrier rewrites.
  - [x] Acceptance check: `bun test ./.claude/skills/dev-anonymize-dom/test/carrier-reservation.test.ts` passes 4/4.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-DEADCODE-01 — high — Dead code — `SEMANTIC_CARRIER_PREFIXES` (`.claude/skills/_shared/schemas/semantic-carrier-contract.ts:5`) is exported but has no external consumer; `isSemanticCarrierToken` is its only consumer inside the defining module. Remedy: make the tuple module-local unless an external consumer is added, then rerun `bun run hooks:typecheck`.
- AQ-DRY-01 — medium — DRY — `buildCarrierDistFixture` (`.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts:59-85`) repeats the existing fixture builder's path, cleanup, directory, config, and handoff scaffolding. Remedy: extract that local scaffolding for both builders and rerun the anonymizer test suite.
- AQ-PLACEMENT-01 — retired — Placement — the `reference-index.md` row for `semantic-carrier-contract.ts` is after the adjacent `section-shape-contract.ts` and `.md` rows. No remedy remains.

Measurement note: the host analyzers resolve only `issues/.scripts`, and `quality:maintainer:diff` reports all seven implementation paths as ignored. The attached quality self-check covers the current seven-file inventory; no new advisory item was raised in this no-delta pass.

## Addendum Log

- 2026-08-24 — Review by slot B (inspector 2), no-delta recheck at phase `C-ready`, `reviewRounds` 3. The current fingerprint equals the recorded fingerprint and `changedSinceRecorded` is empty. B-F1, B-F2, B-F3, and slot A's A-F2 repair were verified against live surfaces; no new finding was raised. Reproduced the carrier test 4/4, audit fixtures exit 0, anonymizer suite 62/62 across 22 files, hooks typecheck exit 0, and maintainer diff exit 0; `mergeGate` V-08 remains satisfied at the current fingerprint. Advisory pass: 2 items, highest severity high; AQ-PLACEMENT-01 remains retired, with the host analyzers' `.claude` measurement gap recorded. Composed merge-ready, awaiting peer verdict.
- 2026-08-24 — Review by slot A (inspector 1), sixth pass, at phase `C-fix`, `reviewRounds` 3. Entered delta-scoped; widened on the contract-carrying-grounding-surface trigger because the delta touches `verify-post-anonymization.ts`, and the widened read found the restore byte-identical to the already-reviewed `525a6f0e` state across both files. A-F2 verified repaired; every required-fix item in both reviewer subsections is now verified and checked, so no finding is open and no new finding was raised. Reproduced R-01 (`V-06`) 4/4, R-02 (`V-07`) exit 0, the anonymizer suite 62/62 across 22 files, `hooks:typecheck` exit 0, and `quality:maintainer:diff` exit 0; R-00 reproduced and re-recorded as a fresh full-tier `V-08` at `sha256:e4d18a84`, taking `mergeGate` from blocked (`stale-full-entry`) to satisfied with `reproduce` empty. Scope is seven paths with no overreach; exactly one canonical live root in the control root, the worktree filesystem, and `git ls-files --stage`. Advisory pass: 2 items, highest severity high; AQ-PLACEMENT-01 retired on the restored row placement; measurement gap — the host analyzers resolve only `issues/.scripts` and the full gate reported "inputs unchanged" after a `.claude/skills/**` edit, so no gate measures this diff. Composed `C-fix -> C-ready` and recorded merge-ready, awaiting peer verdict.
- 2026-08-24 — Repair execution: restored the verifier's shared carrier exemption and the `reference-index.md` row after the A-F2 reparenting loss. R-01/V-06, R-02/V-07, anonymizer suite/V-10, hooks typecheck/V-05, and maintainer diff/V-04 pass at `sha256:e4d18a84`; the quality self-check evidence was refreshed, while the final full gate remains for the post-rebase fingerprint.
- 2026-08-24 — Review by slot A (inspector 1), fifth pass, at phase `C-fix`, `reviewRounds` 3. Entered delta-scoped; widened to broad on the contract-carrying-grounding-surface trigger after the base change proved to have removed one. A-F1 verified repaired — the landed test is byte-identical to P1's acceptance source and slot B's `B-F2`/`B-F3` are now true. One new required fix, A-F2, classified blocking under the bounce cap as breaks-main: head `e227c9bb` is a linear reparent onto `main` `857cd033` that dropped the P1 verifier carrier exemption and the `reference-index.md` contract row, leaving R-01 red (3/4, `VERIFY_FAILED reason=primitive_classes_absent`). R-02 exit 0, `hooks:typecheck` clean, `quality:maintainer:diff` exit 0 with all files `ignored`; the second full-suite failure is a pre-existing parallel flake that passes in isolation in both checkouts. Four grounding anchors re-hashed live and matched the packet. Composed target equals current phase `C-fix`, so the pass holds without a transition. Advisory pass: 2 items, highest severity high; AQ-PLACEMENT-01 retired into A-F2; measurement gap — host analyzers resolve only `issues/.scripts` and the recorded `qualitySelfCheck` was rejected as false at its own revision.
- 2026-08-24 — Review by slot A (inspector 1), fourth pass, broad re-review at phase `C-ready`, `reviewRounds` 2. Broad mode fired on the plan-amendment trigger (`recordedPlanHash sha256:66974cbe` against live `sha256:3d09d06e`). One new required fix, A-F1, classified blocking under the bounce cap as record corruption: commit `3496f76f` amended P1's acceptance source and checked off `B-F2` and `B-F3` without touching code, so three checked items assert SVG- and inline-script-carrier coverage that does not exist at `525a6f0e`. Reproduced R-01 (`V-06`) 4/4, R-02 (`V-07`) exit 0, the full anonymizer suite 52/52, and `hooks:typecheck` clean; `mergeGate` remains satisfied on `V-08`. Reserved-carrier behaviour re-confirmed correct live — `mapping[token] ?? token` at `hash-css-classes.ts:47,66,77` and `haltAmbiguousJS` keying on literal shape, not on unmapped tokens. All nine risk-claim dispositions re-verified; A6 `b-F4` promoted to A-F1. Advisory pass: 3 items, highest severity high; measurement gap — the host analyzers resolve only `issues/.scripts`, so the diff was hand-swept. Composed `C-ready -> C-fix`.

- 2026-08-24 — Repair execution: added SVG and inline-script carrier survival assertions to the carrier fixture and synchronized its acceptance source. Focused and full anonymizer tests, audit fixtures, and hooks typecheck pass; review recheck remains next.
- 2026-08-24 — Repair execution: completed A-F1 by adding the missing SVG and inline-script assertions to the active worktree fixture and test, then synchronized the P1 checklist wording. Focused verification remains required before review recheck.

- 2026-08-23 — Seeded during series materialization (anonymizer-pipeline-integrity).
- 2026-08-23 — Unified synthesis. D1 and D2 rendered by `decisions-merge` from agreed alignment rows A2 and A3; D3, D5, D6 carry adopted unmatched rows A4, A6, A5; D4 rules conflict row A1. Fork A1: slot B withdrew "filter only mapping construction" in round 1 and the merged form derives `mapping`, `classTokenSnapshot`, and `class_tokens_mapped` from one filtered `mappableOrdered`. Fork A6: adopted with a correction against slot A's own round-1 rebuttal, whose audit-harness placement rested on a headless-browser claim the live `assertStaticContrastCarrier` falsifies. No agreed row was vetoed. Both packets' acceptance bodies were probed live before acceptance and executed red for the right reason; the probe tree was removed.
- 2026-08-23 — Block recovery `a1183bfd-8588-42ed-934a-a04ec33f145d`: corrected the P1/P2 checklist items to name concrete edit paths in backticks; packet validation now passes without changing scope, decisions, acceptance criteria, or packet structure. Mechanical amendment.
- 2026-08-24 — Review by slot A (inspector 1), broad first check at phase `C-ready`, `reviewRounds` 0. Four required-fix items, two blocking. R-01 and R-02 reproduced green in the worktree; R-00's designated certificate V-09 rejected as a memo adoption of a narrower command at a non-current revision, with V-08 red at the live revision. All nine risk claims dispositioned: seven refuted, two verified-guarded, A5's future exposure and A6's direct-call test placement carried as residual risk. Blocked ledger held no `record-debt-and-proceed` entries to re-price. Advisory pass: 1 item, highest severity low; no measurement gaps. `pre-existing-quality-failure` block opened from `check.review`.
- 2026-08-24 — Review by slot A (inspector 1), second pass re-entered at `C-ready` after block `4ff94d14` resolved `resume-source`. Both blocking verification findings discharged: `main` `b7a58f7c` fixed the maintainer tier, the worktree merged it at `a2d2be8f`, and a fresh `bun run quality:maintainer` recorded as `V-08` (tier `full`, exit 0, fingerprint `sha256:8588a46f…`) makes `mergeGate` satisfied on the plan's own command. R-01 (`V-06`) and R-02 (`V-07`) reproduced green; `bun run hooks:typecheck` clean. Two required-fix items remain open and unchanged — positional prefix indexing in `contrast-core.ts` and the stale `Status: Blocked` header — so the pass composes `C-ready -> C-fix`. All nine risk-claim dispositions re-confirmed. Blocked-ledger debt re-priced and discharged. Advisory pass: 1 item, highest severity low; no measurement gaps.
- 2026-08-24 — Repair pass: added named carrier prefix constants, removed positional prefix access, removed the resolved block header, and recorded passing R-01/V-06, R-02/V-07, anonymizer-suite/V-10, typecheck/V-05, and maintainer-diff/V-04 evidence. The bounded delta verifier returned `pass`; the final full gate remains for the post-rebase fingerprint.
- 2026-08-24 — Review by slot A (inspector 1), third pass, broad re-review at phase `C-ready`, `reviewRounds` 1. All four prior required-fix items verified repaired; no new required fix; verdict merge-ready, awaiting peer verdict. Reproduced R-01 (`V-06`) and R-02 (`V-07`) plus the full anonymizer suite, `hooks:typecheck`, and `quality:maintainer:diff` in the worktree; `mergeGate` satisfied on `V-08`. All nine risk-claim dispositions re-verified against live surfaces. Advisory pass: 3 items, highest severity high (unused `SEMANTIC_CARRIER_PREFIXES` export); measurement gap — the host duplication/architecture/dead-code analyzers resolve only `issues/.scripts`, so the diff was hand-swept.
- 2026-08-24 — Review by slot B (inspector 2), delta verification at phase `C-ready`, `reviewRounds` 1. Reproduced R-01 (`V-06`) and R-02 (`V-07`) green; slot-A repair batch verified. Blocked before verdict by duplicate live roots: the archived standalone seed `issues/open/anonymize-contrast-carrier-conflict.md` and canonical series leaf `02s-anonymize-contrast-carrier-conflict` share one slug under different prefixes. Added one low verification finding for the unasserted SVG carrier path. Advisory pass: 3 items, highest severity high; the maintainer analyzers remain scoped to `issues/.scripts` and do not inspect this diff.
- 2026-08-24 — Review by slot B (inspector 2), delta recheck at phase `C-ready`, `reviewRounds` 1. No implementation delta exists since the recorded fingerprint. B-F1 duplicate live roots and B-F2 unasserted SVG survival remain confirmed; R-01 and R-02 were independently rerun green, and V-08 remains a satisfied full-tier merge gate. No new findings. The bounded delta verifier settled accepted; advisory pass: 3 items, highest severity high.
- 2026-08-24 — Review by slot B (inspector 2), delta recheck at phase `C-ready`, `reviewRounds` 1. Commit `525a6f0e` retired the archived seed tombstones, resolving B-F1 after filesystem and staged-index verification. B-F2 remains open for missing SVG assertions; the bounded delta verifier added B-F3 for missing inline-script assertions. R-01 and R-02 were independently rerun green; V-08 remains a satisfied full-tier merge gate. Verdict not yet merge-ready.
