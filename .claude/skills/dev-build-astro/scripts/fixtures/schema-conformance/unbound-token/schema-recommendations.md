# Schema recommendations

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "fixture-unbound-token@1",
  "tokens": [
    "site-url",
    "current-url"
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
          "@id": "[current-url]#webpage",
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
        "site-url": "https://local.example/"
      }
    }
  }
}
```
