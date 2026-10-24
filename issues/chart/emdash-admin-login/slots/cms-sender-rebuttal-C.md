# Rebuttal: cms-sender (slot C), 2026-10-21

Two disagreements.

## D1. The two rerun pitfalls contradict each other as written

Merged Pitfalls lists both flat: "a convert rerun on a hand-fixed site regenerates the string `from` and re-breaks email (C)" and "hand-fixed generated configs may refuse a rerun on the generated-file hash check (B); not a migration route." Both cannot be the whole story. The behavior is conditional on the hash ledger:

- Ledger present (`.emdash/written-hashes.json`): rerun halts, no silent re-break. `generatedFileFindings` returns `GENERATED_FILE_CHANGED` for any recorded file whose hash differs, and `write-profile.ts` throws `CONVERT_UNFIT` before writing. The finding's own fix is "revert the edit or delete .emdash/written-hashes.json to re-convert", so a rerun stays a migration route with one manual step, safe after 1a lands. "Not a migration route" overstates it.
- Ledger absent: the drift check returns no findings and the rerun silently regenerates over the hand fix. Only here does the ordering pitfall apply. Ledger absence is realistic on a fresh clone because `write-profile.ts` adds `.emdash/` to the site `.gitignore`.

Evidence: better-than-training, `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` (`generatedFileFindings`) and `scripts/write-profile.ts` (hash recording covers `astro.config.mjs`; `.emdash/` gitignore entry), read 2026-10-21.

## D2. A's door-run send on a hand-fixed site adds no evidence

Merged "Where slots differ" carries A's claim that the Take rule needs one door-run real send on a live named-sender site before handoff. That site is hand-fixed, so the send re-proves what is already held: the #353 probe delivered `{ name, email }` four-way tested, and clinique-la-roya runs the named sender live. The only unproven link is fixed `write-profile.ts` output reaching an inbox, and that config cannot exist until the fix lands, so no send available at decision time tests it. The gap is already closed by parts: the updated write-profile test pins the generated text, and the plugin passes an object `from` through unchanged.

A's endpoint fact is correct and worth keeping for the post-landing proof: `magic-link/send` returns success in its catch block, while `POST /_emdash/api/settings/email` returns an error on send failure, so the settings route is the checkable signal once a generated site exists.

Evidence: practitioner, INTAKE.md #353 probe and clinique-la-roya `astro.config.mjs`, 2026-10-21. Better-than-training, `pkg-emdash/package/dist/astro/routes/api/auth/magic-link/send.mjs` (catch returns `apiSuccess`) and `routes/api/settings/email.mjs` (catch returns `EMAIL_TEST_ERROR`), read 2026-10-21.
