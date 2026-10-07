# Schema recommendations

Ecommerce scope: Widget Shop.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "ecommerce",
  "producer_revision": "fixture-ecommerce@1",
  "tokens": ["site-url", "page-url"],
  "templates": {
    "HOME": {
      "@type": ["Organization", "WebSite"],
      "ids": {
        "organization": "[site-url]#organization",
        "website": "[site-url]#website"
      },
      "required_entities": ["Organization", "WebSite"],
      "required_properties": {"Organization": ["name", "url"], "WebSite": ["url"]},
      "required_relationships": [{"from": "website", "via": "publisher", "to": "organization"}]
    },
    "PRODUCT": {
      "@type": ["Product", "Offer", "WebPage", "BreadcrumbList", "Brand", "AggregateRating", "ListItem"],
      "ids": {
        "product": "[page-url]#product",
        "offer": "[page-url]#offer",
        "webpage": "[page-url]#webpage"
      },
      "required_entities": ["Product", "Offer", "WebPage", "BreadcrumbList"],
      "required_properties": {"Product": ["name"], "Offer": ["price", "priceCurrency"]},
      "required_relationships": [
        {"from": "product", "via": "offers", "to": "offer"},
        {"from": "webpage", "via": "mainEntity", "to": "product"}
      ]
    },
    "CATEGORY": {
      "@type": ["ItemList", "CollectionPage", "BreadcrumbList", "ListItem"],
      "ids": {
        "itemlist": "[page-url]#itemlist",
        "webpage": "[page-url]#webpage"
      },
      "required_entities": ["ItemList", "CollectionPage", "BreadcrumbList"],
      "required_properties": {"ItemList": ["itemListElement"]},
      "required_relationships": [{"from": "webpage", "via": "mainEntity", "to": "itemlist"}]
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://shop.example/"}},
    "/products/widget/": {"template": "PRODUCT", "tokens": {"site-url": "https://shop.example/", "page-url": "https://shop.example/products/widget/"}},
    "/category/widgets/": {"template": "CATEGORY", "tokens": {"site-url": "https://shop.example/", "page-url": "https://shop.example/category/widgets/"}}
  }
}
```
