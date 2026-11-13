# Focused final-shape check 7, fork website-proof, slot D

Checked against HEAD 90c634004c by reading the named files. Nothing was run against a consumer site. No `.env` file or token was read.

Summary: both corrections go the right way. Together they create one new block on clinique-la-roya, and the compile has a failure case for a carried key whose file does not exist.

## [S7-1] No narrowing

Evidence confirmed: `grep -rn 'live-headers' .claude/skills .claude/hooks --include=*.ts --include=*.md -l` returns nothing, so the current compiler cannot emit that producer.

One disagreement. P1: "restores both files and stops" turns into a permanent block on clinique-la-roya once S7-2 lands.

- Under S7-2 `redirect-rebuild` carries `forms_path`. clinique-la-roya has `csp-policy.json` (K6), so the guard compiles there.
- Every compile on that site drops the `live-headers` contributions, so the stop fires on every run. No input can bring them back.
- Before shape 7 the same phase did not compile on that site. So shape 7 adds a stop to a working consumer's next redirect rebuild, against signpost 6a. The design names the `live-headers` case and gives no remedy for it.

Fix with fewest parts: on a drop, restore both files, report the dropped contributions, and continue the build with the previous policy. The site ships what it shipped before. A new form the old policy blocks is still caught by the form check in `remediation-coverage` and at deploy. On a first build the new phase cannot drop anything, because its inputs are a superset of the setup compile's, so "continue" loses nothing there.

Limit: whether `csp-freshness` on that route already fails for clinique-la-roya today is not known to me. Its record was compiled with `live-headers`, so it may. That would be an existing block, separate from this one.

## [S7-2] `redirect-rebuild` carries the keys

Direction: none. Two disagreements on what the keys point at.

- P2. A carried key whose file is missing fails the compile. `write-policy.ts` file header: "An absent optional flag is skipped; a flag naming a missing or malformed file exits 1". The guard passes `--forms` only "when that file exists" and says nothing for the other two. A site with no font note is normal: `phases/font-setup.md` says "font delivery runs only when a `_font-delivery.json` note is supplied". `redirect-rebuild` also runs on older sites after go-live, where any of the three files may be absent. Bind the same rule for all three flags: pass each only when its file exists. The drop handling of S7-1 then covers a file that went missing.
- P3. `font_delivery_path` has no value in any blueprint or extension today. `grep -rn font_delivery_path .claude/workspaces/website/blueprints/local-business-website.md .claude/extensions/*/extension.yaml` returns nothing. The note's location is defined in `design-create-components/kit/contracts.md` section "_font-delivery.json": it "sits beside `_component-map.json`", in the components deliverable folder. The shape and the leaf should state that path for the new phase and for `redirect-rebuild`, or the implementer has to guess it in five files.

## Block changes (item 3)

One disagreement, from P1: the drop stop does not "only fire where the compile would narrow a working policy" in a way the operator can clear. On clinique-la-roya it fires on every redirect rebuild. With the fix in P1 it becomes a report and no block is added.

## Draft leaf

- Criterion 6 applies S7-1 and S7-2 as written, so it carries P1 ("restores ... and stops") and P2 (only `--forms` is conditional on its file).
- "Producer: compile before the build that ships" names the `live-headers` case as the reason for the stop and gives no remedy (P1).
- "Leaf architecture" lists `extension.yaml` as an owned edit, which is right. It gives no path for `font_delivery_path` (P3).
