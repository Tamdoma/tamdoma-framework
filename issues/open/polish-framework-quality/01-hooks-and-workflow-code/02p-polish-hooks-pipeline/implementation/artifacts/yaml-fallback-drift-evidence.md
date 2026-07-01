# YAML-fallback dedup — byte-diff gate result: DRIFTED, dedup deferred

Plan step 5 mechanics: "byte-diff the four fallback copies first — defer on drift with the diff as evidence."

The four copies are four distinct parsers with different misparse semantics:

| File | Fallback semantics |
|---|---|
| validate-yaml-frontmatter.ts (~lines 19–48) | key:value lines; converts `true`/`false`, `null`/empty, **numbers** (`isNaN` check), **strips double quotes** |
| validate-state-transition.ts (~lines 13–34) | key:value lines; converts `true`/`false`, `null`/empty only — no numbers, no quote stripping |
| validate-phase-sequence.ts (~lines 14–36) | same conversions as state-transition but different code style (`catch {`, `load(` shorthand, `if (!match) continue`) |
| validate-skill-deps.ts (~lines 12–31) | not a parser at all: throws unless content includes `input_producers:`, returns `{ _basicParse: true }` |

No single helper can preserve all four misparse behaviors. Merging any two with different conversions (e.g. numbers vs no numbers) silently changes that validator's fallback-mode output. Dedup deferred; entry recorded in the deferred-findings ledger ("YAML misparse correction" family).
