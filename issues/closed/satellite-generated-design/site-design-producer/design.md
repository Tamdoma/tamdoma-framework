# Design: site-design-producer

## Binding decisions, verbatim

### B-skill: design-skill (operator, 2026-10-26: "1a - is it built into Claude Code?")
Every design and repair session loads a pinned copy of Anthropic's frontend-design skill (official plugin copy, Apache-2.0), vendored into the repo. Impeccable stays as the after-design audit and is the only pass/fail rulebook. The guidance never acts as a checker. The vendored copy records its source path, plugin version and retrieval date. (C) Rejected: Impeccable creation skill (about 5 times more instructions, interactive setup, edits to a third-party skill); no guidance (today's look-alike output).

### B-spread: variety-scope 2 (same answer)
The network plan is widened. It sees all sites once and gives each a whole-site direction plus a distinct idea per page kind, all industry-derived, with no fixed style list. Sites are designed in parallel up to the existing cap of 5. Peer screenshots are not fed to designers. The proof is rendered review of every page kind and the phone menu across sites. A look-alike pair fails even with different ids, and a planted look-alike pair must be caught. A look-alike gets one automatic repair, then goes to the operator. Rejected: serial design with peer screenshots (about 10 times slower).

### B-scope: variety-scope 1 (operator, 2026-10-26: "1a | 2a |")
Templates differ across sites. Within a site each page kind has its own template, and same-kind pages share it. Header, footer and menu stay the same on every page of a site (WCAG 2.2 SC 3.2.3, 3.2.4). Rejected: a layout per page (hundreds of sessions, no within-site consistency).

### B-package: package-contract (operator, 2026-10-26: "1a")
1. The model writes chrome and page templates with bindings. The renderer keeps head, schema, canonical, binding expansion, assets and safety checks.
2. The session draws the logo and a mark, and the favicon is derived from the mark. Logo and favicon catalogs are retired for new work.
3. One shared validator runs at save and at build, and the save check renders real pages.
4. One automatic repair per design cycle that ordinary revision increments cannot reset, then the site is blocked to the operator.
5. Fonts come only from the design, `@font-face` carries weight and style, and preload follows the faces the first screen uses.
6. The model writes no script. The renderer keeps its trusted menu behaviour for Escape, focus return and focus-out, and the menu layout is free.
7. Hub children bind title and URL plus any verified summary, image and date. Absent facts stay absent. Headings that print template part names fail.
8. Package files are declared as unit outputs with `manifest.json` as the unit path. The `fileBytes` catch-all and the `closeDesignPhase` fallback are deleted.

### B-built: renderer-removal 2 (same answer)
Built networks stay on their pinned renderer until the operator names one for redesign. No automatic redesign.

### B-cost: cost-proof (operator, 2026-10-26: "1 - let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work.")
No paid test run in charting or in any leaf, and no paid model launch in any grant. Leaves prove their work with hand-written sample packages run through the real renderer, validator and phase close. The operator's live run is the first paid use, and failures come back as seeds.

### B-spine: chain spine (A, autopilot, 2026-10-26)
Spine command: `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` over `buildSteps()` in `run-fixture-network.ts`. Stage table after this issue, in order:
| stage | kind | mode | owner |
| chain-per-site-display-copy | model | recorded (unchanged) | existing |
| chain-network-design-plan | model | fixture | site-design-producer |
| chain-per-site-site-design | model | fixture | site-design-contract |
| chain-per-site-design-check | script | real | site-design-contract |
| chain-per-site-site-render | script | real | renderer-package-cutover |
| chain-network-variety-review | model | fixture | all-kind-design-review |
`fixture` means a committed hand-written output labelled as hand-written, never as a recording (B-cost forbids the paid run that a recording needs). The homepage-only stages `chain-per-site-homepage-design` and `chain-per-site-homepage-render` and their recordings are deleted as outdated. Rule owner: the validator in `site-design-contract` is the one rule definition; the producer's instructions state it and the renderer imports it.

Not carried: every other decision in `issues/chart/satellite-generated-design/forks/` belongs to another leaf of this issue.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation: the model stage is not run (B-cost). Instructions are proven by the agreement test with the validator, and the plan check and design prep by their scripts on hand-written inputs. Names stay: the skill `design-satellite-homepage` and phase `network-homepage-design` keep their names, so the blueprint, ledger and recordings keep resolving (A, autopilot pick: removing churn over renaming).

## Leaf architecture

Owned surfaces:
- New `.claude/skills/_shared/libraries/frontend-design/`: `SKILL.md` and `LICENSE.txt` copied from `~/.claude/plugins/marketplaces/claude-plugins-official/plugins/frontend-design/skills/frontend-design/`, plus a provenance file (source path, author Anthropic, licence Apache-2.0, retrieval date, plugin version). The plugin manifest has no version field, so the version is the marketplace repo `anthropics/claude-plugins-official` with its `lastUpdated` stamp from `~/.claude/plugins/known_marketplaces.json` and the `SKILL.md` sha256. (C) Proof P1 in readiness covers `fetch-font.ts`, which the instructions keep using.
- `.claude/skills/design-satellite-homepage/`: `SKILL.md` description and routes; `subroutines/units/network-plan.md` output `[{site_id, direction, kinds: {<page_kind>: idea}}]`; `scripts/check-homepage-directions.ts` per-kind coverage and distinctness; `subroutines/units/site-design.md` writes the whole package, loads the vendored skill, states the validator rules and runs `check-site-design.ts`; `subroutines/repairs/site-design-repair.md`; `scripts/design-prep.ts` cycle-bound repair allowance of one; `scripts/check-design-instructions.ts` allows the vendored skill reference. `design-prep.ts` selects only new unbuilt sites, operator-named redesigns and new cycles (today line 97 takes all affected sites and line 423 treats an absent manifest as create work). (B) `design-prep.ts:37`, `check-design-instructions.ts:12` and `record-homepage-chain.ts:65` stop importing `homepage-design-render.ts`, which stays only for pinned 1.11.x rebuilds. (B)
- `.claude/skills/_shared/libraries/homepage-design.ts`: `DESIGN_REPAIR_ALLOWANCE` becomes 1 and the check counts repairs within a `cycle`; a new cycle starts only from an operator-requested redesign.
- Spine stage `chain-network-design-plan`.

Consumers of changed state: `record-homepage-chain.ts` copies `homepage-directions.json` into a recording (shape update). `photo-gate.test.ts`, `design-prep.test.ts`, `repair-regressions.test.ts` and `run-fixture-network.ts` read the directions file.
Open for the plan: the per-kind input the session receives for inner kinds. Bodies are writer output bound as `{{{body}}}`, and the session styles them.

Exclusions: validator (site-design-contract); renderer (renderer-package-cutover); review routing (all-kind-design-review).
