# Brief-5: skill docs for runtime profiles

## 1. Goal

Document the runtime flag, emdash behavior and halt codes without adding routes. Plan D14 docs slice.

## 2. Numbered acceptance criteria

1. `SKILL.md` documents optional prep inputs `runtime`, `emdash_placement`, `emdash_alert_inbox`, an emdash invariants block (no finalizer pair, no `_headers` write, no review wrapper, no preview trigger, no served-sitemap check, per-profile wrangler pins), the nine new halt codes, and a per-profile checklist line replacing the single pin line.
2. `preflight.md` documents the same three inputs plus the nine codes in matching words.
3. `emit-deploy-config.md` and `resolve-deploy-target.md` carry the three inputs in frontmatter plus one emdash scope sentence each.
4. `builds-wiring.md`, `bring-up.md` and `kit/quickref.md` each carry a one-sentence profile-scope note, with no other claim rewritten. The quickref note lists all nine halt codes verbatim since the test asserts each code appears there.

## 3. Read-first list

- Plan D2, D12, D14 in the leaf plan.md
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md`
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`
- This skill folder's `ponytail.md`
- Workers open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns the seven markdown files only. No prerequisites. Binding facts, copy these words:

- `runtime`: `static` default unchanged, `emdash` for the CMS profile.
- `emdash_placement`: exactly one of region, host, hostname. Required when emdash.
- `emdash_alert_inbox`: per-project alert inbox. Required when emdash.
- Pin lines: static asserts `data/wrangler-version.txt`, emdash asserts `data/wrangler-emdash-version.txt`, both currently 4.143.1, binary is project-local `node_modules/.bin/wrangler`.
- Codes: EMDASH_ENTRY_PROOF_FAILED, EMDASH_PLAN_MISSING, EMDASH_TOKEN_PERMISSION_MISSING, EMDASH_SENDER_DOMAIN_INVALID, EMDASH_SECRET_ENV_MISSING, EMDASH_RESOURCE_CREATE_FAILED, EMDASH_BUILD_FAILED, EMDASH_SITE_URL_MISMATCH, WRANGLER_NOT_INSTALLED.
- One-liners: emit-deploy-config notes emdash prep skips finalizer, headers and wrapper and renders no config. Resolve-deploy-target notes analytics headers are ignored under emdash. Builds-wiring notes emdash audits triggers and deletes previews instead of creating them. Bring-up notes the root may gain wrangler.jsonc mid-run under emdash. Quickref scopes its prep, bring_up and go-live claims per profile and names all nine codes verbatim in the emdash sentence: EMDASH_ENTRY_PROOF_FAILED, EMDASH_PLAN_MISSING, EMDASH_TOKEN_PERMISSION_MISSING, EMDASH_SENDER_DOMAIN_INVALID, EMDASH_SECRET_ENV_MISSING, EMDASH_RESOURCE_CREATE_FAILED, EMDASH_BUILD_FAILED, EMDASH_SITE_URL_MISMATCH, WRANGLER_NOT_INSTALLED.

## 5. Do-not, reasons and exceptions

- Do not add routes, actions or subroutine files. The leaf adds no public action. Exception: none.
- Do not edit code, schemas or tests. Other units own them. Exception: none.
- Do not rewrite surrounding claims. One-line qualifiers keep the diff reviewable. Exception: a claim that is false for static too, reported as mismatch first.
- Restated: docs describe only because behavior ships elsewhere, scope stays minimal because parallel units share nothing here, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Update SKILL.md inputs, invariants and checklist (AC1).
2. Update preflight.md to match (AC2).
3. Update the two prep subroutine manifests plus one-liners (AC3).
4. Add the three one-line notes (AC4).
5. Run changed tests plus `bun run skills:scan`, commit only this chunk.

Advisory size: about 7 files and under 12 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

This is the only suite plus the `skills:scan` shape check in step 5. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, both checks pass, and exactly the seven owned files are committed. Paste command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
