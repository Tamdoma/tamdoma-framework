# Red-baseline fixture note

- Case: `kit-canonical-helper` lane had to run `bun run test:mpa-navigation`, whose gate 21 (`checkFontDeliveryEvidence`, `scripts/lib/architecture/css-checks.js`) hard-fails when `font-delivery.json` is absent at the fixture root.
- Evidence: `u4-red-run.log:157` `[FAIL] Missing note: font-delivery.json not found at project root` on the unmodified fixture; fixture CSS is `font-family: system-ui` only (`src/styles/app.css:6`), so the added note's `source: "system"` entry is truthful and requires no dist evidence.
- Learning: when a blocking suite is red at clean base on a fixture, reproduce the base failure, then satisfy the gate's documented input contract with a truthful minimal file rather than editing the gate or weakening the check. Leave the out-of-plan addition visible in the report so review can audit it.
