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
      "graph": [
        {"@type": "Product", "@id": "[page-url]#product", "name": "Widget", "offers": {"@id": "[page-url]#offer"}},
        {"@type": "Offer", "@id": "[page-url]#offer", "price": "19.00", "priceCurrency": "USD"},
        {"@type": "WebPage", "@id": "[page-url]#webpage", "mainEntity": {"@id": "[page-url]#product"}}
      ]
    }
  },
  "routes": {
    "/products/widget/": {"template": "PRODUCT", "tokens": {"site-url": "https://shop.example/", "page-url": "https://shop.example/products/widget/"}}
  }
}
```
