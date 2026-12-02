# Resolving @playwright/test ad-hoc needs a shim package, not a directory symlink

## Case

formspark-submission-owner (2026-09-18): the leaf shipped a self-contained Playwright fixture suite that imports `@playwright/test` while the framework `package.json` carries no such dependency (it stays a consumer dev dependency). The ad-hoc `npx playwright test` run needed module resolution without an install.

## Evidence

- A plain directory symlink `node_modules/@playwright/test -> <global>/playwright` fails: `playwright-core` loads but the test API (`test`, `expect`) is missing, because the test entry is the package's `./test` export, not its root.
- Working mechanism: a real shim package `node_modules/@playwright/test/` with `package.json` (`main: index.js`) whose `index.js` does `module.exports = require("<absolute path to global playwright>/test.js")`, plus `node_modules/.bin/playwright` symlinked to the global CLI. Verified live: 8/8 specs green.
- The shim lives under the fixture dir's gitignored `node_modules/`; nothing is committed and `package.json` is untouched.

## Learning

When a fixture suite must import a package the repo deliberately does not depend on, resolve it with a shim package that re-exports the needed subpath entry — never a bare directory symlink to a package whose root entry lacks that API. Keep the shim inside a gitignored `node_modules/` next to the suite.

Applied 2026-12-01 by package.json:298: @playwright/test is a declared dependency, so the ad-hoc shim case no longer arises
