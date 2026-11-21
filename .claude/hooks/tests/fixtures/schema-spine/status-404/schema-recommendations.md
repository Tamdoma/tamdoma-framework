# Schema recommendations

A planned noindex `/404` resolves its flat emitted `404.html` page under
`trailing_slash: always` and directory format.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "status-404@1",
  "tokens": ["page-url"],
  "templates": {
    "STATUS": {
      "graph": [
        {"@type": "WebPage", "@id": "[page-url]#webpage", "url": "[page-url]", "name": "Literal </ScRiPt> tag"}
      ]
    }
  },
  "routes": {
    "/404": {"template": "STATUS", "tokens": {"page-url": "https://spine.example.com/404/"}}
  }
}
```
