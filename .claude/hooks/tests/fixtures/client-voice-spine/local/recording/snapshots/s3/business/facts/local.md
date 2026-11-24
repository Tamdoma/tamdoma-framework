---
built: 2026-11-24
route: local
scope:
  places:
    - place: Summit
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: "home of the clinic"
    - place: New Providence
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: "many post-surgical patients from here"
    - place: Chatham
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: "runners and youth athletes. FIXTURE owner claim: the borough of Chatham was incorporated in 1927."
    - place: Berkeley Heights
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: "older adults, balance program"
    - place: Madison
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: "pelvic floor referrals"
    - place: Quillmere Hollow
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: "FIXTURE invented place"
sources_tried:
  - { place: Summit, source: Wikipedia, url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey", result: found, reason: "History, landmark and geography sentences; checked word for word against the plain-text extract." }
  - { place: New Providence, source: Wikipedia, url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey", result: found, reason: "Incorporation, museum, geography and neighbourhood sentences; checked word for word." }
  - { place: Chatham, source: Wikipedia, url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey", result: found, reason: "States borough incorporation on March 1, 1897, which disagrees with the owner's 1927 claim; logged as a conflict. Geography, rail and school sentences kept as entries." }
  - { place: Berkeley Heights, source: Wikipedia, url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey", result: found, reason: "Incorporation, park, geography and neighbourhood sentences; checked word for word." }
  - { place: Madison, source: Wikipedia, url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey", result: found, reason: "Incorporation, nickname, university and geography sentences; checked word for word." }
  - { place: Quillmere Hollow, source: web search, url: "https://www.google.com/search?q=%22Quillmere+Hollow%22+New+Jersey", result: none, reason: "Exact-name search returned no page naming the place; only similarly named NJ places (Sweet Hollow, Moggy Hollow, Quail Hollow)." }
  - { place: Quillmere Hollow, source: web search, url: "https://www.google.com/search?q=Quillmere+Hollow+Summit+NJ+Union+County", result: none, reason: "Search with Summit and Union County returned general Summit pages; none mention Quillmere Hollow." }
  - { place: Quillmere Hollow, source: Wikipedia, url: "https://en.wikipedia.org/wiki/Quillmere_Hollow", result: none, reason: "HTTP 404, no article exists." }
conflicts:
  - place: Chatham
    subject: borough incorporation year
    owner_value: "the borough of Chatham was incorporated in 1927"
    owner_source: /.spec/shared/business/locations/summit/geo-areas.md
    outside_value: "reincorporated for governance as a borough by an act of the New Jersey Legislature on March 1, 1897"
    outside_url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: 2026-11-24
entries:
  - id: summit-01
    place: Summit
    type: history
    statement: Summit was incorporated as the City of Summit on April 11, 1899.
    excerpt: "The present-day incarnation of Summit, known formally as the City of Summit, was incorporated on April 11, 1899."
    context: "Wikipedia, Summit, New Jersey, History section"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-11-24
    subject: city incorporation
    qualifications:
      place: City of Summit
      time: "1899"
  - id: summit-02
    place: Summit
    type: history
    statement: The railroad let Summit outgrow neighboring New Providence, which had no train station.
    excerpt: "The railroad allowed Summit to outgrow neighboring New Providence, which didn't have a train station."
    context: "Wikipedia, Summit, New Jersey, History section (19th century)"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-11-24
    subject: railroad and town growth
    qualifications:
      place: Summit and New Providence
      time: 19th century
  - id: summit-03
    place: Summit
    type: landmark
    statement: The house the Wisner family built at 165 Hobart Avenue in 1889 later became the Reeves-Reed Arboretum.
    excerpt: "In 1889, the Wisner family built a house at 165 Hobart Avenue, which later became the Reeves-Reed Arboretum."
    context: "Wikipedia, Summit, New Jersey, History section (19th century)"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-11-24
    subject: Reeves-Reed Arboretum
    qualifications:
      place: 165 Hobart Avenue, Summit
      time: current
  - id: summit-04
    place: Summit
    type: geography
    statement: Summit is about 20 miles west of Manhattan.
    excerpt: "It is about 20 miles (32 km) west of Manhattan."
    context: "Wikipedia, Summit, New Jersey, Geography section"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-11-24
    subject: distance to Manhattan
    qualifications:
      place: Summit
      time: current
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
  - id: berkeley-heights-01
    place: Berkeley Heights
    type: history
    statement: The township was first incorporated as New Providence Township on November 8, 1809.
    excerpt: "The township was originally incorporated as New Providence Township by the New Jersey Legislature on November 8, 1809, from portions of Springfield Township, while the area was still part of Essex County."
    context: "Wikipedia, Berkeley Heights, New Jersey, History section"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: 2026-11-24
    subject: township incorporation
    qualifications:
      place: Berkeley Heights Township
      time: "1809"
  - id: berkeley-heights-02
    place: Berkeley Heights
    type: landmark
    statement: The Watchung Reservation has hiking and horseback trails, Lake Surprise and the deserted community of Feltville.
    excerpt: "The Watchung Reservation has hiking trails, horseback riding trails, a large lake (Lake Surprise), the deserted community of Feltville and picnic areas."
    context: "Wikipedia, Berkeley Heights, New Jersey, Parks and recreation section"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: 2026-11-24
    subject: Watchung Reservation
    qualifications:
      place: Watchung Reservation
      time: current
  - id: berkeley-heights-03
    place: Berkeley Heights
    type: geography
    statement: The township sits partly on the crest of Second Watchung Mountain, and the Passaic River forms its northern border.
    excerpt: "The township is located partially on the crest of the Second Watchung Mountain and in the Passaic River Valley, aptly named as the Passaic River forms the township's northern border."
    context: "Wikipedia, Berkeley Heights, New Jersey, Geography section"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: 2026-11-24
    subject: terrain and river
    qualifications:
      place: Berkeley Heights Township
      time: current
  - id: berkeley-heights-04
    place: Berkeley Heights
    type: neighbourhood
    statement: Named places in the township include Benders Corners, Glenside Park, Stony Hill and Union Village.
    excerpt: "Unincorporated communities, localities and place names located partially or completely within the township include Benders Corners, Glenside Park, Stony Hill and Union Village."
    context: "Wikipedia, Berkeley Heights, New Jersey, Geography section"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: 2026-11-24
    subject: named neighbourhoods
    qualifications:
      place: Berkeley Heights Township
      time: current
  - id: madison-01
    place: Madison
    type: history
    statement: Madison seceded from Chatham Township and became a borough on December 27, 1889.
    excerpt: "On December 27, 1889, based on the results of a referendum passed on December 24, 1889, the village seceded from Chatham Township and adopted the newly created borough government (when it first became available) to develop a local water supply system for its population of 3,250."
    context: "Wikipedia, Madison, New Jersey, History section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: 2026-11-24
    subject: borough incorporation
    qualifications:
      place: Borough of Madison
      time: "1889"
  - id: madison-02
    place: Madison
    type: history
    statement: Madison is known as the Rose City and is named for President James Madison.
    excerpt: "Madison is known as \"the Rose City\" and was named in honor of President James Madison."
    context: "Wikipedia, Madison, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: 2026-11-24
    subject: nickname and name origin
    qualifications:
      place: Madison
      time: current
  - id: madison-03
    place: Madison
    type: community
    statement: Drew University, founded in 1867, operates on a wooded campus near downtown Madison.
    excerpt: "Drew University was founded in 1867 and continues to operate in Madison, on a wooded campus near downtown that was previously a private residence."
    context: "Wikipedia, Madison, New Jersey, Education section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: 2026-11-24
    subject: Drew University
    qualifications:
      place: Madison
      time: current
  - id: madison-04
    place: Madison
    type: geography
    statement: Madison is about 25 miles west of downtown Manhattan.
    excerpt: "Madison is located about 25 miles (40 km) west of downtown Manhattan, and is a suburban town of New York City."
    context: "Wikipedia, Madison, New Jersey, Geography section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: 2026-11-24
    subject: distance to Manhattan
    qualifications:
      place: Madison
      time: current
---

## Summit
- Incorporated as the City of Summit on April 11, 1899.
- The railroad let Summit outgrow New Providence, which had no train station.
- The Reeves-Reed Arboretum began as the Wisner house at 165 Hobart Avenue (1889).
- About 20 miles west of Manhattan.

## New Providence
- Reincorporated as a borough on March 14, 1899.
- The Salt Box Museum at 1350 Springfield Avenue is an 18th-century farmhouse.
- Lies on the western slope of Second Watchung Mountain.
- Holds most of Murray Hill, plus Tall Oaks, Johnsons Bridge and West Summit.

## Chatham
- Along the Passaic River in southeastern Morris County.
- Early stop on the Morris and Essex Lines, one of America's first commuter railroads.
- Saint Patrick School, founded 1872.
- Conflict: the owner says the borough was incorporated in 1927. Wikipedia says March 1, 1897.

## Berkeley Heights
- First incorporated as New Providence Township on November 8, 1809.
- Watchung Reservation: trails, Lake Surprise and the deserted community of Feltville.
- Partly on the crest of Second Watchung Mountain, with the Passaic River as its northern border.
- Named places: Benders Corners, Glenside Park, Stony Hill, Union Village.

## Madison
- Became a borough on December 27, 1889.
- Known as the Rose City, named for President James Madison.
- Drew University, founded 1867.
- About 25 miles west of downtown Manhattan.

## Quillmere Hollow
- No outside facts found. No public page names this place.
