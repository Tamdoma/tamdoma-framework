# Intake: slice-refs

## Scope

A composition whose slice refs pass the gate builds, or the gate refuses it. One report, one destination.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1075
- Operator: door message 2026-12-17, copied from issues/chart/research-language/INTAKE.md

## Source: Tamdoma/tamdoma-framework#1075

# Composition gate passes a shared writer source whose sections bind different H3 slices, then the page-data build stops with N1_SOURCE_UNRESOLVED because it picks slices from props.eyebrow/heading and ignores the refs

Source: Tamdoma/tamdoma-framework#1075
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1075

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Two sections of one CUSTOM composition share the writer source `hero`. Section `alpha` binds `hero#alpha`. Section `beta` binds `["hero#beta", "extra"]`, so it also combines a second source. Both H3 headings exist and are unique.

`check-candidate-bindings.js` exits 0 and prints nothing. `extract-template-family.ts --check` exits 1 on the same files:

`PAGE_DATA_MISFIT N1_SOURCE_UNRESOLVED home home.md:6 hero order=1; available H3 headings: Alpha, Beta`

## Location

- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (`resolveSharedSourceSlices`)
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (`checkBinding`, the `n1-unresolved` rule)
- Workflow: `design-create-compositions` Gate 12, then `dev-build-astro` page-data derivation
- Framework at 36a8a264a5

## Reproduction

`w/home.md`:

```md
---
slug: home
route: /
---

<!-- section: hero -->
### Alpha
A
### Beta
B
<!-- /section -->
<!-- section: extra -->
Extra
<!-- /section -->
```

`w/manifest.yaml`:

```yaml
units:
  - unit_id: home
    unit_type: page
    path: home.md
```

`c.json`:

```json
{"$schema":"composition-v1","pageType":"CUSTOM","page":"/","slug":"home","sections":[
  {"component":"comp","shape":"hero","content_source":"hero","consumer":"alpha","order":1,"binding":{"consumer_id":"alpha","component":"comp","sources":["hero"],"props":{"body":{"ref":"hero#alpha"}},"shown":["body"]}},
  {"component":"comp","shape":"hero","content_source":["hero","extra"],"consumer":"beta","order":2,"binding":{"consumer_id":"beta","component":"comp","sources":["hero","extra"],"props":{"body":{"ref":["hero#beta","extra"]}},"shown":["body"]}}
]}
```

`m.json` is `{}` and `members.json` is `["home"]`.

1. `bun .claude/skills/design-create-compositions/scripts/check-candidate-bindings.js c.json w m.json . -` exits 0.
2. `bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts --family custom --composition c.json --members members.json --writer-manifest w/manifest.yaml --writer w --check` exits 1 with the line above.

Frequency: every run on these files. Not seen in a client project.

## Expected behavior

A composition whose slice refs pass the gate derives, or the gate refuses it.

## Urgency

It would stop the build of any custom page with this shape, after the design step has reported a pass. Workaround, from reading the code and not run: give each section a `props.heading` or `props.eyebrow` that equals its H3 text.

## Suspected cause

Supported hypothesis: the build has two ways to say which H3 a section takes. `resolveSharedSourceSlices` matches `props.eyebrow`, then `props.heading`, against the H3 headings and stops when neither matches. It runs before the binding refs are read, so `hero#alpha` never counts. It only runs when one of the sections sharing the source also lists another source. The gate checks the refs alone and never asks for the matching prop. The matching rule is written in `dev-build-astro/subroutines/phases/content-extraction.md` (CUSTOM N:1 writer sources). The composition contract (`design-create-compositions/kit/contracts.md`, binding `props`) names only the ref.

Whose view: agent.

Files read: `extract-template-family.ts`, `lib/composition/n1-source.js`, `candidate-binding.js`, `check-candidate-bindings.js`, both contracts and `content-extraction.md`, all in the framework repository itself.

Not inspected: `verify-composition-coverage.js` beyond its use of the same heading match, and whether any client composition holds this shape.

Related reports: Tamdoma/tamdoma-framework#157 (closed, the same stop for a section whose props supply all its content, a different trigger), Tamdoma/tamdoma-framework#1071 (the gate passes refs the build cannot find, a different rule). Searched Tamdoma/tamdoma-framework: own reports since 2026-12-14, all states, limit 30, and keywords "N1_SOURCE_UNRESOLVED", "shared source slice" and "resolveSharedSourceSlices", all states, limit 8.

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

- The report was seen at 36a8a264a5. Main is 9296001e44, and #1071 changed nearby code since. Rerun the reproduction on main first.
- Rerun on 9296001e44, 2026-12-17: the report is still real. No file this chart owns changed between there and 265835f09f.
- A different mechanism found while testing was filed as Tamdoma/tamdoma-framework#1077.
