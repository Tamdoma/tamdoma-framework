# Final check r3 D: built-output-gates

Slot D. Code re-read at head `def6a2465a` on 2026-11-18. Evidence is practitioner tier.

## F2

**[r3 B,D]** unproven skip for ids: the rule covers `template.ids` only. The same unresolved pattern reaches a second finding path that the shape does not name.

- `verify-schema-conformance.js` `verifyPlannedContent`, the `required_relationships` loop: `from` and `to` go through `resolveTokens`, then exact `idMatcher`. An endpoint that still holds `[current-url]` matches no node, and the loop reports `SCHEMA_PLANNED_CONTENT_MISSING:<route>:<from>-><via>-><to>`.
- Relationships are derived from the template graph, and the producer graphs link page ids to the organization (`[Current_URL]#webpage`, `[Current_URL]#breadcrumb` in the three producer docs).
- So the r3 proof case "route-fact-only `current-url`: unproven skip line, exit 0" exits 1 on a correct build whenever that template has a relationship with a `current-url` endpoint.

Removal: a relationship with an unresolved endpoint gets the same recorded skip as an unresolved id. The wrong-scope loop already skips unresolved patterns (`if (resolved.includes('[')) continue`), so this makes all three loops agree. Add the relationship to the proof case.

What still catches a page that really emits a bracket literal: `SCHEMA_RESIDUAL_TOKEN` in `inspectRoutes`. No gap there.

Smaller pitfall: one skip line per id per route is 194 or more lines on Korvat. Removal: group by token name with a route count, as href-gate does with `HREF_TARGET_GROUPED`.

**[r3 C]** `new URL('/', record.site).href` and **[r3 B,C,D]** the parse-or-string comparison rule: none.

## F5

F5: none

## Verdict

F1: ok
F2: block: `required_relationships` with an unresolved endpoint still fails, so the route-fact-only proof case cannot exit 0
F3: ok
F4: ok
F5: ok
F6: ok
F7: ok
