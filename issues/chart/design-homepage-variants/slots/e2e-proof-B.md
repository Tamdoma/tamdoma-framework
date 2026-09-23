# E2E proof — independent B round

Read 2026-09-23. Slot A was not read. This is a proposed in-session experiment for A, not a claim that B ran it. All taken forks remain locked, including local Lens simulation rather than a live Lens smoke test. A's model-selection, Chrome and private-publisher capabilities are operator-supplied facts. Their exact runtime configuration has not been inspected here.

## E1 · Where does the in-session experiment end?

**Findings.** The operator requests three medical-aesthetics homepage variations in this chart session (`forks/e2e-proof.md:4,13`, relative to this chart). Current machinery still specifies eight units per worker, old motion libraries and a two-turn restriction (`.claude/skills/design-create-mockup/SKILL.md:159`, `.claude/skills/design-variant-batch/SKILL.md:15–18,38–44`). Invoking it unchanged does not mimic the settled process. Downstream fidelity is a separate risk: components read both chosen HTML and shared fonts, while Astro reads shared typography fields (`.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md:137–141`, `.claude/skills/dev-build-astro/subroutines/phases/font-setup.md:58–63`).

**Research: operator**, intake correction and E1 above. **Primary code**, inspected paths establish the distinction between a proposed workflow and existing execution.

- **O1 (recommended):** End at three independently built, reviewed, interactive variants privately presented to the operator. Mimic the settled contracts in scratch inputs, without invoking obsolete instructions or changing framework files. This directly answers the requested design experiment at the lowest cost. Name the result “in-session variant-process proof,” with downstream extraction/build and lifecycle wiring explicitly untested.
- **O2:** Also take an operator-selected variant through components and a scratch Astro build, checking font/motion fidelity. Broader evidence, but adds a selection dependency and implementation work beyond producing the three alternatives.

**Pitfalls.** Neither option proves the future skill implementation until those skills exist and are tested. Do not quietly insert a post-selection token rebuild. Do not claim coverage of all four blueprint executions from one clinic example.

## E2 · How are the three builds isolated?

**Findings.** One unit per worker and no sibling briefs are locked. Merely creating three files or asking the same ongoing conversation to forget previous designs does not satisfy that. The current batch wrapper's name and `context: fork` do not establish the exact isolation of A's separate subagent tool (`.claude/skills/design-variant-batch/SKILL.md:4,38–42`).

**Research: primary documentation**, [Claude Code subagents](https://code.claude.com/docs/en/sub-agents#what-loads-at-startup), read 2026-09-23: ordinary subagents start fresh from their delegation message, while conversation forks inherit history. Project instructions may also load. Verify the installed tool's behaviour rather than equating every “subagent” with a clean context.

- **O1 (recommended):** A plans three short briefs, then launches three fresh non-fork workers explicitly selecting the operator's Opus 5.5 model. Each gets the same approved facts and functional contract, only its own brief, readable relevant paths and a separate output directory. No automatic preload of the old design skill. Record requested/resolved model and effort where exposed. This directly mimics K2.
- **O2:** Run those fresh workers sequentially if concurrency or shared tools constrain A. Independence remains intact, but total elapsed time rises.

**Pitfalls.** Confirm the exact model identifier accepted by A's tool. Do not silently substitute another model or report the parent's identity as the worker's identity. Shared browser control should be serialized. Audit inherited instructions and file reads for old taste mandates or sibling designs. Filesystem separation helps prevent accidental reads but is not a security sandbox by itself.

## E3 · Who judges, and do we run a baseline?

**Findings.** P1/P2 already require independent rendered review, concrete pairwise comparison and at most one distinctness rebuild (`forks/pre-selection-review.md:22–23`). K4 records runtime usage/time for this prototype and reserves actual before/after injected-byte measurement for implementation. A fresh reviewer must see the outputs, not just planner descriptions or builder self-ratings.

**Research: practitioner**, Prithvi Rajasekaran, Anthropic Labs, [Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps), read 2026-09-23: separate browser evaluators improved feedback, but repeated refinement increased cost and could steer outputs toward a common aesthetic. This supports the locked bounded repair, not a new scoring loop.

- **O1 (recommended):** A fresh evaluator inspects all three pages and evidence, then the operator judges usefulness and chooses a direction. No fresh baseline generation: record absolute runtime, loaded files, available token/cache usage and repairs. This gives a useful acceptance experiment without spending another full run on obsolete machinery. Make no measured “better/faster than old process” claim.
- **O2:** Add an old-process baseline with the same approved inputs and model settings, recording first-pass and repaired results separately. Present sets without process labels for operator comparison. More useful for comparative claims, but doubles generation work and one run per arm remains weak evidence of general improvement.

**Pitfalls.** A separate text-only reviewer cannot independently judge motion from screenshots alone. Give it browser access or recorded interaction sequences with clear evidence limits. Missing usage counters are “unavailable,” never zero or estimates presented as actuals. Old-model historical outputs confound a new-model comparison. Do not turn similarity judgment into an arbitrary numerical threshold.

## E4 · What does the operator provide, and what may A create?

**Findings.** “I'll give it to you here” leaves the promised operator input unresolved (`forks/e2e-proof.md:4`). The fixed case is injectables and lasers, exactly three variants, and clearly synthetic identity without invented credentials, testimonials or outcomes (`:13–14`). Fonts and palette must remain the same supplied facts across workers, while unspecified typography remains creatively free under T2.

**Research: operator**, the verbatim correction and carries are the strongest source for this fixture. No outside source can decide which brief or assets the operator intends to supply.

- **O1 (recommended):** Obtain the promised brief before generation. A fills only explicitly missing fixture material: synthetic name/logo/palette, approved neutral homepage copy and navigation, usable imagery with source/rights notes, and font delivery facts where specified. Freeze the shared input pack before dispatch. Leave unspecified design choices to each variant.
- **O2:** Operator supplies only the injectables/lasers premise and explicitly delegates the entire synthetic input pack to A. Faster setup, but it tests a model-authored brief rather than fidelity to a real client packet.

**Pitfalls.** Do not invent a named clinician's credentials, patient quote, before/after result or medical promise to make the design persuasive. Use a consistent shared content source, and mark booking/contact controls as demo behaviour rather than connecting them to a real clinic. Do not mandate three different font providers or visual styles to force coverage. The commercial/local/hosted/system font fixtures remain implementation tests under T3.

## E5 · Where are the variants shown, and what is retained?

**Findings.** The private-artifact publisher is available to A by operator statement, but its support for external scripts, fonts, multiple assets and nested paths is not established here. It is not the Lens connector. Lens normally injects its widget at serve time (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md:53`), publishes a complete mirrored asset set (`:63`) and records paths/hashes (`:83`). Its prevalidation allows external URLs but only checks a closed HTML-attribute inventory, not CSS/JS references (`integrations/lens/README.md:141–145`).

**Research: operator**, private publisher availability and P3-B. **Primary local docs**, Lens contracts above. No source supports treating a private artifact URL as proof of Lens serving.

- **O1 (recommended):** Serve the scratch set locally beneath a non-root clinic prefix for the agreed Lens simulation, then publish the same three interactive variants and a simple chooser through A's private publisher. Preflight publisher capabilities before building around them. Retain the input pack, briefs, exact tested HTML/assets, hashes, review evidence and concise measurements with the chart proof until operator acceptance and implementation handoff. Delete disposable servers/helpers afterwards, not the only review artifacts.
- **O2:** Use a dedicated synthetic Lens project through the real connector, still keeping P3-B's local review and existing gallery identity check. Closer transport fidelity, but requires real project/domain/access setup and retains the accepted absence of live-host smoke proof.

**Pitfalls.** No arbitrary hosted service substitution if the private publisher strips required behaviour. Report that limitation for a hosting decision. Do not upload the whole scratch directory with private notes or keys. A fake annotation button proves only overlay coexistence, not the Lens widget contract. Local simulation must identify the runtime/fixture and CSP it uses (`integrations/lens/review-csp-contract.ts:1–33`); record unrepresented behaviour. If no real Lens publish occurs, record prototype file hashes honestly without fabricating a connector `publish.json`. Do not change or erase a real client project: Lens mirroring prunes absent remote files (`integrations/lens/README.md:133`).

## E6 · Which browser floor and simulation capabilities are actually available before dispatch?

**Findings.** The locks repeatedly say “agreed browser floor,” but the inspected taken answers do not enumerate browsers/versions. The stated A capability is Chrome. A mobile viewport in Chrome is not evidence from Safari or Firefox. Likewise, a private publisher does not itself supply a local Lens widget simulation. These are execution prerequisites, not reasons to weaken the settled review requirement silently.

**Research: primary documentation**, [Playwright browsers](https://playwright.dev/docs/browsers), read 2026-09-23: Chromium, Firefox and WebKit are separate targets. Playwright WebKit is not branded Safari, and platform-dependent behaviour can differ. This defines what extra testing would and would not prove.

- **O1 (recommended):** Before dispatch, name the required browser/version coverage and verify available automation or operator-provided testing for each. A runs Chrome and supplies reproducible artifacts for any additional agreed targets. Establish the local prefix/widget test setup at the same time. Keep missing required coverage visibly incomplete until supplied.
- **O2:** Explicitly agree a Chrome-only floor for this prototype, retaining desktop/mobile, reduced-motion and failed-JS checks, with a clearly limited result. Faster given A's stated tools, but it establishes no wider compatibility and must not be reported as such.

**Pitfalls.** Do not promise Safari from Linux WebKit, physical touch coverage from viewport resizing, or all-model gains from this one model/run. Capability checks should happen before spending three worker runs, not at final review.

**Challenge check.** O1 at E1 deliberately limits the experiment to the requested variants. It validates the proposed creative process and review contract, not downstream code preservation, the production lifecycle or actual Lens runtime. Those boundaries must appear in the result alongside the interactive artifacts. No recommendation relies solely on model knowledge, and no experiment or publication was performed in this research round.
