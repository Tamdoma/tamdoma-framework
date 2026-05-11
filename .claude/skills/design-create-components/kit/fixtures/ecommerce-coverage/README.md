# E-commerce Coverage Fixtures

These fixtures verify that `design-create-components` derives e-commerce component coverage from IA `pageType` metadata instead of homepage mockup content or URL slug guesses.

- `shop-positive/` includes `PRODUCT`, `CATEGORY`, `COLLECTION`, and `FUNCTIONAL` page types with a homepage-only variant. The verifier expects all required e-commerce shapes and component IDs from `kit/contracts.md`.
- `shop-negative/` includes non-commerce page types only. The verifier expects no e-commerce shapes, no e-commerce component IDs, and no coverage halt.

Run:

```bash
bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts
```
