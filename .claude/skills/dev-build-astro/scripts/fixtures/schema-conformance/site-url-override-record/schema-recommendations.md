# Schema recommendations

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "fixture-site-url-override-record@1",
  "tokens": [
    "site-url"
  ],
  "templates": {
    "HOME": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "Co",
          "url": "[site-url]"
        },
        {
          "@type": "WebPage",
          "@id": "[site-url]#webpage",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        }
      ]
    }
  },
  "routes": {
    "/": {
      "template": "HOME",
      "tokens": {
        "site-url": "https://override.example/"
      }
    }
  }
}
```
