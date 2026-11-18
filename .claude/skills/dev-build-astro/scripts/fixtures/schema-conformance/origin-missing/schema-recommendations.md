# Schema recommendations

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "fixture-origin-missing@1",
  "tokens": [
    "site-url"
  ],
  "templates": {
    "HOME": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "Co"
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
