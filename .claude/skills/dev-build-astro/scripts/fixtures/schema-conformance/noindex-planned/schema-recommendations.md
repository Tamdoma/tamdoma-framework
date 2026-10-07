# Schema recommendations

A noindex route the plan binds is still checked.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "ecommerce",
  "producer_revision": "fixture-noindex-planned@1",
  "tokens": ["site-url", "page-url"],
  "templates": {
    "FUNCTIONAL": {
      "@type": ["WebPage"],
      "ids": {"webpage": "[page-url]#webpage"},
      "required_entities": ["WebPage"],
      "required_properties": {},
      "required_relationships": []
    }
  },
  "routes": {
    "/cart/": {"template": "FUNCTIONAL", "tokens": {"site-url": "https://shop.example/", "page-url": "https://shop.example/cart/"}}
  }
}
```
