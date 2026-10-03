// ad hoc: builds the scratch .spec tree the join flow reads (workspace emdash-offer-join-u7).
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
const WS = "emdash-offer-join-u7";
const spec = "spec";
const ws = `${spec}/workspaces/${WS}`;
mkdirSync(`${ws}/infrastructure`, { recursive: true });
mkdirSync(`${ws}/deliverables/development`, { recursive: true });
mkdirSync(`${ws}/deliverables/emdash/autumn-promo`, { recursive: true });
mkdirSync(`${ws}/logs/development/dev-cf-workers-deploy`, { recursive: true });
mkdirSync(`${spec}/shared/infrastructure`, { recursive: true });
mkdirSync(`${spec}/shared/business/integrations/offers/autumn-promo`, { recursive: true });
cpSync("proj/inputs/deploy.yaml", `${ws}/infrastructure/deploy.yaml`);
cpSync("registry.yaml", `${spec}/shared/infrastructure/deploy-accounts.yaml`);
writeFileSync(`${spec}/shared/business/integrations/offers/autumn-promo/form-access-key.txt`, "placeholder-intake-reference\n");
writeFileSync(`${ws}/deliverables/development/offers.yaml`, `$schema: offers-v1
offers:
  - slug: spring-sale
    folders:
      - public/offers/spring-sale
    routes:
      - /spring-sale
      - /spring-sale/v/alt
  - slug: autumn-promo
    folders:
      - public/offers/autumn-promo
    routes:
      - /autumn-promo
      - /autumn-promo/v/early
      - /autumn-promo/v/late
    sitemap_urls:
      - /autumn-promo
`);
mkdirSync("composition-maps/custom", { recursive: true });
cpSync("/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-offer-join-u7/.claude/skills/dev-build-emdash/test/fixtures/add-offer/composition-maps/custom/autumn-promo.json", "composition-maps/custom/autumn-promo.json");
