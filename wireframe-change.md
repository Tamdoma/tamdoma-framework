/chart-issues

- I want to revamp the wireframing phase for all website buildouts.
- Below is the prompt that the other agent, where I was doing research, gave me. Most of it is correct but don't take anything for granted. Instead of that let's chart out every piece including the ones below if needed but also whatever else you think might be important because you have the knowledge of the entire framework.
- My intent is to have data for SEO integrated into the framework, and then what we need to do is we need to have data-driven approach based on what's being done below.
- Also, when you're doing research, focus on Google Engineer patents that are mentioned in the brief below.
- Make sure everything is modular, which means that the main wireframing skill should always be the skill that encompasses everything. So only the rules that encompass everything and then split everything into subroutines based on what we are doing, like the type of the website. Use all of the framework techniques, do not come up with stuff unless it's necessary. That means you're calling in subroutines as subcommands inside of the skill, based on what needs to be called, based on what phase of what blueprint we are in.
- Look at how the skills look like and look at skill-generation and subroutine-generation rules inside of the framework. 



------ From the agent -----

# Wireframing & SEO Planning Redesign: Universal SERP Intent-Shape System

## 1. Main Intent

Right now, the wireframing phase relies on agents eyeballing a few competitor sites and guessing which sections a page needs. We want to replace that guesswork with **automated SERP reverse-engineering using the DataForSEO API**.

Instead of guessing sections, the agent will pull the live Google search results (Pages 1 and 2) and scrape the top 10 ranking pages for the target keyword. It will extract the exact sub-topics ("intent shapes") Google rewards, count the on-page elements (images, videos, tables, lists, FAQs), set realistic content depth targets, and build a "banned topics" blacklist so copywriters don't write off-topic fluff. It will also extract the SERP elements (galleries, knowledge panels, people also ask, videos and all other elements.)

Because Wireframing will now define the page's topical structure and headings from real search data, the downstream **SEO Planning** phase will be slimmed down to handle technical SEO (meta tags, slugs, schema) so the two phases never clash.

---

## 2. Universal Application (Local, National, E-Commerce & Beyond)

While the examples in this guide use **local service websites**, this exact workflow must be built to work across **every type of website we build**, including:
* **Local Service Websites** (e.g., *Botox in Summit, NJ*, *Roofing in Houston*)
* **National Websites & SaaS** (e.g., *Enterprise Payroll Software*, *B2B Lead Generation*)
* **E-Commerce Websites** (e.g., *Compact Standing Desks for Small Bedrooms*, collection and product pages)

The pattern never changes—only the **location scope** passed to DataForSEO (specific city/radius for local vs. country-wide for national/e-commerce) and the **page types** chosen by the operator change.

---

## 3. What Needs to Be Done in the Wireframing Phase

### Step 1: Operator Input (Scope & Page Selection)
Before the phase runs, the agent asks the operator to define:
1. **Which pages need wireframes** in this run (e.g., Homepage, specific Service Pages, Product/Category Pages, or Location Pages) and their target keywords.
2. **The target search scope** (a specific city/region for local sites, or national/country-level for national and e-commerce sites).

### Step 2: Scrape the SERP & Top 10 Pages (DataForSEO API)
For each page being wireframed, use DataForSEO to collect two layers of data:
1. **SERP-Level Features (Pages 1 & 2):**
   * Extract what Google puts directly on the results page: AI Overviews (AIO), People Also Ask (PAA) questions, Image Packs, Video Carousels, Local Map Packs, Product/Shopping grids, and Reddit/Forum discussions.
2. **On-Page Content & Elements (Top 10 Ranking Pages):**
   * Scrape the actual page content and structure of the top 10 organic results:
     * Full heading hierarchy ($H1$, $H2$, $H3$ tags) and the text passages under them.
     * How many images and videos are on the page.
     * Structural UI elements: comparison tables, bulleted/numbered lists, pricing blocks, calculators, trust badges, reviews, and FAQ accordions.

### Step 3: Classify & Categorize into a Wireframe
The agent analyzes the scraped data to build the page wireframe using four rules:

1. **Find the Mandatory Sections (Breadth):**
   * Group competitor sections into common sub-topics ("intent shapes").
   * If a sub-topic appears across most of the top 10 pages (e.g., treatment areas, pricing breakdown, sizing specs, downtime/warranty), it becomes a **required section** in our wireframe.
2. **Assign Required Page Elements:**
   * Attach the scraped structural elements directly to each section.
   * For example: tell the downstream phases how many images a section needs, require a comparison table if competitors compare options/prices, require a numbered list for step-by-step processes, or require a video embed if Google shows a video carousel on the SERP.
3. **Set Content Depth (Filter Out Extremes):**
   * Give each section a rough word-count target based on what works on Page 1, but **ignore outliers**:
     * Ignore massive encyclopedia sites like Wikipedia (do not copy their 2,000-word history lessons).
     * Ignore giant household brands that rank with only two sentences of text because of their brand fame.
     * Pay special attention to smaller, weaker sites that managed to rank on Page 1—whatever specific details or problems they solve are gold and must be included.
4. **Build the "Banned Topics" Blacklist (Negative Space):**
   * Compare the top 5 winners on Page 1 against the losers stuck on Page 2 (positions 11–20).
   * Identify fluff topics that only show up on Page 2 (like celebrity trivia or ancient history) or free "do-it-yourself" tutorials that don't belong on a sales page.
   * Put these into a **Negative Space Blacklist** attached to the wireframe so the copywriter knows strictly what *not* to write about.

### Step 4: Produce the Wireframe Output
For every wireframed page, output the ordered list of named sections. Each section must include:
* **Section Name** (still the shared language for Copywriting, Design, and Development).
* **Heading Goal** (the specific user question or decision point the $H2$/$H3$ must answer).
* **What to Resolve** (the exact facts, specs, or anxieties the text must cover).
* **Required UI Elements** (e.g., 1 comparison table, 2 images, 1 video slot, 4 FAQ items).
* **Word Count Target** (so the writer keeps it concise and balanced).
* **Banned Topics (Blacklist)** (topics that must be left out).

---

## 4. What Needs to Be Done in the SEO Planning Phase

Because Wireframing now pulls live SERP data and locks in the headings and sub-topics, **SEO Planning must no longer invent or change page sections**.

Instead, slim down SEO Planning so it uses the DataForSEO data to produce only:
* Exact **URL Slugs**, **Title Tags**, and **H1 Tags** (matching the target keyword 1:1 without stuffing extra services).
* **Meta Descriptions** and social tags.
* **JSON-LD Schema Markup** plans (e.g., LocalBusiness, Service, Product, FAQPage).
* **Image SEO rules** (filenames and alt text targets for the image slots created in the wireframe).
* **Internal Linking rules** between the site's core pages.

---

## 5. How Later Phases Are Affected

* **What Stays the Same:** Section names are still the shared contract across the pipeline. Copywriters write under each section name, Designers pick visual components for each section name, and Developers pull content into the build by section name.
* **Copywriting:** Gets a much smarter brief. Instead of guessing what to write under a generic heading like "Services Info," the copywriter sees the exact buyer question to solve, the target length, and the banned topics to avoid.
* **Design System, Components & Mockups:** Designers immediately see how many images, comparison tables, video embeds, and lists are required for every section based on what actually ranks on Google.

---

## 6. How to Tell the Change Worked

1. Every wireframed page has DataForSEO SERP and Top-10 scrape data backing it up.
2. Every section in the wireframe includes not just a name, but the problem to solve, required UI elements (tables, media counts, lists), a word-count target, and a banned topics list.
3. The SEO Planning phase outputs metadata, schema, and internal links without renaming or breaking any wireframe sections.