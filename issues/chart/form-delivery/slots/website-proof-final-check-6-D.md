# Focused final-shape check 6, fork website-proof, slot D

Checked against HEAD 90c634004c by reading the named files. Nothing was run against a consumer site. No `.env` file or token was read.

Summary: the guard fixes H1. Two smaller points remain, both about callers of route `build-verify` that do not carry the new keys.

## [S6-1] Guarded compile

none on the guard. It holds for all three callers:
- New phase: `phases/setup.md` "Pre-build CSP policy" writes `--out-policy [output_path]/csp-policy.json` on the first build, so the file exists when `development-build-verify` runs.
- Route `page-assembly-finalize` and `redirect-rebuild` carry no `forms_path`, so they do not compile.
- A hand-written site has no `csp-policy.json`.

## [S6-2] Inputs named

One disagreement. J1: "Embed notes stay file-discovered, as `phases/setup.md` already treats them" has no basis in the code. `setup.md` says only "one `--embed <note path>` per provider-embed note". `grep -rn -i 'embed note\|--embed' .claude/skills --include=*.md` finds four files (`setup.md`, `post-build-gate.md`, `csp-security-guide.md`, and the flag itself), and none gives a location or a discovery rule. So the guarded compile has no way to pass the same `--embed` flags the setup compile passed.

Effect: on a site whose setup compile had an embed note, the new phase writes a policy without that embed's origins. Under S5-1 the blocked embed is a listed violation, not a failure.

Options, fewest parts first:
- State the limit in the design: embed notes have no defined location, so the guarded compile omits them, and say that no producer writes one today if that is true (I found no writer in the skill docs, not proven absent).
- Or bind one cheap stop: the guarded compile reads the old `csp-policy.json` `contributions` before writing, and stops when the new set drops any of them. `write-policy.ts` records each contribution with its `producer` (`embed:<file>` for embeds), so the comparison needs no new input.

`forms_path` and `font_delivery_path`: none. `font_delivery_path` matches the key on `phases/font-setup.md`.

## [S6-3] Setup compile stays

none.

## [S6-4] Consumers

One disagreement. J2: `redirect-rebuild` is not unchanged. Its build is, but its freshness check is not.

- Route `build-verify` ends with `phases/post-build-gate`, whose "CSP evidence pre-check" runs `verify-csp-freshness.ts` "with the same contribution input flags used by the pre-build write-policy step".
- After this leaf, a new site's build record carries a `csp` block compiled with `--forms`. `verify-csp-freshness.ts` `run` recomputes the fingerprint from the flags it is given and exits `CSP_STALE reason=contributions_changed` when it differs.
- The `redirect-rebuild` handoff (`extensions/redirect-continuity/extension.yaml`) carries `project_path`, `schema_recommendations_path` and `meta_mapping_path`. It has no forms path. An agent that passes only what its handoff carries omits `--forms` and gets `CSP_STALE` on a correct build.
- Today that does not happen for forms, because a first build never compiles them in. The same gap already exists for `--analytics`, so the class is not new. This leaf adds forms to it.

Fix that keeps the guard correct: `redirect-rebuild` carries `forms_path`, `analytics_config_path` and `font_delivery_path`, the same three keys as the new phase. It then compiles the full policy and freshness agrees. Adding `forms_path` alone would be wrong, since the guard would then compile without analytics. This makes `extension.yaml` an owned surface with an edit, not "verify only".

Limit: I did not run a redirect rebuild. The finding follows from the two texts and the script.

`ownership-record.md`, `_template.md` and `run-formspark-build-wiring-proof.ts`: none. `_template.md` carries `development-page-assembly-finalize`, `development-forms-declaration`, then `development-render-verify`.

## [S6-5] Block changes

none beyond J2. If J2 is left as is, the list should say that post-go-live redirect rebuilds on new sites with forms can stop at `CSP_STALE`.

## Draft leaf

- Criterion 6 and "Producer: compile before the build that ships" apply S6-1 to S6-3 as written. Disagreements: J1 (the phrase "embed notes stay file-discovered, as setup treats them" is in the design) and J2 (the architecture lists `redirect-rebuild` under "verify, no edit").
- One addition to the guard wording in criterion 6: it should also require `analytics_config_path` in the handoff when the site's existing policy has analytics contributions, or simply say the three keys travel together. As written, a handoff with `forms_path` alone compiles a policy without analytics.
