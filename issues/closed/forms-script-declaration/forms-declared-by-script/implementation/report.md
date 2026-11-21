# Implementation report: forms-declared-by-script (slot A, implement)

## Changed files and reasons

| File | Change | Unit / commit |
|---|---|---|
| `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts` | Replaced the log-merge synthetic model with the writer suite: Buffalo f772a0b07 writer cases plus criterion additions (doc takes no `form_entries_log`, per-field receipt refusals, byte-identical refusal outputs, sibling-offer parse equality). Gate self-test and landing case stayed with `form-declarations-gate`. | plan pass, `bd14c83137` (`Test-Change` trailer) |
| `.claude/skills/dev-build-astro/scripts/declare-forms.ts` | New. Byte-identical port of Buffalo `f772a0b07`. Sole writer of `forms.yaml`: one entry per distinct route key, receipt `name`, offer rows get `key_env` + `thank_you_path`, scope-replacing merge, atomic writes, refusals before first write. | U1, `695df9c18e` (worker `46beaf0da0`) |
| `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` | Byte-identical port of Buffalo head (base == main). Runs the script; required inputs `workspace` + `project_name`; `form_entries_log` removed. | U2, `4a589ddc69` (worker `4e94af462f`) |
| `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` | Step 6 hunk only: one `form_entries` item per distinct `form_key`, no routes, declaration built by the script; `outputs.form_entries` description corrected to the Step 8 tmp JSON consumer + forms.yaml's CSP downstream (F1). StatusPanel/`--schema-facts` hunks excluded — other leaves. | U3, `5c8771f822` (worker `1ef5c08dfd`) |
| `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` | Routes sentence ported; file byte-identical to Buffalo head. | U4, `8d9d945e68` (worker `a46ffb4583`) |
| `.claude/skills/dev-build-astro/SKILL.md` | `finalize/forms-declaration` index row → Buffalo wording, adapted to main's 4-column table (O1: the inputs cells have no column here; `workspace, project_name` live in the subroutine frontmatter). | U5, `f4403a208d` (worker `4db34ea845`) |

Base: `ba779b2228` (unchanged through both refreshes). Committed head: `f4403a208d`.

## Worker waves

Wave 1 (3 workers, disjoint): U1 script, U2 declaration doc, U3 Step 6 — all returned clean commits, cherry-picked in listed order; suite 9 pass/2 planned red after U1, 11/11 green after U2. Wave 2 (2 workers): U4 provision sentence, U5 index row — clean commits.

Worker U5 surfaced a real divergence as a question: Buffalo's SKILL.md table has 6 columns, main's has 4. Resolved by parent direction to O1 (4-cell row, inputs stay in frontmatter) — main-contract adaptation under signpost 2a, not a scope change.

## Commands run and proof

- `akrogon run-check --name forms-declaration-red -- npm run -s test:sb-forms-declaration` on `bd14c83137` (test commit, before product code): exit 1, `Cannot find module '../../scripts/declare-forms'` — intended red. Log: `check-forms-declaration-red-1795213321048-573705.log`.
- U1 worker: `check u1-forms-suite: 1 .../check-u1-forms-suite-1795213531549-673508.log` — 9 pass, 2 planned doc-red.
- U2 worker: `check u2-forms-suite: 1 .../check-u2-forms-suite-1795213540034-682577.log` — expected module-load red before script landed.
- `akrogon run-check --name forms-suite-final -- npm run -s test:sb-forms-declaration` on `f4403a208d`: exit 0, **11 pass, 0 fail**. Log: `check-forms-suite-final-1795213633426-710324.log`.
- `akrogon verify` on `f4403a208d`: `verify leaf f4403a208d...: green` (full `cheap` suite on a fresh checkout).

## Criterion coverage

1. Script writer + doc runs it without `form_entries_log` → suite 11/11 on head (entry-per-route, `/x`=`/x/`, receipt `name`, offer stamping, site rows clean, doc literals, no `form_entries_log`). Byte-identical `cmp` against Buffalo for the script and both whole-file ports.
2. Refusals + byte-identical outputs → `a refused run leaves forms.yaml and offers.yaml byte-identical`, `a receipt entry lacking the row's form_id, owner or workspace_id fails RECEIPT_ENTRY_NOT_READY`, missing form-keys / pending protection / unreserved slug cases — all green.
3. Rerun semantics + `forms: []` → `a rerun replaces its owner's entries and keeps other owners` (sibling entry compared `toEqual` after reserialization) and `forms: [] on a fresh site writes forms: []` — green.
4. Step 6 + forms-provision say D3 → ported; contract prose, for the reviewing seat's read.

## Known limitations

None beyond the lock's declared Not-in-scope items (stale prose files, `run-formspark-build-wiring-proof.ts`, `test/offer-forms/run-fixtures.ts`, the two project-sharing-a-manifest and conditional-template gate limits).

## Unverified criteria

None outstanding: criteria 1–3 green on the head, criterion 4 is a read for the reviewer.

## check.fix (2026-11-20, round 1)

Input: B's `check.repair` verdict `fix`. F1 (missing `--offer-slug` value silently ran site-scope) and F3 (doc promised the unlanded `form-declarations` gate) were repaired by B as `79ac6fea8` and `12ace31a5`. Handed to A: **F2** — criterion 1 lacked a case exercising the documented CLI on a successful declaration, and the required `generated` assertion was lost in the wholesale suite replacement.

Repair commits:

- `726ca2814` — adds `the documented CLI writes forms.yaml with the required generated date` (Bun `spawnSync` of `scripts/declare-forms.ts` through the documented flags; asserts exit 0, printed `{formsPath, entries}`, `$schema: forms-config-v1`, required `generated` ISO date, one entry per declared route). `Test-Change` trailer cites criterion 1 + review-B F2.

Deliberate-break evidence (F2's required red): with the `import.meta.main` CLI body disabled (`if (false && import.meta.main)`), the documented command exits 0 and writes nothing; `check f2-cli-break: 1` (`check-f2-cli-break-1795214184466-1168778.log`) shows the new case and B's `--offer-slug` refusal case both red, 11 pass/2 fail. The break was reverted before the commit.

Re-proof after repair: `check f2-final: 0` (`check-f2-final-1795214199078-1175011.log`) — 13 pass, 0 fail on `726ca2814`. `akrogon verify` on `726ca2814`: `verify leaf 726ca2814…: green`. Base stayed `ba779b2228` across both refreshes; repair head `726ca2814` atop reviewed head `f4403a208d` + B's repairs (`a0e99c69f9`, `79ac6fea8b`, `12ace31a57`).

## Grants

None. No paid or live launches; all commands were free local `bun test` / `akrogon verify` runs. No count lines required.
