---
built: 2026-11-24
route: local
scope:
  places:
    - place: New Providence
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: "many calls from apartment buildings"
    - place: Chatham
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: "older single-family houses"
sources_tried:
  - { place: New Providence, source: Wikipedia, url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey", result: found, reason: "Incorporation, museum, geography and neighbourhood sentences; checked word for word." }
  - { place: Chatham, source: Wikipedia, url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey", result: found, reason: "Geography, rail and school sentences; checked word for word." }
conflicts: []
entries:
  - id: new-providence-01
    place: New Providence
    type: history
    statement: New Providence left New Providence Township and was reincorporated as a borough on March 14, 1899.
    excerpt: "On March 14, 1899, New Providence also withdrew from New Providence Township and was reincorporated as a borough."
    context: "Wikipedia, New Providence, New Jersey, History section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: 2026-11-24
    subject: borough incorporation
    qualifications:
      place: Borough of New Providence
      time: "1899"
  - id: new-providence-02
    place: New Providence
    type: landmark
    statement: The Salt Box Museum at 1350 Springfield Avenue is an 18th-century farmhouse owned by the New Providence Historical Society.
    excerpt: "The Salt Box Museum, located at 1350 Springfield Avenue, is an 18th-century farmhouse owned by the New Providence Historical Society."
    context: "Wikipedia, New Providence, New Jersey, landmarks"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: 2026-11-24
    subject: Salt Box Museum
    qualifications:
      place: 1350 Springfield Avenue, New Providence
      time: current
  - id: new-providence-03
    place: New Providence
    type: geography
    statement: New Providence lies on the western slope of Second Watchung Mountain.
    excerpt: "The borough lies on the western slope of Second Watchung Mountain."
    context: "Wikipedia, New Providence, New Jersey, Geography section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: 2026-11-24
    subject: terrain
    qualifications:
      place: Borough of New Providence
      time: current
  - id: new-providence-04
    place: New Providence
    type: neighbourhood
    statement: Most of the Murray Hill neighborhood is in New Providence, and other named places in the borough include Tall Oaks, Johnsons Bridge and West Summit.
    excerpt: "Much of the Murray Hill neighborhood lies in New Providence, with the remainder in Berkeley Heights; Other unincorporated communities, localities and place names within the borough include Tall Oaks, Johnsons Bridge, and West Summit."
    context: "Wikipedia, New Providence, New Jersey, Geography section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: 2026-11-24
    subject: named neighbourhoods
    qualifications:
      place: Borough of New Providence
      time: current
  - id: chatham-01
    place: Chatham
    type: geography
    statement: Chatham sits in southeastern Morris County along the Passaic River, bordering Essex and Union counties.
    excerpt: "The borough is situated in southeastern Morris County bordering both Essex and Union counties along the Passaic River."
    context: "Wikipedia, Chatham Borough, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: 2026-11-24
    subject: location and river
    qualifications:
      place: Borough of Chatham
      time: current
  - id: chatham-02
    place: Chatham
    type: history
    statement: Chatham had a stop on the Morris and Essex Lines, one of America's first commuter railroads, which drew people from Manhattan.
    excerpt: "An early railroad located along the Morris and Essex Lines that had become well established by the start of the Civil War as one of America's first commuter railroads, had a stop at Chatham, which attracted many from nearby Manhattan, 20 miles to the east."
    context: "Wikipedia, Chatham Borough, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: 2026-11-24
    subject: commuter railroad
    qualifications:
      place: Chatham
      time: by the Civil War
  - id: chatham-03
    place: Chatham
    type: community
    statement: Saint Patrick School, founded in 1872, serves pre-kindergarten through eighth grade.
    excerpt: "Saint Patrick School, founded in 1872, serves students in pre-kindergarten through eighth grade"
    context: "Wikipedia, Chatham Borough, New Jersey, Education section (private schools)"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: 2026-11-24
    subject: Saint Patrick School
    qualifications:
      place: Chatham
      time: current

---

<!-- FIXTURE: entries copied from client-voice-spine/local/recording/snapshots/s1/business/facts/local.md for the unique-pages capture case. -->

## New Providence
- Reincorporated as a borough on March 14, 1899.
- The Salt Box Museum at 1350 Springfield Avenue is an 18th-century farmhouse.
- Lies on the western slope of Second Watchung Mountain.
- Holds most of Murray Hill, plus Tall Oaks, Johnsons Bridge and West Summit.

## Chatham
- Along the Passaic River in southeastern Morris County.
- Early stop on the Morris and Essex Lines, one of America's first commuter railroads.
- Saint Patrick School, founded 1872.
