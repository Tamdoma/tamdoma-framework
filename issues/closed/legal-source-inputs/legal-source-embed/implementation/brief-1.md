# Brief 1: legal-source-embed — doc surfaces + recorded dry run

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/legal-source-embed
Leaf: /home/ivan/Work/infra/tamdoma/framework/issues/open/legal-source-inputs/legal-source-embed

## 1. Goal

Give business data discovery a `legal` category so prep embeds operator-supplied legal text verbatim into legal-page unit specs, and the legal-page unit writes it verbatim. Implements plan.md decisions D1–D8. All edits are markdown docs; the only behavioral artifact is the recorded dry run.

## 2. Acceptance criteria

1. `.claude/skills/_shared/business-data-discovery.md` lists `Legal text | <business_data_path>/legal/<unit_id>.md | Read` in the structural table, and Zero-Hit Handling notes an absent legal file means standard content, not a halt.
2. `extract-unit-specs.md` gains a Step 2.8 that reads `<business_data_path>/legal/<unit_id>.md` per `legal-page` unit: absent → both fields omitted; whitespace-only → spec written `status: failed`, `reason: LEGAL_SOURCE_EMPTY`, fields omitted; present → `inputs.legal_source` byte-identical via YAML literal block scalar with chomping indicator chosen to preserve the file's trailing newline (`|` one trailing newline, `|-` none, `|+` multiple), every source line indented to block indent, relative indentation preserved. `inputs.legal_source_path` is repo-rooted `<business_data_path>/legal/<unit_id>.md`. Step 3 documents both fields for `legal-page` units; Step 7 summary gains a `PREP-FAILED UNITS` line listing `unit_id: reason`.
3. `units/legal-page.md`: Input lists `inputs.legal_source` and `inputs.legal_source_path` (both optional; path is provenance only, never read). Step 1: a spec arriving `status: failed` is already failed — batch workers log `unit_id: <reason>` and write nothing; direct dispatch sets manifest `status: failed` with that reason. Step 1.5: voice application does not touch a verbatim body. Step 2 splits into Step 2a (verbatim source: body is source text unchanged, no rewording, no Step 3 business insertions into the body, no Step 3a validation/restructuring; continue at Step 3b) and Step 2b (existing standard content, unchanged). Step 3a explicitly applies only to 2b output.
4. `kit/contracts.md` gains a `#### For unit_type: legal-page` block under Required Unit Spec Fields: required inputs (`seo.title`, `business.name`, `business_address`, `contact_email`, `effective_date`), optional `legal_source`/`legal_source_path`, and the prep-failure note (`status: failed` + `LEGAL_SOURCE_EMPTY`). `kit/quickref.md` legal rows gain a short verbatim-source note.
5. `write-batch/SKILL.md` `batch.reads` is unchanged (absent from the diff) and the edited `legal-page.md` names no readable file other than the spec (`unit_spec_path`/`spec_path`).
6. Dry run: scratch business folder with `legal/privacy.md` (distinctive multi-paragraph text) and `legal/terms.md` (whitespace only). The produced privacy spec's `inputs.legal_source` parses byte-identical to the file; the terms spec carries `status: failed` + `LEGAL_SOURCE_EMPTY`. Evidence saved under `<leaf>/implementation/dry-run/` in the registered checkout.
7. `bun run hooks:parity` and `bun run contracts:verify` pass.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `<leaf>/plan.md` — decisions D1–D8, the binding spec shape, exclusions
- `.claude/skills/_shared/business-data-discovery.md` (whole file, 51 lines)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — Steps 2–3 (~lines 95–580), Step 4 table (~line 599), Steps 6.5–7 (~lines 630–700)
- `.claude/skills/write-content/subroutines/units/legal-page.md` (whole file)
- `.claude/skills/write-content/kit/contracts.md` — Required Unit Spec Fields (~lines 40–200); copy the existing per-scope `#### For unit_type:` block style
- `.claude/skills/write-content/kit/quickref.md` — decision tree (~lines 25–55)

## 4. Change list and needed interfaces

Five files, all in the worktree:

1. `.claude/skills/_shared/business-data-discovery.md` — one table row + one zero-hit line.
2. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — new `### Step 2.8: Read Legal Sources` after Step 2.7; Step 3 legal-page field note (place it with the spec-template guidance so it covers all three scope templates); Step 7 `PREP-FAILED UNITS` line.
3. `.claude/skills/write-content/subroutines/units/legal-page.md` — Input additions, Step 1 pre-failed check, Step 1.5 exemption, Step 2 → 2a/2b split, Step 3a scoping.
4. `.claude/skills/write-content/kit/contracts.md` — `#### For unit_type: legal-page` block after the Ecommerce block (~line 185).
5. `.claude/skills/write-content/kit/quickref.md` — verbatim-source note on the legal mapping rows.

Spec shape (binding, from plan):

```yaml
unit_id: privacy
unit_type: legal-page
inputs:
  legal_source_path: .spec/shared/business/legal/privacy.md   # only with legal_source
  legal_source: |
    <file text, byte-identical>
status: pending            # or failed
reason: null               # or LEGAL_SOURCE_EMPTY
```

## 5. Do-not, reasons and exceptions

- Do NOT edit `write-batch/SKILL.md`, `make-batch-handoffs.sh`, `check-batch-reads.ts`, `init-manifest.md`, `sync-manifest.sh`, any frontmatter block, humanizer libraries, or non-legal unit files — the locked design excludes them; the source travels inside the spec that `spec_path` already names.
- Do NOT add `legal` to write-content SKILL.md Step 0.5 mandatory categories — it is optional data; a missing file is standard content, not MISSING_BUSINESS_DATA.
- Do NOT add `disclaimer` to the Step 4 unit-type table row — IA emits `privacy, terms` only; the `<unit_id>.md` pattern already covers any legal unit_id.
- Do NOT write anything under `issues/` in the worktree — the requireCodeOnly gate rejects it; leaf artifacts go only to the registered checkout's leaf folder.
- Do NOT have the unit read `legal_source_path` or any file other than the spec — batch workers may read only declared `batch.reads` keys.
- Do NOT change scope or an interface yourself: return a mismatch with evidence to the plan author instead; the exception is a revised brief from B authorizing that change.

Restated: the exclusions above are locked design; any conflict returns as a mismatch, not an edit.

## 6. Ordered steps

Advisory size: 5 files, under ~25 turns.

1. Edit `business-data-discovery.md` → criterion 1.
2. Edit `extract-unit-specs.md` (Step 2.8, Step 3 note, Step 7 line) → criterion 2.
3. Edit `legal-page.md` → criterion 3.
4. Edit `contracts.md` and `quickref.md` → criterion 4.
5. Verify exclusions: `git diff --name-only` shows exactly the five files; grep the edited `legal-page.md` for path-like tokens — only `unit_spec_path`/`spec_path`/`output_path`/`manifest_path`/`[output_path]` style references allowed, no new readable file. → criterion 5.
6. Dry run → criterion 6:
   a. `SCRATCH=$(mktemp -d)`; create `$SCRATCH/business/legal/privacy.md` with distinctive multi-paragraph text ending in exactly one newline, and `$SCRATCH/business/legal/terms.md` containing only whitespace.
   b. Following your new Step 2.8 + Step 3 rules, write `$SCRATCH/specs/privacy.yaml` and `$SCRATCH/specs/terms.yaml` as prep would emit them.
   c. Verify byte-identity: `bun -e 'const y=require("js-yaml"),f=require("fs");const s=y.load(f.readFileSync(process.argv[1],"utf8"));const src=f.readFileSync(process.argv[2]);if(!Buffer.from(s.inputs.legal_source,"utf8").equals(src)){console.error("MISMATCH");process.exit(1)}console.log("byte-identical")' $SCRATCH/specs/privacy.yaml $SCRATCH/business/legal/privacy.md` — must print `byte-identical`.
   d. Confirm terms.yaml has `status: failed`, `reason: LEGAL_SOURCE_EMPTY`, and no `legal_source`/`legal_source_path` keys.
   e. Copy `privacy.yaml`, `terms.yaml`, and a `evidence.txt` holding the byte-identity output plus a `git diff --name-only` listing into `/home/ivan/Work/infra/tamdoma/framework/issues/open/legal-source-inputs/legal-source-embed/implementation/dry-run/` (registered checkout, not the worktree).
7. Run the changed-tests command (section 7) → criterion 7.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/legal-source-embed && AKROGON_BASE=2eb1853642f01131b633efaa1c8d46a9b0d9360c bun run hooks:parity && bun run contracts:verify
```

This is the configured `test_changed` for this repo; B runs the full suite separately.

## 8. Done-when, evidence and report

All seven criteria met; dry-run artifacts exist under `<leaf>/implementation/dry-run/`; both checks green; diff limited to the five files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
