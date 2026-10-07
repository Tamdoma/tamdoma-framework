# Schema recommendations

Product page missing its required Offer entity.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "ecommerce",
  "producer_revision": "fixture-missing-entity@1",
  "tokens": ["site-url", "page-url"],
  "templates": {
    "PRODUCT": {
      "@type": ["Product", "Offer", "WebPage"],
      "ids": {
        "product": "[page-url]#product",
        "webpage": "[page-url]#webpage"
      },
      "required_entities": ["Product", "Offer"],
      "required_properties": {},
      "required_relationships": [{"from": "webpage", "via": "mainEntity", "to": "product"}]
    }
  },
  "routes": {
    "/products/widget/": {"template": "PRODUCT", "tokens": {"site-url": "https://shop.example/", "page-url": "https://shop.example/products/widget/"}}
  }
}
```
