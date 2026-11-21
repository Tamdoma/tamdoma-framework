---
built: 2026-11-20
route: local
scope:
  places:
    - place: Summit
      location: summit
      source_path: locations/summit/geo-areas.md
      folder_text: "home of the clinic"
    - place: New Providence
      location: summit
      source_path: locations/summit/geo-areas.md
      folder_text: "many post-surgical patients from here"
    - place: Chatham
      location: summit
      source_path: locations/summit/geo-areas.md
      folder_text: "runners and youth athletes. FIXTURE owner claim: the borough of Chatham was incorporated in 1927."
    - place: Berkeley Heights
      location: summit
      source_path: locations/summit/geo-areas.md
      folder_text: "older adults, balance program"
    - place: Madison
      location: summit
      source_path: locations/summit/geo-areas.md
      folder_text: "pelvic floor referrals"
    - place: Quillmere Hollow
      location: summit
      source_path: locations/summit/geo-areas.md
      folder_text: "FIXTURE invented place"
sources_tried:
  - { place: Summit, source: "Wikipedia: Summit, New Jersey", url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey", result: found, reason: "Incorporation, county, rail history and a named park." }
  - { place: New Providence, source: "Wikipedia: New Providence, New Jersey", url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey", result: found, reason: "Incorporation, county, stations, Murray Hill and downtown landmark." }
  - { place: Chatham, source: "Wikipedia: Chatham Borough, New Jersey", url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey", result: found, reason: "County, Passaic River and Great Swamp. Borough incorporation date of March 1, 1897 disagrees with the owner claim of 1927." }
  - { place: Chatham, source: "web search for official Chatham Borough history", url: "none (WebSearch query: Chatham Borough NJ incorporated 1897 official history chathamborough.org)", result: none, reason: "No official borough page returned. Secondary sources repeat March 1, 1897, with an 1892 village incorporation before it." }
  - { place: Berkeley Heights, source: "Wikipedia: Berkeley Heights, New Jersey", url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey", result: found, reason: "Geography, Watchung Reservation, station, Free Acres and incorporation." }
  - { place: Madison, source: "Wikipedia: Madison, New Jersey", url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey", result: found, reason: "County, Rose City nickname, colleges, station and incorporation." }
  - { place: Quillmere Hollow, source: "web search for the place in New Jersey", url: "none (WebSearch query: Quillmere Hollow New Jersey)", result: none, reason: "No result names Quillmere Hollow. The owner's folder marks it as an invented place." }
  - { place: Quillmere Hollow, source: "web search for the place near Summit, Union County", url: "none (WebSearch query: \"Quillmere Hollow\" Summit NJ Union County)", result: none, reason: "Results covered Summit and Watchung Reservation only. None mention Quillmere Hollow." }
conflicts:
  - place: Chatham
    subject: borough incorporation year
    owner_value: "the borough of Chatham was incorporated in 1927"
    owner_source: locations/summit/geo-areas.md
    outside_value: "reincorporated for governance as a borough by an act of the New Jersey Legislature on March 1, 1897"
    outside_url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: 2026-11-20
entries:
  - id: summit-01
    place: Summit
    type: history
    statement: "Summit was first incorporated as Summit Township by the New Jersey Legislature on March 23, 1869."
    excerpt: "Originally incorporated as Summit Township by an act of the New Jersey Legislature on March 23, 1869"
    context: "Wikipedia, Summit, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-11-20
    subject: incorporation
    qualifications:
      place: Summit
      time: "1869"
  - id: summit-02
    place: Summit
    type: geography
    statement: "Summit is the northernmost city of Union County, New Jersey."
    excerpt: "Summit is the northernmost city of Union County, in the U.S. state of New Jersey,"
    context: "Wikipedia, Summit, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-11-20
    subject: county
    qualifications:
      place: Summit
      time: current
  - id: summit-03
    place: Summit
    type: landmark
    statement: "Briant Park is a 30.3-acre Union County park in Summit and Springfield Township."
    excerpt: "Briant Park, owned by Union County and located in Summit and Springfield Township, covers 30.3 acres (12.3 ha)."
    context: "Wikipedia, Summit, New Jersey, Parks and recreation section"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-11-20
    subject: Briant Park
    qualifications:
      place: "Summit and Springfield Township"
      time: current
  - id: summit-04
    place: Summit
    type: history
    statement: "The Rahway Valley Railroad once connected Summit with the Delaware, Lackawanna and Western Railroad."
    excerpt: "The Rahway Valley Railroad connected Summit with the Delaware, Lackawanna and Western Railroad (DL&W)."
    context: "Wikipedia, Summit, New Jersey, History section, 20th century"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-11-20
    subject: Rahway Valley Railroad
    qualifications:
      place: Summit
      time: "20th century"
  - id: new-providence-01
    place: New Providence
    type: history
    statement: "New Providence withdrew from New Providence Township and became a borough on March 14, 1899."
    excerpt: "On March 14, 1899, New Providence also withdrew from New Providence Township and was reincorporated as a borough."
    context: "Wikipedia, New Providence, New Jersey, History section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: 2026-11-20
    subject: incorporation
    qualifications:
      place: New Providence
      time: "1899"
  - id: new-providence-02
    place: New Providence
    type: neighbourhood
    statement: "Most of the Murray Hill neighborhood lies in New Providence, the rest in Berkeley Heights."
    excerpt: "The borough is home to much of the Murray Hill neighborhood with the remainder lying in neighboring Berkeley Heights."
    context: "Wikipedia, New Providence, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: 2026-11-20
    subject: Murray Hill
    qualifications:
      place: "New Providence and Berkeley Heights"
      time: current
  - id: new-providence-03
    place: New Providence
    type: geography
    statement: "NJ Transit trains stop at the New Providence and Murray Hill stations."
    excerpt: "Service on the NJ Transit is available at the New Providence and Murray Hill stations."
    context: "Wikipedia, New Providence, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: 2026-11-20
    subject: train stations
    qualifications:
      place: New Providence
      time: current
  - id: new-providence-04
    place: New Providence
    type: landmark
    statement: "The Village Shopping Center takes up most of downtown New Providence."
    excerpt: "The Village Shopping Center is a shopping center that takes up the majority of downtown New Providence."
    context: "Wikipedia, New Providence, New Jersey, Landmarks section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: 2026-11-20
    subject: Village Shopping Center
    qualifications:
      place: downtown New Providence
      time: current
  - id: chatham-01
    place: Chatham
    type: geography
    statement: "Chatham Borough is in southeastern Morris County along the Passaic River, bordering Essex and Union counties."
    excerpt: "The borough is situated in southeastern Morris County bordering both Essex and Union counties along the Passaic River."
    context: "Wikipedia, Chatham Borough, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: 2026-11-20
    subject: location and Passaic River
    qualifications:
      place: Chatham Borough
      time: current
  - id: chatham-02
    place: Chatham
    type: community
    statement: "Chatham Borough remains a commuter town for people who work in New York City."
    excerpt: "It remains a commuter town for residents who work in New York City."
    context: "Wikipedia, Chatham Borough, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: 2026-11-20
    subject: commuting
    qualifications:
      place: Chatham Borough
      time: current
  - id: chatham-03
    place: Chatham
    type: geography
    statement: "The Great Swamp near Chatham is a major watershed and a resting point for migratory birds."
    excerpt: "The Great Swamp is a major watershed and a significant resting point for migratory birds."
    context: "Wikipedia, Chatham Borough, New Jersey, Geography section"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: 2026-11-20
    subject: Great Swamp
    qualifications:
      place: "Great Swamp area near Chatham"
      time: current
  - id: berkeley-heights-01
    place: Berkeley Heights
    type: geography
    statement: "Berkeley Heights is in northwestern Union County where Union, Morris and Somerset counties meet."
    excerpt: "Berkeley Heights is located in northwestern Union County, at the confluence of Union, Morris, and Somerset Counties."
    context: "Wikipedia, Berkeley Heights, New Jersey, Geography section"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: 2026-11-20
    subject: location
    qualifications:
      place: Berkeley Heights
      time: current
  - id: berkeley-heights-02
    place: Berkeley Heights
    type: landmark
    statement: "The Watchung Reservation and Passaic River Parkway are in Berkeley Heights and run by Union County."
    excerpt: "The Watchung Reservation and Passaic River Parkway are in the township and maintained by Union County."
    context: "Wikipedia, Berkeley Heights, New Jersey, Parks and recreation section"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: 2026-11-20
    subject: Watchung Reservation
    qualifications:
      place: Berkeley Heights
      time: current
  - id: berkeley-heights-03
    place: Berkeley Heights
    type: geography
    statement: "NJ Transit commuter trains stop at Berkeley Heights station."
    excerpt: "NJ Transit provides commuter rail service at the Berkeley Heights station."
    context: "Wikipedia, Berkeley Heights, New Jersey, Transportation section, Public transportation"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: 2026-11-20
    subject: train station
    qualifications:
      place: Berkeley Heights
      time: current
  - id: berkeley-heights-04
    place: Berkeley Heights
    type: history
    statement: "Actor James Cagney and his wife Billie were early residents of Free Acres."
    excerpt: "Among the early residents of Free Acres were the actor James Cagney and his wife, Billie."
    context: "Wikipedia, Berkeley Heights, New Jersey, History section, Free Acres"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: 2026-11-20
    subject: Free Acres
    qualifications:
      place: "Free Acres, Berkeley Heights"
      time: "early 20th century"
  - id: madison-01
    place: Madison
    type: geography
    statement: "Madison is a borough in Morris County, New Jersey."
    excerpt: "Madison is a borough in Morris County, in the U.S. state of New Jersey."
    context: "Wikipedia, Madison, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: 2026-11-20
    subject: county
    qualifications:
      place: Madison
      time: current
  - id: madison-02
    place: Madison
    type: history
    statement: "Madison is known as the Rose City and is named for President James Madison."
    excerpt: "Madison is known as \"the Rose City\" and was named in honor of President James Madison."
    context: "Wikipedia, Madison, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: 2026-11-20
    subject: nickname and name
    qualifications:
      place: Madison
      time: current
  - id: madison-03
    place: Madison
    type: community
    statement: "Madison is a college town, home to Drew University and Fairleigh Dickinson University."
    excerpt: "Madison is a college town, the home of both Drew University and Fairleigh Dickinson University"
    context: "Wikipedia, Madison, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: 2026-11-20
    subject: colleges
    qualifications:
      place: Madison
      time: current
  - id: madison-04
    place: Madison
    type: geography
    statement: "NJ Transit trains stop at Madison station."
    excerpt: "NJ Transit provides trains service at the Madison station."
    context: "Wikipedia, Madison, New Jersey, Transportation section, Public transportation"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: 2026-11-20
    subject: train station
    qualifications:
      place: Madison
      time: current
---

# Local facts for the Summit clinic area

## Summit
- Summit was first incorporated as Summit Township on March 23, 1869.
- Summit is the northernmost city of Union County.
- Briant Park is a 30.3-acre Union County park in Summit and Springfield Township.
- The Rahway Valley Railroad once connected Summit with the DL&W.

## New Providence
- New Providence became a borough on March 14, 1899.
- Most of Murray Hill lies in New Providence, the rest in Berkeley Heights.
- NJ Transit stops at the New Providence and Murray Hill stations.
- The Village Shopping Center takes up most of downtown.

## Chatham
- Chatham Borough sits in southeastern Morris County along the Passaic River.
- It remains a commuter town for New York City workers.
- The Great Swamp is a major watershed and migratory bird stop.
- Conflict: the owner says the borough was incorporated in 1927. Wikipedia says March 1, 1897. The owner's record is unchanged.

## Berkeley Heights
- Berkeley Heights is in northwestern Union County where three counties meet.
- The Watchung Reservation and Passaic River Parkway are in the township.
- NJ Transit stops at Berkeley Heights station.
- James Cagney was an early resident of Free Acres.

## Madison
- Madison is a borough in Morris County.
- It is known as the Rose City, named for President James Madison.
- It is home to Drew University and Fairleigh Dickinson University.
- NJ Transit stops at Madison station.

## Quillmere Hollow
- No outside facts found. The owner's folder marks it as an invented place.
