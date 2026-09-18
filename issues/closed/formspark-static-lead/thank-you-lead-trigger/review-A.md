# Review A: thank-you-lead-trigger

Base: `bb020aacf48ecc6b84f452ce777a9d4b6efe067d`
Reviewed head: `cdfacc71961ea8a496e13f037e757fc5bef10bea`
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected or present.

## Verification evidence

- `AKROGON_BASE=bb020aac… bun run hooks:parity` — 17 pass, 0 fail (rerun by A).
- `bun run contracts:verify` — `contracts: ok`; only pre-existing test-audit-backlink warnings (rerun by A).
- `bun run test:gtm-import-gate` — `[PASS] GTM import structural and fidelity fixtures verified` (rerun by A).
- `bun run test:lead-trigger` — 1 passed (chromium), trace at `test/lead-trigger/test-results/lead-…-chromium/trace.zip` (rerun by A; fresh trace produced).
- `grep -rn "form_submit" .claude/skills/ --exclude-dir=node_modules` — zero hits.
- `grep -rn "data-track-form" .claude/skills/` — only the `signup` row in `analyze-requirements.md:116` (retained per D1).
- `grep -rn "__form_submits"` — zero hits; `__submit_count` consistent across spec, component, and rebuilt dist.
- No `AREA.md` in the diff — area-file path check not applicable.

## Criteria

1. `form_submission` → `generate_lead` via Page View trigger (equals `{{Page Path}}` thank-you path AND contains `{{Page URL}}` `form=`): consistent across `goal-event-mapping.md`, `goal-to-gtm.md` (2a/2b/2c/step 3 + usage example), `analyze-requirements.md`, `generate-desired-state.md`, `goals-schema.yaml` (`thank_you_path` optional). Pass.
2. No `submit` listener or `form_submit` custom event in `gtm.md`, `ga4-direct.md`, `config-schema.yaml`, `quickref.md`, `apply-config.md`, `spa-tracking.md`. Verified by grep + diff. Pass.
3. Seed: head-inline, `sessionStorage["lead:<key>"]` dedupe, URL strip on repeat load, dataLayer/gtag push on first load. Verified in `thank-you-lead-seed.js` + e2e. Pass. N1's after-snippet placement is correct: the snippet only injects async `gtm.js`, so a synchronous inline script still beats URL evaluation, and the injected tag is then DOM-visible for mode detection.
4. `test:lead-trigger`: one `generate_lead` with `form_name` after stub POST; reload → none + `form=` stripped; direct `/thank-you/` without `form=` → none; second form key → one more. All asserted in `lead.spec.ts`, run green, trace produced. Pass.
5. `hooks:parity`, `contracts:verify`, `test:gtm-import-gate` pass; `form_submit` grep empty. Pass. `__form_submits`→`__submit_count` rename complete (D7).

## Findings

### Fix

None.

### Nit

- **N1 — `form_location` emitted as empty string.** Plan D8 says "omits the param otherwise"; the seed pushes `form_location: ''` when the query param is absent. GA4 drops empty params, so behavior is equivalent; the deviation is cosmetic.
- **N2 — `formSubmission` custom-goal spec gap.** `formSubmission` remains a valid `custom` trigger_type (`goals-schema.yaml:89`, `gtm-import-rules.js:61`) but its JSON trigger block was deleted from both mapping docs per D1; only the `cssSelector` arg0 note survives. An implementer wiring a custom formSubmission goal must derive the payload from one sentence. Plan-sanctioned, so not blocking.
- **N3 — Seed inlining is not what the e2e proves.** `run.js` replaces `<script src="/thank-you-lead-seed.js"></script>` with inlined kit content, but also copies the raw file into `dist/`; if the marker string drifts, the replace silently no-ops and the test still passes via the external file. The inlined-placement requirement would go unverified.
- **N4 — Delayed-GTM mode misdetection.** Mode detection keys on the injected `gtm.js` script tag; a consent-gated or otherwise delayed GTM injection would take the ga4-direct branch and push a gtag-style `arguments` entry GTM cannot parse into `dlv` vars. Consent is excluded by design and the plan's open limitation covers the strip side only; recorded for completeness.

## Verdict

`nits` — all acceptance criteria verified, all blocking checks green, no defects.

---

## Re-check after check.fix (round 1)

Prior reviewed head: `cdfacc71961ea8a496e13f037e757fc5bef10bea` (rebased to `b87557d99` on new main).
Repair head: `7e09451b916911e7a979353fcbface40dbb8ca29` — repair diff is 7 files (`b87557d9..7e09451b`); the large `cdfacc71..HEAD` delta is the rebase onto main with merged sibling leaves.

### F1 resolution (B's fix finding)

Seed deleted as standalone `kit/thank-you-lead-seed.js` and inlined into `kit/thank-you.astro` via `<script is:inline slot="head">`. Verified: `pattern-layout-template.astro:141` renders `<slot name="head" />` as the last element in `<head>`, after the `<Analytics />` GTM snippet, so the seed still runs after the snippet and before fetched `gtm.js` — mode detection and strip ordering hold. `page-assembly-finalize.md` copies the kit page verbatim, so production pages carry the seed. `run.js` now extracts the seed block from the kit template by regex and fails loudly if absent — also resolves my earlier N3. Zero dangling `thank-you-lead-seed` references.

### Earlier findings

- My N1 (`form_location: ''`): fixed — seed now omits the key when the param is absent; spec asserts `form_location === ''` at the stub boundary and `'hero'` when supplied.
- My N2, N4: unchanged, still nits.
- B's N2 (gtm.md note placement): fixed — note moved to a dedicated "5. Goal Trigger" item.
- B's N3 (fixture `data-form-key`): fixed — fixture page sets the attribute from the `form` param via a body script mirroring the kit page; spec asserts `contact`/`quote` and absence on bare `/thank-you/`.

### Re-verification

- `bun run test:lead-trigger` — 1 passed (chromium), fresh trace produced.
- `AKROGON_BASE=bb020aac… bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing warnings only).
- `bun run test:gtm-import-gate` — PASS.

### New defects introduced by repair

None.

### Re-check verdict

`ready` — F1 resolved correctly, all checks green, no new defects.

---

## Merge evidence (slot A)

- Rebase: `origin/main` (`11f7bf66a`) already an ancestor of HEAD `7e09451b9` — no rebase needed, no conflicts.
- `AKROGON_BASE` refreshed to `11f7bf66a1430b6d3857c19c3a834f228a81f1c0`.
- `bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing test-audit-backlink warnings only).
- `test_changed` equivalent (parity + contracts under refreshed AKROGON_BASE) — pass.
- `bun run hooks:selftest` — 1498 pass, 0 fail.
- `bun run test:lead-trigger` — 1 passed (chromium), trace produced (run during re-check on this head).
- Learning recorded: `learnings/history/2026-09-18-script-tag-mode-detection-delayed-injection.md` + LESSONS.md line (N4), left uncommitted in registered checkout for operator.
