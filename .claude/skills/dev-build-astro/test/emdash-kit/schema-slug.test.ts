import { expect, test } from "bun:test";
import { toSchemaSlug } from "../../kit/emdash/schema-slug";

test("hyphens become underscores", () => {
  expect(toSchemaSlug("spring-sale")).toBe("spring_sale");
});

test("a role suffix composes onto a collection slug", () => {
  expect(toSchemaSlug("spring-sale") + "_body_prose").toBe("spring_sale_body_prose");
});

test("an input that stays invalid throws SCHEMA_SLUG_INVALID", () => {
  expect(() => toSchemaSlug("2-offer")).toThrow(/^SCHEMA_SLUG_INVALID/);
});

test("an already-valid slug passes through", () => {
  expect(toSchemaSlug("spring_sale")).toBe("spring_sale");
});
