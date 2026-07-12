# Implementation Brief — quality-advisory-standards

## Inherited Intent Snapshot

- **Requested change:** Add the objective, non-blocking advisory quality lens to `implement-issue` and `check-issue` in both global skill mirrors.
- **Execution outcome sought:** Four skill files updated in lockstep; every implementation and contract review emits a standardized, source-cited, non-blocking advisory quality report.
- **Why this implementation matters now:** Two live reviews (motion-driver-coverage, payments-stripe-billing) shipped merge-ready code with measurable quality regressions the contracts could not surface.
- **Constraints and exclusions:** Advisory never affects phase composition or `D-merge`; no mandatory tooling; blocking review contract untouched; other lifecycle skills out of scope.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This implementation adds no generator, shared package, schema, registry, or analyzer dependency — it is eight narrow file edits plus verification.
- **Execution trigger:** Implementation synthesis complete; awaiting operator approval (`I-synth → I-ready`).

## Implementation Scope

- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/check-issue/SKILL.md` — three insertion sites each.
- `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md` — three insertion sites each.
- New `advisory-quality-standards.md` in each of the four skill folders, byte-identical, generated from one payload.
- Verification evidence persisted in this file — the eight targets are outside the repo and outside any git worktree, so the issue worktree diff cannot represent them.

## Non-Goals

- No advisory lens for other lifecycle skills; no change to blocking review priorities; no quality-results schema, new phase, shared folder, analyzer dependency, or cross-issue registry (inherited from `planning/plan.md`).
- No motion-driver-coverage cleanup; its calibration run belongs to this issue's check phase, not to execution.
- No re-fetch of published threshold sources (operator-settled); transcription is checked against the planning decision's locked precision and the traced seed sources only.

## Deliverables

- One authored sidecar payload fanned out to four byte-identical `advisory-quality-standards.md` copies (content contract per planning Workstream A).
- Both check-issue mirrors: `## Advisory Quality Pass` section, additive advisory blocks in the fenced two-reviewer template, narrow `## Output Standard` extension (summary table + single Next-step exception).
- Both implement-issue mirrors: step-7 delegation bullet, `## Quality Self-Check` section, proportional QA evidence-validation extension.
- One-sentence lockstep clause beside the sidecar reference in all four SKILL.md files.
- A recorded verification bundle in this file: hashes, frozen-section results, additive-preservation results, parity results, checkbox-grep results.

## Judge Synthesis

Both consultants independently arrived at the same execution architecture: snapshot the unversioned targets first, author the sidecar once and fan out on hash identity, patch each pair at the three approved heading anchors, verify contracts (not just files) against the pre-edit baseline, and persist evidence in this brief. Both independently established that neither global skill home is a git repository, and both rejected blanket Claude↔Codex token substitution because the fenced two-reviewer template is order-invariant across mirrors. The rebuttal round resolved every remaining delta:

- **Hash proof (Codex's narrowing, adopted):** SHA-256 only; scratch snapshots retained through the implementation QA pass; original-file and frozen-section hashes plus exact extraction/comparison commands recorded here.
- **Mirror edit mechanics (Codex's refinement, adopted; Claude's ban preserved):** author each new insertion once as a role-neutral payload and apply the same payload at the named heading anchors in both mirrors; patch genuinely role-specific sentences deliberately; never blanket-swap tokens. Two independently hand-authored copies (Claude's original wording) would add transcription-drift risk without improving the proof.
- **Parity proof (merged from both):** two-part mechanical check — the normalized Claude/Codex→XX pair diff proves structure (including template order), and a targeted per-home grep of role-carrying lines (e.g. check-issue's "record the checking agent and addendum author explicitly as" line) proves correct role identity, which normalization erases.
- **Sidecar length (Codex's correction, adopted):** contract-driven, not band-driven — table of contents required, under the 500-line skill-body budget, sized by the deletion test after every required rule, band, caveat, and example is present; Claude's 250–350 band demoted to a heuristic.
- **Nested-fence constraint (Claude's hazard, adopted by Codex):** advisory blocks inserted inside the `## Review Addendum Format` fenced template are plain prose lines only; a fenced sub-example would terminate the outer fence early.
- **Footer ordering (Claude's hazard, adopted by Codex):** the advisory summary table is response-body content above the `Grounding:` footer block; the fixed footer contract stays intact.
- **Threshold transcription gate (Claude's gate, Codex's wording):** before fan-out, compare every sidecar threshold against the locked precision and caveats in the synthesized planning decision and its traced seed sources; no re-fetch.
- **Encoding/line-endings (Codex's risk, adopted by Claude):** preserve each SKILL.md's existing encoding and line endings; generate all four sidecars from the same byte payload.
- **Post-write path checks (Codex, adopted):** verify all eight absolute paths exist after writing and every sidecar reference resolves folder-locally.

No unresolved fork remains.

## Decision

Execute the six-step gated structure below exactly. Finalized; awaiting operator approval to advance `I-synth → I-ready`.

## Risks

1. **High — external-file durability is not supplied by the issue worktree.** A successful lifecycle checkpoint can coexist with missing or reverted global-skill edits. Mitigation: post-write verification of all eight absolute paths; hashes and section-preservation results persisted here.
2. **High — advisory checkboxes would silently change lifecycle composition.** check-issue derives `C-fix` from open required-fix items; even an example checkbox in advisory text is unsafe. Mitigation: prose-only rule everywhere plus the checkbox grep gate.
3. **High — four unversioned sidecar copies can drift.** Mitigation: 4-way SHA-256 identity at execution time; written lockstep clause as the durable on-disk guard.
4. **Medium — skipped snapshot makes freezes unprovable.** No VCS baseline exists; pairwise parity alone cannot detect a symmetric accidental edit to a frozen section. Mitigation: snapshot is step 0 and gates all edits.
5. **Medium — fabricated threshold precision.** Mitigation: pre-fan-out transcription check against the planning decision's locked values; `not measured` honesty rules in the sidecar itself.
6. **Medium — instruction/example contradiction.** The dedicated advisory section and the normative template update must land in the same patch on each mirror.
7. **Medium — nested-fence corruption** in the template edit. Mitigation: plain-prose insertion rule; the only fenced advisory example lives in the `## Advisory Quality Pass` section body.
8. **Low — line-ending/encoding drift defeats byte comparisons.** Mitigation: preserve existing encodings; single byte payload for all sidecars.

## Ordered Execution Structure

### Step 0 — Snapshot baseline (gates all edits)

- [x] Copy all four SKILL.md files to scratch; retain the copies through the implementation QA pass.
- [x] Record each original file's SHA-256, plus per-section SHA-256 for the freeze targets: check-issue `## Review Contract`, `## Review Standard`, and `D-merge` gating sentences; implement-issue Execution Workflow steps 10–11 and `## Issue Root State` transition text.
- [x] Capture pre-edit text of the additive targets line-for-line: check-issue `## Review Addendum Format` and `## Output Standard`.
- [x] Record the baseline parity proof: normalized Claude/Codex→XX diff clean for both pairs.
- [x] Record scratch paths, hashes, and exact commands in this file's Addendum Log or an evidence block.

### Step 1 — Author the sidecar payload (gates fan-out)

- [x] Write one `# Advisory Quality Standards` payload in scratch per planning Workstream A: short table of contents; purpose/precedence; applicability (Tier-2 band selection first; new/modified surfaces only); Tier-1 table (11 dimensions × measure × threshold × source); Tier-2 bands (Python, CSS, HTML/accessibility, web performance, agent markdown from `.claude/docs/quality-standards.md` Part II); severity calibration; exact per-metric measurement rules; severity-independent evidence rules; `not measured` honesty rules; `AQ-<DIMENSION>-<NN>` ID definition with persistence across in-place refreshes; three-state distinction; prose-only report format with examples; explicit checkbox-syntax prohibition; optional analyzers; sources with misuse caveats.
- [x] Length is contract-driven: include everything required, then apply the deletion test; keep under the 500-line skill-body budget with a table of contents.
- [x] Transcription gate: compare every threshold against the locked precision and caveats in `planning/plan.md` (Workstream A bullet list) and the traced seed sources; no re-fetch.
- [x] Self-review the payload against the agent-markdown band it prescribes (heading discipline, no cross-file duplication, examples agree with instructions).

### Step 2 — Fan out the sidecar

- [x] Write the identical byte payload to all four skill folders as `advisory-quality-standards.md`.
- [x] Gate: 4-way SHA-256 identity.

### Step 3 — Patch both check-issue mirrors

- [x] Author each insertion once as a role-neutral payload; apply at the same heading anchors in both mirrors; patch role-specific sentences deliberately; never blanket-swap tokens.
- [x] Insert `## Advisory Quality Pass` between `## Review Standard` and `## Review Addendum Format`: folder-local sidecar reference + lockstep clause; four-step ordering (blocking findings → measure → persist advisory in own subsection → compose state exactly as before); `#### Advisory (non-blocking)` capture format with the fixed lead sentence ("These items have no bearing on merge readiness unless the operator explicitly promotes a named item.") and a small fenced prose-only example; no-exceedance rule; checkbox prohibition; Addendum Log one-liner rule; review-phase promotion sentence (operator names an `AQ-` ID → copy into the same reviewer's `#### Fix Checklist`, record provenance, leave the advisory bullet as evidence).
- [x] Additive template update: insert the advisory block (heading + lead sentence + one example prose bullet, plain prose, no nested fence) after each reviewer's `#### Fix Checklist` inside the fenced template; the section's prose paragraph stays byte-identical.
- [x] `## Output Standard` extension: advisory summary table rule (columns: `AQ-` ID, severity, dimension, measured vs threshold, smallest remedy) as response-body content above the `Grounding:` footer block; no-items prose line; single Next-step exception for merge-ready verdicts with open advisory items (fixed shape, no `AQ-` IDs in the sentence; blocked verdicts unchanged).
- [x] Gates: normalized-XX pair diff clean; frozen sections byte-identical to step-0 snapshot; additive sections contain every snapshot line; role-identity grep correct per home.

### Step 4 — Patch both implement-issue mirrors

- [x] Same single-payload mechanics as step 3.
- [x] Add one bullet to Execution Workflow step 7 delegating to `## Quality Self-Check`; steps 8–11 keep their numbers.
- [x] Insert `## Quality Self-Check` immediately before `## Mandatory QA Reviewer Pass`: folder-local sidecar reference + lockstep clause; scope rule (changed-file inventory, band selection first, "not applicable to this diff" one-liners permitted); recording rule (exactly one active prose `### Quality Self-Check` block in the issue's `implementation/plan.md`, refreshed in place, plus one Addendum Log line per pass); report fields (same `AQ-` IDs and fields as check-issue plus inventory and method/command); honest outcomes; no-auto-fix rule; implementation-phase promotion into the main implementation checklist.
- [x] Extend `## Mandatory QA Reviewer Pass` with the proportional evidence-validation rule: confirm inventory coverage; reproduce every reported exceedance; inspect every `not measured`/non-applicable basis; sample below-threshold calculations; missing or unsupported self-check evidence is a workflow-compliance defect while reproduced exceedances remain advisory.
- [x] Gates: normalized-XX pair diff clean; transition/finalization text byte-identical to snapshot; role-identity grep correct per home.

### Step 5 — Full verification and evidence persistence

- [x] 4-way sidecar SHA-256 identity (re-run).
- [x] Both pairs: normalized-XX diff clean + per-home role-identity grep.
- [x] Frozen-section hashes match step-0 baseline: `## Review Contract`, `## Review Standard`, implement-issue transition/finalization, `D-merge` gating text in both skills.
- [x] Additive checks: every pre-change line of `## Review Addendum Format` and check-issue `## Output Standard` still present.
- [x] Checkbox grep across all new advisory definitions, examples, and sidecar text: zero `- [ ]`/`- [x]` matches outside pre-existing template Fix Checklists.
- [x] Lockstep clause present beside all four sidecar references; every reference resolves to its folder-local file.
- [x] All eight absolute paths exist post-write; encodings and line endings preserved.
- [x] Confirm no `.claude/docs/reference-index.md` rows added (targets outside `grounding.indexed_scopes`); repo diff carries only issue artifacts.
- [x] Persist the full evidence bundle (commands, hashes, results, any gaps) in this file before finalize/transition.

## Regression Checklist

- [x] check-issue phase composition still keys exclusively off unchecked items in reviewer `#### Fix Checklist` blocks; advisory prose is structurally inert.
- [x] A blocked verdict's terminal output wording is unchanged; only merge-ready-with-open-advisory runs gain the table and Next-step suggestion.
- [x] implement-issue steps 8–11 numbering, finalize command, and `I-ready → C-ready` transition semantics unchanged.
- [x] `D-merge` approval flow in check-issue unchanged.
- [x] The invariant two-reviewer fenced template renders correctly (outer fence intact) in both mirrors.
- [x] Existing operation labels and footer contracts in both skills unchanged apart from the defined advisory additions.

## Rollout Notes

- The eight targets are live global skills: edits take effect for the next skill invocation in any session. There is no staged rollout; the verification suite in Step 5 is the release gate.
- Scratch snapshots are the only rollback path — retain them until this issue reaches `D-merge`.
- The calibration run over motion-driver-coverage happens during this issue's check phase and is the first real exercise of the new advisory procedure; mismatches are recorded as calibration evidence, not silently fixed.

## Implementation Evidence

### Baseline And Scratch

Scratch snapshots are retained at `C:/Users/ijura/AppData/Local/Tamdoma/issue-snapshots/quality-advisory-standards-20260712` through `D-merge`.

| Target | Baseline SHA-256 | Final SHA-256 |
|---|---|---|
| Claude check-issue SKILL.md | `99311F236373060FE9167293E633FB35503C830D98CFA320D7E28EFAE3DED3E6` | `7918820307C6CA6D5B16B83AB088019ACA7C3AD64D5D5472FEF4E0103276A89B` |
| Codex check-issue SKILL.md | `1A60CF9EC79C15A94D849AA9EB2DAF3B0AD79F0C94FC9F15713E67CAF0897251` | `3D83A235C50F7C0B9C560231888A9396BCEBB415A8F26A74653E44541A0985FB` |
| Claude implement-issue SKILL.md | `F3124E588CB828950998028701EE965175CDEB89BCAD5AA444ADD9FA917DE445` | `9B770806CE69A01480621C06E7D00A575C4515895DFE9165B73042DF1CB27A2A` |
| Codex implement-issue SKILL.md | `99152EF870FC7E1B6CDFF09AF0D20042895A565B858A451EACAE8F011A830BC7` | `05895A5D78B2C5B7514759B773683ED8E673628F1C092032491B6BA61FDA13F3` |

Baseline freeze hashes:

| Surface | Claude SHA-256 | Codex SHA-256 | Final result |
|---|---|---|---|
| check-issue `## Review Contract` | `B3F081C33A6542EA9FD1CC6CF29552A2A01E02757D3AE477721C27BC11A744F9` | same | exact match |
| check-issue `## Review Standard` | `730095ACBF0180E20538FDA6D5DA534D7203F9C1622AEDC5DE1A8BEC36354613` | `F1293E59D05311CFF742A3CB786B7B4002DF1B00DF395D4F627534F35ACAAF43` | exact match |
| check-issue baseline `D-merge` lines | `4F479BA87BBC865265792C67469707C8A4CDEB65085CC49EAE930F95ECC8B0C2` | `33F1F6EFD10BD35031C8F87E76FB42094A6785EE80EB9B450B9E7BBF76CBA13E` | every baseline line preserved byte-for-byte and in order; new advisory-only references excluded from the frozen baseline set |
| implement-issue `## Issue Root State` | `671D0EFA9DD28496C80092D7F8821747D162EEA86C093027AB78F237FB140337` | same | exact match |
| implement-issue steps 10-11 | `0E3197EF98A26D791DE62B9C9E99B853F257B321168211F2F12262B10F9DF5C3` | same | exact match |

Exact baseline and extraction commands:

```powershell
$scratch = Join-Path $env:LOCALAPPDATA 'Tamdoma\issue-snapshots\quality-advisory-standards-20260712'
New-Item -ItemType Directory -Force -Path $scratch
Copy-Item C:/Users/ijura/.claude/skills/check-issue/SKILL.md "$scratch/claude-check.md"
Copy-Item C:/Users/ijura/.codex/skills/check-issue/SKILL.md "$scratch/codex-check.md"
Copy-Item C:/Users/ijura/.claude/skills/implement-issue/SKILL.md "$scratch/claude-implement.md"
Copy-Item C:/Users/ijura/.codex/skills/implement-issue/SKILL.md "$scratch/codex-implement.md"
Get-FileHash -Algorithm SHA256 -LiteralPath <path>
$section = [regex]::Match($text, '(?ms)^## <escaped-heading>\r?\n.*?(?=^## |\z)').Value
$sha256 = [Security.Cryptography.SHA256]::Create()
$sectionHash = try { [BitConverter]::ToString($sha256.ComputeHash([Text.UTF8Encoding]::new($false).GetBytes($section))).Replace('-', '') } finally { $sha256.Dispose() }
$steps10To11 = [regex]::Match($text, '(?ms)^10\. Finalize.*?(?=^The spawned QA reviewer)').Value
$dMergeBaseline = (($text -split '(?<=\n)') | Where-Object { $_ -match 'D-merge' }) -join ''
```

### Release-Gate Results

- Four sidecars exist and share SHA-256 `5A8A962A03A4132DB9F9C3AD8AC333CB3D63231BF43816BD77E06D3A9AB76746` (`13,443` bytes, `164` lines).
- All eight absolute targets exist; every SKILL.md sidecar reference resolves folder-locally; all four lockstep clauses are present.
- Normalized Claude/Codex-to-`XX` comparison is clean for both SKILL.md pairs. Targeted role checks retain Claude in the Claude checking-agent line and Codex in the Codex line.
- The check-issue frozen sections match the baseline; every original line in `## Review Addendum Format` and `## Output Standard` remains in order. Each fenced reviewer template contains exactly its original outer fence and two plain-prose advisory blocks.
- The implement-issue `## Issue Root State` and steps 10-11 match the baseline exactly; steps 8-11 remain numbered and unchanged.
- Advisory task-list syntax count is zero in the sidecar and implement-issue additions. Each check-issue file still has exactly four task-list lines, all inherited inside the two pre-existing `#### Fix Checklist` examples.
- Original UTF-8-without-BOM encoding and every pre-existing line terminator were preserved; inserted lines use the adjacent section's terminator.
- `.claude/docs/reference-index.md` has no diff because all eight targets remain outside `grounding.indexed_scopes`.

Exact parity and release-gate commands:

```powershell
$claude = [IO.File]::ReadAllText(<claude-path>).Replace('Claude', 'XX').Replace('Codex', 'XX')
$codex = [IO.File]::ReadAllText(<codex-path>).Replace('Claude', 'XX').Replace('Codex', 'XX')
$claude -ceq $codex
Get-FileHash -Algorithm SHA256 C:/Users/ijura/*/skills/*-issue/advisory-quality-standards.md
Test-Path -LiteralPath <each-of-eight-absolute-paths>
[regex]::Matches($text, '(?m)^\s*- \[[ xX]\]').Count
git --no-pager diff -- .claude/docs/reference-index.md
```

### Quality Self-Check

- Assessed inventory: the four global `SKILL.md` targets and four folder-local `advisory-quality-standards.md` sidecars listed in `## Implementation Scope`.
- Method: SHA-256 identity, normalized role-pair comparison, heading/line counts, additive line-preservation comparison, task-list grep, folder-local reference resolution, and frozen-section SHA-256 comparison using the commands above.
- AQ-DRY-01 — high — DRY — changed/new documentation duplication density is 100% versus the `< 3%` advisory threshold: one intentional four-file sidecar family (`164` lines / `13,443` bytes) plus normalized check-issue (`289` lines) and implement-issue (`235` lines) mirror families all exceed the `100`-token / `10`-line clone definition (SonarQube); the smallest remedy is one shared source, which the operator explicitly excluded, so retain the hash gate and written lockstep contract.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared; this Markdown-only contract change has no executable workload or hot loop, so no timing fixture applies (host timing-gate precedent); the smallest remedy is no change unless a future generated-sync workflow introduces executable work.
- Agent Markdown band: all sidecars have one H1, a table of contents, non-skipped heading levels, and `164` lines; both skill bodies remain under `500` lines (`289` check-issue, `235` implement-issue). Cross-file contradictions were checked against the normative examples and none were found.
- Complexity, cognitive complexity, nesting, function size, signature width, Maintainability Index, dead executable code, CSS, HTML/accessibility, Python, and web-runtime bands are not applicable to this diff because the inventory contains only agent-facing Markdown. No numeric proxy was used.

## Review Addendum

Reserved for check-issue reviewer subsections.

## Done Means

All eight files carry the merged advisory lens (role swaps aside), every Step 5 gate passed with evidence recorded in this file, and phase composition plus merge gating behave byte-identically to before the change.

## Grounding Anchors

- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md` - live target; insertion anchors, freeze targets, template invariance, and Output Standard contract confirmed this phase.
- `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md` - live target; step-7 anchor, QA-pass anchor, and transition text confirmed this phase.
- `C:/Users/ijura/.codex/skills/check-issue/SKILL.md` - mirror; role-swap parity re-verified by normalized diff this phase.
- `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md` - mirror; role-swap parity re-verified by normalized diff this phase.
- `issues/config.yaml` - `grounding.indexed_scopes` confirms targets are outside indexed scopes (no reference-index rows).
- `issues/.scripts/lifecycle.ts` - `phase`/`transition` verbs used for lifecycle state.
- `.claude/docs/quality-standards.md` - Part II budgets (TOC beyond ~100 lines, skill bodies under 500), duplication guidance, and the agent-markdown band source.

## Doc/Code Tensions

- **No VCS on the global skill homes.** Both homes verified as non-git this phase; the framework's checkpoint mechanics cannot prove or restore the targets. Resolved by the step-0 scratch snapshot baseline retained through QA, with hashes and commands persisted here.
- **Mirror parity is role-swap-based but the two-reviewer template is invariant.** Confirmed live: blanket token substitution would reverse the template's subsection order. Resolved by single-authored role-neutral payloads plus the two-part parity proof (normalized-XX diff + per-home role-identity grep).
- **Four duplicated sidecars vs. single-source guidance** (`.claude/docs/quality-standards.md` Part II). Operator-locked; compensating controls are the 4-way hash gate and the written lockstep clause. Carried forward from planning.
- Inherited from planning and still governing: canonical template is normative (additive-only edit); advisory complements, never shadows, the blocking complexity-growth priority.

## Addendum Log

- 2026-07-12: Scaffold created at issue import.
- 2026-07-12: Implementation synthesis — merged both consultant positions and rebuttals into this execution brief; adopted SHA-256-only scratch baseline retained through QA, single-authored role-neutral insertion payloads, the two-part mirror-parity proof, contract-driven sidecar length, nested-fence and footer-ordering constraints, the threshold transcription gate, encoding preservation, and post-write path checks; no unresolved forks; awaiting operator approval.
- 2026-07-12: Implementation pass — wrote and verified all eight global skill targets; Quality Self-Check recorded two non-blocking advisory items (`AQ-DRY-01`, `AQ-SPEED-01`) and no measurement gaps.
- 2026-07-12: QA reviewer pass — independently reproduced both advisory items, validated the non-applicable and below-threshold bases, corrected the section-hash evidence command for the active Windows PowerShell host, and verified all ordered-execution and regression gates with no unresolved findings.
