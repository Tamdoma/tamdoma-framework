# Brief: wrangler-config

## What

`.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` `validateWrangler` reads every config format Wrangler accepts, and a config problem never stops the report from being written when the other redirect inputs are valid (B):

- `.toml` parses with `smol-toml` `parse`. `.json` and `.jsonc` parse with `jsonc-parser` `parse` with `{ allowTrailingComma: true }`, and a non-empty `ParseError[]` is a failure. Any other extension is a report error naming the path. `stripJsonComments` is deleted. `smol-toml` and `jsonc-parser` are declared in `package.json` `dependencies` at the lockfile versions (1.8.0, 3.3.1).
- A read or parse failure, or a parse result that is not a plain object, is an `errors[]` entry naming the path and the parser message. A config with no `assets` table gets an error naming the required `[assets] directory` shape. The three field rules stay as they are.
- An explicit `--wrangler-config` wins. Without it, the verifier looks for `wrangler.json`, `wrangler.jsonc` and `wrangler.toml` in the dist folder's parent directory: none found is a recorded skip, one is checked, more than one is an error naming the files.
- The report gains optional `wrangler_config: { status: "checked" | "skipped", path?, reason? }` in `.claude/skills/test-verify/schemas/redirect-coverage-report.schema.json`. A skip never enters `errors[]`. The field is `{ status: "checked", path }` whenever exactly one config was selected, whatever the verdict (parse failure and field-rule failure included), `{ status: "skipped", reason }` when discovery finds none, and absent when selection itself failed (two configs found, explicit path missing). (C,E)
- `.claude/extensions/redirect-continuity/extension.yaml` drops the hard-coded `wrangler_config_path`. `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` passes `--wrangler-config` only when `wrangler_config_path` is given, and says the verifier finds the config beside dist otherwise.

## Why

Tamdoma/tamdoma-framework#700: a site with a valid `wrangler.toml` makes the verifier throw at `JSON.parse`, exit 1 and write no report, and valid JSONC with trailing commas crashes the same way. The extension also hard-codes `website/wrangler.jsonc`, so a TOML-only site fails as "Declared Wrangler config is missing".

## Done-criteria

1. A valid static-assets `wrangler.toml`, `wrangler.json` and `wrangler.jsonc` with comments and a trailing comma each give a written report with `wrangler_config.status: "checked"` and the existing verdict. Before the change the TOML and trailing-comma cases exit 1 with no report.
2. Broken TOML, broken JSON, a `null` or array JSON body, an unknown extension and a config with no `assets` table each give a written FAIL report whose error names the path, and the missing-assets error names the `[assets] directory` shape.
3. With no `--wrangler-config` and no config beside dist, the report is written with `wrangler_config.status: "skipped"` and a reason, and the verdict is PASS when the redirect evidence passes. With two configs beside dist the report fails naming both files. With one, it is checked.
4. A fixture-runner case reads the `redirect-continuity-verify` step's `inputs` from `extension.yaml`, builds the subroutine's command from them (no `--wrangler-config` when the key is absent), and runs the verifier offline on a TOML-only fixture site: the report is written with `wrangler_config.status: "checked"`. No skill dispatch or model call. (B,D,E)
5. Every report the verifier writes, including skips and failures, passes `redirect-coverage-report.schema.json`.
