# Local-Business Coverage Fixtures

These fixtures verify that `design-create-components` derives canonical local-business section coverage from `business_scope`, `industry`, and IA `pageType` metadata. The client gallery and the services directory are required for every PLB/SAB site with a SERVICE page (any industry, including absent); the service-area grid additionally requires industry `plumbing`, `hvac`, `electrical`, or `roofing`.

Run:

```bash
bun .claude/skills/design-create-components/scripts/verify-local-business-coverage.ts
```
