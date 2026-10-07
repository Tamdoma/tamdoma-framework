# Schema recommendations

Product page that dropped its required offers relationship.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "ecommerce",
  "producer_revision": "fixture-planned-content-missing@1",
  "tokens": ["site-url", "page-url"],
  "templates": {
    "PRODUCT": {
      "@type": ["Product", "Offer", "WebPage"],
      "ids": {
        "product": "[page-url]#product",
        "offer": "[page-url]#offer",
        "webpage": "[page-url]#webpage"
      },
      "required_entities": ["Product", "Offer"],
      "required_properties": {"Offer": ["price"]},
      "required_relationships": [{"from": "product", "via": "offers", "to": "offer"}]
    }
  },
  "routes": {
    "/products/widget/": {"template": "PRODUCT", "tokens": {"site-url": "https://shop.example/", "page-url": "https://shop.example/products/widget/"}}
  }
}
```
