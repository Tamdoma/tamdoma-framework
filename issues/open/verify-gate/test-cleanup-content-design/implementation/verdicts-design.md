# Verdicts W2-U5: design cluster

Folders: `design-create-components`, `design-create-compositions`, `design-create-design-system`, `design-shape-extraction-batch`, `design-variant-batch`, `design-compose-batch`.
Owned scripts: `test:local-business-coverage`, `test:markdown-field-coverage`, `test:canonical-section-coherence`, `test:composition-rules`, `test:token-contrast`, `test:satellite-tokens`.
`test:stem-sampling` exists in package.json but is not in the owned list and not in `framework:verify:core`; its file was judged anyway (folder rule) and wiring is an I3 proposal.

## Baseline evidence (D12)

Worktree base `23fe386316be7f45e4d79e3eb171c936653a109c`, after `bun install`.

- `bun run test:local-business-coverage` -> exit 0: `Local-business coverage verification passed: 2 positive components, 0 inert components.`
- `bun run test:markdown-field-coverage` -> exit 0: `Markdown field coverage verification passed: positive fixture passed and negative fixtures halted.`
- `bun run test:canonical-section-coherence` -> exit 0: `[PASS] canonical section coherence fixtures verified`
- `bun run test:composition-rules` -> exit 0: `[PASS] composition rules fixtures verified`
- `bun run test:token-contrast` -> exit 0: `[PASS] token-contrast fixtures verified`
- `bun run test:satellite-tokens` -> exit 0: sweep `seeds=1200 combos=36/36`, `[PASS] satellite token generator self-test`
- `bun run test:stem-sampling` -> exit 0: `Stem-sampling verification passed: homepage, about, service-a, location-a, product-a`
- `bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` -> exit 0: `E-commerce coverage verification passed: 12 positive components, 0 negative components.`
- `node .claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` -> ERR_MODULE_NOT_FOUND `ajv/dist/2020` under node. Under bun (the hook runtime `skill-completion.ts` spawns gates with `process.execPath` = bun; `.claude/hooks/tests/verification-gates.test.ts` comment names this) the gate works:
  - same emitted+canonical path on a non-projection yaml -> exit 1 `SATELLITE_TOKEN_SCHEMA_DRIFT`
  - missing `--canonical-path` -> exit 1 naming `--canonical-path`
  - divergent realpaths -> exit 1 `SATELLITE_TOKEN_PATH_DIVERGENCE` (also exercised by verification-gates.test.ts)

## Runner aggregation check (D7/AC3)

Six runners stopped at first failure; five needed conversion, one was single-case.
All conversions follow I2: collect every case, print `FAIL <case> <reason>`, exit 1 on any failure.
Criterion-3 tests added; proofs in I4-D1..I4-D6.

| runner | before | conversion |
|---|---|---|
| verify-local-business-coverage.ts | 4 sequential runFixture calls, threw on first | collect-all over 4 fixtures + inertness case |
| verify-ecommerce-coverage.ts | same shape + 4-case disambiguation loop inside one throw-site | collect-all over 2 fixtures + 4 named disambiguation cases + inertness case |
| verify-markdown-field-coverage.ts | 3 sequential assert calls | collect-all over 3 fixture cases |
| verify-canonical-section-coherence-fixtures.js | assert did process.exit(1) | assert now throws; collectCase wrapper over 8 doc checks + 12 fixtures |
| verify-composition-rules-fixtures.js | same assert+exit | same conversion, 4 doc checks + 6 fixtures |
| verify-token-contrast.ts selfTest | loop returned 1 on first failure | exported runCases collects all, prints FAIL <name> |
| verify-stem-sampling.ts | single-scenario runner | n/a: one case, no list to aggregate; unchanged |
| generate-satellite-tokens.ts selfTest | already collect-all (failures counter, [PASS]/[FAIL] lines) | unchanged |
| verify-satellite-tokens.mjs | single gate call, no case loop | n/a: unchanged |

## Verdict table (D4)

### verify-local-business-coverage.ts (test:local-business-coverage)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|----|------|---------|-----------|----------|----------|--------------|-------|
| LB-1 | scripts/verify-local-business-coverage.ts | keep | data | contract table in kit/contracts.md must carry the marker + the 7 expected columns | | n/a | machine-readable coverage contract |
| LB-2 | same | keep | required-behavior | plb-plumbing-positive: plumbing+homepage+detail pages yield both required ids; complete table does not halt; missing id halts with LOCAL_BUSINESS_COVERAGE_FAILED | | n/a | coverage-injection contract |
| LB-3 | same | keep | required-behavior | plb-plumbing-negative-no-detail: no detail page type -> no required components | | n/a | |
| LB-4 | same | keep | required-behavior | plb-cleaning-negative-industry: out-of-scope industry -> none | | n/a | |
| LB-5 | same | keep | required-behavior | b2b-negative-scope: B2B scope -> none | | n/a | |
| LB-6 | same | keep | required-behavior | negative fixture outputs contain no local-business component ids | | n/a | inertness check |
| LB-7 | same | keep | required-behavior | runner was fail-fast; converted to collect-all | test/coverage-runner-aggregation.test.ts | I4-D1 | conversion proof |

### verify-ecommerce-coverage.ts (unwired; I3 proposal)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|----|------|---------|-----------|----------|----------|--------------|-------|
| EC-1 | scripts/verify-ecommerce-coverage.ts | keep | data | contract table marker + 5 expected columns parsed | | n/a | |
| EC-2 | same | keep | required-behavior | shop-positive: page-type/url-derived component ids, shape injection, dedup, seeded-inventory and product-card-distinct cases, halt message | | n/a | 12 required ids |
| EC-3 | same | keep | required-behavior | shop-negative: no e-commerce page types -> empty outputs | | n/a | |
| EC-4 | same | keep | required-behavior | functional /cart/ -> cart ids | | n/a | URL pattern is the contract |
| EC-5 | same | keep | required-behavior | functional /checkout/ -> checkout steps | | n/a | |
| EC-6 | same | keep | required-behavior | functional /account/ -> trust bar only | | n/a | |
| EC-7 | same | keep | required-behavior | functional /shipping/ -> trust bar only | | n/a | |
| EC-8 | same | keep | required-behavior | shop-negative produces no e-commerce ids | | n/a | inertness |
| EC-9 | same | keep | required-behavior | runner was fail-fast; converted to collect-all | test/coverage-runner-aggregation.test.ts | I4-D2 | conversion proof |

### verify-markdown-field-coverage.ts (test:markdown-field-coverage)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|----|------|---------|-----------|----------|----------|--------------|-------|
| MF-1 | scripts/verify-markdown-field-coverage.ts | keep | required-behavior | positive-component-map passes with zero findings | | n/a | |
| MF-2 | same | keep | required-behavior | negative-missing-markdown-fields: writer-content component without markdownFields -> MARKDOWN_FIELD_COVERAGE_FAILED | | n/a | expected_halt is a named contract code (D6) |
| MF-3 | same | keep | required-behavior | negative-unrendered-markdown-field: declared field absent from component markup -> halt | | n/a | |
| MF-4 | same | keep | required-behavior | runner was fail-fast; converted to collect-all | test/coverage-runner-aggregation.test.ts | I4-D3 | conversion proof |

### verify-stem-sampling.ts (test:stem-sampling; script exists, not in chain)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|----|------|---------|-----------|----------|----------|--------------|-------|
| SS-1 | scripts/verify-stem-sampling.ts | keep | data | stem-sampling contract block (marker + yaml) parsed from whole-skill-default.md with fixed semantics | | n/a | contract pinned by marker |
| SS-2 | same | keep | required-behavior | sampled unit ids from handoff/frontmatter/manifest stem order equal authored expected list | | n/a | expected.json authored, not derived (D5) |
| SS-3 | same | keep | n/a | single scenario; aggregation n/a | | n/a | unchanged |

### verify-canonical-section-coherence-fixtures.js (test:canonical-section-coherence)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|----|------|---------|-----------|----------|----------|--------------|-------|
| CC-D1 | scripts/verify-canonical-section-coherence-fixtures.js | keep | data | composition-validator.md documents HALT: CANONICAL_VARIANT_UNKNOWN | | n/a | halt-code docs parity |
| CC-D2 | same | keep | data | canonical-data-sources.md documents default + <service-slug> variants for county-grouped-cities | | n/a | variant catalog is the contract |
| CC-D3 | same | keep | data | composition-validator documents related-page-routes | | n/a | |
| CC-D4 | same | keep | data | validator documents HALT: CANONICAL_FRAMING_LITERAL | | n/a | |
| CC-D5 | same | keep | data | validator documents HALT: CTA_TERMINAL_MISSING | | n/a | |
| CC-D6 | same | keep | data | validator documents HALT: GEO_SURFACE_MULTIPLE | | n/a | |
| CC-D7 | same | keep | data | validator documents HALT: ORPHAN_SECTION | | n/a | |
| CC-D8 | same | keep | data | validator documents HALT: BACKGROUND_PARITY | | n/a | |
| CC-F1 | same | keep | required-behavior | positive-local-business: coherent canonical composition passes | | n/a | |
| CC-F2 | same | keep | required-behavior | positive-related-page-routes passes | | n/a | |
| CC-F3 | same | keep | required-behavior | related-page-routes-default-variant-negative -> CANONICAL_VARIANT_UNKNOWN | | n/a | |
| CC-F4 | same | keep | required-behavior | links-empty-negative -> CANONICAL_LINKS_EMPTY | | n/a | empty canonical links halted |
| CC-F5 | same | keep | required-behavior | media-empty-negative -> CANONICAL_MEDIA_MANIFEST_EMPTY | | n/a | |
| CC-F6 | same | keep | required-behavior | framing-missing-negative -> CANONICAL_FRAMING_MISSING | | n/a | |
| CC-F7 | same | keep | required-behavior | framing-literal-negative -> CANONICAL_FRAMING_LITERAL | | n/a | literal props where canonical binding required |
| CC-F8 | same | keep | required-behavior | framing-unresolved-negative -> CANONICAL_FRAMING_MISSING | | n/a | variant not in unitSpecBlocks |
| CC-F9 | same | keep | security | unsafe-manifest-path-negative -> PATH_SAFETY | | n/a | traversal blocked |
| CC-F10 | same | keep | security | unsafe-manifest-external-url-negative -> PATH_SAFETY | | n/a | protocol injection blocked |
| CC-F11 | same | keep | security | unsafe-manifest-public-path-negative -> PATH_SAFETY | | n/a | manifest path must stay under /.spec/ |
| CC-F12 | same | keep | required-behavior | variant-unknown-negative -> CANONICAL_VARIANT_UNKNOWN | | n/a | |
| CC-AGG | same | keep | required-behavior | runner was fail-fast (process.exit on first assert); converted to collect-all | test/aggregation.test.ts | I4-D4 | conversion proof |

### verify-composition-rules-fixtures.js (test:composition-rules)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|----|------|---------|-----------|----------|----------|--------------|-------|
| CR-D1 | scripts/verify-composition-rules-fixtures.js | keep | data | validator documents HALT: CTA_TERMINAL_MISSING | | n/a | docs parity |
| CR-D2 | same | keep | data | validator documents HALT: GEO_SURFACE_MULTIPLE | | n/a | |
| CR-D3 | same | keep | data | validator documents HALT: ORPHAN_SECTION | | n/a | |
| CR-D4 | same | keep | data | validator documents HALT: BACKGROUND_PARITY | | n/a | |
| CR-F1 | same | keep | required-behavior | positive composition passes all four rules | | n/a | |
| CR-F2 | same | keep | required-behavior | cta-terminal-negative -> CTA_TERMINAL_MISSING | | n/a | |
| CR-F3 | same | keep | required-behavior | conditional-cta-negative -> CTA_TERMINAL_MISSING | | n/a | conditional terminal does not count |
| CR-F4 | same | keep | required-behavior | geo-surface-multiple-negative -> GEO_SURFACE_MULTIPLE | | n/a | |
| CR-F5 | same | keep | required-behavior | orphan-section-negative -> ORPHAN_SECTION | | n/a | written section unmapped |
| CR-F6 | same | keep | required-behavior | background-parity-negative -> BACKGROUND_PARITY | | n/a | |
| CR-AGG | same | keep | required-behavior | runner was fail-fast; converted to collect-all | test/aggregation.test.ts | I4-D5 | conversion proof |

### verify-token-contrast.ts (test:token-contrast)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|----|------|---------|-----------|----------|----------|--------------|-------|
| TC-1 | scripts/verify-token-contrast.ts | keep | required-behavior | unstamped-valid -> CONTRAST_VERIFIED_STALE | | n/a | stamp-required contract |
| TC-2 | same | keep | required-behavior | stamp-valid exit 0; verify-stamped passes | | n/a | stamp/verify round trip |
| TC-3 | same | keep | required-behavior | missing-surface-foreground-role -> CONTRAST_SURFACE_FOREGROUND | | n/a | WCAG role contract |
| TC-4 | same | keep | required-behavior | palette-edited-after-stamp -> CONTRAST_VERIFIED_STALE | | n/a | digest detects drift |
| TC-5 | same | keep | required-behavior | stamp-refuses-broken and stamp-refuses-failing-pair refuse bad tokens | | n/a | no stamping an invalid file |
| TC-6 | same | keep | required-behavior | stamp-edited restamps; verify-restamped passes | | n/a | |
| TC-7 | same | keep | required-behavior | verify-refuses-failing-pair (4.4 < 4.5) -> halt | | n/a | |
| TC-8 | same | keep | required-behavior | stamp/verify-operator-tooling accepts client_fonts block | | n/a | typography contract |
| TC-9 | same | keep | required-behavior | selfTest loop was fail-fast; converted to exported collect-all runCases | test/token-contrast-runner.test.ts | I4-D6 | conversion proof |
| TC-10 | same | keep | required-behavior | stampTokensFile throws TOKEN_CONTRACT_FAILED on contract failure | | n/a | consumer: site-dist.ts render pipeline |

### generate-satellite-tokens.ts --self-test (test:satellite-tokens)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|----|------|---------|-----------|----------|----------|--------------|-------|
| GT-1 | scripts/generate-satellite-tokens.ts | keep | data | same persona -> byte-identical yaml | | n/a | determinism requirement, not a snapshot (D6 keeps: named contract) |
| GT-2 | same | keep | data | meta.version equals generator version; no timestamps | | n/a | version stamp contract |
| GT-3 | same | keep | required-behavior | parseContrastTokens + loadSatelliteTokens accept output; checkSatellitePairs empty | | n/a | consumers own loaders |
| GT-4 | same | keep | required-behavior | stamp then verify round-trip via verify-token-contrast.ts | | n/a | |
| GT-5 | same | keep | required-behavior | 4 named fixture personas all derive light | | n/a | acceptance criterion 6 named in code |
| GT-6 | same | keep | required-behavior | negative: accent 2.9 vs card caught | | n/a | expected pair tuple named |
| GT-7 | same | keep | required-behavior | negative: onAccent 4.4 vs accent caught | | n/a | |
| GT-8 | same | keep | required-behavior | negative: accentHover 4.4 vs elevated caught | | n/a | |
| GT-9 | same | keep | required-behavior | negative: onAccent 4.4 vs accentHover caught | | n/a | |
| GT-10 | same | keep | required-behavior | negative: missing border.default caught | | n/a | schema layer |
| GT-11 | same | keep | required-behavior | sweep seeds >= 1000 | | n/a | generation-time contract |
| GT-12 | same | keep | required-behavior | sweep 36/36 archetype x temperament combos | | n/a | |
| GT-13 | same | keep | required-behavior | sweep covers light/dark/both | | n/a | |
| GT-14 | same | keep | required-behavior | sweep hues span yellow + cyan bands | | n/a | |
| GT-15 | same | keep | required-behavior | unique meta.name per persona | | n/a | |
| GT-16 | same | keep | required-behavior | smallest margin >= SATELLITE_CONTRAST_MARGIN | | n/a | every derived palette clears WCAG+margin |
| GT-AGG | same | keep | n/a | already collect-all; unchanged | | n/a | |

### verify-satellite-tokens.mjs (gate script; consumer = verification-gates.json)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|----|------|---------|-----------|----------|----------|--------------|-------|
| SV-1 | scripts/verify-satellite-tokens.mjs | keep | data | emitted tokens path must realpath-equal the canonical 05-design-system path, else SATELLITE_TOKEN_PATH_DIVERGENCE | | n/a | consumer: verification-gates.json gate satellite-tokens-schema; exercised by verification-gates.test.ts |
| SV-2 | same | keep | required-behavior | same path falls through to schema validation via loadSatelliteTokens | | n/a | satellite-tokens.schema.json is the named contract |
| SV-3 | same | keep | required-behavior | missing flag refusals name the flag + code | | n/a | |
| SV-4 | same | keep | required-behavior | node ESM cannot resolve ajv/dist/2020 (known, named in verification-gates.test.ts); bun runtime resolves it | | n/a | no repair here: the offending import lives in workspaces/seo/satellite-network (other leaf) and the gate contract is bun |

### Fixture/data files (all keep as inputs)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|----|------|---------|-----------|----------|----------|--------------|-------|
| FX-1 | design-create-components/kit/fixtures/** | keep | required-behavior | live inputs consumed by the four component verifiers | | n/a | authored expected answers |
| FX-2 | design-create-compositions/kit/fixtures/** (19 files) | keep | required-behavior | live inputs for the two .js verifiers | | n/a | authored expectedHalt fields |
| FX-3 | design-create-components/scripts/lib/coverage-verifier-helpers.ts | keep | required-behavior | shared parser/assert helpers used by 3 verifiers | | n/a | helper, not a check |
| NT-1 | design-shape-extraction-batch | no-test-files | n/a | git ls-files shows SKILL.md only | | n/a | D10 |
| NT-2 | design-variant-batch | no-test-files | n/a | git ls-files shows SKILL.md only | | n/a | D10 |
| NT-3 | design-compose-batch | no-test-files | n/a | git ls-files shows SKILL.md only | | n/a | D10 |

## Old->new proof mapping (D5)

| removed/changed | replacement proof | landed |
|---|---|---|
| local-business sequential-throw main | collect-all results loop + FAIL <case> lines; aggregation test names two seeded failures | this commit |
| ecommerce sequential-throw main + inner disambiguation loop | collect-all over 7 named cases; same test | this commit |
| markdown-field sequential asserts | collect-all over 3 fixture cases; same test | this commit |
| coherence assert->process.exit(1) | collectCase wrapper over 20 cases | this commit |
| composition-rules assert->process.exit(1) | collectCase wrapper over 10 cases | this commit |
| token-contrast selfTest return-on-first-failure | exported runCases collect-all + FAIL <name> lines | this commit |

## Seeded-break records (I4)

### I4-D1 - verify-local-business-coverage aggregation

- check: main fixture loop
- guard: every failing fixture is named and exit is non-zero
- break: required_component_ids flipped to ["bogus-component"] in plb-plumbing-positive and b2b-negative-scope expected.json (copied tree under .temp/i4)
- red-cmd: `bun .temp/i4/lb/scripts/verify-local-business-coverage.ts` (pre-conversion script + broken fixtures)
- red-output: exit 1 with `plb-plumbing-positive required_component_ids mismatch` stack; b2b-negative-scope never evaluated
- green-cmd: `bun test ./.claude/skills/design-create-components/test/coverage-runner-aggregation.test.ts`
- green-output: `(pass) verify-local-business-coverage names two failing fixtures and exits non-zero` - output contains `FAIL plb-plumbing-positive` and `FAIL b2b-negative-scope`, status 1

### I4-D2 - verify-ecommerce-coverage aggregation

- check: main fixture loop
- guard: both broken fixtures named, non-zero exit
- break: required_component_ids -> ["bogus-component"] in shop-positive and shop-negative
- red-cmd: `bun .temp/i4/ec/scripts/verify-ecommerce-coverage.ts` (pre-conversion)
- red-output: exit 1 with `shop-positive required_component_ids mismatch` stack; shop-negative never evaluated
- green-cmd: same aggregation test file
- green-output: `(pass) verify-ecommerce-coverage names two failing fixtures and exits non-zero` - both FAIL lines, status 1

### I4-D3 - verify-markdown-field-coverage aggregation

- check: sequential assert calls
- guard: both broken fixtures named, non-zero exit
- break: expected_halt -> "BOGUS" in the two negative fixtures
- red-cmd: `bun .temp/i4/mf/scripts/verify-markdown-field-coverage.ts` (pre-conversion)
- red-output: exit 1 with `negative-missing-markdown-fields.json halt mismatch: expected BOGUS`; negative-unrendered-markdown-field.json never evaluated
- green-cmd: same aggregation test file
- green-output: `(pass) verify-markdown-field-coverage names two failing fixtures and exits non-zero` - both FAIL lines, status 1

### I4-D4 - canonical-section-coherence aggregation

- check: sequential assertFixture/assert calls ending in process.exit(1)
- guard: both broken fixtures named, non-zero exit
- break: expectedHalt -> "BOGUS" in links-empty-negative and media-empty-negative
- red-cmd: `node .temp/i4/co/scripts/verify-canonical-section-coherence-fixtures.js` (pre-conversion)
- red-output: exit 1 with `[FAIL] links-empty-negative should assert BOGUS`; media-empty-negative never evaluated
- green-cmd: `bun test ./.claude/skills/design-create-compositions/test/aggregation.test.ts`
- green-output: `(pass) canonical-section-coherence names two failing fixtures and exits non-zero` - both FAIL lines, status 1

### I4-D5 - composition-rules aggregation

- check: sequential assertFixture/assert calls
- guard: both broken fixtures named, non-zero exit
- break: expectedHalt -> "BOGUS" in cta-terminal-negative and orphan-section-negative
- red-cmd: `node .temp/i4/cr/scripts/verify-composition-rules-fixtures.js` (pre-conversion)
- red-output: exit 1 with `[FAIL] cta-terminal-negative should assert BOGUS, got CTA_TERMINAL_MISSING: /about/`; orphan-section-negative never evaluated
- green-cmd: same aggregation test file
- green-output: `(pass) composition-rules names two failing fixtures and exits non-zero` - both FAIL lines, status 1

### I4-D6 - token-contrast selfTest aggregation

- check: selfTest case loop (return 1 on first failure)
- guard: both seeded failing cases named, non-zero exit
- break: flipped two expected statuses (stamp-valid 0->1, stamp-refuses-broken 1->0) on a copy of the pre-conversion script
- red-cmd: `bun scripts/.temp-old-token-contrast.ts --self-test` (pre-conversion copy)
- red-output: `stamp-valid: expected exit 1, got 0` then exit 1; stamp-refuses-broken never evaluated
- green-cmd: `bun test ./.claude/skills/design-create-design-system/test/token-contrast-runner.test.ts`
- green-output: `(pass) runCases names two seeded failing cases and returns non-zero` - FAIL seeded-fail-a and FAIL seeded-fail-b, status 1

## package.json changes

Owned lines edited: `test:local-business-coverage`, `test:canonical-section-coherence`, `test:token-contrast` - each appended `&& bun test ./<aggregation test>` so criterion-3 proofs are wired. `test:markdown-field-coverage`, `test:composition-rules`, `test:satellite-tokens` unchanged. Everything else is an I3 proposal in pkg-proposals-design.md.

## Commands run (brief section 7)

- `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity` -> 17 pass / 0 fail
- `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run contracts:verify` -> `contracts: ok` (pre-existing warnings in backlink-portfolio docs, untouched)
- `bun run skills:scan` -> compliant=92, failures=0
- `bun run hooks:verify:core` -> green
- `bunx tsc` over all touched .ts files -> 0 errors
- `bunx biome lint` over the three touched folders -> no findings on new/changed code
