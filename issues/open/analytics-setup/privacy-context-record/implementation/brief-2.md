# Sub-brief 2 — arch-create-analytics-config contract + subroutines (Unit U2)

## 1. Goal

Implement plan.md decisions D4 (skill contract), D5 (load-handoff record load + goals retirement),
D6 (analyze-requirements rewrite), D7 (clarity-decision prompt removal), D12 (version bumps here),
D13 (stale-claim sweep inside this skill tree).
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-setup/privacy-context-record/plan.md`.

## 2. Acceptance criteria

1. No `AskUserQuestion` call, consent-jurisdiction question text, or signals-based `[us]` inference
   remains anywhere under `.claude/skills/arch-create-analytics-config/`.
2. `inputs.goals` is removed from SKILL.md; a supplied `goals` handoff key halts with the named
   error `RETIRED_INPUT: [goals]` pointing to `conversion.md`.
3. `privacy_context_path` is a required manifest input; `load-handoff.md` loads/parses the record at
   the boundary and `HALT: MISSING_INPUT: [privacy_context_path]` on absent/unparseable/missing-key.
4. `analyze-requirements.md` builds the effective requirements as record-derived base +
   presence-based overlay on recognized keys only; explicit `false` and `[]` survive (the
   `OR true`/`OR []` bug at :299-300 is gone); `inputs-derived.json` is written on every path and
   carries `privacy_context_path` plus a `conflicts` list.
5. A supplied value differing from a record-owned key (`consent.regions`, `providers.clarity`) is
   logged as `HANDOFF_CONFLICT` before generation; the record value wins.
6. `providers` and `providers.clarity` resolve before the consent computation; `consent_required`
   risk conditions (empty regions, opt-in region, clarity, ad_tags) and the `INVALID_CONFIG`
   mode-none halt are unchanged; `clarity_risk` still feeds from `providers.clarity`.
7. `clarity-decision.md` consumes the always-defined `providers.clarity` (`clarity_source: record`),
   keeps the GTM-requirement INVALID_CONFIG halt and Step 4 return; Step 2 prompt deleted.
8. `kit/contracts.md`, `kit/quickref.md`, `kit/config-schema.yaml` agree with the new contract
   (record authority, `[]` fail-closed, `[us]` only from the record, no `inputs.goals`,
   typed requirements shape, `RETIRED_INPUT`/`HANDOFF_CONFLICT` failure modes, regions
   `default: [us]` replaced by `required: true`).
9. Versions bumped: SKILL.md 3.2.0→3.3.0, analyze-requirements.md 1.1.0→1.2.0,
   load-handoff.md 1.0.0→1.1.0, clarity-decision.md 1.0.0→1.1.0.

## 3. Read-first list

- `plan.md` — D4-D7, D12, D13.
- `.claude/skills/arch-create-analytics-config/SKILL.md` — inputs :101-130, routes :159-184,
  subroutine table :215, derivation prose :255-284, Phase flow :284-395.
- `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md` — full file;
  goals extraction at :99-103/:113/:147/:158/:170.
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` — full
  file; Step 0c :128-160, Step 0d :162-200, Step 2 :213-265, providers Step 5 :293-310.
- `.claude/skills/arch-create-analytics-config/subroutines/decisions/clarity-decision.md` — full file.
- `.claude/skills/arch-create-analytics-config/kit/contracts.md` — :15-40, :95-185, :370-400.
- `.claude/skills/arch-create-analytics-config/kit/quickref.md` :180-190, `kit/config-schema.yaml`
  :100-125/:225-240.
- `issues/closed/consent-jurisdiction-path/us-jurisdiction-default/plan.md` D2/D3 — what the old
  machinery did.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/arch-create-analytics-config/SKILL.md`
- `.claude/skills/arch-create-analytics-config/kit/contracts.md`
- `.claude/skills/arch-create-analytics-config/kit/quickref.md`
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`
- `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md`
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md`
- `.claude/skills/arch-create-analytics-config/subroutines/decisions/clarity-decision.md`

Interface names U4's test mirror must match — use these exact names:
- Record input key: `privacy_context_path`. Record fields: `territories.{operating,targeted}`,
  `legal_jurisdiction?`, `consent_scope.regions`, `governing_law`, `clarity` (`on|off`),
  `source`, `confirmed_by`, `confirmed_at`.
- Halts: `HALT: MISSING_INPUT: [privacy_context_path]` (missing file, unparseable YAML, missing
  required key — the message names the missing key); `HALT: RETIRED_INPUT: [goals] — goals always
  derive from conversion.md`.
- Conflict: log line `HANDOFF_CONFLICT: <key>: handoff=<value> record=<value> (record wins)`,
  collected into `conflicts[]` in `inputs-derived.json`, emitted before generation.
- `analytics_requirements` typed overlay shape (define once in `contracts.md`, referenced from
  SKILL.md `inputs` description): keys `providers.{ga4,gtm,clarity}`, `clarity.project_id`,
  `consent.{required,regions,mode}`, `container.type`, `events`; unrecognized keys logged and
  dropped; overlay applies by key presence, so explicit `false`/`[]` are kept.
- `consent.regions` comes from `consent_scope.regions`; absent `regions` key in the overlay no
  longer triggers a signals check — the record's value is the base.
- `jurisdiction_source` values become `record` (record supplied regions) or `overlay` (recognised
  overlay keys applied; conflicts still recorded for record-owned keys).
- Step numbering: delete Step 0c (prompt); renumber the remaining derivation steps cleanly and fix
  all internal "Step 0c/0d" cross-references. Step 2 keeps its number (its name can change to
  "Resolve consent configuration").
- `inputs-derived.json` shape: `{ source_file, raw_content, derived_goals,
  derived_analytics_requirements, privacy_context_path, conflicts[] }` — always written on both
  supplied and derived paths (move the write out of the derived-only branch).
- `clarity_source` enum output becomes `record` only (remove `handoff`/`user` wording, since a
  conflicting handoff value is reported and overridden).

Dependencies: none (Wave 1). U4 (tests) reads these docs for markers — keep the strings
`privacy-context`, `consent_scope`, `HANDOFF_CONFLICT`, `RETIRED_INPUT` verbatim in
`analyze-requirements.md`, and no `AskUserQuestion` in either subroutine doc.

## 5. Do-not, reasons and exceptions

- Do NOT touch blueprints, `_shared/`, `write-content/`, `test/`, `skill-dependencies.yaml`, or
  `package.json` — other units own them.
- Do NOT keep any prompt path "for direct mode" — the design forecloses in-skill asking; missing
  record is a named missing input on every path.
- Do NOT add new input keys beyond `privacy_context_path` (no `business_data_path` for this skill).
- Do NOT weaken the fail-closed semantics of explicit `regions: []` or the opt-in/ad-tag risk
  conditions.
- Do NOT renumber or remove the `plan`, `execute`, `preflight`, `targeted`, or `offer-import*`
  routes.
- If a required change conflicts with a surface you don't own, return a mismatch with evidence.
- Restated: exclusions protect locked scope and parallel-unit ownership; the exception is a revised
  brief from A.

## 6. Ordered steps

1. `load-handoff.md`: drop `goals` extraction/output lines; add the `RETIRED_INPUT` goals halt and
   the record load/parse with `MISSING_INPUT` halts; add `privacy_context` to outputs table; bump
   version (criteria 2, 3, 9).
2. `analyze-requirements.md`: delete Step 0c; rewrite derivation (0a/0b goals unchanged; 0d builds
   effective requirements from record + presence overlay; `prompt_answers` key removed,
   `privacy_context_path`/`conflicts` added, write moved out of the else-branch); Step 2 rewritten
   (record-based regions, no signals/inference, `jurisdiction_source` = `record|overlay`); providers
   resolution moved before consent; add the conflict check before the mode derivation; fix
   `OR true` → presence check at the overlay merge; bump version (criteria 4, 5, 6, 9).
3. `clarity-decision.md`: delete Step 2 prompt; `providers.clarity` is always defined;
   `clarity_source` = `record`; keep Steps 3-4 (GTM HALT, return); bump version (criteria 1, 7, 9).
4. `SKILL.md`: manifest inputs (`privacy_context_path` required, `goals` optional entry removed);
   subroutine table row updates for the changed subroutines; derivation prose and Phase 2 note
   rewritten (no "may prompt"); step ordering prose updated; version bump (criteria 1, 2, 9).
5. `kit/contracts.md`: required-fields row for `privacy_context_path`; `inputs.goals` row →
   retirement line; Derivation Contract rewritten (no prompt; record authority; always-write
   `inputs-derived.json`); typed requirements overlay section; Clarity Decision Rules table reduced
   to true/false; absent-`regions` paragraph replaced; failure modes add `RETIRED_INPUT` and
   `HANDOFF_CONFLICT` (criteria 2, 3, 4, 5, 8).
6. `kit/quickref.md` :180-190 and `kit/config-schema.yaml` :117-123/:225-240 (criterion 8).
7. `grep -rn "AskUserQuestion\|prompt\|jurisdiction\|signals\|\[us\]\|inputs.goals\|goals"`
   inside `.claude/skills/arch-create-analytics-config/` — fix every stale claim (criterion 1, 8,
   D13). Keep legitimate mentions (goals still exist as a derived concept — `conversion.md` source
   and `goals[]` output are unchanged; only the *input* is retired).
8. Run the changed-tests command; report failures only within this skill's files.

Advisory size: ~7 files, under 35 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`
with `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062` exported.
(`contracts:verify` may flag `skill-dependencies.yaml` staleness from the SKILL.md manifest change —
that drift is U4's `generate:deps` job; report it, do not regenerate.)

## 8. Done-when, evidence and report

- All seven files committed in one commit on your worktree branch; return the commit ID.
- Paste the grep output from step 7 and the command results (note any `skill-dependencies.yaml`
  staleness finding separately as expected).
- Report the four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
