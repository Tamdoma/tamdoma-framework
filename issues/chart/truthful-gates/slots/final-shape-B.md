# Final-shape check B: truthful-gates

Slot B, 2026-11-22. Only the [NEW] lines. `DBA` = `.claude/skills/dev-build-astro`, `BUF` = the Buffalo repo.

## Line 3, `require.resolve('typescript', { paths: [projectPath, __dirname] })`

- X1 Defect, minor: the order makes the checker parse with each site's TypeScript. `DBA/kit/pattern-package.json` pins `typescript` 6.0.3 for sites (`BUF/website/package.json` has it). The framework has `^5.9.3`. Fixture projects have no `node_modules`, so the proof runs on 5.9 and real sites run on 6.0.3. Consequence: the fixtures prove a parser version no site uses. Fix: `[__dirname, projectPath]`, the framework's copy first, the site's as fallback.

## Line 4, option c for #814

- No defect on the throw itself. Measured on `BUF/website/src/data` with the site's `marked`: 52,689 strings, 0 single-line strings lex as a block token, 44 multi-line ones do (38 list, 6 heading). The throw would not fail one-line text there.
- X2 Defect: "one kit file that setup copies to `src/utils/markdown.ts`" does not match a real site. `BUF/website/src/utils/markdown.ts` is 205 lines with 9 other site exports (`phoneNumber`, `heroHeadingHtml`, `telHref` and others), and its `mdInline` wraps the result in site code (`keepNumbersWhole`, `approvedInlineClasses`, `img` allowances). Sites edit this file and this function.
- X3 Defect: "the dist net is what catches a hand-typed helper" is false for lists. `LEAK_PATTERNS` has no list rule, and `marked.parseInline('- one\n- two')` returns the text unchanged (measured).
- Consequence of X2 and X3 together: a site edit can drop the throw and nothing reports it. Fix: the guard is its own kit module the site never edits, called by the site's `mdInline`, and compared byte for byte the way `DBA/scripts/verify-astro-architecture.js` already compares `pattern-sitemap-finalizer.cjs` and `pattern-site-url.cjs` (`helperTemplate`).
- X4 Defect: the helper has a second prose home. `DBA/subroutines/phases/whole-skill-default.md` "Required: Create `src/utils/markdown.ts`" holds its own code block and allows two sanitizers ("`npm install marked sanitize-html`" or "`isomorphic-dompurify`"). Line 4 names only `content-rendering-helpers.md`. `marked` and a sanitizer are not in `kit/pattern-package.json`.
- Consequence: the `default` route keeps typing a helper with no throw, and a kit file copied at setup imports packages that are not installed yet. Fix: delete that block too, pin `marked` and one sanitizer in `pattern-package.json`.
- X5 Defect: the line-start `> ` rule fails linked breadcrumbs. `scanTextSegments` splits at tags, so `<a>Home</a> &gt; <a>Services</a>` gives the segment ` > `, and `/^\s*>\s/m` matches it (checked). The listed negative "Home > Services" is one text run and does not cover this. Buffalo's 134 pages have 0 such segments, so it is not measured on a real site.
- Consequence: a false failure on any site that separates crumb links with `>`. Fix: add that negative fixture, or keep only the quote-mark form in the net.

## Line 5, writer also writes `src/emdash/csp-policy.json`

- No defect in the rule. `DBA/kit/emdash/pattern-emdash-worker.ts` imports `./emdash/csp-policy.json` and `dev-build-emdash/scripts/write-profile.ts` creates it at conversion by copying the root file.
- X6 Defect by omission: `dev-cf-workers-deploy/scripts/deploy-core.ts` `readExpectedGoLiveCspHeader` prints a remedy command with `--out-headers public/_headers --out-policy src/emdash/csp-policy.json`. With both flags removed the printed command exits 2. Consequence: the go-live halt tells the operator to run a command that cannot run. The remedy string and its test belong to this leaf's done-criteria.

## Line 6, freshness gate args `${analytics_config_path}` and `${forms_path}`

- X7 Defect: no route is stated. `forms_path` is bound only on build-verify (`.claude/workspaces/website/blueprints/local-business-website.md` development-build-verify inputs), which is why `form-declarations` binds `build-verify` alone. On `default` and `page-assembly-finalize` the gate would fail `GATE_INPUT_UNBOUND`.
- Consequence: a blocking false failure on two routes. Fix: bind `build-verify` only.
- X8 Defect: a bound analytics path may point to no file. `DBA/scripts/verify-script-execution.js` noops on "analytics config not found", and `build-verify.md` says to pass `--analytics` "only when that file exists". `write-policy.ts` `analyticsContributions` reads the file with no existence check, so the gate exits 1.
- Consequence: a false failure on a site with no analytics config. Fix: writer and checker both treat a missing analytics file as no contribution, stated once in the script.

## Line 7, item 8 synthesis

- X9 Defect: the rule does not fire on the seed's own site. Buffalo's footer review change went through `targeted/apply-change` (dev-build-astro logs `2026-11-21-1c8e917f`, `1958e33d`, `eb12fe58`), and neither `apply-change.md` file writes a manifest. `BUF/.spec/workspaces/website/deliverables/development/site-review/` holds only `session.json`. Only `targeted/apply-site-annotations` writes the site manifest. This also corrects my rebuttal D13.
- Consequence: on Buffalo `.footer-top` and `.offices` still fail and name design-create-components. Item 8 is unchanged for the case that raised it.
- X10 Defect: the mockup refine rounds use the same schema. `BUF/.spec/workspaces/website/deliverables/design/mockups/_applied-annotations.json` is `applied-annotations-v1`, and the design-create-mockup fixture `two-round-baseline/deliverable/_applied-annotations.json` holds 2 `applied_design` entries. Those rounds change the mockup, which is the parity reference. Line 7 does not say which file is read or how a registry gate finds it. `applied_annotations_path` is an output of route `site-annotations`, not a build-verify input.
- Consequence: read the mockup file and `code-selectors` is off on every site with a refine round. Bind the key and the gate fails `GATE_INPUT_UNBOUND` on every site with no review round.
- X11 Defect: "superseded by review round <round>" claims a cause the manifest cannot show for one selector. Consequence: a class a component dropped by mistake after any design round is reported as approved.
- Fix direction for X9 to X11: the record that a design change was approved after carry must be written by every route that can apply one, `apply-change` included, or item 8 stays an owner-naming failure. That is a fork, not a wording fix.
