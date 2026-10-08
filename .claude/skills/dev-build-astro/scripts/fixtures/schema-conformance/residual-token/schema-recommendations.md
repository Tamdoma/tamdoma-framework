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
      "graph": [
        {"@type": "Plumber", "@id": "[site-url]#organization", "name": "[business-name]"},
        {"@type": "WebPage", "@id": "[site-url]#webpage", "mainEntity": {"@id": "[site-url]#organization"}}
      ]
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://local.example/"}}
  }
}
```
