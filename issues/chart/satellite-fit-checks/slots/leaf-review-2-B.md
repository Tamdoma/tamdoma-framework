# Leaf review 2 B: satellite-fit-checks

Seat B, 2026-11-24. Framework main `5351fc6f3f`. Defects in the fixes only. The number in brackets is the brief's defect category. Tier: file read today unless marked "reasoned".

## contact-forms-take-a-message (#866)

- W1 [1, 2]. Criterion 6 says the baseline is "re-derived from the real `runPlan` output, never hand-edited". Main has no writer for it. `site-draws-preview.test.ts` is the only file that names `plumbing-plan-baseline.json`. It reads `baseline.hashes` and compares them to `artifactHashes(artifactRoot)`, and it never writes the file. Without a writer the implementer pastes hashes from a failing run, which is the hand edit the criterion forbids. The leaf must name the writer it adds. The proof also names a test file.

## link-states-stay-readable (#867)

- W2 [5]. Criterion 7 rests on the live path of `bun run chain-evidence:capture`. The recorded proof ran the skip path only ("capture skipped"), and its limit says so. A new renderer version sends all three states live: the font check in Playwright Chromium, Lighthouse and blepsis (`capture-chain-evidence.ts`). The committed manifest was captured with blepsis 0.1.0 and Chrome 153.0.8010.12. Today's tools differ (A's probe ran Chromium 158). Reasoned: all three states go live because each state binds `versions.renderer_version`.
- W3 [5]. Criterion 8's agreement test must run `blepsis extract_text_style_evidence`. Readiness holds no proof of that command on this host. The test also needs the `blepsis` CLI on PATH wherever the destination's checks run. Read today: `/home/ivan/.local/bin/blepsis`, `render.mjs v0.4.0-phase-d`.

## photo-rule-judges-anatomy (#869)

None. Correction to my V10: `seedPriorReview` (`workflow/scripts/lib/rendered-review-case.ts`) does rebind each prior photo verdict's `input_key`, as the revised design says. Only `rule_version` comes from the case file, so moving it to 1.1.0 is the full fix.

## homepage-art-fits-subject (#870)

None. `overrides.target_keywords` is a real key of `site_override` in `satellite-network-config.schema.json`.
