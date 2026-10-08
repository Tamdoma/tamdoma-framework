# Schema recommendations

Local scope: Example Plumbing Co.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "deferred-gates-fixture@1",
  "tokens": ["site-url", "page-url"],
  "templates": {
    "BASIC": {
      "graph": [
        {"@type": "Plumber", "@id": "[site-url]#organization", "name": "Example Plumbing Co", "url": "[site-url]"},
        {"@type": "WebPage", "@id": "[page-url]#webpage", "url": "[page-url]", "mainEntity": {"@id": "[site-url]#organization"}}
      ]
    }
  },
  "routes": {
    "/": {"template": "BASIC", "tokens": {"site-url": "https://example.com/", "page-url": "https://example.com/"}},
    "/about/": {"template": "BASIC", "tokens": {"site-url": "https://example.com/", "page-url": "https://example.com/about/"}},
    "/contact/": {"template": "BASIC", "tokens": {"site-url": "https://example.com/", "page-url": "https://example.com/contact/"}}
  }
}
```
