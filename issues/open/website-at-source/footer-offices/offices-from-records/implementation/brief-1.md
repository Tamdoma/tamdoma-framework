# Brief 1: shared business-records reader + emit-site-chrome script (U1)

## 1. Goal

Create `_shared/libraries/business-records/index.ts` (moved `factBullets`/`gbpOffices` + new `recordedOffices`) and `dev-build-astro/scripts/emit-site-chrome.ts`, the writer that patches `contact` in `site-chrome.json` from location records (plan D1–D4, D6; brief DC1 and the writer half of DC4).

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/dev-build-astro/test/emit-site-chrome.test.ts` passes (4 tests, committed at synthesis — do not edit).
2. `factBullets` and `gbpOffices` in the shared module are verbatim moves from `test-audit-live-site/scripts/evidence/records.ts` (the audit side is another unit; do not touch it).
3. `bun run hooks:typecheck` shows no new errors in your files.
4. `recordedOffices` joins `office_type` only when `facts/gbp-profiles.yaml` exists and names the folder; `phoneHref` derives only from the recorded `info.md` `Phone`.

## 3. Read-first list

- `.claude/skills/test-audit-live-site/scripts/evidence/records.ts` — copy `factBullets` (line 15) and `gbpOffices` (line 48) + its `GbpOffice` interface basis verbatim.
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts` — canonical `GbpOffice`/`GbpProfiles` shape: `office_type` required `'plb'|'sab'`, `phone: string | null` non-E.164; `GBP_FILE = 'facts/gbp-profiles.yaml'`.
- `.claude/skills/_shared/libraries/atomic-write/index.ts` — `writeJsonAtomic(filePath, value, schema)`.
- `.claude/hooks/infrastructure/paths.ts` — `businessDir()` (line 53; honors `TAMDOMA_TEST_SPEC_ROOT` via re-exported `rootSpecDir`).
- `.claude/hooks/tests/fixtures/ia-spine/buffalo/business/` — the 3-office fixture the tests copy.
- `.claude/skills/dev-build-astro/test/emit-site-chrome.test.ts` — the committed contract.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

New file `.claude/skills/_shared/libraries/business-records/index.ts` exports:

```ts
export interface RecordOffice {
  id: string;              // folder name under <businessRoot>/locations/
  name: string;            // derived, see rules below
  address?: string;        // `Address` fact, only when recorded
  phone?: string;          // `Phone` fact
  phoneHref?: string;      // normalized from `phone` only
  office_type?: 'plb' | 'sab'; // only when the gbp file exists and names id
}
export interface GbpOffice { name: string; place_id: string; phone: string | null; primary_category: string; secondary_categories: string[]; office_type: 'plb' | 'sab'; }
export interface GbpProfiles { offices: GbpOffice[]; }
export function factBullets(infoFile: string): Map<string, string>      // verbatim move
export function gbpOffices(business: string): Map<string, GbpOffice>    // verbatim move
export function recordedOffices(businessRoot: string): RecordOffice[]
```

`recordedOffices` rules (all observable in the test file):
- One entry per directory under `<businessRoot>/locations/`, sorted by folder name; missing `locations/` → `[]`.
- `address` = `Address` fact verbatim (source-note already stripped by `factBullets`); `phone` = `Phone` fact.
- `phoneHref` = normalized from the recorded phone only (never gbp): strip every `[^0-9+]`, then `digits` = digits only; emit `tel:+1<digits>` when `digits.length === 10`, else `tel:+<digits>`; omit the key when no phone or digits under 10.
- `name` = `<city> <STATE>` parsed from the recorded address: strip the trailing `\b\d{5}\b` zip, comma-split, take second-to-last + last segments joined (`"Buffalo NY"`, `"Niagara Falls NY"`). When no address is recorded, fall back to the `Town` fact, then the folder name. The `info.md` H1 (`Buffalo Office`) is free text — never used as the primary.
- `office_type` = `gbpOffices(businessRoot).get(id).office_type` only when the gbp file exists and names `id`; a gbp file that fails to parse propagates the error (the caller halts — no silent drop).
- Scalar pair `recordedOffices(root)[0]` supplies scalar contact phone/address (emit script rule below).

New file `.claude/skills/dev-build-astro/scripts/emit-site-chrome.ts`:
- CLI: `bun <script> --site-chrome <abs path> [--business-root <dir>]`; default root `businessDir()` imported from `../../../hooks/infrastructure/paths` (import precedent: `admin-satellite-approve/scripts/resolve-gate.ts` imports `specPath` the same way).
- Reads `site-chrome.json`; exit 1 `SITE_CHROME_MISSING` naming the path when absent — never synthesizes the file.
- Writes back via `writeJsonAtomic` with a permissive schema (`type: 'object'` + `required: ['header','footer','logo','contact']`, `additionalProperties: true` so prose-owned fields pass through untouched).
- Sets `contact.offices = recordedOffices(root)`; when non-empty sets scalar `contact.phone`/`contact.address` from `offices[0]`; when empty deletes scalar `contact.phone`/`contact.address` keys. Keeps all other `contact` fields (`hours`, `email`, `form`, `serviceArea`) as-is.
- Deletes `footer.contact` unconditionally; preserves `header`, `footer.columns`, `logo` byte-shape.
- Output JSON: `JSON.stringify(..., null, 2)` via `writeJsonAtomic`.

Chunks that must land first: none. Paths this unit owns: the two new files. Shared test resource: `emit-site-chrome.test.ts` (already committed; run only, never edit). Worker worktree created at commit `19cb6c4ecc`.

## 5. Do-not, reasons and exceptions

- Do not edit `test-audit-live-site/scripts/evidence/records.ts` or any audit file — U3 re-points callers after you land.
- Do not edit the committed test file; a red that persists once your code is correct returns a mismatch with evidence.
- Do not read gbp `phone` into `phoneHref` — it is nullable and non-E.164 (final-check correction); `office_type` is the only gbp field consumed.
- Do not emit `map`, `id`-keyed maps, or prose-owned contact fields — verified Buffalo shape excludes `map`.
- Never run `git stash`; set work aside as a WIP commit, `git reset --soft 19cb6c4ecc` before the final commit so one cherry-pick carries the unit.
- Return a mismatch instead of changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. Create `_shared/libraries/business-records/index.ts` with the moved pair + `recordedOffices` (AC 2, 4).
2. Create `scripts/emit-site-chrome.ts` CLI + patch logic (AC 1).
3. `bun install` in the worktree, then run the test command in section 7 (AC 1, 3).

Advisory size: about 2 files, under 12 turns.

## 7. Commands

- `bun test ./.claude/skills/dev-build-astro/test/emit-site-chrome.test.ts`
- `bun run hooks:typecheck`

Keep output via `akrogon run-check --name emit-site-chrome-u1 -- <cmd>` and cite the printed `check emit-site-chrome-u1: <exit> <path>` line.

## 8. Done-when, evidence and report

AC 1–4 green with cited check lines; one commit carrying only the two new files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
