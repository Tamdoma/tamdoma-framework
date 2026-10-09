---
built: 2026-10-09
route: local
scope:
  places:
    - place: Summit
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: 'home of the clinic'
    - place: New Providence
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: 'many post-surgical patients from here'
    - place: Chatham
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: 'runners and youth athletes. FIXTURE owner claim: the borough of Chatham was incorporated in 1927.'
    - place: Berkeley Heights
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: 'older adults, balance program'
    - place: Madison
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: 'pelvic floor referrals'
    - place: Quillmere Hollow
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: 'FIXTURE invented place'
sources_tried:
  - { place: Summit, source: Wikipedia, url: 'https://en.wikipedia.org/wiki/Summit,_New_Jersey', result: found, reason: 'Article text read through the Wikipedia API. Owner claims for Summit (clinic address, parking, train station) are not covered, so no disagreement.' }
  - { place: New Providence, source: Wikipedia, url: 'https://en.wikipedia.org/wiki/New_Providence,_New_Jersey', result: found, reason: 'Article text read through the Wikipedia API. No owner fact claim to compare.' }
  - { place: Chatham, source: Wikipedia, url: 'https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey', result: found, reason: 'Article says the village reincorporated as a borough on March 1, 1897, which disagrees with the owner claim of 1927.' }
  - { place: Chatham, source: Congressional Record (govinfo.gov), url: 'https://www.govinfo.gov/content/pkg/CREC-2015-06-02/pdf/CREC-2015-06-02-pt1-PgE814-4.pdf', result: found, reason: 'Official, dated primary record (June 2, 2015) states the borough was incorporated March 1, 1897. Agrees with Wikipedia. Used as the conflict source.' }
  - { place: Chatham, source: web search, url: 'https://www.chathamtownship-nj.gov/government/history', result: none, reason: 'Search for the borough''s own history page returned no Chatham Borough official page. This township result was listed but not read.' }
  - { place: Berkeley Heights, source: Wikipedia, url: 'https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey', result: found, reason: 'Article text read through the Wikipedia API. No owner fact claim to compare.' }
  - { place: Madison, source: Wikipedia, url: 'https://en.wikipedia.org/wiki/Madison,_New_Jersey', result: found, reason: 'Article text read through the Wikipedia API. No owner fact claim to compare.' }
  - { place: Quillmere Hollow, source: web search, url: 'https://en.wikipedia.org/wiki/Moggy_Hollow_Natural_Area', result: none, reason: 'Search for "Quillmere Hollow" New Jersey returned no page naming the place. Only similar names (Moggy Hollow, Skunk Hollow, Sweet Hollow) were listed. The folder marks it as an invented fixture place.' }
  - { place: Quillmere Hollow, source: Wikipedia, url: 'https://en.wikipedia.org/wiki/Quillmere_Hollow', result: none, reason: 'HTTP 404, no article exists.' }
conflicts:
  - place: Chatham
    subject: borough incorporation year
    owner_value: 'the borough of Chatham was incorporated in 1927'
    owner_source: /.spec/shared/business/locations/summit/geo-areas.md
    outside_value: 'On March 1, 1897, Chatham became the first New Jersey village to become incorporated as a borough.'
    outside_url: 'https://www.govinfo.gov/content/pkg/CREC-2015-06-02/pdf/CREC-2015-06-02-pt1-PgE814-4.pdf'
    retrieved: 2026-10-09
entries:
  - id: summit-01
    place: Summit
    type: history
    statement: Summit was incorporated as a township in 1869 and became a city in 1899.
    excerpt: 'Originally incorporated as Summit Township by an act of the New Jersey Legislature on March 23, 1869, from portions of New Providence Township (now Berkeley Heights) and Springfield Township, Summit was reincorporated as a city on March 8, 1899.'
    context: 'Wikipedia, Summit, New Jersey, lead section'
    url: 'https://en.wikipedia.org/wiki/Summit,_New_Jersey'
    retrieved: 2026-10-09
    subject: municipal incorporation
    qualifications:
      place: City of Summit, Union County, NJ
      time: '1869 and 1899'
  - id: summit-02
    place: Summit
    type: history
    statement: During the Revolutionary War Summit was called Beacon Hill after a warning beacon lit on its eastern ridge.
    excerpt: 'During the American Revolutionary War, Summit was known as "Beacon Hill", because "Beacon #10" was lit on an eastern ridge in Summit as part of a network to warn the New Jersey militiamen of approaching British troops.'
    context: 'Wikipedia, Summit, New Jersey, History, 18th century'
    url: 'https://en.wikipedia.org/wiki/Summit,_New_Jersey'
    retrieved: 2026-10-09
    subject: Beacon Hill name
    qualifications:
      place: Summit
      time: American Revolutionary War
  - id: summit-03
    place: Summit
    type: landmark
    statement: Reeves-Reed Arboretum in Summit is a conservancy on a historic country estate.
    excerpt: 'Reeves-Reed Arboretum is a suburban conservancy dedicated to environmental and horticultural education for children and adults and enjoyment of nature through the professional care and preservation of a historic country estate.'
    context: 'Wikipedia, Summit, New Jersey, Parks and recreation, Local parks and reserves'
    url: 'https://en.wikipedia.org/wiki/Summit,_New_Jersey'
    retrieved: 2026-10-09
    subject: Reeves-Reed Arboretum
    qualifications:
      place: Summit
      time: current
  - id: summit-04
    place: Summit
    type: landmark
    statement: Briant Park is a 30.3-acre Union County park in Summit and Springfield Township.
    excerpt: 'Briant Park, owned by Union County and located in Summit and Springfield Township, covers 30.3 acres (12.3 ha).'
    context: 'Wikipedia, Summit, New Jersey, Parks and recreation, Local parks and reserves'
    url: 'https://en.wikipedia.org/wiki/Summit,_New_Jersey'
    retrieved: 2026-10-09
    subject: Briant Park
    qualifications:
      place: Summit and Springfield Township
      time: current
  - id: summit-05
    place: Summit
    type: neighbourhood
    statement: Brantwood Park and Tall Oaks are named places within Summit.
    excerpt: 'Unincorporated communities, localities and place names located partially or completely within the city include Brantwood Park and Tall Oaks.'
    context: 'Wikipedia, Summit, New Jersey, Geography'
    url: 'https://en.wikipedia.org/wiki/Summit,_New_Jersey'
    retrieved: 2026-10-09
    subject: named localities
    qualifications:
      place: Summit
      time: current
  - id: new-providence-01
    place: New Providence
    type: history
    statement: New Providence took its name after the 1759 church balcony collapse caused no serious injuries.
    excerpt: 'The Presbyterian Church established in 1737 was a focal point for the community, and the lack of serious injuries when the church''s balcony collapsed in 1759 was deemed to be an example of divine intervention, leading residents to change the area''s name to New Providence.'
    context: 'Wikipedia, New Providence, New Jersey, History'
    url: 'https://en.wikipedia.org/wiki/New_Providence,_New_Jersey'
    retrieved: 2026-10-09
    subject: origin of the name
    qualifications:
      place: New Providence
      time: '1759'
  - id: new-providence-02
    place: New Providence
    type: history
    statement: New Providence became a borough in 1899.
    excerpt: 'On March 14, 1899, New Providence also withdrew from New Providence Township and was reincorporated as a borough.'
    context: 'Wikipedia, New Providence, New Jersey, History'
    url: 'https://en.wikipedia.org/wiki/New_Providence,_New_Jersey'
    retrieved: 2026-10-09
    subject: municipal incorporation
    qualifications:
      place: Borough of New Providence
      time: '1899'
  - id: new-providence-03
    place: New Providence
    type: landmark
    statement: Nokia Bell Labs is in the Murray Hill neighborhood of New Providence.
    excerpt: 'Nokia Bell Labs, formerly known as Bell Telephone Laboratories, is located in the New Providence neighborhood of Murray Hill.'
    context: 'Wikipedia, New Providence, New Jersey, History, Landmarks'
    url: 'https://en.wikipedia.org/wiki/New_Providence,_New_Jersey'
    retrieved: 2026-10-09
    subject: Nokia Bell Labs
    qualifications:
      place: Murray Hill, New Providence
      time: current
  - id: new-providence-04
    place: New Providence
    type: community
    statement: The Our Lady of Peace parking lot hosts the three-day OLP fair each spring.
    excerpt: 'The parking lot at OLP becomes the home of the town''s OLP fair, held for three days each spring, complete with rides, games, food, and an indoor auction/junk fest.'
    context: 'Wikipedia, New Providence, New Jersey, History, Landmarks'
    url: 'https://en.wikipedia.org/wiki/New_Providence,_New_Jersey'
    retrieved: 2026-10-09
    subject: OLP fair
    qualifications:
      place: Our Lady of Peace, South Street, New Providence
      time: each spring
  - id: new-providence-05
    place: New Providence
    type: geography
    statement: More than 9 percent of New Providence's land is protected public parkland.
    excerpt: 'More than 9% of New Providence''s land is publicly-owned and protected parkland.'
    context: 'Wikipedia, New Providence, New Jersey, lead section'
    url: 'https://en.wikipedia.org/wiki/New_Providence,_New_Jersey'
    retrieved: 2026-10-09
    subject: parkland share
    qualifications:
      place: Borough of New Providence
      time: current
  - id: chatham-01
    place: Chatham
    type: history
    statement: The settlement was renamed from John Day's Bridge to Chatham in 1773.
    excerpt: 'The residents of the English community changed its name from John Day''s Bridge to Chatham, New Jersey in 1773.'
    context: 'Wikipedia, Chatham Borough, New Jersey, lead section'
    url: 'https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey'
    retrieved: 2026-10-09
    subject: origin of the name
    qualifications:
      place: Chatham Borough
      time: '1773'
  - id: chatham-02
    place: Chatham
    type: history
    statement: Chatham was first settled by Europeans in 1710.
    excerpt: 'The community that now is Chatham was first settled by Europeans in 1710 within Morris Township, in what was then the English Province of New Jersey.'
    context: 'Wikipedia, Chatham Borough, New Jersey, lead section'
    url: 'https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey'
    retrieved: 2026-10-09
    subject: first settlement
    qualifications:
      place: Chatham Borough
      time: '1710'
  - id: chatham-03
    place: Chatham
    type: geography
    statement: Chatham Borough sits in southeastern Morris County along the Passaic River.
    excerpt: 'The borough is situated in southeastern Morris County bordering both Essex and Union counties along the Passaic River.'
    context: 'Wikipedia, Chatham Borough, New Jersey, lead section'
    url: 'https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey'
    retrieved: 2026-10-09
    subject: location
    qualifications:
      place: Chatham Borough
      time: current
  - id: chatham-04
    place: Chatham
    type: market
    statement: Chatham remains a commuter town for people who work in New York City.
    excerpt: 'It remains a commuter town for residents who work in New York City.'
    context: 'Wikipedia, Chatham Borough, New Jersey, lead section, on the Morris and Essex Lines stop'
    url: 'https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey'
    retrieved: 2026-10-09
    subject: commuter town
    qualifications:
      place: Chatham Borough
      time: current
  - id: berkeley-heights-01
    place: Berkeley Heights
    type: history
    statement: New Providence Township was renamed Berkeley Heights by referendum on November 6, 1951.
    excerpt: 'On November 6, 1951, the name of the township was changed to Berkeley Heights, based on the results of a referendum held that day.'
    context: 'Wikipedia, Berkeley Heights, New Jersey, lead section'
    url: 'https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey'
    retrieved: 2026-10-09
    subject: township name
    qualifications:
      place: Berkeley Heights Township
      time: '1951'
  - id: berkeley-heights-02
    place: Berkeley Heights
    type: landmark
    statement: The Deserted Village of Feltville is on the National Register of Historic Places.
    excerpt: 'Deserted Village is listed on the National Register of Historic Places and is undergoing restoration by the Union County Parks Department.'
    context: 'Wikipedia, Berkeley Heights, New Jersey, History'
    url: 'https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey'
    retrieved: 2026-10-09
    subject: Deserted Village (Feltville)
    qualifications:
      place: Watchung Reservation, Berkeley Heights
      time: current
  - id: berkeley-heights-03
    place: Berkeley Heights
    type: community
    statement: Downtown Berkeley Heights restaurants hold a Restaurant Week each September.
    excerpt: 'Downtown is home to more than 20 restaurants which join with the Downtown Beautification Committee to hold an annual Restaurant Week each September.'
    context: 'Wikipedia, Berkeley Heights, New Jersey, Geography, downtown'
    url: 'https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey'
    retrieved: 2026-10-09
    subject: Restaurant Week
    qualifications:
      place: Downtown Berkeley Heights, Springfield Avenue
      time: each September
  - id: berkeley-heights-04
    place: Berkeley Heights
    type: landmark
    statement: Columbia Park on Plainfield Avenue is the largest municipal park in Berkeley Heights.
    excerpt: 'Located in Berkeley Heights are many municipal parks, including the largest one, Columbia Park (located along Plainfield Avenue).'
    context: 'Wikipedia, Berkeley Heights, New Jersey, Parks and recreation'
    url: 'https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey'
    retrieved: 2026-10-09
    subject: Columbia Park
    qualifications:
      place: Berkeley Heights
      time: current
  - id: madison-01
    place: Madison
    type: history
    statement: Madison is known as the Rose City and is named after President James Madison.
    excerpt: 'Madison is known as "the Rose City" and was named in honor of President James Madison.'
    context: 'Wikipedia, Madison, New Jersey, lead section'
    url: 'https://en.wikipedia.org/wiki/Madison,_New_Jersey'
    retrieved: 2026-10-09
    subject: nickname and name origin
    qualifications:
      place: Borough of Madison
      time: current
  - id: madison-02
    place: Madison
    type: community
    statement: Madison is home to the Shakespeare Theatre of New Jersey.
    excerpt: 'Madison is also home to the Shakespeare Theatre of New Jersey, one of the largest professional Shakespeare companies in North America.'
    context: 'Wikipedia, Madison, New Jersey, lead section'
    url: 'https://en.wikipedia.org/wiki/Madison,_New_Jersey'
    retrieved: 2026-10-09
    subject: Shakespeare Theatre of New Jersey
    qualifications:
      place: Madison
      time: current
  - id: madison-03
    place: Madison
    type: landmark
    statement: Madison has a historic railroad station on the Morris and Essex Lines.
    excerpt: 'Madison is noted for its historic railroad station, which is located on the Morris & Essex Lines, one of the nation''s first commuter railroads.'
    context: 'Wikipedia, Madison, New Jersey, lead section'
    url: 'https://en.wikipedia.org/wiki/Madison,_New_Jersey'
    retrieved: 2026-10-09
    subject: Madison railroad station
    qualifications:
      place: Madison
      time: current
  - id: madison-04
    place: Madison
    type: neighbourhood
    statement: Brooklake Park, East Madison and North Park are named places within Madison.
    excerpt: 'Unincorporated communities, localities and place names located partially or completely within the borough include Brooklake Park, East Madison and North Park.'
    context: 'Wikipedia, Madison, New Jersey, Geography'
    url: 'https://en.wikipedia.org/wiki/Madison,_New_Jersey'
    retrieved: 2026-10-09
    subject: named localities
    qualifications:
      place: Madison
      time: current
---

# Local facts: Hollow Brook Physical Therapy

## Summit
- Incorporated as a township in 1869, a city in 1899.
- Called Beacon Hill in the Revolutionary War.
- Reeves-Reed Arboretum and Briant Park.
- Named localities: Brantwood Park, Tall Oaks.

## New Providence
- Named after the 1759 church balcony collapse with no serious injuries.
- Became a borough in 1899.
- Nokia Bell Labs in Murray Hill.
- OLP fair each spring.
- More than 9 percent of land is protected parkland.

## Chatham
- Renamed from John Day's Bridge in 1773, first settled 1710.
- Southeastern Morris County, along the Passaic River.
- Commuter town for New York City.
- Owner conflict: the folder says incorporated in 1927. The Congressional Record says March 1, 1897.

## Berkeley Heights
- Renamed from New Providence Township in 1951.
- Deserted Village (Feltville) on the National Register.
- Downtown Restaurant Week each September.
- Columbia Park is the largest municipal park.

## Madison
- The Rose City, named for President James Madison.
- Shakespeare Theatre of New Jersey.
- Historic railroad station on the Morris and Essex Lines.
- Named localities: Brooklake Park, East Madison, North Park.

## Quillmere Hollow
- No outside facts found. No public page names this place.
