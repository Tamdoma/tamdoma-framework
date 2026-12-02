# Plan: schema-host-placeholder-flags

`extract-schema-values.ts` gains the `foreign-host` and `placeholder-value` checks feeding `flags[]`, `schema-value-rules.yaml` gains the two rule families with the sha256 pin replaced by a structural invariant, and the triage doc's `schema-review` warning row names the two new flags. Ingest needs no change: its `schema-values` handler already maps every `flags[]` entry verbatim into one site-shaped `schema-review` finding. No paid call, no live crawl, no new proof machinery.

## Decisions

- **D1. Host comparison.** A host key is `new URL(value).host` lowercased, one leading `www.` stripped, one trailing dot stripped — the exact normalization `ingest-spider-findings.ts` already applies to `manifest.site` for `provenance.target_host`, applied on both sides. Port-bearing hosts keep their port (`localhost:18765` ≠ `localhost`). The comparison key for the site is parsed once from `manifest.site` in `applyFlags`. Only values matching `^https?://` and parsing as URLs are compared; everything else (mailto, ftp, tel, bare strings, relative values) is ignored by `foreign-host`.
- **D2. Site-owned positions.** The checked entity types are the union of `business_types.local_business`, `business_types.organization` and the new `foreign_host.site_types` list. At entities carrying any of those types — top-level or nested — the checked positions are the string scalars of `identifier` (the export's `http://schema.org/identifier`, which holds the JSON-LD `@id`) and `url`, plus the top-level entity's lifted `.identifier` field. Nested entities keep `identifier` in `properties`; top-level ones lose it to `.identifier` in `buildPage`, so both shapes are read.
- **D3. BreadcrumbList ListItem.item.** At any `ListItem` entity regardless of types: `item` as a string is checked directly; `item` as a nested node is checked through its `properties.identifier` and `properties.url` scalars. `itemListElement` arrays are walked by the generic recursion.
- **D4. One flag per foreign host.** Occurrences are grouped by normalized host; the flag's `pages` is the sorted distinct pages, evidence is `{ host, examples: [{ page, path, value }] (first 5), count, review }` with a review-needed sentence in the existing flags' wording style. One `examples[].path` names the property position (`identifier`, `url`, `item`, `item.identifier`, `item.url`).
- **D5. Placeholder token.** A value flags when the whole string matches `/^\[[^\s\[\]]+\]$/` — one bracketed token, no internal whitespace or brackets, no surrounding text (no trimming; a trailing space disqualifies, recorded here as the implementer's choice). Every scalar string in every entity's properties is checked per value before any merge, including values in the foreign-host positions. Grouping is one flag per exact token text (case-sensitive); evidence is `{ token, examples, count, review }` in the same shape as D4.
- **D6. Rule file families.** `foreign_host:` holds `site_types:` — the 16-type list resolved this session from schema.org release 30.1 (`schemaorg-current-https.jsonld`): `WebSite`, `WebPage` and the WebPage descendants `AboutPage`, `CheckoutPage`, `CollectionPage`, `ContactPage`, `FAQPage`, `ItemPage`, `MedicalWebPage`, `ProfilePage`, `QAPage`, `RealEstateListing`, `SearchResultsPage`, plus `MediaGallery`, `ImageGallery`, `VideoGallery` (nested: ImageGallery/VideoGallery ⊂ MediaGallery ⊂ CollectionPage). `placeholder_value:` is the family's documented home with no machine parameters (mirrors `incomplete_entity`'s prose rows). The stale "Draft rule data … verbatim copy" header comment goes with the pin. `RuleFile` gains optional `foreign_host`/`placeholder_value` typing; `verify-schema-required.ts` reads only `business_types` and `incomplete_entity`, both untouched.
- **D7. The sha256 pin test is replaced by one rule-file invariant** in `schema-values.test.ts`: parses as YAML; `checked` string; `business_types` arrays; `identity`, `self_rating`, `hours_conflict`, `incomplete_entity`, `main_entity` objects; `placeholder_value` present; `foreign_host.site_types` an array containing the 16 named types (subset, not equality — the list documents minimum required membership). Committed red on base in `d521784a06` since the base file carries neither family.
- **D8. Evidence proofs chain through the real ingest CLI** rather than asserting ingest's generic mapping in isolation: a hand-written core-tier bundle (manifest + contains CSV only) runs `extract-schema-values.ts` then `ingest-spider-findings.ts`, and the assertion names exact rules, hosts, tokens and pages — red on base because extract emits no such flags, green once they exist, and impossible to pass while ingest drops or renames them.
- **D9. Committed recordings stay as recorded** (brief). The `sd-controlled/replay` fixture is untouched: its committed `schema-values.json` predates the new flags and the tests that read it assert only the old rules' presence, which still holds. The controlled recording's `identifier https://test.local/#biz` is foreign to `http://localhost:18765/`, so a *fresh* extraction there yields an additional `foreign-host` flag — consistent with the rule's intent, irrelevant to the committed replay artifacts.
- **D10. Triage row edit is guidance-cell-sized.** The `schema-review` warning row's pattern cell gains `foreign-host` and `placeholder-value` in the same backticked list as the existing four rules. Severity `warning` and fixability `review-needed` stay; no other row, table or file changes. Ingest's Run Artifacts row and the `unclassified-finding` machinery need no edit — flags ship together with the row by design.
- **D11. No new registrations.** `tsconfig.skills.json` includes `.claude/skills/**/*.ts` by glob and excludes test paths; `skills:typecheck` needs no edit (the schema-value-flags leaf's explicit-list registration predates the glob config). `test:technical-page-inventory` already runs the whole `test/` directory, so both edited files stay inside `framework:verify:rest-a` with no `package.json` change.
- **D12. Scope held.** No eTLD+1 comparison, no build-side conformance fold-in, no waiver file, no ingest-script change, no re-record (waits on needs row N8), no mutation of recorded fixtures, no merge_checks addition — the brief names none. Design wins over brief on nothing: no conflict found.

## Read-first

- `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts` — `applyFlags`, `buildNested`/`buildPage` identifier lifting, `scalarStrings`, the `Flag` union type.
- `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml` — rule file; identity/incomplete-entity prose conventions.
- `.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` — `seedRun`/`line`/`ld` fixture helpers, committed new cases.
- `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` — `runIngest`/`copyBundle`/`tempRoot` helpers, committed chain case.
- `.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts` — `schema-values` emitter (:551) and the `host` normalization it applies to `manifest.site`.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — the `schema-review` rows in the Rule Table.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — Run Artifacts row for `schema-values` (:186), `schema-values-input` noop row (:126).
- `.claude/skills/test-verify/scripts/verify-schema-required.ts` — the second consumer; reads `readRules`, `propertyListKey`, `incomplete_entity`, `business_types` only.
- `integrations/tests/fixtures/seo-spider/sd-controlled/` — recorded export format (`contains_structured_data_detailed_report.csv` shows `identifier` rows and nested subjects).
- `issues/closed/seo-crawl-evidence/structured-data-evidence/schema-value-flags/plan.md` — precedent: verbatim-copy pin origin, replay-fixture protocol, doc inventory.
- `docs/reference-index.md` grounding read; `learnings/LESSONS.md` read — applicable: `bun test` paths need the `./` prefix; leaf artifacts live in the registered checkout's `issues/` tree, never the worktree.

## Needed interfaces

```ts
// extract-schema-values.ts — extensions, no signature changes
interface Flag {
  rule: "self-rating" | "hours-conflict" | "incomplete-entity" | "ambiguous-main-entity"
      | "foreign-host" | "placeholder-value";   // two added members
  pages: string[];
  evidence: Record<string, unknown>;
}
// RuleFile gains: foreign_host?: { site_types: string[] }; placeholder_value?: unknown;
// New internals (not exported): hostKey(value) -> normalized host | null;
// the entity-tree walk collecting host and token occurrences; PLACEHOLDER_TOKEN.
```

## Checklist

### Wave 1 — two independent units

- **U1** owns `data/schema-value-rules.yaml` and `scripts/extract-schema-values.ts` (both under `.claude/skills/test-audit-technical-seo/`). No shared test resource. No prerequisite.
  - Rule file: replace header comment, add `foreign_host.site_types` (16 types, D6) and `placeholder_value` home.
  - Script: D1–D5 implementation — host key, entity-tree walk, grouping, flag assembly in `applyFlags`; `Flag` and `RuleFile` type extensions.
  - Green when the six extract cases in `schema-values.test.ts` pass: `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts`.
  - Green when the chain case passes: `bun test --isolate --timeout=45000 --test-name-pattern "extract then ingest" ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`.
  - Green when `bun run test:schema-required` passes unchanged (criterion 4's second-consumer equality).
  - Doc affected: none beyond its owned files (the rule file is data, the script self-documents).
- **U2** owns `subroutines/validation/spider-findings-triage.md` (the `schema-review` warning row's pattern cell only). No shared test resource. No prerequisite.
  - Insert `` `foreign-host` `` and `` `placeholder-value` `` into the backticked rule list beside the existing four; severity/fixability unchanged.
  - No mechanical test (criterion 5 is model-choice form, D13); the reviewing seat reads the row.
  - Doc affected: the triage subroutine doc itself — the edited row is the leaf's stated surface. No other agent or human doc enumerates the flag rules (checked by grep: only the rule file, the extract script and the triage doc name them; ingest docs are generic).

## Doc inventory

Affected: `subroutines/validation/spider-findings-triage.md` (U2's row edit). Reviewed unaffected: `subroutines/validation/spider-findings-ingest.md` (the Run Artifacts row is generic over `flags[]`), `integrations/tests/fixtures/seo-spider/sd-controlled/replay/assertions.md` (describes committed artifacts that stay as recorded), `docs/consumer-design-notes.md` (no flag enumeration), `test-verify` skill docs (schema-required's contract unchanged), SKILL.md (no rule enumeration).

## Criterion proofs

### Criterion 1 — foreign-host flags per host, own-host ignored; one schema-review finding each

- **Test:** `schema-values.test.ts` case `foreign-host flags site-owned positions per foreign host, ignoring own-host values with or without www`, plus the chain case in `ingest-spider-findings.test.ts`.
- **Commands:** `akrogon run-check --name schema-values-tests -- bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` and `akrogon run-check --name ingest-tests -- bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`.
- **Real boundary:** the extract script as a subprocess over hand-written export CSVs, then the real ingest CLI over the produced `schema-values.json`. **Failure it catches:** host comparison, grouping or evidence-shape regressions, and any ingest drop of flag-to-finding mapping. **Size:** seconds. **Rerun trigger:** any edit to the extract script, rule file, ingest emitter or test files.
- **Red on base:** `check-schema-values-red-base-1796137200834` exit 1 (`expected one foreign-host flag per foreign host, got []`), `check-ingest-chain-red-base-1796137213727` exit 1; confirmed after scratch discard in `check-schema-values-red-confirm-1796137419457` exit 1 (4 fail, the two positive extract cases, the token-collapse case, the invariant).
- **Checked conditions:**
  - "host with `www.` removed differs" (D1): case = FH1's own-host negatives (`https://www.example.test/about`, `https://example.test/` values produce no flag). Shown red by temporary edit dropping the `www.` strip: exit 1, `Expected: 2 / Received: 3` (`check-flip-v1-www-strip2-1796137374177`); edit discarded.
  - "http(s) URL" (D1): case = FH5 `foreign-host ignores non-http(s) values`. Shown red by removing the scheme gate: exit 1 (`check-flip-v2-scheme-gate-1796137381479`); edit discarded.
  - "positions outside the listed site-owned types get no flag" (D2): case = FH4 `foreign-host ignores positions outside the listed site-owned types` (`sameAs` facebook.com, `Person` author url). Shown red by checking every property at every type: exit 1 (`check-flip-v3-positions-types`); edit discarded.
  - "one flag per foreign host" (D4): case = FH1's exact-2 assertion. Shown red by grouping per occurrence: exit 1 (`check-flip-v6-host-grouping`); edit discarded.
  - Chain half: no separate flip — the ingest mapping is verbatim passthrough, and the chain case's exact assertions fail on base for absence; a mapping break would surface in the same case.
- Scratch-implementation green (validation that the cases are satisfiable as written): `check-schema-values-scratch-green-1796137313481` exit 0, 23/23; `check-ingest-chain-scratch-green-1796137318490` exit 0. Scratch discarded; product reimplementation is the implementer's.

### Criterion 2 — placeholder-value flags per token; brackets in other text get none

- **Test:** `placeholder-value flags one bracketed token per distinct token, per value before any merge`, `placeholder-value ignores brackets inside other text and doubled tokens`, `the same token on two pages or positions is still one placeholder-value flag`, plus the chain case.
- **Commands, boundary, size, trigger:** as criterion 1.
- **Red on base:** same logs as criterion 1 (`expected one flag per token, got []`).
- **Checked conditions:**
  - "one bracketed token, whole value" (D5): case = the negatives test (`Clinic [North]`, `[Phone][Mobile]`). Shown red by unanchoring the regex: exit 1 (`check-flip-v4-anchor-regex`); edit discarded.
  - "one flag per token" (D5): case = the repeated-token collapse test. Shown red by grouping per occurrence: exit 1 (`check-flip-v5-token-grouping`); edit discarded.
  - "checked per value before any merge": traced, no case needed — the walk reads `pages[].entities[].properties` exactly as the CSV rebuild produced them and never calls `mergedProperties`; the merge exists only inside the `incomplete-entity` branch, which the walk never enters. Array values (`sameAs`) are flattened element-wise by `scalarStrings`, so `[Facebook_URL]` and `[Instagram_URL]` are checked as separate values by construction.

### Criterion 3 — non-http(s) and non-site-owned positions ignored

- Proved by the FH4/FH5 cases and their flips under criterion 1's checked conditions (same cases, same commands).

### Criterion 4 — rule families without a digest pin; existing behavior and verify-schema-required unchanged

- **Test:** the invariant `the rule file parses with the required families and site-owned type list` in `schema-values.test.ts` (replaces the sha256 pin test, removed in the same test commit).
- **Second consumer:** `akrogon run-check --name schema-required -- bun run test:schema-required` — same green result before and after the leaf. Base run at planning: exit 0, 38/38 fixtures pass (`check-schema-required-base-1796137425486`). The implementer reruns it on the leaf head; equality means green both times over the same committed fixture trees.
- **Existing flag rules:** all pre-existing cases in `schema-values.test.ts` (19 pass on base) stay green unchanged — no expectation was edited, only the pin replacement and additions.
- **Size:** seconds (extract) / ~1 minute (schema-required fixtures). **Rerun trigger:** rule file or either consumer edited.

### Criterion 5 — triage row names the two flags (model-choice form)

- Model-choice reading recorded per the brief's own instruction ("read by the reviewing seat, no case"): no test or case is planned. Function-level fact — the row's severity `warning` and fixability `review-needed` — is already covered by the `replay` recording assertions in `schema-values.test.ts` (`warning`/`info` + `review-needed` on `schema-review` findings); the row text edit is the implementer's U2.
- **What the reviewing seat reads:** the `schema-review` warning row in `subroutines/validation/spider-findings-triage.md` after the U2 edit, against the brief's requirement that it name `foreign-host` and `placeholder-value` beside the existing flags.
- **Stays unproven (brief-stated):** the triage model's handling of the two new flags on a run; the re-record waits on needs row N8. Committed recordings stay as recorded. Observable end state: a crawl like the reported one gets classified schema findings instead of 0 flags — proven mechanically by the chain case; the live classification remains the N8 re-record's.

## Open limitations

- The triage model's runtime classification of the two new flags is unproven until N8's re-record (needs row N8: host denial of nested `claude -p` runs). A model that misses the row emits a visible `unclassified-finding`, so the gap surfaces rather than downgrading silently.
- `foreign-host` compares exact host keys after `www.` removal, not eTLD+1: `cdn.example.net` on a `example.net` site flags (the recorded standing dissent; design locks the simpler rule).
- Host keys keep ports, so `localhost:18765`-style dev crawls compare port-exactly.

## Restart boundaries

No slow runs: every proof command finishes in seconds to ~1 minute. Units are single-commit-sized; an interrupted pass resumes from the leaf branch diff.

## Credentials / blockers

None. `akrogon status` shows no `Missing:` lines; the design names no credential; no live crawl, paid call or outside write is planned. Grants: none consumed.

## Implementation notes

- 2026-12-01: WebPage subtype list resolved from `schemaorg-current-https.jsonld` (release 30.1) this session: direct subclasses of WebPage as the brief names them, with `MediaGallery` the only direct CollectionPage subtype and `ImageGallery`/`VideoGallery` nested under it — 16 types total in `foreign_host.site_types`.
- 2026-12-01: planned tests committed red at `d521784a06` before any product code, per the test-commit rule; scratch implementation used only for deliberate-break evidence and discarded.
- 2026-12-01 (check.fix round 1, review B F1): D1 corrected — the scheme gate reads `^https?://` case-insensitively (RFC 3986 §3.1 schemes are case-insensitive); a case-sensitive gate suppressed every foreign-host occurrence when a crawl target or schema value carried `HTTP://` uppercase. Non-http(s) inputs stay rejected in any casing. Executable check: the reproduction case `foreign-host compares case-insensitive http(s) schemes` in `schema-values.test.ts`.
- 2026-12-01 (check.fix round 1, review B F2): D3 corrected — the `item` positions check applies only at a `ListItem` inside a `BreadcrumbList` (the brief names BreadcrumbList only); a `ListItem` inside any other list (ItemList carousels) gets no item-position check, while the independent site-owned-type checks on the item node itself still apply. Array-valued `item` is flattened and each entry checked. Executable check: the reproduction cases `foreign-host checks every repeated item value` and `foreign-host checks item positions only inside BreadcrumbList` in `schema-values.test.ts`.
- 2026-12-01 (check.fix round 1, review A F2): D3/D4 refinement — a nested `item` node's identifier/url is counted through exactly one rule: when the node carries a site-owned type, the generic typed walk owns the check and the item-position rule skips it; when untyped, the item-position rule owns it. No occurrence is counted twice. Executable check: the reproduction case `foreign-host counts a typed nested item node once` in `schema-values.test.ts`.
- 2026-12-01: Criterion 1 and the brief's BreadcrumbList positions require the extractor proof to assert the exact string item evidence and exercise the separate nested `item.url` case in the existing `schema-values.test.ts` command.
