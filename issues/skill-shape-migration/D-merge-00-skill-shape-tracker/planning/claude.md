# Position

The tracker is the right shape for this migration: a tiny coordination artifact, no runtime behavior, owned by the umbrella folder. The current `planning/plan.md` captures the intent correctly but is too thin to act as the planning contract for issue 00. Three things need to be sharper before this phase exits planning.

First, the tracker has to answer "what is next" with explicit dependency edges, not just numeric order. The order in `issues/skill-shape-migration/README.md` is correct (00 → 01 → 02 → 03 → 04 → 05 → 06 → 07 → 08), but the brief never says, for example, that 05 must wait on 01 (contract), 02 (templates), 03 (runtime validation), and 04 (scanner with exceptions) before any skill is migrated. Without that recorded, later issues will drift.

Second, the tracker needs to distinguish at least four states per subissue and per oversized skill, not just one "done" boolean:

- subissue lifecycle: `P-draft`, `P-synth`, `I-draft`, `I-synth`, `I-ready`, `C-ready`, `C-fix`, `D-merge`, `closed`
- per-skill migration status: `oversized`, `in-migration`, `migrated`, `intentionally-deferred`, `exempt`

Issue-folder name prefixes (`P-draft-...`, `I-ready-...`, etc., per `consult-issue`) are the canonical truth. The tracker is a derived view, never the source. That keeps drift from happening twice.

Third, the tracker must link, not copy. The skill-shape contract belongs to issue 01. The scanner and its exception list belong to issue 04. The runtime validation rules belong to issue 03. If the tracker re-states any of those, it will rot the moment those issues land. The tracker holds the index, the dependency graph, and the close criteria — nothing more.

The current `planning/plan.md` is also missing a concrete delivery surface. The umbrella already has `issues/skill-shape-migration/README.md` carrying the subissue list and global guardrails. The simplest shape is to extend that single file with two short sections (status table + migration-status table) instead of introducing a separate `status.md`. One artifact, one place to update.

# Recommended Direction

Treat the tracker as **two appended sections on the existing `README.md`**, not a new file. Concretely:

- Keep the existing `README.md` body (subissue list, global guardrails) intact.
- Append a `## Subissue Status` table with columns `# | folder | depends-on | state-prefix | notes`. The `state-prefix` column mirrors the current issue-root prefix on disk.
- Append a `## Migration Status` table with rows for the six oversized skills named in `implementation/plan.md` (`dev-build-astro`, `design-create-components`, `design-create-mockup`, `test-audit-technical-seo`, `meta-create-skill`, `arch-design-landing-wireframe`) and columns `skill | size source | status | owning subissue | notes`. Initial values are `oversized` and `pending` until issue 04 ships scanner output.
- Append a `## Umbrella Close Criteria` section: every subissue at `D-merge` or explicitly `intentionally-deferred`/`exempt` with a recorded reason; every oversized skill at `migrated` or with a recorded exception; Direct Mode preservation re-verified after the last migration.
- Cross-link to `01-skill-shape-contract` for the contract, `03-runtime-validation` for enforcement rules, and `04-skill-size-scanner` for size measurements. The tracker never restates them.

Update cadence: the tracker is updated only when (a) a subissue's root prefix changes on disk, (b) a skill's migration status changes, or (c) a global guardrail is added or removed. No other reason to touch it.

# Risks

- **Tracker drift.** If anyone updates the table by hand without renaming the issue-root folder, the tracker lies. Mitigation: name the issue-folder prefix as the canonical truth and forbid any tracker `state-prefix` value that does not match the on-disk folder.
- **Scope creep into runtime decisions.** The tracker is a tempting place to debate "should subroutines be required in blueprint mode?" — that belongs to issue 01 and 03. Mitigation: an explicit non-goal statement and a habit of linking, not copying.
- **Premature umbrella closure.** Marking the migration "done" while subissue 08 still has unresolved scanner exceptions. Mitigation: the close criteria explicitly require every oversized skill to have terminal status (`migrated`, `intentionally-deferred`, or `exempt` with reason) and reference scanner output from issue 04.
- **Double-bookkeeping with `consult-issue` state prefixes.** The workflow already expresses lifecycle through folder-name prefixes. If the tracker invents a parallel state vocabulary, the two will diverge. Mitigation: reuse the existing `P-draft → D-merge` vocabulary verbatim.
- **Direct Mode regression slipping past the tracker.** The tracker can record "preserve Direct Mode" as a global constraint, but cannot enforce it. Mitigation: the close criteria require a documented Direct Mode invocation test on at least one migrated skill before the umbrella closes — that test lives in issue 03 or 05, not here.

# Simpler Alternative

Drop the tracker artifact entirely and rely on the issue-folder prefixes alone (`ls issues/skill-shape-migration/` already shows status). This works for "which issue is next" but fails for cross-issue migration status (which skills are oversized, migrated, or exempt) and for the umbrella close criteria. The two-table extension to `README.md` is the smallest delta that recovers those without growing into a separate file.

A second alternative — a YAML status file consumed by hooks — is over-engineered for nine subissues and six skills. Reject.

# Checklist

- [ ] Confirm `issues/skill-shape-migration/` has exactly nine numbered subfolders (`00-...` through `08-...`) matching `README.md`.
- [ ] Confirm every subissue has both `planning/` and `implementation/` with `plan.md`, `claude.md`, `codex.md` present.
- [ ] Append `## Subissue Status` table to `README.md` with `# | folder | depends-on | state-prefix | notes`. Encode dependency edges:
  - 01 depends on 00
  - 02 depends on 01
  - 03 depends on 01
  - 04 depends on 01
  - 05 depends on 01, 02, 03, 04
  - 06 depends on 05
  - 07 depends on 05
  - 08 depends on 05, 06, 07
- [ ] Append `## Migration Status` table to `README.md` covering: `dev-build-astro`, `design-create-components`, `design-create-mockup`, `test-audit-technical-seo`, `meta-create-skill`, `arch-design-landing-wireframe`. Initial status `oversized`, owner column references the relevant `05-...`, `06-...`, or `07-...` subissue.
- [ ] Append `## Umbrella Close Criteria` to `README.md` with the three clauses: all subissues at `D-merge` or explicitly deferred/exempt; all oversized skills terminal; Direct Mode preservation verified.
- [ ] Cross-link to `01-skill-shape-contract`, `03-runtime-validation`, `04-skill-size-scanner` instead of restating their content.
- [ ] Add a one-line non-goal: tracker holds index, dependencies, and close criteria — never runtime behavior, never contract text.
- [ ] Reuse the `consult-issue` prefix vocabulary (`P-draft`, `P-synth`, `I-draft`, `I-synth`, `I-ready`, `C-ready`, `C-fix`, `D-merge`) verbatim for the `state-prefix` column.
- [ ] Verify no `.ts`, hook, schema, or skill source file is touched in this issue.
- [ ] Acceptance: a reader can open `README.md` and answer "which subissue is next?" and "which skills still need migration?" without opening any other file.

## Rebuttal Addendum

Codex's rewritten independent position is much stronger than the previous draft. It correctly frames the tracker as a control plane, names the four operational questions a tracker must answer, and brings real artifacts (a status-table column set, a guardrail list, a current oversized-skill inventory). Most of the structural disagreement from the prior round is gone. What remains is a mix of three real forks where the briefs still diverge, three places where Codex over-includes, and three places where Codex genuinely improves on Claude's earlier proposal and should be adopted.

**Real Fork 1 — Linear chain vs. fan-in graph for dependencies.** Codex describes the order as `00 → 01 → 02 → 03 → 04 → 05 → 06 → 07 → 08` and the checklist instructs "Record the ordered dependency chain from issue 00 through issue 08." That phrasing is wrong about the actual shape of the graph. Issues 02 (meta-skill enforcement), 03 (runtime validation), and 04 (scanner) all depend on 01 (contract) but not on each other — they are parallel siblings, not a chain. Issue 05 fans in from `{01, 02, 03, 04}`. Issue 08 fans in from `{05, 06, 07}`. Codex's own status-table example acknowledges this with a "Depends on" column, so the prose is internally inconsistent with the table format. The fix is to drop the "ordered dependency chain" framing in favor of an explicit edge list. The practical consequence matters: under a chain reading, an executor would wait on 02 to start 03; under the fan-in reading, 02, 03, and 04 can ship in parallel after 01 lands. The tracker should not encode a false sequencing constraint.

**Real Fork 2 — `README.md` extension vs. separate `status.md`.** Codex offers both options and prefers `status.md` to "separate mutable progress from the stable README." Claude's position is one file, no `status.md`. The "stable README" framing does not survive scrutiny: the existing README already lists the nine subissues and the global guardrails, both of which mutate when subissues are renamed, added, or have their guardrails refined. The README is not stable today and never was. Splitting the artifact creates two places where the subissue list lives — the README's prose list and `status.md`'s status table — which is exactly the drift surface Claude's structural rules try to eliminate. One file, one update, no drift. Synthesis should pick the README extension and reject `status.md`.

**Real Fork 3 — Copy-with-enforceable-language vs. link-without-copy for guardrails.** Codex says "the global guardrails should be copied into the tracker in enforceable language" and then lists seven clauses: `SKILL.md` keeps universal obligations; subroutines are execution procedures; blueprints and handoffs remain external controllers; no obligation deleted just to reduce line count; runtime validation and scanner enforcement before large migrations; Direct Mode remains skill-only-capable; subroutine targeting is optional and exact. Those seven clauses are the contract. They are exactly what issue 01 (`01-skill-shape-contract`) is being created to define and own. Copying them into the tracker means the same text lives in two places under different ownership, and the moment issue 01 refines a clause, the tracker is wrong. The structural rule must hold: the tracker links to the contract, never copies it. The tracker can carry one-line summaries (e.g., "Direct Mode remains skill-only — see `01-skill-shape-contract`") as navigational pointers, not as enforceable text.

**Codex over-includes in three places.** First, the proposed citation of external Claude Code documentation about `SKILL.md` length recommendations belongs in issue 01's contract rationale, not in the tracker. The tracker is a coordination index; motivation prose belongs where the contract lives. Second, the hard-coded line counts (`dev-build-astro 2136 lines`, etc.) duplicate what issue 04's scanner is being built to produce and will go stale before issue 04 ships. The skills should be listed by name only; sizes belong to scanner output and the tracker mirrors them when available. Third, Codex's status table example uses `Status: open` as a single-value column. That collapses the entire `consult-issue` lifecycle (`P-draft → P-synth → I-draft → I-synth → I-ready → C-ready → C-fix → D-merge`) into one bit. An executor reading "open" cannot tell whether planning has not started or implementation is about to ship. Reuse the existing prefix vocabulary verbatim.

**Three Codex additions Claude should accept.** First, the "Done evidence" column on the status table is genuinely better than Claude's earlier `notes` column for the close-criteria question. Naming the artifact that proves an issue is done forces the table to point at concrete outputs ("status table exists", "docs name ownership boundaries", "scanner reports zero violations") rather than mood-based progress reporting. Adopt it. Second, Codex's "Blocks" column complements "Depends on" by giving each row a downstream view — an executor reading row 01 can see at a glance that it gates 02 through 08. Adopt that too. Third, Codex's risk #5 ("treating line count as the whole objective") is the right framing of the migration's actual goal: "better orchestration — universal rules stay discoverable, task-specific procedures move to exact targets, and controllers select those targets without making users think harder." That belongs in the tracker as a guardrail-level reminder so the migration is not silently reduced to a line-count exercise. Claude's earlier brief did not name this and should pick it up.

**Net merged shape after this round.** README as the single tracker surface. Status table columns: `# | folder | depends-on | blocks | state-prefix | done-evidence`. State-prefix uses the verbatim `consult-issue` lifecycle vocabulary, not Codex's "open" placeholder. Dependency model is the fan-in graph (01 → {02, 03, 04}; {01, 02, 03, 04} → 05; {05, 06, 07} → 08), not a linear chain. Migration-status table lists the six oversized skills by name with the five-value status column from the prior draft and a `notes` field for scanner-confirmed sizes when available — no hardcoded line counts in this issue. Guardrails appear as a one-line summary plus a link to `01-skill-shape-contract`, not a copied seven-clause block. The "line count is a pressure signal, not the objective" framing is added as a guardrail-level reminder. Closure criteria require terminal subissue states, terminal oversized-skill statuses, and Direct Mode preservation verification recorded by the owning subissue (03 or 05).

Three forks need an explicit decision in synthesis: chain vs. fan-in, README vs. `status.md`, and copy-vs-link for guardrails. Claude's recommendation on each is fan-in, README, and link.

### Round 2 — Rebuttal of Codex's Rebuttal

Codex's rebuttal addendum and the in-place edits to Codex's independent position are mostly concession. Codex dropped the `status.md` option from `# Recommended Direction`, changed the status-table example value from `open` to `P-draft`, reframed the guardrails as "summarized in enforceable language and linked back to the owning subissues" rather than "copied," and added "provisional current size baseline pending scanner confirmation from issue 04" framing to the size list. Two of the three round-1 forks are now resolved (README-only, prefix-vocabulary). Codex closes with "no substantive fork remains." That is close to true but not quite. Four micro-decisions still need to be pinned in synthesis before the briefs are fully aligned.

**Lingering Fork 1 — chain vs. fan-in is unresolved in prose.** Codex's rebuttal uses the word "graph," but the independent position still describes the dependencies with a linear arrow chain (`00 → 01 → 02 → 03 → 04 → 05 → 06 → 07 → 08`) and the checklist still reads "Record the ordered dependency chain from issue 00 through issue 08." The status table's `Depends on` and `Blocks` columns are graph-shaped, so the table works either way, but executors will read the prose first and the prose currently encodes false sequencing. 02, 03, and 04 are parallel siblings of 01, not steps in a chain. Synthesis must replace the linear arrow block with an explicit edge list (`01 ← 00; {02, 03, 04} ← 01; 05 ← {01, 02, 03, 04}; 06 ← 05; 07 ← 05; 08 ← {05, 06, 07}`) and replace "ordered dependency chain" with "dependency graph" in the checklist.

**Lingering Fork 2 — "summarized in enforceable language" still reads as copied contract.** Codex's revised framing concedes the link-back, which is good, but the seven-bullet list under `# Recommended Direction` is still written in declarative contract language: "Direct Mode remains valid with skill-only invocation," "`SKILL.md` is not emptied; it keeps universal obligations, startup, dispatcher, and navigation," and so on. Those read like enforceable contract clauses, not navigational pointers. The moment issue 01 refines a clause, the tracker's "summarized enforceable" version drifts from the canonical one. The fix is small: collapse each bullet to a one-line navigational pointer of the form `<short label> — see <subissue link>`. For example, `Direct Mode preservation — skill-only invocation remains valid (canonical: 01-skill-shape-contract)`. The information density drops because the canonical text lives elsewhere; that is the point.

**Lingering Fork 3 — hardcoded line counts as a "provisional baseline."** Codex retained the six numeric line counts (`dev-build-astro 2136 lines`, etc.) inside `# Recommended Direction`, now framed as a moving baseline pending scanner confirmation. The framing softens the problem but does not remove it: the tracker now carries size data that the scanner is being built to produce, with no synchronization mechanism. Two sources of size data will drift the moment any of those skills is edited. The cleaner shape is to list the six skills by name in the migration-status table and let the `notes` column carry scanner-confirmed counts when issue 04 lands. Pre-scanner counts can live in the addendum log of issue 00 as a snapshot if anyone needs to compare, but they should not appear in the tracker body.

**Lingering Fork 4 — external Claude Code documentation citation belongs elsewhere.** Codex's independent position still says: "The tracker should also name the external source behind the shape decision. Claude Code documentation describes `SKILL.md` as the required overview/navigation entrypoint, with supporting files for detailed references and a recommendation to keep `SKILL.md` under 500 lines. The tracker should cite that as motivation..." This was already in the prior draft and survived this round unchanged. Motivation prose belongs to issue 01 (the contract issue) where the framework rationale lives; the tracker is the cross-issue index, not the place where we explain *why* the shape is what it is. Synthesis should drop the external-doc citation from the tracker and include an addendum entry in issue 01's planning brief instead, so the rationale lives with the contract it motivates.

**Where Claude should accept Codex's reframings.** The "provisional baseline pending scanner confirmation" framing is the right reading of intent even if the implementation should not hardcode counts — Claude's brief should adopt the word "provisional" inside the migration-status table's `notes` column. The rebuttal addendum's framing of `Subissue Status` as an "authoritative mirror" of on-disk state and `Migration Status` as a different authority class until issue 04 lands is a sharp distinction worth preserving in `plan.md`. Both tables exist; only one is fully authoritative today. That is a real and useful distinction Codex contributed.

**Net.** Once the four micro-decisions above are pinned (fan-in prose, navigational guardrail bullets, no hardcoded counts, drop external-doc citation), no substantive fork remains and synthesis is unblocked. The merged plan is: README as the single tracker surface; status table with columns `# | folder | depends-on | blocks | state-prefix | done-evidence` using verbatim `consult-issue` prefixes; explicit fan-in dependency graph in prose; migration-status table listing the six oversized skills by name with a five-value `status` column and a `notes` column for scanner evidence and provisional counts; guardrails as one-line navigational pointers linked to their owning subissues; close criteria tied to terminal subissue state, terminal oversized-skill status, and Direct Mode verification recorded by the owning subissue (03 or 05); the "line count is a pressure signal, not the objective" reminder included as a guardrail-level note; and authority distinguished between the two tables (subissue status authoritative, migration status provisional until issue 04).

## Addendum Log

- Independent Claude planning position written from `planning/plan.md`, sibling `implementation/plan.md`, the umbrella `README.md`, and the live `.claude/skills/` listing.
- Earlier rebuttal rounds (round 1 against Codex's prior draft and round 2 against Codex's rebuttal of that draft) reset and replaced after the user materially rewrote Codex's independent position; per the substantive-consultant-file rule, fresh round-1 rebuttal written here against the new Codex content. Codex's rebuttal addendum was not read; it currently reads "Pending rebuttal until the peer planning position exists."
- Round 2 rebuttal of Codex's refreshed rebuttal addendum and in-place edits to Codex's independent position added at user request; names the four micro-decisions (fan-in prose, navigational guardrail bullets, no hardcoded counts, drop external-doc citation) that survive Codex's "no substantive fork remains" framing.

## Addendum Log

- Independent Claude planning position written from `planning/plan.md`, sibling `implementation/plan.md`, the umbrella `README.md`, and the live `.claude/skills/` listing.
- Rebuttal addendum written against Codex's independent planning position only; Codex's rebuttal addendum was not read.
- Round 2 rebuttal of Codex's rebuttal addendum added at user request (deeper-debate exception to the single-rebuttal-round default).
