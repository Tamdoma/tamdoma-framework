# Seeded Framework Issue

## User Intent Snapshot

A consumer project for a local business with extensive geo coverage produced two artifacts that both enumerate the same set of cities: a writer-authored markdown deliverable describing each county hub, and a typed `navigation-spec-v1` JSON containing the canonical 67-city link list across two counties. The expectation was that the framework's components would read from one canonical source.

## Observed Symptom

The county-hub page template was wired to a section that expected `citiesInCountyWithOfficeCleaning` data inside the writer-authored markdown / data JSON. The writer-template never instructed the writer to enumerate that list — and because the navigation data already had it, doing so would have been duplicated work. Result: the section's conditional gate (`citiesInCountyWithOfficeCleaning && ...`) evaluated false on every county hub, and the city-directory section was silently suppressed on both county hubs. Crawlers saw a "Counties Served" page that promised a directory but contained no city links.

## Expected Behavior

When the framework has a canonical source for a piece of structured data — in this case, the 67-city link list inside `navigation-spec-v1` — section components that render that same data should read from the canonical source, not from a parallel writer-authored copy.

## Violated Framework Intent

Single source of truth. The framework defines `navigation-spec-v1` precisely to be that canonical source for site-wide link inventory. The county-hub city-directory section worked against a different presumed source that did not exist. The writer was implicitly expected to maintain the same city list in a second place.

## Why This Is Framework-Owned

This is an interaction between the framework's information-architecture / navigation subroutine and the framework's section-component subroutine. Both ship with the framework. The mismatch between "navigation data has the cities" and "section component looks for a separate field" is structural, not a project-local content gap.

## Broken Systemic Contract

The contract that "navigation data is canonical for site-wide link inventory" is not honored by every section that needs that inventory. Section components are free to invent new data shapes (`citiesInCountyWithOfficeCleaning`) without checking whether the data already exists in canonical form. The result: two sources for the same fact, with no enforcement that they match.

## Scope Of The Framework Problem

- Section components that render link inventories already represented in `navigation-spec-v1` must import from the canonical nav module instead of declaring private data props.
- The county-hub city-directory section is one instance of this pattern. There are likely more (footer columns, sitemap pages, "more services" cross-links, etc.).
- A documentation note in the framework reference index must establish: "if it's in `navigation-spec-v1`, read it from there; do not re-author."

## Recommended Direction

1. Identify every section component that currently expects link-inventory data via a private prop or data field.
2. For each, refactor to read from the canonical nav module.
3. Document the rule explicitly: link inventories live in navigation data.
4. Add a verifier rule: if a writer-template instructs the writer to enumerate cities, services, industries, or any other entity that exists in navigation data, flag it as a contract violation.

## Acceptance Criteria

- A project with a populated `navigation-spec-v1` produces a populated county-hub city directory automatically.
- The writer template no longer asks the writer to enumerate cities anywhere.
- Removing a city from navigation data removes it from every section that references it; no parallel updates required.

## Constraints And Exclusions

- This issue is about link-inventory data only — entity counts, headlines, prose, and per-city editorial content remain writer-authored.
- This issue does not propose collapsing navigation and writer copy into one schema; they serve different roles.
- The fix is at the component-data-source level, not at the schema level.

## Sanitized Evidence Summary

In one consumer project, the canonical nav data contained 46 Nassau cities + 21 Suffolk cities. The two county-hub pages had a conditional city-directory section that gated on a writer-authored `citiesInCountyWithOfficeCleaning` field. That field was empty on both hubs. The section was suppressed silently with no warning at build time. Patching locally meant pointing the section at the navigation module — a five-line change that made both hubs render 46 and 21 city links respectively. The work would have been zero if the section had been wired to the canonical source from the start.
