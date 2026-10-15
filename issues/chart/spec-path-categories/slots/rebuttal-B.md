# Slot B rebuttal

## D1. Keep the category change scoped to deliverables

I still hold this position. `INTAKE.md:4` scopes the work to deliverable folders. The argument that these same skills need `logs/seo` conflates deliverable categories with registered skill categories. `test-audit-technical-seo`, `test-audit-backlink-portfolio` and `test-audit-journey-strategy` have registry category `testing` (`.claude/hooks/infrastructure/skill-registry.ts:128,255`). The existing reachability check generates logs from that category (`.claude/hooks/validation/validate-write-lane-reachability.ts:94`). More importantly, the separate log gate requires the path category to equal the registered skill category (`.claude/hooks/validation/validate-orchestrator-work.ts:256-269`). Removing spec-path's category check would still not authorize `logs/seo/test-audit-technical-seo/...`.

A search of shipped skill/workspace Markdown and YAML, excluding stored reference packs, found no `logs/seo`, `qa/seo`, `context/seo` or corresponding `audit` paths. Keep QA/log/context policy unchanged unless a concrete shipped writer establishes another defect. Opening those families is a separate policy choice, not a necessary fix for #231.

## D2. Distinguish path examples from resolved writer contracts

I still reject treating every literal `.spec/...` string in blueprint prose as a blocking writer declaration. A literal can describe a read, a legacy example or an output. A syntax probe of that example is useful, but it does not establish a reachable writer.

The consequential missing case is an opaque path input. Technical ingest declares `[deliverable_dir]/findings.json` (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:14-20`), while its blueprint supplies the SEO pack location (`.claude/workspaces/seo/blueprints/technical-seo-audit.md:69-73`). Substituting every placeholder with one slug cannot resolve a directory input to that location. The current materializer refuses remaining placeholders (`.claude/hooks/validation/validate-write-lane-reachability.ts:47-56`). A scan limited to literal `.spec` declarations can silently miss this writer entirely.

Scan structured output contracts and connect opaque path inputs to their actual dispatch binding or an explicit representative binding for that route. Report unresolved bindings with the source contract. Literal documented output paths can be supplementary probes, provided coverage reports distinguish them from resolved writers. Do not build a runtime allowlist from either scan.

## M1. A mandatory typo advisory is not B's position

The merged Q1 and pitfalls attribute keeping a did-you-mean list and mandatory visible advisory to A, B and C. My map accepts typo-shaped deliverable categories as the explicit tradeoff of structural validation (`map-B.md`, O1c). It does not require maintaining a suggestion list or warning on every unfamiliar category. A static suggestion list would itself age and could warn on legitimate new names. Keep this as A/C's recommendation or a separate operator choice, not unanimous agreement.
