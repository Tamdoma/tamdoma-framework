# Intake: orphan-copy

## Scope

A composition the gate passes builds, or the gate says the build will refuse its leftover copy. One report, one destination.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1077, filed by A from issues/chart/slice-refs on 2026-12-17
- Operator: door messages 2026-12-17, copied from issues/chart/slice-refs/INTAKE.md

## Source: Tamdoma/tamdoma-framework#1077

# Composition gate passes a page whose copy the page-data build then refuses as ORPHAN_CONTENT: an H3 no section binds, or an H3 under a scalar prop on a template

Source: Tamdoma/tamdoma-framework#1077
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1077

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Two small compositions pass `check-candidate-bindings.js` with exit 0. `extract-template-family.ts --check` exits 1 on the same files with `PAGE_DATA_MISFIT ORPHAN_CONTENT`. No writer source is shared between sections in either one.

1. An H3 no section binds. The gate prints `EVIDENCE home hub unbound-unit hub#gamma design-create-compositions` and exits 0. The build prints `ORPHAN_CONTENT home home.md:10 hub Gamma` and `home.md:11 hub C body.`
2. A template section whose scalar `body` binds both H3 slices. The gate prints nothing and exits 0. The build prints `ORPHAN_CONTENT home home.md:7 hub Alpha` and `home.md:10 hub Gamma`. The same binding on a custom page derives.

## Location

- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` (Gate 12, `EVIDENCE` and `EVIDENCE-CHOICE`)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (orphan sweep in `derivePage`)
- `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` (`claimableText`)
- Workflow: `design-create-compositions` Gate 12, then `dev-build-astro` page-data derivation
- Framework at 9296001e44

## Reproduction

`w/home.md`:

```md
---
slug: home
route: /
---

<!-- section: hub -->
### Alpha
A body.

### Gamma
C body.
<!-- /section -->
```

`w/manifest.yaml`:

```yaml
units:
  - unit_id: home
    unit_type: page
    path: home.md
```

`members.json` is `["home"]` and `m.json` is `{}`.

`a.json`:

```json
{"$schema":"composition-v1","pageType":"CUSTOM","page":"/","slug":"home","sections":[{"order":1,"component":"comp-section-content","shape":"body-prose","content_source":"hub","binding":{"consumer_id":"hub","component":"comp-section-content","sources":["hub"],"props":{"items":{"ref":"hub#alpha"}},"shown":["items"]}}]}
```

`b.json`:

```json
{"$schema":"template-composition-v1","templateType":"svc","pages":["home"],"contentArea":{"sections":[{"order":1,"component":"comp-section-content","shape":"body-prose","content_mapping":"hub","binding":{"consumer_id":"hub","component":"comp-section-content","sources":["hub"],"props":{"body":{"ref":["hub#alpha","hub#gamma"]}},"shown":["body"]}}]}}
```

For each of `a.json` and `b.json`:

1. `bun .claude/skills/design-create-compositions/scripts/check-candidate-bindings.js <file> w m.json . -` exits 0.
2. `bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts --family pages --composition <file> --members members.json --writer-manifest w/manifest.yaml --writer w --check` exits 1.

Frequency: every run on these files. Not seen in a client project.

## Expected behavior

A composition the gate passes derives, or the gate says the build will refuse it.

## Urgency

It stops the build after the design step has reported a pass. Workaround, from the runs: bind every H3 of the source, and on a template bind H3 copy to a list prop such as `items`.

## Suspected cause

Supported hypothesis: the two steps hold different rules for leftover copy. Gate 12 prints an unbound unit as `EVIDENCE` and lets the composer record `choice=kept`, so a page can pass with copy left out. The build's orphan sweep refuses any unclaimed unit and reads no such choice. For the template shape, the gate counts the H3 as claimed through the ref, while `claimableText` lets a leftover H3 line join scalar prose only when the page is custom. That limit was set on purpose in 018d88fe15, "keep custom subheadings out of template scalars".

Whose view: agent.

Files read: `check-candidate-bindings.js`, `candidate-binding.js`, `composition-validator.md`, `extract-template-family.ts`, `derive.ts`, all in the framework repository itself.

Not inspected: whether any client composition holds either shape, and what the composer does after the build stops.

Related reports: Tamdoma/tamdoma-framework#1075 (the gate passes slice refs the build ignores, a different rule), Tamdoma/tamdoma-framework#1071 (closed, the gate passed refs the build could not find, a different rule). Searched Tamdoma/tamdoma-framework: own reports since 2026-12-15, all states, limit 30, and keywords "ORPHAN_CONTENT", "unbound-unit", "ORPHAN_CONTENT template" and "EVIDENCE-CHOICE kept", all states, limit 8 to 15.

## Source: operator door message 2026-12-17 (changed list)

A asked: "Want me to chart #1076 and then #1075 the same way as before, on full autopilot with slot B, running `akrogon next` after each handoff?"

Operator answered, verbatim:

Yes, full autopilot. We need to be able to choose the language, or even better, based on the business info that's in the shared folder, the LLM should know what language it is. We need to be able to do kw research for any language.

Instructions from the same door still in force, verbatim:

- I just pulled 5 issues. Consolidate them and conuslt with slot b (pi gpt 6.3 astra high effort). Full autopilot mode. Less code is always better. Approach it like a systems thinker.
- When you're done, run akrogon next after each chart handoff.

## Source: operator door messages 2026-12-17 (during this chart)

> There are still two issues in, even after one was merged?

A answered that #1076 is merged and closed, #1075 is in progress, and #1077 is new and has no one on it.

> ok, continue, I'm going to sleep. Merge it all overnight

A reads "it all" as both open reports, so it adds Tamdoma/tamdoma-framework#1077 to the handed list. That reading is A's.

## Agent findings

- The leaf refs-pick-slices (issues/open/slice-refs) is being built now and changes `extract-template-family.ts`, `writer-units.ts`, `check-candidate-bindings.js`, the gate's Gate 12 text and content-extraction.md. Check whether it has merged before measuring on main.
- Runner with the failing sites: issues/chart/slice-refs/slots/charting-cases.ts, output before and after that leaf's tried form in charting-cases-before.txt and charting-cases-after.txt beside it. After it, 8 sites are left, all ORPHAN_CONTENT.
- The template limit on H3 lines in scalar prose was set on purpose by 018d88fe15, "keep custom subheadings out of template scalars". Seat B of slice-refs asked to let templates take them (issues/chart/slice-refs/slots/merged/map.md M7, M9).
