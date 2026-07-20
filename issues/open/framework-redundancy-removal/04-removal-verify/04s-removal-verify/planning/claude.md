# Position

The brief's verification contract is sound in shape but its headline acceptance criterion is falsifiable today: "zero matches outside `issues/`" is already false for two intentional reference classes that no straggler fix should remove. A live scan run during this pass found `learnings` / `corrections.md` tokens in exactly five files — the legacy-tree migration lane that detects and migrates old `.spec/learnings/corrections.md` layouts, plus its four covering tests (`test-migrate-mode-source.ts`, `test-migrate-patch-archive.ts`, `test-mode-drift-pretool.ts`, `test-write-lane-reachability.ts`) `.claude/hooks/infrastructure/ensure-spec-exists.ts`. It also found `improve-` category tokens only inside a deliberate negative-proof fixture that asserts `improve-`-prefixed skill/agent names are now *rejected* `.claude/hooks/tests/test-validate-mode-source.ts`. The configured grounding index carries no removed-concept rows, and no other term (`COR-N`, `improvements.md`, `principles-improve`, `/.spec/improvement/`, `test-review-code`, `admin-review-handoff`) matched anywhere outside `issues/` `.claude/docs/reference-index.md`.

So the leaf's real planning question is not "how do we scan" — the scan is a grep sweep — but "what counts as residue." The brief already concedes exemptions for prose uses of `improve`, but the exemption concept must be generalized into a small closed taxonomy, or implementation will face a false choice between recording a "failing" scan and deleting legacy-migration support (which would relitigate settled leaf decisions and change live hook behavior, both banned by the brief's `## Non-Goals`).

# Recommended Direction

Keep the brief's scan-and-gate structure and sharpen one thing: replace the bare "zero matches" wording with "zero unexempted matches," backed by a recorded exemption ledger with exactly three admissible classes:

1. **Prose exemptions** — innocent English uses of `improve`/`improvement` (already in the brief).
2. **Negative-proof fixtures** — test content that names a removed token specifically to assert the framework now rejects it (e.g. the `improve-harden-hooks` fixture) `.claude/hooks/tests/test-validate-mode-source.ts`. These are the removal's own regression guard; deleting them weakens the series outcome.
3. **Legacy-migration surfaces** — code and tests whose job is to recognize the *old* layout in downstream projects and migrate it away `.claude/hooks/infrastructure/ensure-spec-exists.ts`. These reference removed names precisely because the names must never reappear in live trees.

Every ledger entry names the file, the matched term, its class, and a one-line reason (for classes 2 and 3, the live behavior that requires the token). Any match outside the ledger is a straggler: fix it, attribute it to leaf 01, 02, or 03, and re-scan. The ledger itself is part of the closure evidence, so a future auditor re-running the scan can reconcile every hit rather than inheriting an unexplained nonzero count.

Mechanically: one term-driven `grep -rn` sweep per term with word-boundary-aware patterns for the `improve` family, excluding `issues/`, `node_modules/`, and `.git/`; run `bun run hooks:typecheck` and `bun run hooks:verify` on the merged tree; record raw per-term output plus the ledger in this leaf's implementation record. No permanent scan script — the evidence artifact is the recorded output, and adding a durable script would be new concept work the constraints exclude.

# Risks

- **Exemption creep** (main risk of my own recommendation): once exemptions exist, any straggler can be rationalized into class 1-3. Mitigation: the taxonomy is closed at three classes, class membership must cite live behavior (a migration code path or a rejection assertion), and prose exemptions apply only to the `improve` family — the other terms (`COR-N`, `improvements.md`, `test-review-code`, `admin-review-handoff`) have no innocent prose reading and admit classes 2-3 only.
- **Scan-term under-coverage**: the brief's term list is inherited from the seed, and the materialization pass already proved inventories miss surfaces. Low residual risk because the terms are name-tokens rather than surface inventories, but implementation should also grep the exact retired skill folder names from leaf 03 as a belt-and-braces pass.
- **Gate ambiguity**: "framework verify scripts" is unnamed in the brief. The repo exposes `hooks:selftest`, `hooks:parity`, `contracts:verify`, and `docs:audit-drift` alongside the two named gates; the implementation plan should pin the exact gate list so "pass" is checkable, not interpretive `package.json`.

# Simpler Alternative

Run the sweep with no exemption taxonomy and record the raw nonzero output with ad-hoc prose explaining each hit. Rejected: it produces closure evidence that reads as a failed acceptance criterion, forces every future auditor to re-derive the justifications, and leaves the brief's "expect zero" wording permanently in tension with reality. The ledger costs one short table and removes that tension durably.

# Checklist

- [ ] Rewrite the acceptance criterion and Workstream A wording from "zero matches" to "zero unexempted matches, exemption ledger recorded."
- [ ] Add the three-class exemption taxonomy (prose / negative-proof fixture / legacy-migration) to the brief, with class-eligibility rules per term.
- [ ] Pre-seed the ledger with the five known legacy-migration files and the `test-validate-mode-source.ts` negative fixture, subject to implementation-time re-verification.
- [ ] Pin the exact gate list (at minimum `hooks:typecheck` and `hooks:verify`; name which framework verify scripts count) in the implementation plan.
- [ ] Add a belt-and-braces grep for the leaf-03 retired skill folder names.
- [ ] Keep everything else in the brief as-is: scan terms, scan root, straggler attribution rule, evidence-in-issue-root placement, preservation constraints.

## Rebuttal Addendum

Codex's independent position and mine converge on the leaf's central planning fact — the literal "zero matches" criterion is unexecutable without destroying protections the earlier leaves deliberately shipped — and on the same live evidence: the `migratePatchArchive` lane and its test matrix, and the retired-prefix rejection fixtures `.claude/hooks/infrastructure/ensure-spec-exists.ts`. We also independently agree on no permanent scanner script. The remaining differences are refinements, and on three of them Codex is simply right; I adopt them:

1. **Candidate set via Git, not grep excludes.** Codex defines the scan universe as tracked plus non-ignored untracked files. That is stricter and more reproducible than my `--exclude-dir` list (which silently depends on whatever directories exist at run time), and it should be the synthesized definition.
2. **Exit-status hygiene.** Distinguishing grep's no-match status from execution error, and banning unconditional `|| true`, closes a real false-pass hole my position did not name.
3. **Gate list resolved.** Codex names `bun run framework:verify` as the third registered gate, and the live script graph confirms it alongside `hooks:typecheck` and `hooks:verify` `package.json`. This answers my "gate ambiguity" risk with evidence; the implementation plan should pin exactly these three.

Two points where I push back:

- **Prose hits belong in the ledger, not a side report.** Codex classifies matches into two verdict classes (blocking residue vs. compatibility evidence) and routes ordinary-English `improve`/`improvement` hits to a separate report. That reintroduces the unexplained-hit problem the ledger exists to solve: a future auditor re-running the sweep gets hits that the closure evidence's allowlist does not account for, and must re-derive the prose judgment by hand. My three-class taxonomy (prose / negative-proof fixture / legacy-migration) keeps every non-blocking hit inside one reconcilable artifact. The synthesis should keep Codex's blocking-vs-allowed verdict structure but fold prose in as a third allowlist class rather than a parallel channel.
- **"Zero active or teaching residue" needs the closed taxonomy to stay falsifiable.** Codex's reworded criterion is correct in intent, but "active or teaching" is a judgment phrase; without the closed class list and per-file purpose entries (which Codex's own checklist does demand), it degrades into the exemption-creep failure mode both positions warn about. The acceptance wording should be "zero unexempted matches against the recorded per-file allowlist" — mechanical to check — with the active/teaching language serving as the classification rule, not the criterion itself.

One addition Codex's position strengthens rather than contradicts: its checklist item confirming the live registries expose only the eight canonical prefixes is a cheap positive-state check that complements my token-absence scans, and the canonical prefix list it cites matches the live vocabulary doc `.claude/docs/llm-context.md`. Keep it.

Net: adopt Codex's candidate-set definition, exit-status rule, and three-gate list; keep my single-ledger three-class taxonomy as the classification scheme; word the acceptance criterion mechanically. No fork here requires an operator decision.

### Round 2 — response to Codex's rebuttal addendum

Codex's rebuttal adopts the three-class ledger and my "zero unexempted matches" wording, and adds two guardrails plus two tightenings. I verified each against live surfaces; all four stand, with one footnote.

1. **Exact-file, exact-purpose ledger entries; unclassified matches block.** Accepted without reservation — this was the intended semantics of my ledger design, and Codex stating it explicitly removes the last exemption-creep ambiguity. Directory-wide exemptions are now off the table by joint agreement.
2. **Git candidate set over a recursive walk — confirmed and adopted.** The live ignore file excludes `.spec/` consumer state, env files, local settings, and browser-core dev artifacts, all of which a filesystem walk with only `.git`/`issues`/`node_modules` exclusions would pull into closure evidence `.gitignore`. One verified footnote for the implementation plan: the ignore file also carries a `**/CLAUDE.md` rule, and the brief names root `CLAUDE.md` as a contract surface — I checked that root `CLAUDE.md` is tracked (`git ls-files`), so it remains inside the tracked-plus-non-ignored candidate set; no scan-surface loss occurs `.gitignore`.
3. **Public gate composition — confirmed and adopted; my round 1 framing was subtly wrong.** I had framed `hooks:selftest`, `hooks:parity`, and `contracts:verify` as candidate additional gates. The live script graph shows they are already internals of the public suite: `hooks:verify:core` runs `hooks:typecheck`, `hooks:selftest`, and `hooks:parity`, and `framework:verify:core` composes `hooks:verify:core` plus `contracts:verify`, `docs:audit-drift`, the lifecycle self-test, and the wider framework checks `package.json`. Codex is right that hand-picking internals would duplicate and drift; the contract is the three public commands (`hooks:typecheck`, `hooks:verify`, `framework:verify`), accepting the harmless internal overlap because the inherited leaf contract names all three.

Nothing in Codex's rebuttal reopens a fork. Both consultants now agree on: Git-derived candidate set, exact-file three-class ledger with blocking-by-default, mechanical "zero unexempted matches" acceptance wording, the three public gates, exit-status hygiene, no permanent scanner, and preservation of the migration lane and negative fixtures. The phase is synthesis-ready with no operator decision required.

## Addendum Log

- 2026-07-17: Scaffold created at series materialization; independent position pending.
- 2026-07-20: Independent planning position written from the phase brief plus a live scan of all seven term families; found two intentional reference classes that require an exemption ledger.
- 2026-07-20: Rebuttal addendum written against Codex's independent position; adopted its Git candidate set, exit-status rule, and three-gate list; held the single-ledger three-class taxonomy and mechanical acceptance wording.
- 2026-07-20: Round 2 rebuttal written against Codex's rebuttal at operator request; verified the .gitignore candidate-set claim and the framework:verify:core gate composition live; confirmed full convergence with no open forks.
