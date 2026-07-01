# Quality Standards — TypeScript Code and Agent Markdown

Source-backed standards for writing beautiful, elegant, performant, and understandable TypeScript, and for writing prose in Markdown files consumed by LLM agents. Every rule cites a reputable source fetched and verified at authoring time. This document exists to guide section-by-section review and behavior-preserving improvement of existing framework code and agent workflows.

## How To Use This Document

- Review one file or section at a time against the relevant Part below; each rule is checkable during review of existing material, not just greenfield advice.
- Rule precedence: the Operator Layer (next section) wins over every external source. External-source conflicts are resolved inline where they occur.
- When improving existing material, apply Part III (Behavior-Preserving Application Protocol) so functionality never changes.

## Operator Layer (Binding, Wins All Conflicts)

These operator rules are authoritative for this codebase. Where an external source disagrees, the operator rule applies and the divergence is noted in the relevant section.

1. Strict typing everywhere — function returns, variables, collections. No `any`, no untyped dictionaries; `unknown` only at true boundaries pending narrowing.
2. No fallback behavior unless explicitly requested. No broad try/catch, no catch-all handlers, no success-shaped error handling. Do not silently ignore errors or early-return on invalid input.
3. Specific error types, propagated with debugging context (request params, response body, status codes). External API calls: retry with warnings, then raise the last error with full context.
4. Trust invariants established upstream. No runtime guards (null checks, `in` checks, `typeof` checks, optional chaining, try/catch) that duplicate guarantees already enforced by the type system, boundary schema validation, or the caller's contract.
5. Make illegal states unrepresentable: non-nullable types, discriminated unions, single expressions (ternary, `.map`, object literals) over nullable variables filled by if/else chains or mutation.
6. Validate external data exactly once at the boundary with a schema parser. Inside the boundary, trust the parsed types; every branch and `?.` must correspond to a runtime state that can actually occur given the types.
7. Pure functions — modify only return values, never input parameters or global state. Classes only for connectors and external interfaces.
8. Simple single-purpose functions. No multi-mode behavior, no flag parameters that switch logic.
9. DRY: search for existing helpers before creating new ones; never duplicate logic. KISS and YAGNI: no abstractions for hypothetical future needs.
10. Structured logging fields, not string interpolation of dynamic values.
11. Comments state constraints the code cannot show — never what the next line does, where a change came from, or why a change is correct.

---

# Part I — TypeScript

## 1. Compiler And Tooling Baseline

- **`strict: true` is non-negotiable** — it "enables a wide range of type checking behavior that results in stronger guarantees of program correctness," expanding to `strictNullChecks`, `noImplicitAny`, `useUnknownInCatchVariables`, and six more flags. (typescriptlang.org/tsconfig/#strict)
- **Enable `noUncheckedIndexedAccess`** — unchecked index access is a top unsoundness source: `xs[3]` on a 3-element array types as `number` but is `undefined` at runtime. (totaltypescript.com/tsconfig-cheat-sheet; effectivetypescript.com/2021/05/06/unsoundness/)
- **Enable `verbatimModuleSyntax`** — forces `import type`/`export type`, "leading to more predictable behavior" under per-file transpilation. (totaltypescript.com/tsconfig-cheat-sheet)
- **Direct-execution runtimes still need a typecheck gate** — Bun strips types without checking them; run `tsc --noEmit` as a separate verification gate. Recommended Bun tsconfig: `module: "Preserve"`, `moduleResolution: "bundler"`, `noEmit: true`, `strict: true`, `types: ["bun"]`. (bun.com/docs/runtime/typescript)
- **Layer lint configs deliberately** — typescript-eslint `recommended` targets "a bad practice and/or likely bug"; `strict` is for teams "highly proficient in TypeScript"; type-checked variants add `no-floating-promises`-class rules. (typescript-eslint.io/users/configs/)

## 2. Type Design

- **Never `any`; prefer `unknown` at genuine unknowns** — `any` is "please turn off type checking for this thing"; `unknown` forces narrowing before use. Operator layer bans `any` outright. (typescriptlang.org do-s-and-don-ts; google.github.io/styleguide/tsguide.html)
- **Scope any unavoidable unsafety narrowly and document why** — every assertion, non-null `!`, or suppression carries a comment stating why it holds. (google.github.io/styleguide/tsguide.html)
- **Type assertions and `!` silence the compiler without runtime checks** — "the sudo make me a sandwich of the type system"; prefer narrowing, `?.` + `??`, or restructuring. Operator layer: a `!` that duplicates an upstream guarantee should instead be removed by tightening the type. (effectivetypescript.com/2021/05/06/unsoundness/; typescript-eslint.io/rules/no-non-null-assertion/)
- **Annotate object literals (`: Foo`), don't assert (`as Foo`)** — annotation catches field-rename refactors at the declaration site and activates excess-property checking. (google.github.io/styleguide/tsguide.html; effectivetypescript.com/2020/04/28/avoid-inferable/)
- **Model alternative shapes as discriminated unions** — a shared literal-typed discriminant lets TypeScript narrow related fields together; "interfaces with multiple properties that are union types are often a mistake." (typescriptlang.org/docs/handbook/2/narrowing.html; effective-typescript union-of-interfaces)
- **Prefer types that only represent valid states** — "Even if they are longer or harder to express, they will save you time and pain in the end!" (effective-typescript valid-states)
- **Limit optional properties** — each `?` doubles the state space and invites "repeated and possibly inconsistent code for filling in default values." (effective-typescript avoid-optional)
- **Separate un-normalized input types from internal types** — bridge with one normalize function at the boundary; matches operator rule 6. (effective-typescript avoid-optional)
- **No nullable type aliases; push nulls to the perimeter** — aliases must not include `|null`/`|undefined`; group related maybe-values into one nullable object so values are "either completely null or completely non-null." (google.github.io/styleguide/tsguide.html; effectivetypescript.com/2020/03/24/null-values-to-perimeter/)
- **No in-band sentinels (`-1`, `""`)** — a special value in-domain "carv[es] out a non-strict niche in your types"; use `null`/`undefined` or a tagged union so call sites must handle the case. (effectivetypescript.com/2024/06/13/special-values/)
- **Avoid stringly-typed code** — prefer string-literal unions and `keyof T` over `string` when the domain is finite. (effective-typescript avoid-strings)
- **Prefer `interface` for object shapes; aliases for primitives, unions, tuples** — display and performance both favor interfaces. (google.github.io/styleguide/tsguide.html)
- **Annotate exported/function signatures; omit trivially inferable local annotations** — "ideal TypeScript code includes type annotations for function/method signatures but not for the local variables created in their bodies." (effectivetypescript.com/2020/04/28/avoid-inferable/)
- **Type parameters must relate at least two positions** — a parameter appearing once "is always a red flag"; constrain with `extends`/`keyof` to encode relationships. (typescriptlang.org/docs/handbook/2/functions.html)
- **Prefer union-typed parameters to overloads; specific overloads before general** — TypeScript resolves the first matching overload. (typescriptlang.org/docs/handbook/2/functions.html; do-s-and-don-ts)
- **Callbacks return `void`, never `any`; no optional callback parameters** — `void` prevents unchecked use of accidental return values; fewer-arg callbacks are always legal. (typescriptlang.org do-s-and-don-ts)
- **Accept liberally, produce strictly** — loose parameter shapes (`Iterable<T>`, `LngLatLike`), one canonical strict return shape. (effective-typescript loose-accept-strict-produce)

## 3. Functions

- **0–2 required parameters plus at most one options object** — beyond that, readers memorize order and type; prefer destructured options. Operator layer: no flag parameters that switch logic — split the function instead. (docs.deno.com style guide; eslint.org/docs/latest/rules/max-params; google tsguide)
- **Entirely sync or entirely async, never both** — mixed behavior "creates unpredictable behavior"; a function returning a Promise is declared `async`. (effective-typescript use-async-await)
- **`function` for named/top-level declarations; arrows for closures** — never bare `function` expressions. (docs.deno.com style guide; google tsguide)
- **Block-body arrows when the return value is unused** — a concise body silently leaks a value into `void` positions. (google tsguide)
- **Never pass named functions directly to higher-order functions** — `['11','5','10'].map(parseInt)` is the canonical bug; wrap in an arrow forwarding only intended arguments. (google tsguide)
- **Getters and defaults are pure** — getters "must not change observable state"; default initializers are simple and side-effect free. Matches operator rule 7. (google tsguide)
- **Avoid adjacent same-typed positional parameters** — they invite silent swaps at call sites. (effective-typescript, Item 38)

## 4. Naming

- **Casing**: `UpperCamelCase` types/classes/interfaces/enums; `lowerCamelCase` values/functions/properties; `CONSTANT_CASE` only for module-level once-instantiated constants and enum values. (google tsguide; docs.deno.com; typescript-eslint.io/rules/naming-convention/)
- **Descriptive to a new reader; no letter-deleted abbreviations** — `cstmrId` is forbidden; short names only in scopes of roughly ten lines or fewer. (google tsguide)
- **Treat acronyms as words** — `loadHttpUrl`, `HttpObject`, `convertUrl`. (google tsguide; docs.deno.com)
- **No `I` interface prefix; no type information in names** — no Hungarian (`opt_`, `ageNum`); the type system carries that. Put units in names when types cannot (`timeMs`, `temperatureC`). (google tsguide; effectivetypescript.com/2023/05/31/jsdoc-repeat/)
- **Boolean names read as predicates** — `is/should/has/can/did/will` prefixes. (typescript-eslint naming-convention)
- **Name types in the problem domain's language** — not the implementation's. (effective-typescript, Item 41)

## 5. Control Flow And Readability

- **Lean on narrowing and early returns** — after an early `return`, the eliminated type is gone for the rest of the function; less nesting, tighter types. (typescriptlang.org narrowing)
- **Exhaustiveness via `never`** — assign the discriminant to `never` in the final branch so new union members become compile errors; a bare `default` on a union switch masks new members. Resolution of the Google always-default conflict: `default: assertNever(x)` satisfies both. (typescriptlang.org narrowing; typescript-eslint switch-exhaustiveness-check)
- **`===` always; the one exception is `x == null`** — loose null comparison intentionally covers `null` and `undefined` and narrows correctly. (google tsguide; typescriptlang.org narrowing)
- **Truthiness silently drops `""` and `0`** — compare `!== null`/`!== undefined` explicitly when falsy values are valid; never truthiness-test enums. (typescriptlang.org narrowing; google tsguide)
- **`??` over `||` for defaults; `?.` over `&&` chains** — `||` coalesces on any falsy value (the `port: 0` bug class). (typescript-eslint prefer-nullish-coalescing, prefer-optional-chain)
- **A condition the types prove constant is dead code or a type lie** — redundant `?.`, null checks of non-nullables, and always-truthy filters must go; this is the lint form of operator rule 4 (trust upstream invariants). (typescript-eslint no-unnecessary-condition)
- **`for-of` on arrays; `Object.keys/values/entries` for objects; never `for-in` on arrays** — `for-in` yields string indices and walks prototypes. (google tsguide; effectivetypescript.com/2020/05/26/iterate-objects/)
- **Extract reusable narrowing into type predicates** — `pet is Fish` composes with `filter`. (typescriptlang.org narrowing)
- **Nesting depth ≤ 4; cyclomatic complexity capped (ESLint default 20, common team caps 5–10; use the "modified" variant so exhaustive switches aren't penalized)**. (eslint.org max-depth, complexity)
- **Only interpolate string-like values in templates** — objects stringify to `[object Object]`; use `JSON.stringify` for debug output. Matches operator rule 10 (structured logging). (typescript-eslint restrict-template-expressions, no-base-to-string)

## 6. Error Handling

Operator layer dominates this section: no fallback behavior, no broad try/catch, no success-shaped error handling; specific error types with full debugging context; retry-then-raise for external APIs.

- **Throw and reject only `new Error(...)` (or subclasses)** — non-Error throws lose stack traces; define domain-specific error classes when `Error` is insufficient. (google tsguide)
- **`catch (e)` is `unknown`; verify with an assertion function** — `assertIsError(e)`; handlers must not defensively handle non-`Error` types unless a specific API is known to throw them (comment the source). (google tsguide; typescriptlang.org/tsconfig/#strict)
- **Keep `try` blocks minimal** — readers must see what can throw. Empty catch blocks are near-always wrong; operator layer forbids them outright. (google tsguide)
- **Error message style** — start uppercase, no trailing period, active voice, state the action ("Cannot parse input x", not "Invalid input x"), append detail after a colon. (docs.deno.com style guide)
- **No floating promises** — handle every promise by `await`, `return`, or an explicit rejection path; promise arrays go through `Promise.all/allSettled`; `Promise.all` is fail-fast, choose deliberately. (typescript-eslint no-floating-promises; MDN Promise.all)
- **Never a promise where a value is expected** — `if (promise)` is always truthy; async callbacks in void-return positions swallow rejections. (typescript-eslint no-misused-promises)
- **Signal failure through the type system, not sentinels** — `number | null` makes forgotten error handling a compile error. (effectivetypescript.com/2024/06/13/special-values/)
- **`try...finally` for deterministic cleanup** — `FinalizationRegistry` has no timing guarantee. (MDN memory management)

## 7. Immutability And Functional Patterns

- **`const` by default, `let` when reassigned, never `var`; one variable per declaration**. (google tsguide)
- **`readonly` for never-reassigned properties; `readonly T[]` for non-mutated arrays** — mutable-array covariance is a documented soundness hole `readonly` closes; let the type system enforce what a comment would only claim. (google tsguide; effectivetypescript.com/2021/05/06/unsoundness/; typescript-eslint prefer-readonly)
- **Create objects all at once; compose with spread** — piecemeal mutation defeats inference; conditional properties via `...(cond ? {x} : {})`. Matches operator rule 5 (single expressions over mutation). (effective-typescript all-at-once)
- **Different variables for different types** — never reuse one mutable binding across types. (effective-typescript, Item 19)
- **Functional constructs keep types flowing** — `map`/`filter` pipelines preserve inference where imperative accumulation loses it. Matches operator rule 7. (effective-typescript, Item 26)
- **No mutable exports; instances keep a fixed shape** — `export let` is banned; never add or remove properties after construction (also a V8 performance rule — see §11). (google tsguide)
- **Never modify builtin prototypes**. (google tsguide)

## 8. Modules, Exports, File Organization

- **ES modules only; the file is the namespace** — no `namespace` blocks, no container classes of statics, no wrapping exports in objects. (google tsguide; typescriptlang.org namespaces-and-modules)
- **Named exports only** — default exports "provide no canonical name" and hide bad imports. (google tsguide)
- **Minimize the exported surface** — export only what is used outside the module; every type appearing in a public signature is exported too. (google tsguide; docs.deno.com)
- **`import type` / `export type` for type-only flow** — required for correct per-file transpilation; enforced by `verbatimModuleSyntax`. (google tsguide; typescript-eslint consistent-type-imports)
- **Prefer module-local functions over private methods; limit visibility aggressively** — "Restricting visibility... helps with keeping code decoupled." (google tsguide)
- **No circular imports; minimize dependencies**. (docs.deno.com)
- **File anatomy** — imports first, then implementation, single blank lines between logical groups. (google tsguide)

## 9. Comments And Documentation

Operator layer dominates: comments state constraints the code cannot show — never narration of the next line, provenance, or justification-to-reviewer. Docstrings are not added to code that isn't otherwise being changed.

- **JSDoc for consumers, `//` for implementation** — JSDoc is tool-visible API documentation; line comments are implementation notes. (google tsguide)
- **Never repeat type information in prose** — "when your code and your comments disagree, they're both wrong!" `@param` documents meaning, not type. (effectivetypescript.com/2023/05/31/jsdoc-repeat/; docs.deno.com)
- **Every unsafe operation carries a why-comment** — assertions, suppressions, and (where the operator layer permits one at all) empty catches. (google tsguide)
- **TODOs carry an owner or issue reference**. (docs.deno.com)
- **Multi-line comments are stacked `//`, never boxed asterisk art**. (google tsguide)

## 10. Formatting

- **Delegate to a formatter; never hand-format** — a formatter's first duty is output with "the exact same behavior as before formatting"; style debates end at the tool. (prettier.io/docs/rationale)
- **Semicolons always; never rely on ASI**. (google tsguide)
- **Template literals over complex concatenation; single quotes for ordinary strings** (double quotes acceptable if the file's existing convention — consistency within a file wins). (google tsguide)
- **Braces on all control bodies; no blank lines opening/closing function bodies; sparing blank lines as logical grouping**. (google tsguide)
- **`T[]` for simple element types, `Array<T>` for complex ones**. (google tsguide)

## 11. Performance

Object shapes and monomorphism (V8):

- **"Always initialize your objects in the same way, so they don't end up having different shapes"** — same named properties in the same order share a hidden class; inline caches skip lookups only when shapes match. (mathiasbynens.be/notes/shapes-ics; v8.dev/blog/fast-properties)
- **Never `delete` properties or add ad-hoc properties post-construction** — churn forces dictionary mode where "inline caches don't work." Initialize later-filled optionals to `undefined` in the constructor. (v8.dev/blog/fast-properties)

Arrays:

- **Avoid holes; elements-kind transitions are one-way** — `new Array(3)` is holey forever; build with literals or `push`. Avoid `-0`/`NaN` in SMI arrays; keep hot arrays packed and homogeneous. (v8.dev/blog/elements-kinds)
- **Never read past `length`** — a `<=` loop bound measured 6× slower. Prefer `for-of`/built-in methods; real arrays over array-likes; rest params over `arguments`. (v8.dev/blog/elements-kinds)

Async:

- **"Favor `async` functions and `await` over hand-written promise code"** — `await` costs one microtick; `Promise.all` is heavily optimized. (v8.dev/blog/fast-async)
- **Never serially await independent operations** — use `Promise.all` when operations "don't depend on the result of each other." (MDN Promise.all)

Allocation and memory:

- **Know what allocates** — every object/array/closure allocates; `.concat()`/`.substring()` create new values; hot paths avoid gratuitous intermediates. (MDN memory management)
- **`Map` over plain object for dynamic keys** — "performs better in scenarios involving frequent additions and removals," plus prototype-pollution immunity. `WeakMap` for object-keyed metadata. (MDN Map; MDN memory management)

Regex:

- **Nested quantifiers cause catastrophic backtracking** — `/(a*)*b/` on `'aaa…'` "blow[s] up exponentially"; avoid nested quantifiers and ambiguous alternation, especially on untrusted input. (v8.dev/blog/non-backtracking-regexp)

Bun idioms:

- **`Bun.file`/`Bun.write` for file I/O** — "heavily optimized and... the recommended way to work with files in Bun"; `BunFile` is lazy; consume with intent-specific methods (`.text()`, `.json()`, `.stream()`); `.end()` every `FileSink`. (bun.com/docs/api/file-io)

## 12. Maintainability Thresholds

Checkable review thresholds; treat crossings as smells demanding justification, not automatic rewrites.

- Cyclomatic complexity: flag above 10, hard-question above 20 ("modified" counting for exhaustive switches). (eslint.org complexity)
- Nesting depth: flag above 4. (eslint.org max-depth)
- Parameters: flag above 3; public APIs 0–2 required plus options object. (eslint.org max-params; docs.deno.com)
- More than 2 related booleans → discriminated value. (Microsoft TypeScript wiki, internal-guideline disclaimer noted)
- Short-name scope: rename or extract when a terse name's scope exceeds ~10 lines. (google tsguide)
- Optional-property count per type is a smell metric — each `?` doubles the state space. (effective-typescript avoid-optional)
- Suppression density: every lint/type suppression carries a code and justification; their count is a health metric. (docs.deno.com; google tsguide)
- Exported-symbol count per module should trend minimal. (google tsguide)

---

# Part II — Agent Markdown

Standards for prose consumed by LLM agents: skill definitions, runbooks, playbooks, context files, and machine-adjacent reference docs.

## 1. Clarity And Directness

- **Explicit beats inferred** — "Claude responds well to clear, explicit instructions"; desired behavior is stated outright, never left to inference. Newer models read "more closely and more literally"; "a single sentence firmly and unequivocally clarifying your desired behavior is almost always sufficient." (platform.claude.com be-clear-and-direct; developers.openai.com gpt4-1 prompting guide)
- **The colleague test** — "Show your prompt to a colleague with minimal context... If they'd be confused, Claude will be too." (platform.claude.com be-clear-and-direct)
- **Imperative verb first, active voice, present tense** — "Make sure that the first sentence in a procedural step includes an imperative verb"; passive voice hides the actor; edit out "you can" and "there is/are" openers. (developers.google.com/style/procedures, /voice; learn.microsoft.com top-10-tips)
- **One action per step** — combine only short same-location actions. (developers.google.com/style/procedures; learn.microsoft.com writing-step-by-step-instructions)
- **Prefer positive instructions; prohibitions name the alternative or the reason** — "Tell Claude what to do instead of what not to do"; when a prohibition is needed, attach its motivation ("never use ellipses since the text-to-speech engine will not know how to pronounce them") — the model "is smart enough to generalize from the explanation." (platform.claude.com be-clear-and-direct)
- **Kill hidden verbs** — "conduct an analysis" → "analyze"; use the strongest direct verb. (digital.gov plain-language writing)

## 2. Ambiguity Elimination

- **Concrete enough to verify** — "'Use 2-space indentation' instead of 'Format code properly'." (code.claude.com/docs/en/memory)
- **Contradictions cause arbitrary or wasted behavior** — the model "may pick one arbitrarily" or burn reasoning reconciling them; resolve conflicts with explicit dominance clauses ("Do not do lookup in the emergency case, proceed immediately"). Check across files, not just within one. (code.claude.com memory; developers.openai.com gpt-5 prompting guide)
- **One term per concept, everywhere** — mixing "API endpoint / URL / route / path" measurably hurts instruction-following. (platform.claude.com agent-skills best-practices)
- **Unambiguous identifiers** — `user_id`, not `user`; readable names over cryptic codes ("raw UUIDs... increase hallucination rates"). (anthropic.com writing-tools-for-agents)
- **Ban expiring words** — *currently, soon, new, latest, as of this writing* "quickly become irrelevant"; no time-sensitive branch logic ("If before August 2025, use the old API") — label deprecated patterns explicitly instead. (developers.google.com/style/timeless-documentation; platform.claude.com agent-skills best-practices)
- **Justify every constant** — no voodoo numbers: "If you don't know the right value, how will Claude determine it?" (platform.claude.com agent-skills best-practices)
- **Avoid `etc.`, `and/or`, positional "above/below", filler ("in order to" → "to")**. (developers.google.com/style/word-list)
- **A question the agent asks that the file already answers is a diagnosable phrasing defect**. (code.claude.com best-practices)

## 3. Structure And Hierarchy

- **Distinct labeled sections; models scan structure like readers do** — "organized sections are easier to follow than dense paragraphs." (anthropic.com effective-context-engineering; code.claude.com memory)
- **Front-load what matters** — important keywords near the beginning of headings, table entries, and paragraphs; lead sections with topic sentences; summarize long documents up front. (learn.microsoft.com scannable-content; digital.gov plain-language principles)
- **Condition before instruction, goal before action, location before action** — "To delete the entire document, click Delete," never the reverse. (developers.google.com/style/sentence-structure, /procedures)
- **Progressive disclosure** — an overview file points to detail files "like a table of contents"; keep references one level deep (nested chains cause truncated partial reads); reference files longer than ~100 lines get a table of contents; split detail files by domain so agents load only relevant context. (platform.claude.com agent-skills best-practices)
- **Heading discipline** — one H1 per file; never skip levels; no empty headings; task headings start with a bare-infinitive verb, concept headings are noun phrases; parallel phrasing across sibling headings; no bold-as-heading. (markdownlint MD001/MD025/MD036; developers.google.com/style/headings)

## 4. Token Economy Versus Completeness

- **The context window is a public good** — "find the smallest possible set of high-signal tokens that maximize the likelihood of some desired outcome." (platform.claude.com agent-skills best-practices; anthropic.com effective-context-engineering)
- **The deletion test** — per line: "Would removing this cause Claude to make mistakes?" If not, cut it. "Bloated CLAUDE.md files cause Claude to ignore your actual instructions!" (code.claude.com best-practices)
- **Assume model competence** — only add context the model doesn't have; challenge every paragraph to justify its token cost; exclude "anything Claude can figure out by reading code" and self-evident practices. (platform.claude.com agent-skills best-practices; code.claude.com best-practices)
- **Budgets from the vendors** — always-loaded context files: target under 200 lines; skill bodies: under 500 lines, split beyond that; grow files reactively "after you notice repeated mistakes," not speculatively. (code.claude.com memory; platform.claude.com agent-skills best-practices; developers.openai.com codex best-practices)
- **Where detail wins** — fragile, error-prone, sequence-critical operations get exact low-freedom instructions ("Run exactly this script. Do not modify the command"); judgment tasks get heuristics. Brevity applies to background; explicitness applies to behavioral requirements. (platform.claude.com agent-skills best-practices)

## 5. Duplication And Single Source Of Truth

- **Eliminate content overlap between sources; accept minimal necessary "moisture"** — and remember "incorrect documentation [is] worse than missing documentation" — duplicated-then-diverged copies are how docs become incorrect. (writethedocs.org docs-principles)
- **Link to detail, don't restate it** — reference outward ("see the X reference for the full list") instead of embedding copies. (diataxis.fr how-to-guides; code.claude.com best-practices)
- **Strategic repetition is a within-document tool, not a cross-file license** — repeating key instructions at both ends of long context helps; maintaining two divergent copies of a rule in two files hurts. (developers.openai.com gpt4-1 guide; writethedocs.org)
- **When the agent repeats a mistake, update the shared file** — instruction files are living documents under review. (developers.openai.com codex best-practices; code.claude.com memory)

## 6. Examples And Templates

- **Examples are the most reliable steering tool** — 3–5 relevant, diverse, structured examples; input/output pairs beat descriptions for style and format. (platform.claude.com be-clear-and-direct; agent-skills best-practices)
- **Curate canonical examples instead of enumerating edge cases** — "examples are the 'pictures' worth a thousand words." (anthropic.com effective-context-engineering)
- **Every behavior an example demonstrates is also stated as a rule** — example/rule mismatch is a known failure source; keep examples in a dedicated section. (developers.openai.com gpt4-1 guide)
- **Match template strictness to need** — "ALWAYS use this exact template structure" versus "sensible default, use judgment"; say which one applies. (platform.claude.com agent-skills best-practices)
- **Concrete, not abstract** — and if sample phrases are given, instruct the agent to vary them or they get copied verbatim. (platform.claude.com agent-skills best-practices; developers.openai.com gpt4-1 guide)

## 7. Formatting Mechanics

- **Numbered list = sequence; bullets = unordered set; never a one-item list; parallel structure across items; introduce lists with a complete sentence**. (developers.google.com/style/lists)
- **Tables only for two-dimensional data** — single-column tables become lists; no tables mid-sentence or mid-procedure; concise headers without end punctuation. (developers.google.com/style/tables)
- **Sentence-style capitalization; no end punctuation on headings or ≤3-word list items**. (learn.microsoft.com top-10-tips; markdownlint MD026)
- **Mechanical hygiene** — blank lines around lists and fences (some parsers fail without them); language tags on every code fence; no consecutive blank lines; file ends with a newline; consistent marker styles throughout. (markdownlint MD031/MD032/MD040/MD012/MD047/MD003/MD004)
- **Descriptive standalone link text** — never "click here"/"this document"; front-load important words; same link text never points at different targets. (developers.google.com/style/link-text)
- **Standard constructs only** — nothing in Markdown is a syntax error, so nonstandard structure fails silently and renders differently per consumer. (commonmark.org)
- **Forward slashes in all paths, even on Windows**; descriptive filenames agents can navigate by (`form-validation-rules.md`, not `doc2.md`). (platform.claude.com agent-skills best-practices)
- **Short paragraphs, one idea each** — three to seven lines. (learn.microsoft.com scannable-content)

## 8. Agent Instruction Patterns

- **Give the agent a check it can run** — name the command that produces pass/fail; define "done" and how to verify it. (code.claude.com best-practices; developers.openai.com codex best-practices)
- **Prose is advisory; scripts and hooks are deterministic** — rules that must always hold belong in enforcement, not prose; prefer "Run `validate.ts`" over asking the agent to improvise validation. Mark execute-vs-read intent explicitly ("Run X" vs "See X for the algorithm"). (code.claude.com best-practices; platform.claude.com agent-skills best-practices)
- **Complex workflows get numbered steps plus a copyable checklist; validation loops gate progression** — "Only proceed when validation passes." (platform.claude.com agent-skills best-practices)
- **Verbose, actionable error guidance** — "Field 'signature_date' not found. Available fields: ..." beats opaque codes. (anthropic.com writing-tools-for-agents)
- **Escape hatches, stop conditions, and risky-action classes** — pair every mandate with an out for unmeetable prerequisites (else the model hallucinates compliance); define stop conditions and enumerate destructive/hard-to-reverse/externally-visible action categories concretely. (developers.openai.com gpt4-1 and gpt-5 guides; platform.claude.com be-clear-and-direct)
- **A default with an escape hatch beats an option menu** — "Use pdfplumber... For scanned PDFs, use pdf2image instead," never a list of five alternatives. Branch decision points explicitly ("Creating? → Creation workflow. Editing? → Editing workflow"). (platform.claude.com agent-skills best-practices)
- **Right-altitude instructions** — specific enough to guide, flexible enough to leave heuristics; hardcoded brittle if-else logic in prose "creates fragility and increases maintenance complexity." (anthropic.com effective-context-engineering)
- **Discovery metadata is the trigger surface** — a skill description states what it does and when to use it, with trigger terms, in third person. Vague names (`helper`, `utils`) and descriptions ("Does stuff with files") break selection. (platform.claude.com agent-skills best-practices)
- **Emphasis is a scarce resource** — dial back ALL-CAPS/"YOU MUST" for newer models ("Use this tool when..." outperforms "CRITICAL: You MUST..."); blanket defaults cause overtriggering; reserve emphasis for the few rules that earn it. (platform.claude.com be-clear-and-direct; developers.openai.com gpt-5 guide)
- **Test instruction changes behaviorally** — observe whether behavior shifts; watch agent navigation for missed references and ignored content. (code.claude.com best-practices; platform.claude.com agent-skills best-practices)

## 9. Document Shapes

- **Four shapes for four needs** — tutorial (learning), how-to (task), reference (lookup), explanation (understanding); don't mix within one file. (diataxis.fr)
- **Reference: describe and only describe** — "austere and uncompromising... neutrality, objectivity, factuality"; wholly authoritative, structured for consultation not reading; resist embedded instruction — link outward. (diataxis.fr/reference/)
- **How-to: action and only action** — "no digression, explanation, teaching"; fundamentally a sequence; titled by outcome ("How to integrate X"). (diataxis.fr/how-to-guides/)
- **Context files are their own shape: durable operational facts** — commands, style rules, workflow conventions the agent can't infer from code; multi-step procedures and sometimes-relevant knowledge move to on-demand skills instead. (code.claude.com best-practices, memory; agents.md)

## 10. Anti-Patterns

- **Over-long files: rules get lost** — "If Claude keeps doing something you don't want despite having a rule against it, the file is probably too long." (code.claude.com best-practices)
- **Contradictory instructions across files**. (code.claude.com memory; developers.openai.com gpt-5 guide)
- **Verbose explanation of things the model knows** — pure token cost. (platform.claude.com agent-skills best-practices)
- **Option overload; overlapping rule scopes; cryptic identifiers; inconsistent terminology**. (platform.claude.com agent-skills best-practices; anthropic.com writing-tools-for-agents)
- **Time-sensitive content and unlabeled legacy patterns**. (developers.google.com/style/timeless-documentation)
- **Deeply nested reference chains** — cause partial reads and incomplete information. (platform.claude.com agent-skills best-practices)
- **Mandates without outs** — force hallucinated compliance. (developers.openai.com gpt4-1 guide)
- **Prose duplicating what the codebase shows** — file-by-file codebase descriptions rot. (code.claude.com best-practices)
- **Unscoped investigation instructions** — "investigate X" without bounds fills the context window. (code.claude.com best-practices)

---

# Part III — Behavior-Preserving Application Protocol

How to apply Parts I–II to existing material without changing functionality.

1. **Freeze machine-parsed text.** Any string a validator, test, hook, or script matches — halt codes, gate names, schema keys and values, frontmatter fields, skill and subroutine IDs, locked template blocks, file paths — is byte-frozen. Rewrite only the free prose and code around it.
2. **Freeze test assertions.** Expected values and fixture expectations are the parity instrument; polish test structure and naming, never what a test asserts.
3. **Prove parity per change.** Every changed file carries a parity note: why the change cannot alter observable behavior. All existing gates and fixture runners for the touched scope must pass.
4. **Trim only with evidence.** Delete or merge only what is provably dead (zero references) or verbatim-duplicated, citing the evidence before implementation.
5. **Restructure within the boundary.** Split, merge, and move files only inside the scope being reviewed; update imports; preserve history with `git mv`. Rename exported symbols only when every importer is inside the same scope; otherwise log and leave.
6. **Adopt equivalents, don't add behavior.** Replacing hand-rolled logic with a provably identical stdlib/runtime equivalent is polish; changing semantics — including "fixing" a fallback, guard, or broad catch that violates the Operator Layer — is not. Record such violations as deferred findings for their own future change.
7. **Measure performance claims.** A "faster" claim carries before/after numbers on the workload it serves.
8. **Clarity wins over brevity.** Trim redundancy, never nuance; a shorter file that loses a load-bearing constraint is a regression, not an improvement.

## Sources

Primary sources fetched and verified during research: Google TypeScript Style Guide; TypeScript Handbook (Do's and Don'ts, Narrowing, Functions, Generics, Modules, TSConfig); typescript-eslint rule and config documentation; Effective TypeScript (public items and blog); Total TypeScript TSConfig cheat sheet; Deno style guide; V8 blog (fast-properties, elements-kinds, fast-async, non-backtracking-regexp); mathiasbynens.be shapes-ics; MDN (memory management, Map, Promise.all); Prettier rationale; Bun documentation (TypeScript, file I/O, HTTP); Microsoft TypeScript wiki coding guidelines (internal-guideline disclaimer noted); Anthropic (Claude Code best practices, memory, agent-skills best practices, prompting best practices, writing tools for agents, building effective agents, effective context engineering); OpenAI (GPT-4.1 and GPT-5 prompting guides, Codex AGENTS.md guides, agents.md); Google developer documentation style guide; Microsoft Writing Style Guide; Diátaxis; digital.gov plain language guidelines; Write the Docs principles; markdownlint rules; CommonMark.
