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
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "Widget Shop", "url": "[site-url]"},
        {"@type": "WebSite", "@id": "[site-url]#website", "url": "[site-url]", "publisher": {"@id": "[site-url]#organization"}}
      ]
    },
    "PRODUCT": {
      "graph": [
        {"@type": "Product", "@id": "[page-url]#product", "name": "Widget", "description": "A sturdy widget.", "brand": {"@type": "Brand", "name": "Widget Shop"}, "offers": {"@type": "Offer", "@id": "[page-url]#offer", "url": "[page-url]", "price": "19.00", "priceCurrency": "USD", "availability": "https://schema.org/InStock"}, "aggregateRating": {"@type": "AggregateRating", "ratingValue": "4.8", "reviewCount": "32"}},
        {"@type": "WebPage", "@id": "[page-url]#webpage", "mainEntity": {"@id": "[page-url]#product"}},
        {"@type": "BreadcrumbList", "@id": "[page-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}]}
      ]
    },
    "CATEGORY": {
      "graph": [
        {"@type": "ItemList", "@id": "[page-url]#itemlist", "itemListElement": [{"@type": "ListItem", "position": 1, "url": "[site-url]products/widget/"}]},
        {"@type": "CollectionPage", "@id": "[page-url]#webpage", "mainEntity": {"@id": "[page-url]#itemlist"}},
        {"@type": "BreadcrumbList", "@id": "[page-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}]}
      ]
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://shop.example/"}},
    "/products/widget/": {"template": "PRODUCT", "tokens": {"site-url": "https://shop.example/", "page-url": "https://shop.example/products/widget/"}},
    "/category/widgets/": {"template": "CATEGORY", "tokens": {"site-url": "https://shop.example/", "page-url": "https://shop.example/category/widgets/"}}
  }
}
```
