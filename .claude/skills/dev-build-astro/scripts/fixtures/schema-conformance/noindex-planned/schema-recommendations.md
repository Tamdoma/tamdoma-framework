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
      "graph": [
        {"@type": "WebPage", "@id": "[page-url]#webpage", "url": "[page-url]"}
      ]
    }
  },
  "routes": {
    "/cart/": {"template": "FUNCTIONAL", "tokens": {"site-url": "https://shop.example/", "page-url": "https://shop.example/cart/"}}
  }
}
```
