# Position

The brief's five settled forks are sound and I do not reopen any of them. But the grounding pass behind them stopped at the scanner's *shape* — the `check*(skill, root): Finding[]` pattern and the `skills:scan` wiring — and did not reach its *classification and exit-code path*. Reading that path changes what Workstream D actually has to do, and retires one settled decision's mechanism entirely.

Three findings, severity-ordered.

**1. Blocking severity — the check as specified in Workstream D cannot fail the build.**

`isShapeFinding` is `finding.kind !== 'size'` (`.claude/hooks/scripts/scan-skill-shape.ts`). `classifyFindings` routes every non-`size` finding into `shapeFindings`, and `toExitCode` counts only `violations`, `regressions`, `tracker_orphans`, and `scanner_errors` (`.claude/hooks/scripts/scan-skill-shape.ts`). So a new `FindingKind` member wired into `scanRepo` exactly as the brief's Workstream D directs produces a finding that lands in `shape_findings`, prints in the report, and **exits 0**.

This is not an oversight in the scanner — it is a documented staged-rollout contract. The file header states "`shape_findings` is the stable report-only array for legacy static shape findings during staged rollout" (`.claude/hooks/scripts/scan-skill-shape.ts`), and the contract restates it: "Legacy shape findings are reported but non-blocking until the relevant tracker row moves to `migrated` under an explicit `--tracker` config" (`.claude/workflow/skill-shape-contract.md`, `## What This Contract Does Not Govern`).

Acceptance criterion 4 — "`bun run skills:scan` fails on an introduced bare directive" — is therefore unreachable without an explicit classification change. Done literally, the issue ships a green build, a passing acceptance checklist, and a lint that enforces nothing. That is the worst available outcome, because it retires the concern.

The smallest safe fix inverts `isShapeFinding` from a blacklist to a legacy allowlist:

```ts
const LEGACY_SHAPE_KINDS: readonly FindingKind[] = [
  'catalog_presence', 'id_shape', 'surjection',
  'plural_field', 'singular_residue', 'leaf_static'
];

function isShapeFinding(finding: Finding): boolean {
  return LEGACY_SHAPE_KINDS.includes(finding.kind);
}
```

Every one of the six existing non-`size` kinds keeps its exact current classification, `size` keeps being a violation, and any kind added after today is blocking by default. One function body and one constant. It also fixes the latent trap for the *next* check author, who would otherwise repeat this mistake.

This requires a carve-out in the brief's preservation constraint that "`scan-skill-shape.ts`'s existing checks, tracker semantics, report shape, and exit-code behavior stay intact." Exit-code behavior for existing kinds stays intact; the new kind is blocking by design. The constraint needs that sentence, or it forbids the fix.

**2. High severity — the settled tracker-allowlist mechanism does not exist in the verify run, and no exemption surface is needed at all.**

`scanRepo` parses a tracker only when `options.trackerPath` is supplied, defaulting to `{ rows: [], errors: [] }` otherwise (`.claude/hooks/scripts/scan-skill-shape.ts`). `skills:scan` is `bun .claude/hooks/scripts/scan-skill-shape.ts` with no `--tracker` (`package.json`). So in every verify run `trackerRows` is empty and every skill's `trackerRow` is `undefined`. The contract says the same thing in prose: "exemption rows, when needed, are operator-supplied via the scanner's `--tracker <path>` flag" (`.claude/workflow/skill-shape-contract.md`, `## Purpose and Scope`). The tracker is an operator-supplied migration-triage input, not a committed in-repo allowlist. Registering a row in it would have no effect on `framework:verify:core`.

But the exemption need it was meant to serve does not arise, for two independently sufficient reasons:

- `findSkillDirs` filters out `_template` and `_shared` before discovery (`.claude/hooks/scripts/scan-skill-shape.ts`). `_template/SKILL.md` is never scanned. Workstream E's `_template` edit is invisible to the lint.
- The settled scope is `SKILL.md` bodies only, so the check reads `skill.content`, not `skill.markdownFiles`. `meta-create-skill/kit/*.md` are not `SKILL.md` files, so kit template examples are never scanned either — even though `meta-create-skill/` is itself a discovered skill directory.

The only residual case is a genuine `SKILL.md` that quotes the anti-pattern as documentation. `checkSingularResidue` already implements fenced-code-block tracking to avoid exactly that class of false positive (`.claude/hooks/scripts/scan-skill-shape.ts`). Any anti-pattern example belongs inside a fence, which the scanner already knows how to skip. That reuses an existing primitive in the same file instead of adding an exemption surface.

The operator's answer already recorded the fallback — "author template examples that already carry the canonical sentence so no exemption is needed." The evidence promotes that fallback to the primary path. This does not reopen the fork; it retires its mechanism as inapplicable and adopts the alternative the operator already authorized.

**3. Medium severity — three concrete design details the brief leaves to guesswork.**

*Signature.* Resolving directive targets against the live registry via `getSkillByName` is unnecessary. `scanRepo` already computes `const skillNames = new Set(skills.map((skill) => skill.skill))` from static discovery, currently used only for `tracker_orphans` (`.claude/hooks/scripts/scan-skill-shape.ts`). Threading that set in gives `checkCrossSkillLane(skill, skillNames, root)` — which matches the precedent set by `checkCatalogPresence(skill, catalog, root)` and `checkIdSurjection(skill, catalogRows, root)`, both of which already take a third argument (`.claude/hooks/scripts/scan-skill-shape.ts`). It also keeps the file inside its declared "Static-vs-runtime non-overlap" boundary rather than pulling in a runtime registry read.

*Fence handling is mandatory, and should be extracted rather than copied.* `admin-factory-update/SKILL.md` contains bash fences around the directive region (`.claude/skills/admin-factory-update/SKILL.md`). Without fence skipping the check produces false positives on the very file that motivated the issue. `checkSingularResidue` has the fence-tracking loop inline; a second copy in a new check violates DRY. Extract it to one helper and have both call it.

*Anchor discipline.* The clause belongs under `## SKILL.md Ownership`, which already carries the frozen anchor `#skill-md-allowed-content` (`.claude/workflow/skill-shape-contract.md`). A new clause that other surfaces will cite needs its own frozen anchor added to `## Citation Anchors`. That section states renaming an anchor "is a contract amendment and requires an addendum-log entry" (`.claude/workflow/skill-shape-contract.md`) — but the contract's own heading map carries no `## Addendum Log` section, so where that entry lands is an open item the implementation must resolve rather than assume.

One further tension worth naming: `## What This Contract Does Not Govern` currently disclaims that the contract "does not migrate any skill, change hook/runtime validation, set scanner thresholds, or update generators/templates" and assigns template work to "issue 02" and scanner work to "issue 04" (`.claude/workflow/skill-shape-contract.md`). A clause that mandates an exactly-matched sentence enforced by the scanner sits against that disclaimer. The clause itself is legitimate — it defines durable shape, which is the contract's job — but that paragraph needs a sentence acknowledging the new clause, or the contract contradicts itself in the same file.

# Recommended Direction

Keep all five settled forks. Change three things in the execution plan.

1. **Make the new finding kind blocking, explicitly.** Convert `isShapeFinding` to a `LEGACY_SHAPE_KINDS` allowlist so existing kinds keep their exact classification and new kinds block by default. Amend the preservation constraint to permit it. Add a fixture asserting `toExitCode(report) === 1` for a bare directive — not merely that a finding was produced. Every other acceptance criterion in this issue is a prose assertion; this is the only one with teeth, and it must be tested at the exit code, not at the finding array.

2. **Drop the tracker-allowlist deliverable and replace it with the fence rule.** Deliverable 5 becomes: anti-pattern examples in a scanned `SKILL.md` live inside a fenced code block; the check skips fences via the helper extracted from `checkSingularResidue`. Record in the brief that `_template` and kit templates are outside the scanned set by construction, so Workstream E carries no lint risk. This deletes an exemption surface rather than adding one.

3. **Fix the check's signature and reuse before writing it.** `checkCrossSkillLane(skill, skillNames, root)`, fed by the `skillNames` set `scanRepo` already builds. Extract fence tracking to a shared helper first, then write the check against it.

Execution order matters: land the classification fix and its exit-code fixture *before* Workstream B's prose repair. Then the repo genuinely goes red, and Workstream B genuinely turns it green. Repairing prose first and adding the check afterward means the check is never observed failing against real content, and a check never seen to fail is a check not known to work.

# Risks

- **The classification change alters exit codes for a whole repo of skills if `LEGACY_SHAPE_KINDS` misses a kind.** Mitigation: the union has exactly seven members today (`.claude/hooks/scripts/scan-skill-shape.ts`); enumerate the six non-`size` kinds and assert the list's completeness in a fixture, so adding a `FindingKind` without classifying it fails the test rather than silently becoming blocking or silently becoming report-only.
- **The verb set is the check's real attack surface.** Too narrow and mid-sentence directives escape; too broad and every prose mention of a sibling skill trips. The settled scope says all four directive forms, which pushes toward breadth, which pushes toward false positives on descriptive prose like "`admin-fetchmerge` owns and invokes `admin-pre-update-check`" (`.claude/skills/admin-factory-update/SKILL.md`) — a sentence that *describes* another skill's behavior rather than directing the reader. Mitigation: the check must distinguish second-person directives from third-person description, and the fixture set must include that exact line as a must-not-flag case. If it cannot be distinguished reliably, that is the one thing worth escalating at synthesis.
- **Exactly-matched boilerplate rots.** Six-plus copies of one sentence with the authoritative copy in a third file means a future wording change is a repo-wide edit. Mitigation: the check's failure message must quote the expected sentence in full, so a drifted site tells the author exactly what to paste.
- **The live `admin-factory-update` gate is non-deterministic.** It observes one model's routing choice on one run. A pass is evidence, not proof; a fail may be run variance. Mitigation: record the observation verbatim in the implementation log so a later regression can be compared against something concrete rather than a checkbox.
- **Adjacent defect, deliberately not absorbed.** `checkLeafStatic` contains a duplicated identical `if (line.includes('Agent('))` block that pushes the same finding twice (`.claude/hooks/scripts/scan-skill-shape.ts`). Every `Agent(` in a leaf subroutine yields two identical report entries. It is invisible in exit codes because the kind is report-only. It is out of scope here and should be its own issue; noting it so the next reader of that file does not mistake it for intended behavior.

# Simpler Alternative

If the classification change is judged too invasive for this issue, the smaller move is to skip the new `FindingKind` entirely and implement the check as a standalone fixture-style test under `.claude/hooks/tests/`, invoked from `framework:verify:core` alongside the other `test:*` entries (`package.json`). It would import `discoverSkills`-equivalent logic — which is the duplication the settled fork rejected — but it would block the build on day one without touching `isShapeFinding`.

I do not recommend it. It trades a one-constant change for duplicated discovery logic, and it leaves the next check author walking into the same report-only trap. Naming it only because it is the honest fallback if synthesis decides `isShapeFinding` is untouchable.

# Checklist

Additions and amendments to the brief's Workstream D, plus two ordering constraints. Everything else in the brief's checklist stands.

- [ ] Before writing the check, convert `isShapeFinding` to a `LEGACY_SHAPE_KINDS` allowlist enumerating the six existing non-`size` kinds.
- [ ] Add a fixture asserting the legacy six retain their current classification (`shape_findings`, exit 0 in isolation).
- [ ] Add a fixture asserting the `FindingKind` union and `LEGACY_SHAPE_KINDS` stay in sync, so an unclassified new kind fails loudly.
- [ ] Amend the brief's preservation constraint to permit blocking classification for the new kind while holding existing kinds' exit-code behavior fixed.
- [ ] Extract `checkSingularResidue`'s fence-tracking loop into one shared helper; repoint `checkSingularResidue` at it and assert its existing fixtures still pass unchanged.
- [ ] Implement `checkCrossSkillLane(skill, skillNames, root)` reading `skill.content` only, fed by the `skillNames` set `scanRepo` already builds; do not import `getSkillByName`.
- [ ] Enumerate the recognized directive verb set as a named constant in the code, not inline in a regex.
- [ ] Implement second-person-directive versus third-person-description discrimination, and record the rule in the contract clause so authors know which sentences require annotation.
- [ ] Make the failure message quote the full expected canonical sentence.
- [ ] Fixture: bare line-start directive → finding present **and** `toExitCode(report) === 1`.
- [ ] Fixture: bare mid-sentence directive → caught.
- [ ] Fixture: correctly annotated directive → clean.
- [ ] Fixture: paraphrased annotation → caught.
- [ ] Fixture: backticked non-skill token → not flagged.
- [ ] Fixture: descriptive third-person sentence naming a sibling skill, using `admin-factory-update`'s live "owns and invokes" line → not flagged.
- [ ] Fixture: bare directive inside a fenced code block → not flagged.
- [ ] Replace the brief's tracker-allowlist deliverable with the fence rule; record that `_template` and `_shared` are excluded by `findSkillDirs` and that kit templates are not `SKILL.md`, so no exemption surface is required.
- [ ] Add a new frozen anchor for the clause to `## Citation Anchors`, and resolve where the contract's required amendment addendum-log entry actually lands.
- [ ] Update `## What This Contract Does Not Govern` so its scanner-and-template deferral language does not contradict the new clause.
- [ ] Ordering: land the classification fix plus exit-code fixture before Workstream B, confirm `bun run skills:scan` exits 1 against the unrepaired repo, then repair prose and confirm it exits 0.
- [ ] Ordering: run `bun run skills:scan` immediately after the classification change and before adding the new check, to prove the legacy six did not change classification.

## Rebuttal Addendum

Codex's position converges with mine on the repair shape: skill-body prose is the primary prevention mechanism, the PreToolUse rule is a conditional backstop that must be kept and re-scoped rather than deleted, and `scan-skill-shape.ts` is the enforcement host. I accept four things it raised, and dispute five.

**Accepted, and one of them fills a real hole in my checklist.**

Codex's requirement that the scanner resolve backticked tokens against discovered registered skills rather than pattern-match verb plus backtick is not merely tidier — it prevents a live false positive I had not found. `admin-design-mini-blueprint/SKILL.md:68` reads "Use `parallel-with` only when phases have no write conflicts…"; `parallel-with` is a blueprint scheduling field, and `.claude/skills/parallel-with/` does not exist while all five directive targets do (`.claude/skills/admin-satellite-network-decommission/`, `.claude/skills/write-satellite-publish-cadence/`, `.claude/skills/cast-satellite-status-report/`, `.claude/skills/admin-fetchmerge/`). A verb-plus-backtick matcher without name resolution flags that line today. This is the strongest available argument for the `checkCrossSkillLane(skill, skillNames, root)` signature both of us landed on.

Codex's risk 3 — false compliance through distant boilerplate — is the one item in its position that exposes a gap in mine. My fixture list covers bare, mid-sentence, annotated, paraphrased, non-skill-token, third-person, and fenced cases, but has no *distance* case: a file where the exact canonical sentence appears somewhere and the directive is bare. Exact-string matching over the whole file would pass it. Add that fixture. Codex's structural formulation — the canonical sentence must be the next non-empty prose unit after the directive (`.claude/skills/admin-factory-update/SKILL.md:49`) — is better wording than my unstated "adjacent," and I adopt it subject to the list-item resolution below.

I also accept its tracker reasoning as independently reached: `classifyFindings(findings, row)` takes one row per skill and routes every finding on that skill through it (`.claude/hooks/scripts/scan-skill-shape.ts`), so a row added to exempt one example weakens unrelated checks on the same skill. Compliant examples over exemptions. And its reference-index spot-check (`.claude/docs/reference-index.md`) is required by the grounding contract regardless.

**1. The normative home Codex names does not exist.**

Codex places the clause "beside the existing composition/orchestration and `Agent`-lane contract," citing `skill-shape-contract.md#Composition-vs-Orchestration-Boundary`. There is no such heading. The contract's sections are `## Purpose and Scope`, `## SKILL.md Ownership`, `## Subroutine Ownership` (with `### Step 0 Library Discovery`), `## External-Control Boundary and Dispatch Contract` (with eight subheadings), `## What This Contract Does Not Govern`, and `## Citation Anchors` (`.claude/workflow/skill-shape-contract.md`).

The content Codex is pointing at sits inside `## Subroutine Ownership`, and its subject is subroutines as leaf executors: "Subroutines must not: … spawn another `Agent` worker against another skill" (`.claude/workflow/skill-shape-contract.md`, `## Subroutine Ownership`). The canonical-`Agent`-lane sentence Codex wants to sit beside is the *conclusion of that prohibition* — it explains why leaf executors do not delegate. Putting a clause there that instructs a `SKILL.md` author to route cross-skill work *through* `Agent` places a permission a few lines under its prohibition, inside a section governing a different file type.

All six live directive sites are in `SKILL.md` bodies. `## SKILL.md Ownership` is the section that governs `SKILL.md` content and already carries the frozen anchor `#skill-md-allowed-content` (`.claude/workflow/skill-shape-contract.md`, `## Citation Anchors`). That placement stands. This is a locator correction, not a preference: neither position can cite the heading Codex cited.

**2. Table-cell adjacency is unmotivated. List-item adjacency is the real gap, and neither of us specified it.**

Codex requires "table-cell directives requiring the sentence in the same cell or a contract-defined adjacent cell form," and repeats it in risk 3. A sweep of every `SKILL.md` for a table row beginning with a directive verb plus a backticked token returns nothing — there are zero live table-cell directives.

Meanwhile five of the six sites are numbered list items: `admin-satellite-decommission/SKILL.md:35`, `admin-satellite-decommission-abort/SKILL.md:33`, `admin-satellite-decommission-stage2/SKILL.md:30`, `admin-satellite-publish-cadence/SKILL.md:30`, and `admin-satellite-status/SKILL.md:35` all take the form `3. Invoke \`<skill>\` with <argument>.` Only `admin-factory-update/SKILL.md:49` is a paragraph-start directive.

So the adjacency rule that must actually be defined is list-item continuation: does the canonical sentence become a second sentence inside the same numbered item, an indented continuation paragraph beneath it, or the following list item? Five of six sites depend on that answer and neither position states it. Table grammar should be specified when a table directive exists. Building it now is YAGNI against a zero-instance surface while the five-instance surface stays unspecified.

**3. The verb set is two verbs, not a grammar.**

Codex frames detection as a "bounded grammar" that must be published, and its risk 1 asks for the grammar plus a manual review of every remaining registered-name reference. The live corpus is far narrower: `Run` once and `Invoke` five times across the six sites. A named verb constant plus `skillNames` resolution covers 6/6 today.

I support publishing the recognized set — my checklist requires it as a named constant and requires recording it in the contract clause so authors know which sentences need annotation. But "bounded grammar" invites a general matcher, and a general matcher is exactly what produces the `parallel-with` class of failure Codex itself warns about. Narrow verb constant, name resolution against `skillNames`, and third-person-description discrimination is the entire detector.

**4. "All sites, not only the six" is right as an instruction but unfalsifiable as an acceptance criterion unless it is relativized.**

Codex asks to repair all registered `SKILL.md` directive sites and separately inspect every remaining backticked registered-skill reference the grammar does not classify. The first half is correct. The second half, as an acceptance criterion, cannot be discharged — "every reference the grammar does not classify" is unbounded, and a reviewer cannot prove they finished.

The grounded sweep across every `SKILL.md` for the `{Run, Invoke, Delegate, Dispatch, Spawn}` verb set plus a backticked skill-shaped token yields exactly the six known sites. So completeness *is* establishable, relative to the published verb set. The brief should say so: the sweep is complete with respect to the published verb set, sites outside it are by definition not recognized directives, and widening the set is a later amendment with its own sweep. That makes the criterion checkable instead of aspirational.

**5. Codex's template recommendation collides with an explicit ownership deferral — and the live line is sharper than either of us recorded.**

Codex recommends adding the authoring requirement to `_template/SKILL.md` and the `meta-create-skill` kit files. `## What This Contract Does Not Govern` states: "issue 02 owns generator and template changes, including `meta-create-skill/SKILL.md` and `_template/SKILL.md`" (`.claude/workflow/skill-shape-contract.md`, `## What This Contract Does Not Govern`). Both surfaces Codex names are claimed there by path. My own position flagged that section's disclaimer generically; the live line names the exact files Workstream E targets.

That is an ownership conflict, not a wording contradiction, and it is an operator call at synthesis. Either Workstream E amends that line to claim those surfaces for this issue, or Workstream E defers to issue 02 and this issue ships contract clause, six annotations, reachability corrections, and the lint. My preference is to amend the line explicitly — the templates are where the next generated skill acquires or misses the lane sentence, so deferring them leaves the generator emitting non-compliant skills — but silently editing files another issue owns is how a contract rots, so the amendment must be stated in the brief rather than assumed. Note also that this decision is invisible to the lint either way: `findSkillDirs` excludes `_template`, and kit files are not `SKILL.md` (`.claude/hooks/scripts/scan-skill-shape.ts`).

**Not disputed.** Codex's gloss that the contract owns the wording and semantics while copied occurrences are conformance instances rather than competing definitions is better phrased than mine and should go into the brief verbatim. Its rejection of a frontmatter `invokes:` declaration is right for the right reason — the executor meets the body directive at the moment it chooses a tool. Its risk 5 reaches my conclusion on the live `admin-factory-update` gate from a different angle (it needs a real upstream update context, so it cannot be automated; a pass is evidence, not proof), and the brief should carry both framings. Preserving the rule implementation and priority, preserving each composed skill's ownership and halt semantics, and extending the existing scanner rather than adding one are agreed.

## Addendum Log

- 2026-07-25 — Independent planning position written against the grill-sharpened brief. Grounded in the scanner's classification and exit-code path, which the brief's Workstream D had not reached. Accepts all five settled forks; reports one blocking defect (new finding kinds are report-only, so the lint cannot fail the build), one high-severity mechanism failure (the tracker allowlist is not wired into `skills:scan` and no exemption surface is needed), and three design details (check signature, mandatory fence handling, anchor discipline).
- 2026-07-25 — Added rebuttal round 1 against Codex's independent position: accepted the distant-boilerplate fixture gap and the name-resolution requirement (grounded in the live `parallel-with` false positive), corrected the non-existent contract heading Codex cited, replaced its table-cell adjacency demand with the five-instance list-item form, narrowed the verb "grammar" to the two live verbs, relativized the full-sweep criterion to the published verb set, and escalated the `_template`/`meta-create-skill` ownership conflict with issue 02.
