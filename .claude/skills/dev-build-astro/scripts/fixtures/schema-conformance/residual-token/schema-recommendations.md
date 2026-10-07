# Schema recommendations

Page with a declared substitution token left unresolved in the built output.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "fixture-residual-token@1",
  "tokens": ["site-url", "business-name"],
  "templates": {
    "HOME": {
      "@type": ["Plumber", "WebPage"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[site-url]#webpage"
      },
      "required_entities": ["Plumber", "WebPage"],
      "required_properties": {"Plumber": ["name"]},
      "required_relationships": [{"from": "webpage", "via": "mainEntity", "to": "organization"}]
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://local.example/"}}
  }
}
```
