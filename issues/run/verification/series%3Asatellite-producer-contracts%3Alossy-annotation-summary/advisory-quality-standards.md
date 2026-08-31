# Advisory Quality Standards

The objective advisory quality pass used by `implement-issue` and `check-issue`, and the execution-constraint source `consult-issue` incorporates during implementation synthesis and verifies during the fidelity audit.

## Precedence

Measured quality information for the operator; it never changes issue lifecycle composition. A measured exceedance stays advisory and becomes a normal required fix only after the operator explicitly promotes its `AQ-` ID. A skipped or fabricated required pass is a workflow-compliance defect. Every threshold below is an advisory baseline, not a claim that a tool default or a best-practice rule is a conformance requirement.

The blocking contract takes precedence when the same evidence proves a regression, a missed plan requirement, or unjustified net complexity growth. Never downgrade a blocking finding merely because this reference also measures it.

## Applicability

Inventory the assessed files and symbols first. Apply Tier 1 to new or modified surfaces and to the clone or dependency relationships the change creates directly; select each changed file's Tier-2 band from its language or artifact type before measuring it. Unchanged pre-existing debt is context unless the change worsens it, newly couples to it, or creates a clone from it.

## Measurement

Run the host project's own resolved quality steps first and write `AQ-` items from what they flag. Use the host's repository-wide composition when it provides one; in this repository that is `quality:maintainer`, whose relevant `issues/.scripts/package.json` steps are:

| Command                | Analyzed-output assertion                               | Dimensions it settles                            |
| ---------------------- | ------------------------------------------------------- | ------------------------------------------------ |
| `bun run duplication`  | `issues/.scripts/assert-jscpd-analysis.ts`              | DRY, clone families                              |
| `bun run architecture` | `issues/.scripts/assert-dependency-cruiser-analysis.ts` | dependency shape, orphan and unreachable modules |
| `bun run dead-code`    | knip                                                    | unused exports, files, dependencies              |

Both assertions fail the run when their report analyzed nothing, so an attached report is evidence that the dimension was actually measured. Then sweep by hand only the dimensions no attached report covers, and only over the changed surface. With the reports attached, omit every dimension they do not reach: no `not measured`, `not applicable`, or missing-timing-budget disclosure prose. Never manufacture a value, never substitute a proxy or intuition for a named algorithm, and never install a dependency to complete this pass.

Reproducibility rules for the hand-swept measures:

- **Cyclomatic complexity** — start each function at 1; add 1 per `if` / `else if`, loop, `catch`, executable `case`, control-flow conditional expression, and short-circuit `&&` / `||` condition. Do not count `else`, `default`, the `switch` wrapper, comments, strings, type syntax, nullish coalescing, or ternaries that are not control flow in the target language. State the counted constructs.
- **Cognitive complexity** — SonarSource's published algorithm, including structural increments, nesting increments, sequence treatment, and language-specific rules. Prefer a compatible analyzer to a hand count.
- **Nesting, size, parameters** — maximum lexical control-flow blocks inside the function; physical lines from the body's opening delimiter through its closing delimiter, comments and blanks included; declared parameters, each destructured or defaulted one counting as one, never expanding object fields.
- **Duplication** — normalize only formatting and the identifiers whose role-equivalence is under test, never behavior. Density is duplicated changed/new lines over total changed/new lines; a passing density never suppresses a qualifying clone family, and a re-inlined single-source constant is reported even below the block threshold.
- **Maintainability Index** — `max(0, (171 - 5.2 × ln(Halstead Volume) - 0.23 × cyclomatic complexity - 16.2 × ln(lines of code)) × 100 / 171)`, recording all three inputs. A line-count proxy is not MI, and this rebased 0-100 scale is not the unbounded original SEI/Oman-Hagemeister index.
- **Dead code** — search references for every new export, file, dependency, schema value, and union member; separate public contract intent from actual consumers; ask keep-or-drop for representable states no path produces.
- **Churn and elegance** — compare copied against moved lines where history exists, and name single-call-site abstractions and comments whose deletion loses no information. Elegance red flags are qualitative-by-kind evidence, never invented counts.
- **Execution speed** — run the declared timing fixture or benchmark and record workload, command, wall time, and budget; independently scan nested loops for repeated parsing, allocation, I/O, or hoistable pure computation. Never fabricate a performance verdict.

## Tier 1: Cross-Language Standards

| Dimension        | Measure and advisory threshold                                                                                                                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Complexity       | Cyclomatic complexity per changed function at most 10; 11-15 requires written justification; above 15 is flagged                                                                                           |
| Readability      | Cognitive complexity per changed function at most 15; C, C++, and Objective-C use 25                                                                                                                       |
| Nesting          | Maximum block nesting depth at most 4; 3 or less is aspirational                                                                                                                                           |
| Function size    | At most 50 physical lines in a function body                                                                                                                                                               |
| Signature width  | At most 3 declared parameters per function; more requires special justification                                                                                                                            |
| DRY              | Duplicate-line density on changed/new lines under 3%; report every clone family of at least 100 tokens and at least 10 lines; zero re-inlined single-source constants                                      |
| Maintainability  | Rebased Maintainability Index 0-9 red, 10-19 yellow, 20-100 green; flag red or a band drop from the pre-change sibling                                                                                     |
| Dead code        | Zero new unused exports, files, or dependencies; every new dead representable state gets a keep-or-drop decision ask                                                                                       |
| Churn and clones | Duplication growth does not exceed refactor movement (copied versus moved lines, re-edits within two weeks); no single-call-site abstraction without a named future consumer; no information-free comments |
| Elegance         | Beck simple-design rules — pass tests, reveal intent, no duplication, fewest elements — and zero Ousterhout red flags                                                                                      |
| Execution speed  | Meet the declared wall-time budget; no unbounded nested-loop recomputation of pure functions; hoist loop invariants                                                                                        |

## Tier 2: Surface-Specific Bands

**Python** — code and comment line length 79 and 72, or a team-chosen 99 (the Ruff formatter defaults to 88). Radon cyclomatic rank flags C (11-20) or worse; Radon maintainability rank flags B (10-19) or C (0-9). `flake8 --max-complexity` ships disabled; 10 is the recommended McCabe setting, not a shipped default.

**CSS** — report duplicate selectors, properties, custom properties, imports, and keyframes, and report descending specificity. Inspect the Specificity Graph for spikes instead of inventing a numeric ceiling; avoiding IDs and setting `selector-max-specificity` to a value such as `0,3,0` are project choices.

**HTML and accessibility** — WCAG 2.2 Level A: image alternatives (1.1.1), input labels (4.1.2), document title (2.4.2), root language (3.1.1). Level AA: color contrast (1.4.3) at 4.5:1 for normal text and 3:1 for large text of at least 18 pt or 14 pt bold. A single H1 and landmarks are best practice, not A/AA conformance.

**Web performance** — measure field results at the 75th percentile. LCP at most 2.5 s, poor above 4.0 s; INP at most 200 ms, poor above 500 ms; CLS at most 0.1, poor above 0.25; critical path about 170 KB total compressed on slow 3G including a 100 KB JavaScript slice with TTI 5 s, or the declared budget where one exists; Lighthouse performance at least 85/100.

**Agent Markdown** — always-loaded context files under 200 lines, skill bodies under 500 lines, and a short table of contents for any reference past about 100 lines. One H1, no skipped heading levels, no bold used as a heading, and examples consistent with their governing rules. Report cross-file duplication and contradictions; prefer one authoritative detail reference and apply the deletion test to prose that prevents no likely mistake. Preserve machine-parsed text, test assertions, locked templates, identifiers, paths, and lifecycle semantics byte-for-byte unless the contract explicitly changes them.

## Severity Calibration

Severity orders advisory attention only; it never maps to `C-fix` and never gates `D-merge`. Use the dimension's evidence, not its severity, to decide whether a separate blocking contract finding exists.

- **High** — an unjustified hard-threshold breach: cyclomatic complexity above 15, MI red, an unused export, a full-file clone.
- **Medium** — a soft-to-hard band: cyclomatic complexity 11-15, cognitive complexity 16-25, nesting depth 5, a single-call-site abstraction.
- **Low** — an aspirational miss: a 51-80-line function, an information-free comment, no declared timing budget.

## Evidence And Report Format

Every advisory item carries the method or command, the measured value, the threshold, the affected surface, and the smallest remedy; a qualitative-by-kind dimension names the observed kind and its evidence in place of a value.

IDs are `AQ-<DIMENSION>-<NN>`, scoped to the active Quality Self-Check block or review subsection — there is no cross-issue registry. A persistent item keeps its ID when the block is refreshed; only a genuinely new item gets a new number.

Advisory output is prose only, never task-list or checkbox syntax: severity-ordered bullets, one per dimension and surface, aggregating repeated violations and clone-family members. No threshold exceeded → say so in one line.

```text
- AQ-COMPLEXITY-01 — high — Complexity — `routeRequest` measured 18 against the 15 hard band by counted decision points; extract the validation branch.
```

## Optional Analyzers

Never prerequisites; use what the host project already installs: ESLint `complexity`, `max-depth`, `max-lines-per-function`, and `max-params`; `eslint-plugin-sonarjs`; `jscpd`; Knip; ts-prune; stylelint; axe-core; Ruff; Radon; Lighthouse.
