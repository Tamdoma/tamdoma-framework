# Seeded Issue

## User Intent Snapshot

- **Requested change:** Add an objective, non-blocking code-quality advisory lens (slop, DRY regression, complexity/elegance, maintainability, execution-speed bottlenecks) to the `implement-issue` and `check-issue` skills, in both global skill mirrors (`~/.claude/skills/` and `~/.codex/skills/`).
- **Outcome sought:** Every implementation and every contract review emits a standardized advisory quality report measured against published, primary-source thresholds, clearly separated from merge-readiness; the operator decides per item whether to order a fix.
- **Why this matters now:** A live review (motion-driver-coverage) shipped a merge-ready implementation containing five measurable quality regressions that the contract review had no mandate to surface; they were found only because the operator requested an ad-hoc quality pass mid-review.
- **Decision trigger:** Operator wants an objective measurement baseline — numbers and named standards, not reviewer taste — so advisory findings are reproducible across Claude and Codex reviewers and across the TypeScript/JavaScript/HTML/CSS/Python surfaces the portfolio spans.

## Observed Symptom

A contract review can verify every plan item, every regression checklist line, and full framework verification green, and still hand the operator merge-ready code containing: a constant defined but re-inlined as a string literal elsewhere in the same file (DRY miss), a 62-line file that is a 100% clone of its sibling after an identifier rename, a 151-line function with ~61 decision points (several times published complexity thresholds), exported contract constants no consumer reads or parity-checks, and a re-parse-per-comparison hot loop. None of these violated the implementation plan, so neither the implementer nor either reviewer had any contract obligation to report them. The operator learned of them only by explicitly asking for a quality pass after the review had already composed merge-ready.

## Expected Behavior

Both skills carry a defined, objective, non-blocking quality lens:

- `implement-issue` runs a quality self-check against the standards before declaring implementation complete, and records the measured results (or justified exceedances) in the implementation artifacts.
- `check-issue` measures the implementation surface against the same standards and emits an "Advisory (non-blocking)" block inside the reviewer's own `## Review Addendum` subsection — prose bullets, never unchecked `- [ ]` items, so the advisory can never flip phase composition to `C-fix` or gate `D-merge`.
- Advisory findings cite the metric, the measured value, the published threshold, the primary source, and the smallest suggested remedy; the operator opts into fixes explicitly.

## Violated Intent

The check-issue review contract already prioritizes "unnecessary net complexity growth" and convention drift, but supplies no measurement standard, so the judgment is subjective, unreproducible between the two reviewer agents, and silently skippable. The implement-issue contract has no quality self-check at all. The framework's own philosophy (deterministic, evidence-on-disk verification everywhere) stops one layer short of code-quality attributes.

## Why This Is Systemic

The gap lives in the shared skill contracts, not in any one issue: every issue reviewed under the current `check-issue`/`implement-issue` text has the same blind spot, in both the Claude and Codex mirror copies. The motion-driver-coverage findings are one instance of a class the contracts structurally cannot catch.

## Broken Systemic Contract

The implement/check skill pair promises the operator a complete picture of implementation health before the `D-merge` decision, but defines "health" only as plan conformance plus suite greenness. Quality attributes with published, objective, tool-free measurement procedures (duplication density, cyclomatic/cognitive complexity, maintainability index bands, dead exports, perf budgets) are outside the promise, so measurable regressions ship without the operator ever being offered the choice.

## Scope Of The Problem

- `~/.claude/skills/implement-issue/SKILL.md` and `~/.codex/skills/implement-issue/SKILL.md`
- `~/.claude/skills/check-issue/SKILL.md` and `~/.codex/skills/check-issue/SKILL.md`
- Each pair exists as two mirrored global copies that must stay in lockstep, differing only by Claude↔Codex role swaps (same mirror rule `consult-issue` already documents).

## Recommended Direction

Add a shared "Advisory Quality Standards" section to both skills defining the dimensions, the objective measure for each, the published threshold, the primary source, and a tool-free measurement procedure. Every threshold below was verified against a primary source during the 2026-07-12 research pass; the fetch status of each source is recorded in `## Grounding Anchors` and every caveat in `## Doc/Code Tensions`.

### Tier 1 — Core cross-language standards (apply to every changed surface)

| # | Dimension | Objective measure | Published threshold | Primary source |
|---|---|---|---|---|
| 1 | Complexity | Cyclomatic complexity per function (decision points + 1) | **≤ 10**; **11–15 only with written justification**; > 15 flag | McCabe (1976), IEEE TSE; NIST SP 500-235 §2.5 |
| 2 | Readability | Cognitive complexity per function (SonarSource metric) | **≤ 15** (default; C/C++/Obj-C band is 25) | SonarSource *Cognitive Complexity* whitepaper; `eslint-plugin-sonarjs` rule default "15" |
| 3 | Nesting | Maximum block nesting depth | **≤ 4** (ESLint `max-depth` default); **≤ 3** aspirational | ESLint `max-depth`; Linux kernel coding style ("more than 3 levels… you're screwed") |
| 4 | Function size | Physical lines per function body | **≤ 50** (ESLint `max-lines-per-function` default); Clean Code / Metz aspire far lower | ESLint `max-lines-per-function`; Martin *Clean Code* Ch.3; Sandi Metz Rules |
| 5 | Signature width | Parameters per function | **≤ 3** (ESLint `max-params` default); > 3 "requires very special justification" | ESLint `max-params`; Martin *Clean Code* Ch.3 |
| 6 | DRY | Duplicated-lines density on the **changed/new** surface, **and** block-level clone families | **< 3%** density (SonarQube "Sonar way" new-code gate); **every clone family ≥ 100 tokens / ≥ 10 lines is reported individually even when density passes**; zero re-inlined single-source constants | SonarQube quality-gate + metric definitions; calibration run 2 (density 1.5–1.9% passed while three clone families exceeded the block definition) |
| 7 | Maintainability | Maintainability Index (rebased 0–100: Halstead Volume + Cyclomatic + LOC) | **0–9 red**, **10–19 yellow**, **20–100 green**; flag any function that lands red, or drops a band vs. its pre-change sibling | Microsoft Visual Studio code-metrics docs (fetched live) |
| 8 | Slop — dead code | Unused exports, unused files, unused deps introduced by the change; **plus dead representable states** (schema CHECK values / type-union members no code path ever produces) | **0** unused exports (zero-tolerance; knip / ts-prune convention); dead representable states reported with a keep-or-drop decision ask | knip; ts-prune (archived, defers to knip); calibration run 2 (`'expired'` status representable in CHECK + two unions, never produced) |
| 9 | Slop — churn/clones | Copy/pasted lines vs. moved (refactored) lines; lines re-edited < 2 weeks after landing; single-call-site abstractions; comments that lose no information when deleted | Duplication growth must not exceed refactor movement; no single-use abstraction without a named future consumer; no information-free comments | GitClear *AI Copilot Code Quality* (2024/2025); Nagappan & Ball relative-churn (MSR 2005) |
| 10 | Elegance | Beck's four rules of simple design + Ousterhout red-flag scan | Pass/fail per Beck rule (passes tests → reveals intent → no duplication → fewest elements); zero Ousterhout red flags (shallow module, information leakage, pass-through method, repetition, vague name, comment-repeats-code, …) | Kent Beck (via Fowler *BeckDesignRules*); Ousterhout *A Philosophy of Software Design* |
| 11 | Execution speed | Measured wall time vs. a declared budget, regression-pinned by a timing fixture; hot-loop scan for loop-invariant recomputation (LICM) and re-parsing inside nested loops | Budget declared per gate/script (host precedent: 30000 ms gate budgets + timing fixtures); no unbounded nested-loop recomputation of pure functions; hoist loop invariants | Host-codebase precedent; loop-invariant code motion (classic compiler optimization) |

### Tier 2 — Language-specific bands (apply the row that matches the changed file type)

**Python**

| Measure | Threshold | Source |
|---|---|---|
| Line length (code / comments) | **79 / 72** (PEP 8 hard); **99** by team agreement; Ruff formatter default **88** | PEP 8; Ruff settings |
| Cyclomatic complexity (`flake8 --max-complexity`, `mccabe`) | Off by default; set **10** (McCabe) | flake8 / mccabe |
| Radon cyclomatic rank | **A 1–5**, **B 6–10**, **C 11–20**, **D 21–30**, **E 31–40**, **F 41+** — flag C+ | Radon commandline docs |
| Radon maintainability rank | **A 100–20**, **B 19–10**, **C 9–0** — flag B/C | Radon commandline docs |

**CSS**

| Measure | Threshold | Source |
|---|---|---|
| Duplicate selectors / properties / custom-props / `@import` / keyframes | Disallowed (stylelint recommended: `no-duplicate-selectors`, `declaration-block-no-duplicate-properties`, …) | stylelint recommended config |
| Descending specificity | Disallowed (`no-descending-specificity`) | stylelint |
| Specificity trend | Specificity Graph should trend upward, not spike; avoid IDs; keep specificity low (qualitative — no built-in numeric ceiling; optional `selector-max-specificity`, e.g. `"0,3,0"`) | Harry Roberts / CSS Wizardry |

**HTML / accessibility** (automated-checkable subset only)

| Measure | Threshold / level | Source |
|---|---|---|
| Images have text alternative | WCAG **1.1.1 Level A** (axe `image-alt`) | W3C WCAG 2.2; axe-core |
| Form inputs have labels | WCAG **4.1.2 Level A** (axe `label`) | axe-core |
| Non-empty title; root `lang` | WCAG **2.4.2 / 3.1.1 Level A** (axe `document-title`, `html-has-lang`) | axe-core |
| Color contrast | WCAG **1.4.3 Level AA**: **4.5:1** normal, **3:1** large (≥ 18pt / 14pt bold) | WCAG 2.2; axe `color-contrast` |
| Single `h1`; landmark structure | axe **Best Practice** (NOT a WCAG A/AA failure — label as best-practice, not conformance) | axe-core |

**Web performance (JS/HTML/CSS runtime)** — measure at the 75th percentile

| Measure | Threshold | Source |
|---|---|---|
| LCP / INP / CLS | Good **≤ 2.5 s / ≤ 200 ms / ≤ 0.1**; Poor **> 4.0 s / > 500 ms / > 0.25** | web.dev Core Web Vitals |
| Critical-path budget | **~170 KB** total compressed (slow-3G baseline); JS slice **100 KB** (slow-3G), TTI 5 s | web.dev performance budget |
| Lighthouse score | **≥ 85 / 100** | web.dev |

### Skill-integration shape

- **Measurement procedure without new dependencies:** every Tier-1 count is computable with tools the skills already use — line counts, decision-point counts via pattern search (`if|for|while|case|catch|&&|\|\||?`), clone detection via normalized diff of sibling files, unused-export detection via cross-reference search, single-call-site detection via call-site count. Name optional external analyzers (`jscpd`, ESLint `complexity`/`max-depth`/`max-lines-per-function`/`max-params`, `eslint-plugin-sonarjs`, `knip`/`ts-prune`, `stylelint`, `axe-core`, `ruff`/`radon`) as **upgrades, not requirements**.
- **Severity calibration (advisory-internal, never phase-affecting):** *high* = past the hard threshold with no justification (e.g. cyclomatic > 15, MI red, unused export, ≥ 1 full-file clone); *medium* = between soft and hard band (cyclomatic 11–15, cognitive 16–25, nesting 5, single-call-site abstraction); *low* = aspirational miss (function 51–80 lines, information-free comment). Severity orders the advisory bullets; it never maps to `C-fix`.
- **check-issue:** a post-findings advisory pass over the changed surface; results recorded as an "Advisory (non-blocking)" prose block inside the reviewer's own subsection plus a one-line Addendum Log mention. Hard rule: advisory items are never checklist items, never affect phase composition, never block `D-merge`.
- **implement-issue:** a pre-completion self-check against the same tables; measured exceedances either fixed or recorded with a one-line justification so the reviewer inherits the numbers instead of re-deriving them.
- **Lockstep rule:** all four files updated in one pass; the Claude and Codex copies of each skill may differ only by role swaps.

Worked examples available as calibration evidence:

1. **motion-driver-coverage review advisory** (five findings: inlined `prefers-reduced-motion` literal beside its own constant; 62/62-line wrapper clone consistent with host per-skill-wrapper precedent; 151-line/61-decision-point function; two exported constants with no consumer and no parity check; selector re-parse inside candidate×terminal×driver loops bounded by timing fixtures).
2. **payments-stripe-billing review advisory** (tamdoma-portal, 2026-07-12; first live run of this standard, ~5,170-line changed surface, contract review clean). Seven measured items, severity-ordered, none blocking: dead export whose exact logic was re-inlined at its one would-be call site (the same failure class as example 1, reproduced on a fresh surface); 261-line/≈CC-25 and 214-line/≈CC-21 handler functions past the 10/15/50 ceilings; three SQL clone families each over the ≥ 100-token/10-line block definition while overall density (≈1.5–1.9%) passed the < 3% gate; a schema/type-union state (`'expired'`) representable but never produced; an internal-only `export`; a deliberate `max_concurrency = 1` consumer with no declared timing budget; plus positive elegance notes (deep-module extraction, pure projection functions) proving the lens reports both directions. Run confirmations: the severity bands (high = hard-threshold breach, medium = soft band, low = aspirational) composed cleanly into an operator opt-in list; the advisory block format inside the reviewer's own subsection coexisted with a clean blocking verdict without touching phase composition.

## Acceptance Criteria

- Both `check-issue` copies define the Tier-1 + Tier-2 advisory standards tables (dimensions, measures, thresholds, sources) and the non-blocking capture format inside the reviewer's own subsection.
- Both `implement-issue` copies define the pre-completion self-check against the same tables and where its results are recorded.
- The advisory lens is structurally incapable of changing phase composition: no unchecked checkbox format, explicit "no bearing on merge readiness" wording, `D-merge` gating text untouched.
- The four files differ pairwise only by Claude↔Codex role swaps.
- A review run over a known-regression surface (worked example 1 or 2) reproduces its findings with metric, measured value, threshold, and source cited; block-level clones are reported even when duplication density passes the < 3% gate, and dead representable states are reported alongside dead exports.
- Advisory output selects the correct Tier-2 band for the changed file's language and does not label axe best-practice rules as WCAG conformance failures.

## Constraints And Exclusions

- Advisory findings must never route an issue to `C-fix`, block `C-ready`, or gate `D-merge`; operator opt-in is the only path from advisory to required fix.
- No mandatory new tooling or dependencies in the measurement procedure; external analyzers are optional upgrades.
- Do not relitigate the existing blocking review contract (missed contract items, regressions, overscope, convention drift stay blocking exactly as today).
- Do not add the advisory lens to other lifecycle skills (`consult-issue`, `merge-issue`, `seed-issue`) in this issue.
- Local cleanup of the motion-driver-coverage advisory findings themselves is out of scope here; it is operator-optional follow-up on that issue.
- Cite thresholds at their exact published precision — do not round the ~170 KB critical-path figure into a "gzipped JS" budget, and do not conflate the Visual Studio rebased Maintainability Index with the unbounded SEI/Oman-Hagemeister original.

## Sanitized Evidence Summary

During a two-reviewer contract review that composed merge-ready, an operator-requested ad-hoc quality pass over the same surface produced five objective, threshold-cited regressions (DRY re-inline, 100% sibling-file clone, function at several multiples of published complexity thresholds, dead exported constants, hot-loop re-parsing) — none reportable under the existing review contract because none violated the implementation plan. The review workflow measures plan conformance deterministically but leaves quality attributes with published objective standards unmeasured and unreported.

## Grounding Anchors

Skill surfaces to edit:

- `issues/config.yaml`
- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/check-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`

Primary sources (fetched live and quoted verbatim during the 2026-07-12 research pass):

- `https://learn.microsoft.com/en-us/visualstudio/code-quality/code-metrics-maintainability-index-range-and-meaning` — MI formula + 0-9/10-19/20-100 bands
- `https://eslint.org/docs/latest/rules/max-depth` — default 4
- `https://eslint.org/docs/latest/rules/max-lines-per-function` — default 50
- `https://eslint.org/docs/latest/rules/max-params` — default 3
- `https://github.com/SonarSource/eslint-plugin-sonarjs/blob/master/docs/rules/cognitive-complexity.md` — "Default is 15"
- `https://docs.sonarsource.com/sonarqube-server/9.9/user-guide/metric-definitions/` — duplication block = 100 tokens / 10 lines; density formula
- `https://www.gitclear.com/coding_on_copilot_data_shows_ais_downward_pressure_on_code_quality` — churn = reverted/updated < 2 weeks; "double in 2024"
- `https://www.gitclear.com/ai_assistant_code_quality_2025_research` — clone growth 8.3%→12.3%, moved code 25%→<10%, 211M lines
- `https://martinfowler.com/bliki/BeckDesignRules.html` — Beck's four rules, priority order
- `https://web.dev/articles/defining-core-web-vitals-thresholds` — LCP 2.5/4.0 s, INP 200/500 ms, CLS 0.1/0.25
- `https://web.dev/articles/your-first-performance-budget` — 170 KB total / 100 KB JS / Lighthouse ≥ 85
- `https://stylelint.io/user-guide/rules/` — recommended duplicate/specificity rule set
- `https://csswizardry.com/2014/10/the-specificity-graph/` — specificity trend guidance
- `https://peps.python.org/pep-0008/` — 79 / 72 / 99 line lengths
- `https://docs.astral.sh/ruff/settings/#line-length` — Ruff default 88
- `https://flake8.pycqa.org/en/latest/user/options.html` — flake8 default 79, max-complexity off by default
- `https://radon.readthedocs.io/en/latest/commandline.html` — Radon CC ranks A–F, MI ranks A/B/C
- `https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html` — SC 1.1.1 Level A
- `https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md` — axe rule IDs + WCAG mapping + best-practice flags
- `https://en.wikipedia.org/wiki/Cyclomatic_complexity` — McCabe 10 / NIST 15

Primary sources cited from canonical location but not byte-fetched this pass (binary PDF, JS shell, 403, or book):

- `https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication500-235.pdf` §2.5 — NIST 10/15 wording (PDF binary; corroborated across three transcriptions)
- `https://www.literateprogramming.com/mccabe.pdf` — McCabe 1976 original 10 limit
- `https://web.stanford.edu/~ouster/cgi-bin/book.php` — Ousterhout *APOSD* (deep modules, red flags, define-errors-out-of-existence)
- `https://gist.github.com/wojteklu/73c6914cc446146b8b533c0988cf8d29` + `https://blog.cleancoder.com/uncle-bob/2014/05/08/SingleReponsibilityPrinciple.html` — Martin *Clean Code* / SRP
- `https://thoughtbot.com/blog/sandi-metz-rules-for-developers` (403 to fetcher) — Metz's four rules (100-line class / 5-line method / 4 params / 1 view ivar)
- `https://www.microsoft.com/en-us/research/publication/use-of-relative-code-churn-measures-to-predict-system-defect-density/` — Nagappan & Ball, 89.0% fault-prone discrimination
- `https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html` — WCAG 1.4.3 exact ratios

## Doc/Code Tensions

- **Maintainability Index scale conflation.** The Visual Studio rebased 0–100 bands (0-9/10-19/20-100) are Microsoft-specific; the original SEI/Oman-Hagemeister MI is unbounded (171 → negative) with different "≥85 good" bands. The skill must name which scale it uses (Visual Studio rebased) so Claude and Codex compute the same number. Radon's Python MI uses the same 0–100 rebasing with A/B/C letters — compatible with the VS bands.
- **Cognitive Complexity default not on the whitepaper page.** SonarSource's whitepaper landing gates the number; the confirmed default (15) lives in the `eslint-plugin-sonarjs` rule config. Cite the rule doc, not the whitepaper, for the threshold.
- **"170 KB gzipped JS" is imprecise.** web.dev's 170 KB is the total critical-path budget; the JS-specific slice is 100 KB on the slow-3G row. The standard must quote both figures at their real precision.
- **axe best-practice ≠ WCAG conformance.** "Single h1" and "landmark structure" are axe best-practice rules, not WCAG A/AA failures. Advisory output must not mislabel them as conformance requirements.
- **flake8 `--max-complexity` has no default** (disabled until set); 10 is McCabe's recommendation, not a shipped tool default. State it as a recommended setting.
- **GitClear per-year percentages are gated.** The churn definition ("< 2 weeks") and clone/moved trends were confirmed from the report pages, but the exact 3.1%→5.7% churn figures sit behind a PDF form; treat those specific numbers as high-confidence-but-verify, and rely on the definitions rather than the point figures.
- **Beck rule ordering is debated.** Beck's original book ordered "no duplication" before "reveals intention"; Fowler's widely-cited version orders intention before duplication. The skill should cite Fowler's ordering and note it is the community-standard reordering.
- **Hot-loop / Big-O has no citable numeric threshold.** It is a qualitative design rule (loop-invariant code motion, avoid O(n²) where O(n) exists), enforced by review heuristic, not a URL-backed constant. Keep it qualitative in the standard.
- **NIST/McCabe primary PDFs were not byte-fetched** (binary); the 10/15 threshold is corroborated across NIST, mccabe.com, and Auburn mirrors. Planning may re-verify the byte-exact §2.5 wording before locking citation prose.
- The check-issue Review Contract already names "unnecessary net complexity growth" as a blocking priority; the advisory lens must be worded to complement, not shadow, that blocking judgment (blocking = growth without defensible reason; advisory = measured attributes regardless of reason).
