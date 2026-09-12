# Keep the per-skill model and effort pins, or add an install-wide default?

## Question
A51 asks for one install-wide model/effort default; A80 asks for `effort: medium` as default plus per-skill token and minute medians in the analytics summary.

### Carries
Nothing if dropped; leaf effort-medians if A80's second half is kept.

## Findings
(both) skill-frontmatter-sweep already unified every pin (`effort: medium` in 72 files); contracts-verify requires the pin to exist; a default would live in the injector, which is skill-injection territory. Drop A51. (B) A80's medians are observability, not a default: no median computation exists in `collect-analytics.sh`. Keep as a small leaf or drop explicitly.

## Resolution
Operator 2026-09-12: "5 - it needs to stay on a per skill basis". Model and effort stay pinned per skill; A51 install-wide default dropped. A80 medians dropped with it, no leaf. Foreclosed: an install-wide default in the injector.
