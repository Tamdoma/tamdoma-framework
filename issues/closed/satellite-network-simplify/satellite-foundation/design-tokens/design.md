# Design: design-tokens

## Binding decisions, verbatim

### Chart destination (satellite-network-simplify CHART.md)
A fresh satellite network goes from config to deploy-ready through fewer phases, where scripts do all deterministic work and agents only do judgment. A checked-in fixture network with real producers (every site type, a non-hvac geography, depth-2 pages) passes in framework:verify:core. The live satellite reports are resolved by that redesign or by named point fixes inside it. Core stays: operator-supplied identity, real frozen providers, individually built MPA sites, final-byte audit, one human gate, hash-bound deploy, resumable operations.

### design-tokens Q9
Q9 (2026-09-26, operator "9a"): the token script also guarantees non-text contrast: accent vs surface 3:1, onAccent vs accent 4.5:1, accentHover vs surface 3:1, border vs surface 3:1. DCC-SAT-001's closed role set widens by these pairs. Rendered checks on final bytes stay. Reason: recommended, removes an unchecked defect class cheaply.

Agreed findings carried with Q9 (design-tokens.md):
- "a versioned plan script generates tokens from the frozen persona seed and solves every closed pair with margin; tested for repeatability and adverse seeds; tokens before images. Rendered checks stay on final bytes: computed colors, schemes, mobile/desktop, hover/focus states."
- Research: W3C WCAG 2.2 Understanding Contrast (Minimum) and Non-text Contrast (https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html, https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html, read 2026-09-25): text 4.5:1, large text 3:1, UI components, states and focus indicators 3:1 against adjacent colors.

### process-shape Q1, amended by leaf-shape Q33
Q1 (2026-09-25, operator "1a"): adopt the 8-step network shape, migrated piece by piece behind the fixture network; running networks finish on their recorded contract. Reason: recommended option, simplest shape that keeps the core.

Q33 (below) amends Q1's domain step.

### leaf-shape Q32-Q34 (operator 2026-09-26: "Answer is all recommended. Lets go")
- Q32 A: Fable's proposed shape (review-fable D, 10 leaves: fixture-network, research-pools, plan-script, design-tokens, content-batch, satellite-build, satellite-review, blueprint-route, legacy-scoped-style, live-replay) plus B1-B8 from slots/leaf-review-rebuttal-B.md. All ledger writers use one existing atomic ledger-update primitive. The gate-owned C3 envelope carries a per-site review-results section with reviewed build, dist and capture hashes. Renderer version mismatch halts with two resolutions: run the pinned release, or approve and record an upgrade.
- Q33 A: amends Q1's domain step. The plan fixes each site's domain name, the operator approves it with the plan, purchase buys exactly that name or halts for that site, and nothing is rebuilt after the human gate.
- Q34 A: the renderer emits colour only through the checked token variables, including hover, focus and responsive rules and template-supplied CSS. A static test fails on any other colour value. The token script proves every pair, including hover and focus values.

Reason: the smaller split removes the cross-leaf interfaces that caused most gaps, and each B fix closes a failure shown in code.

### Operator constraints
- 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"
- 2026-09-25: subscription only, no API pricing. No phase may call the paid Anthropic API.

## Excluded here
- Fixture harness and shared vocabulary: fixture-network. Persona and slot planning: plan-script.
- (F) The following go to satellite-build:
  - calling the token script in the build, and token-dependent image assets
  - the static colour test over emitted CSS (Q34)
  - the audit's parser choice by ledger version and its call to `checkSatellitePairs`
  - the large-text threshold fix (contrast-core.ts:217-218)
  - #59, the legacy token parser and the tint hero fixture
- (F) No browser-core state capture. Rendered evidence stays page × scheme.
- The legacy route's `finalize/satellite-tokens` model route (design-create-design-system SKILL.md:40, :104-105, :173) stays for legacy networks.
- Non-text pairs for non-satellite design systems. The brand-tokens contract is unchanged.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- There is no auth, no secret and no user-visible flow.
- Tests call the real token script, contrast-core and verify-token-contrast.ts. There is no mocked contrast math.
- The negative and edge cases are criteria 3 and 4.
- Verification is a real invocation of the token CLI on the fixture network.

## Leaf architecture
Cites checked at origin/main 30eb2e894.

**Owned:**
- The token generator module and CLI under `.claude/skills/design-create-design-system/scripts/`. The CLI takes a network root and writes every site's `05-design-system/tokens.yaml`, then stamps it through verify-token-contrast.ts.
- The pair table and its check in contrast-core.ts.
- The fixture-network tokens step and the tests.

**Token API and pair table.** Single producer. satellite-build imports these and cites this section.

```ts
// .claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts
export const SATELLITE_TOKEN_GENERATOR_VERSION: string;
export function generateSatelliteTokens(persona: Persona): string;  // pure, YAML in pattern-tokens-template.yaml shape

// .claude/skills/test-audit-satellite-network/scripts/contrast-core.ts
export type ColourState = 'rest' | 'hover' | 'focus';
export type ColourToken = `surface.${SurfaceRole}` | `text.${'primary' | 'secondary' | 'muted' | 'inverse'}`
  | 'border.default' | `brand.${'accent' | 'accentHover' | 'onAccent'}`;
export interface ColourPair { state: ColourState; use: string; foreground: ColourToken; background: ColourToken; min: 3 | 4.5 }
export const SATELLITE_COLOUR_PAIRS: readonly ColourPair[];  // brief criterion 2, surfaces expanded
export interface PairFinding { scheme: Scheme; pair: ColourPair; ratio: number; required: number }
export function checkSatellitePairs(value: YamlValue): PairFinding[];  // parses strictly, empty when every pair passes
```

- `use` names the rendered element, for example `link`, `button`, `focus-ring`, `divider`. satellite-build maps each emitted colour rule to one `use` and `state`.
- (F) The focus ring colour is `brand.accent`. The template gains no focus colour key.
- Colours are solved in one place and reuse `contrastRatio` (contrast-core.ts:195). There is no second luminance implementation.
- Text pairs come from `surface_foreground` (pattern-tokens-template.yaml:158-161, 183-186), so `link` is `brand.accent` at 4.5:1 through the existing text check.

**Exclusions:**
- No change to semantic-carrier-contract.ts roles. The added pairs are token pairs, not new carrier classes.
- No agent in the token step.
- No audit-core.ts change.

**Dependencies:** blocked by fixture-network (fixture tokens step, persona fixture).
