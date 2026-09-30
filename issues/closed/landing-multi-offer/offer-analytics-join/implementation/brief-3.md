# Brief 3: offer import diff + gate mode (C4, C7-script)

## 1. Goal

Implement plan D5 and N1: new `scripts/verify-offer-import.js` comparing before-export, import file and after-export, with `--deliverable-dir` gate mode and `--self-test`.

## 2. Numbered acceptance criteria

1. `verifyOfferImport(before, after, importFile, slug)` passes only when every before resource exists after, every before resource not in the import file is unchanged, every import-file resource exists after with its planned definition, and nothing else was added or changed. References compared by target resource name; ignores only `fingerprint`, IDs, paths, `tagManagerUrl`, parent IDs.
2. `--self-test` covers all seven brief C4 cases under `scripts/fixtures/offer-import/` with prefix `diff-*`: clean add (pass), another offer's tag changed (fail naming it), a resource deleted (fail naming it), an undeclared added resource (fail), a planned offer tag missing after (fail naming it), an offer tag pointing at the wrong trigger (fail), an offer tag with a different measurement ID (fail).
3. `--deliverable-dir <dir>` gate mode: fails when `gtm-export-before.json`, `gtm-container-import.json`, `gtm-export-after.json` or `gtm-import-preview.png` is missing (one case per missing file in self-test); reads `offer_slug` from `analytics-apply-branch.json`; writes `offer-import-verify.json`; exit 0 on pass, 1 on fail.
4. Offer rules import from `gtm-import-rules.js` (no duplicated suffix/regex).

## 3. Read-first list

- `issues/open/landing-multi-offer/offer-analytics-join/plan.md` (D5, N1, N2)
- `.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js` (landed U1 exports)
- `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js` (self-test + CLI patterns to copy)
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-*` (landed U1 export shapes to mirror)
- `implement-issue` skill folder `ponytail.md`

## 4. Change list and needed interfaces

- `scripts/verify-offer-import.js` (new): `verifyOfferImport(before, after, importFile, slug)`, CLI (`--deliverable-dir`, `--self-test`, plus direct 3-file + slug form for fixture use), `offer-import-verify.json` writer.
- `scripts/fixtures/offer-import/diff-*`: one dir per case in criteria 2-3.
- Chunks that must land first: U1 (rules module, export shapes). Paths owned this wave: the two above. U5 consumes the `--deliverable-dir` interface unchanged.

## 5. Do-not, reasons and exceptions

- Do not change the serializer, rules module, or other verifiers (landed/other units); exception: none.
- Do not touch `verification-gates.json` or subroutine docs (U5 wires this script); exception: none.
- Do not silently pass on any diff class; every failure names the resource; exception: none.
- Do not change scope or interfaces on conflict; return a mismatch with evidence instead. Exception: a revised brief from A authorizing the change.
- Restated: new script + fixtures only, no wiring, named failures, mismatch-not-drift unless A revises.

## 6. Ordered steps

1. `diff-*` fixtures first (criteria 2-3).
2. `verifyOfferImport` core + direct-file CLI; show red-then-green per case (criterion 1-2).
3. Gate mode + missing-file cases (criterion 3).
4. `--self-test` green; confirm rules import (criterion 4).
5. Run section 7 command.

Advisory size: about 2 files plus fixtures, under 16 turns.

## 7. Commands

```bash
export AKROGON_BASE=73a9111abcc9bb23309232d33373bb1632b6281f
node .claude/skills/arch-create-analytics-config/scripts/verify-offer-import.js --self-test
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree before tests.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted self-test + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
