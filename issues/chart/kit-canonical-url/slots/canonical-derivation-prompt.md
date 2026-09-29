# Slot B prompt: kit-canonical-url / canonical-derivation

You are slot B in a chart-issues door. Work independently and blind. Read-only on code; write only your output file.

Do NOT read: `issues/chart/kit-canonical-url/forks/`, the `## Agent findings` section of INTAKE.md, or any other file under `issues/chart/kit-canonical-url/slots/`.

## Intake
Read only the `## Source: Tamdoma/tamdoma-framework#70` section of `issues/chart/kit-canonical-url/INTAKE.md` (GitHub report verbatim).
Scope: every page built from the dev-build-astro kit emits canonical, og:url and twitter:url that match its clean sitemap route. The satellite 404 residue is delivered by closed renderer-nav-chrome and the legacy satellite route is retired by closed legacy-route-retirement; both are off route.

## Current question
Q1. How does the kit derive the default canonical, og:url and twitter:url for a page built with `build.format: 'file'`?

### Carries
- Operator 2026-09-29: "ok, let's chart them out and cover them."
- Later forks in this chart (do not answer, but flag if your answer reshapes them): whether the build gains a gate comparing canonical to sitemap route and a 404 noindex gate; whether rebuilding already-built client sites is in scope.

## Task
Research independently at the highest tier available (inspected code with file:line in this repo, installed dependency docs/source, practitioner or primary external sources with URL and date; model knowledge only with the searches that found nothing stronger). Produce a full operator round in this shape:

- one opening paragraph
- the question, 1-3 plain sentences with evidence paths
- `Research:` line(s): tier · source · finding · what it changed
- options `1a (recommended)`, `1b`, ... each with consequence and reason
- `Pitfalls:` line
- `Challenge check`
- then a short `Other material forks or fog` list for this chart that you think are missing.

Write it to: /home/ivan/Work/infra/tamdoma/framework/issues/chart/kit-canonical-url/slots/canonical-derivation-B.md
Then stop.
