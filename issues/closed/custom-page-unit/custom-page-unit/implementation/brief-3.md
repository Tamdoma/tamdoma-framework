# Sub-brief U3: fixture IA + meta-mapping + README (criterion 4 inputs)

## 1. Goal

Extend the website-lane happy-case fixture with the two CUSTOM IA rows the criterion-4 recapture needs: one hub with a child page (`/services/` over `/services/sports-injury/`) and one childless page (`/new-patients/`), each with Page Name, SEO title and route all different. Plan decision D6. This brief covers ONLY the hand-edited fixture inputs; the recording itself and test adaptations are already committed by A or run later by A.

## 2. Acceptance criteria

- `website/inputs/ia/ia.md` `## Page Inventory` gains, in list order before the `- Contact` row:
  - `- Services | /services/ | CUSTOM | CUSTOM | "physical therapy services summit"`
  - `- Patient Resources | /new-patients/ | CUSTOM | CUSTOM | "new patient information summit"`
- `website/inputs/meta-mapping.md` gains the two matching table rows (one per route), placed before the `/contact/` row, with invented-but-plausible SEO titles, descriptions and keywords consistent with the fixture's clinic voice (Hollow Brook Physical Therapy, Summit NJ). Suggested:
  - `| /services/ | Physical Therapy Services | The one-on-one physical therapy services we provide in Summit, NJ, from evaluation through discharge. | physical therapy services summit | one-on-one physical therapy services, pt services summit nj |`
  - `| /new-patients/ | New Patient Information | What new patients can expect from a first visit at Hollow Brook Physical Therapy in Summit, NJ. | new patient information summit | first physical therapy visit, new patient physical therapy |`
- `ia.md` `## Template Summary` gains `| CUSTOM | 2 | services, new-patients |` before the `CONTACT` row (keeps the summary consistent with the inventory — the summary table counts rows by TYPE).
- `website/README.md` line 6 updates "four pages" → "six pages" and the parenthetical lists the two new pages (e.g. `home, services hub, new patients, sports injury service, Summit location, contact`).

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/ia/ia.md` (whole file — it is short)
- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/meta-mapping.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md` line ~6
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit only: `website/inputs/ia/ia.md`, `website/inputs/meta-mapping.md`, `website/README.md` under `.claude/hooks/tests/fixtures/client-voice-spine/`.
- Chunks that must land first: none (wave 1). Owned paths: the three files above. Do not touch `website/happy/` recordings, `review/`, `verify/`, `website/refine/`, `website/repair/`, `inputs/refine/`, `inputs/repair/`, `inputs/rewrite/`, `scripts/`, or any test file — A owns all of those (happy recapture and downstream work are later waves).

## 5. Do-not

- Do not edit test files, scripts, or any recording/artifact directory — mismatch to A if something looks wrong there.
- Do not add rows anywhere else in ia.md (no `## Page Hierarchy` section exists in this fixture; the flat `## Page Inventory` list is the only row source).
- Do not change existing rows' wording, keywords or order beyond inserting the two rows.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change. Restating: three files only, append-style edits, no test edits.

## 6. Ordered steps

1. Read the three files.
2. Insert the two IA rows before Contact; add the CUSTOM summary row.
3. Insert the two meta-mapping rows before `/contact/`.
4. Update README line 6.
5. No test commands apply (§7).

Size: 3 files, under 15 turns.

## 7. Commands

None. This unit's outputs are fixture inputs whose proof runs in A's later wave (the happy recapture). Verify the edits by `git diff` review only — no `bun test` run is meaningful for these files before U1/U2 land.

## 8. Done-when

The three files contain the additions in §2; commit (message `test(custom-page-unit): fixture IA gains custom-page rows for happy recapture` — include trailer `Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/ia/ia.md adds Services and Patient Resources CUSTOM rows for criterion 4; no existing row changed` and the same trailer lines naming `meta-mapping.md` and `README.md`) and report the commit id.

Changed files and reasons: <paths and why>
Tests run: <none — fixture inputs>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
