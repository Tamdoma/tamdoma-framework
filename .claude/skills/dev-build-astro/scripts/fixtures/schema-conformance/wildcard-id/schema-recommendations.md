# Schema recommendations

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "fixture-wildcard-id@1",
  "tokens": [
    "site-url"
  ],
  "templates": {
    "HOME": {
      "graph": [
        {
          "@type": "Organization",
          "@id": "https://wild.example/#org-*",
          "name": "Co"
        },
        {
          "@type": "WebPage",
          "@id": "[site-url]#webpage",
          "mainEntity": {
            "@id": "https://wild.example/#org-1"
          }
        }
      ]
    }
  },
  "routes": {
    "/": {
      "template": "HOME",
      "tokens": {
        "site-url": "https://wild.example/"
      }
    }
  }
}
```
