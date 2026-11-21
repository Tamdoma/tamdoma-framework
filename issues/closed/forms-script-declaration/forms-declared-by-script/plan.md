# Plan: forms-declared-by-script (slot A, plan.synthesis)

Port lock #769 D1 + D3 from Buffalo Exterminators commit `f772a0b07` into `.claude/skills/dev-build-astro/`. Buffalo repo is read-only evidence: `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07:<path>`.

## Decisions

- **D1.** Port `scripts/declare-forms.ts` verbatim from Buffalo. Every interface it imports exists on main at the same relative depth: `loadReceipt`/`Receipt` (`integrations/formspark/receipt.ts:48`), `routeKey` (`.claude/skills/_shared/scripts/route-key.ts`), `formsKeyEnvFor` (`scripts/reserve-offer.ts:56`), `js-yaml` (package.json dep). All checks (`parseFormKeys`, `readyName` per row, `reservedOffers`) run before the first `writeAtomic`; refusal throws `DeclareFormsError` with the code as message prefix before any write.
- **D2.** Port Buffalo's `subroutines/finalize/forms-declaration.md` whole. It replaces main's file: runs `bun .claude/skills/dev-build-astro/scripts/declare-forms.ts --workspace-root .spec/workspaces/[workspace] --form-keys .spec/workspaces/[workspace]/context/development/[project_name]/unit-specs/form-keys.yaml --repo-root . [--offer-slug <offer_slug>]` — the form-keys path matches main's `forms-provision` output lane (`forms-provision.md:35`). Required inputs become `workspace` + `project_name`; `form_entries_log` is removed (only `run-formspark-build-wiring-proof.ts` still names it — lock Off route). `outputs_written` stays forms.yaml only.
- **D3.** Port only the Step 6 hunk of Buffalo's `page-assembly-finalize.md` diff: one `form_entries` item per distinct `form_key`, no routes; still feeds `generate-status-pages.mjs --forms` via the Step 8 tmp JSON. Also rewrite the `outputs.form_entries` description (`:71`) — it still claims the log is emitted "for finalize/forms-declaration" (leaf-review-B F1). Review note: the lock/brief name "the finalize CSP pre-check" as a `form_entries` consumer; on main the pre-build CSP compile in `phases/build-verify.md:138` reads `forms.yaml` (`--forms <forms_path>` inside the finalize route), not the log block, so the description names the status-pages generator directly and the CSP compile as the downstream of `forms.yaml`. Buffalo's Step 6 text itself mentions no CSP consumer — ported verbatim. The StatusPanel hunks in the same Buffalo diff belong to `status-panel-from-design`, not here.
- **D4.** Port Buffalo's `subroutines/prep/forms-provision.md` hunk: `routes` is the source of every per-route forms.yaml entry, and offer forms also record every reserved `/<slug>/v/<variant>` route.
- **D5.** Port Buffalo's `SKILL.md` index row for `finalize/forms-declaration` (leaf-review-D LR1 gave this hunk a home here).
- **D6.** Test suite = Buffalo's writer cases (the gate self-test and landing case belong to `form-declarations-gate`, final-check-D X2) plus four criterion-required additions: `form_entries_log` absent from the doc (criterion 1), receipt entries lacking the row's `form_id`/`owner`/`workspace_id` (criterion 2), byte-identical forms.yaml/offers.yaml after a refused run (criterion 2), sibling-offer entries parse equal after reserialization (criterion 3, contracts-rebuttal-B F1).
- **D7.** `offers.yaml` stays declared by `prep/offer-reservation` only; the ported doc-literal test asserts forms.yaml is the declaration's sole declared output while the script's offer-scope write of `offers.yaml` is exercised as runtime behavior (Buffalo's own test, kept).

Brief vs design: no conflict. Design has no `Open for the plan:` questions. Exclusions hold: gate script/self-test/landing case, stale prose in `formspark.md`/`forms-config.md`/`page-assembly.md`, `run-formspark-build-wiring-proof.ts`, `test/offer-forms/run-fixtures.ts`.

## Read-first

- Leaf `brief.md`, `design.md` (lock D1/D3 verbatim).
- Buffalo `f772a0b07`: `scripts/declare-forms.ts`, `subroutines/finalize/forms-declaration.md`, `subroutines/finalize/page-assembly-finalize.md` (Step 6 hunk only), `subroutines/prep/forms-provision.md`, `SKILL.md`, `test/forms-declaration/forms-declaration.test.ts`.
- `integrations/formspark/receipt.ts`, `.claude/skills/_shared/scripts/route-key.ts`, `.claude/skills/dev-build-astro/scripts/reserve-offer.ts`.
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` (form-keys lane, Step 3 row shape `{key, owner, form_id, botpoison_public_key, file_upload_field?, routes[]}` — matches `parseFormKeys`).
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (Step 6, Step 8 `--forms` consumer, `:71` output description).
- `.claude/skills/_shared/schemas/forms-config.md` (target `forms-config-v1` shape; stale lines are lock-excluded).
- `learnings/LESSONS.md` (applied: `Test-Change` trailers must be single lines in the final trailer block, citing every touched test path including added ones).

## Interfaces

- `declareForms({workspaceRoot, formKeysPath, repoRoot, offerSlug, generated}) → {formsPath, entries}`; CLI `bun scripts/declare-forms.ts --workspace-root <dir> --form-keys <file> --repo-root <dir> [--offer-slug <slug>]`; refusal codes `RECEIPT_ENTRY_NOT_READY`, `OFFER_NOT_RESERVED`, `FORM_KEYS_INVALID` thrown before any write.
- Proof command `npm run -s test:sb-forms-declaration` → `bun test --isolate ./.claude/skills/dev-build-astro/test/forms-declaration/` exists at AKROGON_BASE (package.json:114, member of `framework:verify:cheap`).

## Credentials and grants

`akrogon status` reports no `Missing:` lines; `env: []`. No paid or live launches: the only commands are free local `bun test` runs. Grants: none consumed, no count lines required.

## File/criterion checklist

Test commit landed before product code: `test/forms-declaration/forms-declaration.test.ts` (replaces main's log-merge synthetic model wholesale; `Test-Change` trailer on the commit).

### Wave 1 (3 units, disjoint paths, no shared test resource, no interdependency)

| Unit | Owned paths |
|---|---|
| U1 | `.claude/skills/dev-build-astro/scripts/declare-forms.ts` — port verbatim (D1) |
| U2 | `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` — port whole (D2) |
| U3 | `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — Step 6 hunk + `outputs.form_entries` description only (D3) |

### Wave 2 (2 units, disjoint paths, no dependency on wave 1; second wave only for the 3-per-wave cap)

| Unit | Owned paths |
|---|---|
| U4 | `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` — routes sentence (D4) |
| U5 | `.claude/skills/dev-build-astro/SKILL.md` — `finalize/forms-declaration` index row (D5) |

Overlap notes (no ordering edges): `page-assembly-finalize.md` is also touched by `status-page-schema-graph`, `status-panel-from-design`, `status-page-obligations`; `forms-provision.md` Step 3 by `form-component-wiring`; the test file is replaced wholesale here — `form-declarations-gate`, `status-page-obligations`, `form-component-wiring` add cases beside it after merge.

## Criterion proofs

Every criterion's proof command: `npm run -s test:sb-forms-declaration` (named by the brief). Size: seconds. Rerun trigger: any diff under `scripts/declare-forms.ts`, the ported docs, or the `loadReceipt`/`routeKey`/`formsKeyEnvFor` interfaces. No model or outside stage; the suite's temp workspaces and receipt fixtures are test input (design: "no model or outside stage, no machinery").

**Criterion 1** — one entry per distinct route, `/x`=`/x/`, receipt `name`, offer rows get `key_env` + `thank_you_path`, site rows neither, doc runs the script with no `form_entries_log`.
Tests: `every route of a key gets its own entry` (routes mapped 1:1 into `source`; `toEqual` on the full site-row entry asserts `key_env`/`thank_you_path` absent and `name: 'Form site/quote'` from the receipt fixture), `duplicate routes give one entry each`, `an offer run stamps its entries and sets only its own offers.yaml form_entries` (`key_env`, `thank_you_path`, `form_entries`), `the declaration doc names the script and its contract literals`, `the declaration doc takes no form_entries_log input`.
Conditions traced: "one entry per distinct route" → `entriesFor` dedupes via `routeKey` set — case fails if dedupe is dropped or splits `/x`/`/x/`; "site rows neither" → exact-shape `toEqual` fails on a stray optional field.
Product failure caught: the #769 shortened-list regression (1 entry for 117 rendered forms) and any return to agent-transcribed lists.

**Criterion 2** — receipt entry not `protection: ready`, lacking the row's `form_id`/`owner`, or lacking `workspace_id` → `RECEIPT_ENTRY_NOT_READY`; unreserved `--offer-slug` → `OFFER_NOT_RESERVED`; both leave forms.yaml and offers.yaml byte-identical.
Tests: `a missing form-keys.yaml, an unready receipt entry or an unreserved offer fails and writes nothing` (pending protection, unreserved slug, deleted form-keys — nothing written), `a receipt entry lacking the row's form_id, owner or workspace_id fails RECEIPT_ENTRY_NOT_READY` (one variant per field), `a refused run leaves forms.yaml and offers.yaml byte-identical` (pre-seeded files, both refusal codes, byte comparison).
Conditions traced: "all checks before the first write" and "byte-identical after" → D1's ordering (readyName/reservedOffers evaluated before `existing` is read or any `writeAtomic`) — the byte-identity case fails if any write moves before a check or a refusal writes a partial file; "each missing field" → per-field variants fail if `readyName` stops checking that field.
Product failure caught: a declaration written from a stale/unready receipt or a half-written forms.yaml on refusal.

**Criterion 3** — rerun with a form removed/renamed leaves no entry; other offers' entries parse equal; fresh `forms: []` writes `forms: []`.
Tests: `a rerun replaces its owner's entries and keeps other owners` (stale owned entry + removed key dropped; sibling `offer/offer-a` entry compared `toEqual` after reserialization — rebuttal F1, not byte-equal), `forms: [] on a fresh site writes forms: []` (`$schema: forms-config-v1`, empty list — rebuttal-B F1).
Conditions traced: "no entry for a removed or renamed form" → `mergeEntries` drops owned scope + declared `form_key`s; renamed = removed old key + new row, same mechanics, covered by the removed case. "entries owned by another offer parse equal" → `toEqual` on the surviving offer entry, fails if mergeEntries drops or mutates it.
Product failure caught: orphaned entries for deleted forms and clobbered sibling offers.

**Criterion 4** — finalize Step 6 and forms-provision say what lock D3 says.
Proof: the reviewing seat reads both sections against D3 (contract prose, not tested — design standing rule). D3/D4 port them verbatim.

## Red record

Planned red run (before product code): `akrogon run-check --name forms-declaration-red -- npm run -s test:sb-forms-declaration` → exit 1, `Cannot find module '../../scripts/declare-forms'` — the writer cases are red for the missing product script, as designed (red-before port).
Kept log: `check forms-declaration-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/forms-script-declaration/forms-declared-by-script/implementation/check-forms-declaration-red-1795213321048-573705.log`.
Every case in the suite is a condition-breaking case by construction: with `declare-forms.ts` absent the whole boundary is unimplemented, so the module-level failure stands in for each per-condition temporary edit.

## Docs affected

- `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` — rewritten to run the script (agent doc).
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — Step 6 + `outputs.form_entries` description (agent doc).
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` — routes sentence (agent doc).
- `.claude/skills/dev-build-astro/SKILL.md` — subroutine index row (agent doc).
- `.claude/skills/dev-build-astro/scripts/declare-forms.ts` — new script, header comment documents usage.
- No human doc affected; stale prose in `_shared/subroutines/forms/formspark.md`, `_shared/schemas/forms-config.md`, `phases/page-assembly.md` is lock-excluded Off route.
