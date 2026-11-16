---
skill: arch-research-keywords
result: DONE
coverage: complete
local_plans:
  - prep/ecommerce-offerings
  - discovery/keyword-volume
  - mapping/group-terms
  - output/write-phrases
---

# arch-research-keywords execution log

Route `ecommerce` came from the handoff route and the objective (e-commerce store). Subroutines ran in route order: prep/ecommerce-offerings, discovery/keyword-volume, mapping/group-terms, output/write-phrases.

## Area

area: United States 2840

plan-keywords.ts stdout:
offerings: black-tea, green-tea, assam, earl-grey, sencha, matcha
ideas tasks: 1

## DataForSEO cost

keyword-ideas: manifest manifest-20261116T163100.968-9903b5e7.json, answered 0, reused 1, spent 0, cost_state exact.
search-volume: not called, volume-tasks.json is [] and cut-ideas printed no geo lines.
Total spent this run: $0.

cut-ideas.ts stdout:
candidates: 300
volume tasks: 0

## Grouping rounds

1. First groups.yaml: check-groups printed ok. build-phrases showed unfit reasons cut at commas because flow-style reasons were unquoted. Quoted every reason. check-groups printed ok.
2. Black-tea head term came out "tea and chai". Chai is not in the catalog (Black Tea categories are Assam and Earl Grey), so 11 chai and spiced-blend terms moved to unfit. check-groups printed ok.

## build-phrases.ts stdout

```
homepage: matcha
pages: 7
unfit: aiya matcha (brand)
unfit: arizona diet green tea (brand)
unfit: arizona green tea (brand)
unfit: arizona green tea with ginseng and honey (brand)
unfit: bigelow green tea (brand)
unfit: green tea bigelow (brand)
unfit: brian black tea (brand or person name)
unfit: brian's black tea (brand or person name)
unfit: dunkin matcha (brand)
unfit: gold peak green tea (brand)
unfit: harney & sons hot cinnamon spice tea (brand)
unfit: harney & sons paris tea (brand)
unfit: harney and sons hot cinnamon spice tea (brand)
unfit: harney and sons paris tea (brand)
unfit: harney paris tea (brand)
unfit: paris tea (brand blend (Harney & Sons))
unfit: hot cinnamon spice tea (brand blend (Harney & Sons))
unfit: ippodo matcha (brand)
unfit: ippodo tea matcha (brand)
unfit: ito en green tea (brand)
unfit: izumi matcha (brand)
unfit: jade leaf matcha green tea powder (brand)
unfit: jade leaf matcha powder (brand)
unfit: jadeleaf (brand)
unfit: jadeleaf matcha (brand)
unfit: matcha jade leaf (brand)
unfit: kettl matcha (brand)
unfit: kiss of matcha (brand)
unfit: kyo matcha (brand)
unfit: marukyu koyamaen matcha (brand)
unfit: matcha mama (brand)
unfit: matcha house (brand or cafe name)
unfit: mizuba matcha (brand)
unfit: ryze matcha (brand)
unfit: whole foods matcha (retailer brand)
unfit: lipton black tea (brand)
unfit: lipton green tea (brand)
unfit: lipton green tea citrus (brand)
unfit: lipton tea black tea (brand)
unfit: lipton's tea bags (brand)
unfit: nanas green tea (brand or cafe name)
unfit: pure leaf unsweet tea (brand)
unfit: pure leaf unsweetened tea (brand)
unfit: starbucks green tea (brand)
unfit: starbucks iced green tea (brand)
unfit: starbucks matcha drinks (brand)
unfit: starbucks matcha powder (brand)
unfit: starbucks medicine ball (brand)
unfit: strawberry matcha starbucks (brand)
unfit: green tea drinks at starbucks (brand)
unfit: tazo chai (brand)
unfit: tazo chai concentrate (brand)
unfit: tazo chai tea (brand)
unfit: tazo tea concentrate (brand)
unfit: teavana jade citrus mint (brand)
unfit: teavana jade citrus mint tea (brand)
unfit: jade citrus mint tea (brand blend (Teavana))
unfit: twining breakfast tea (brand)
unfit: twinings bergamot tea (brand)
unfit: twinings breakfast tea (brand)
unfit: twinings earl gray tea (brand)
unfit: twinings earl grey (brand)
unfit: twinings earl grey tea (brand)
unfit: twinings english breakfast (brand)
unfit: twinings english breakfast tea (brand)
unfit: twinings english tea (brand)
unfit: twinings of london earl grey (brand)
unfit: twinings of london earl grey tea (brand)
unfit: twinings of london english breakfast tea (brand)
unfit: twinings the earl grey (brand)
unfit: twinings the earl grey tea (brand)
unfit: earl gray twinings (brand)
unfit: tea twinings earl grey (brand)
unfit: lady gray te (brand blend (Twinings Lady Grey))
unfit: lady gray tea (brand blend (Twinings Lady Grey))
unfit: lady grey te (brand blend (Twinings Lady Grey))
unfit: lady grey tea (brand blend (Twinings Lady Grey))
unfit: vahdam te (brand)
unfit: the whale tea (cafe brand)
unfit: chachamatcha (cafe brand)
unfit: cha cha matcha near me (local cafe search)
unfit: ding tea hawthorne (local cafe search)
unfit: matcha green tea near me (local store search)
unfit: matcha green tea powder near me (local store search)
unfit: matcha nearby (local store search)
unfit: matcha powder near me (local store search)
unfit: matcha tea near me (local store search)
unfit: matcha tea powder near me (local store search)
unfit: strawberry matcha near me (local cafe search)
unfit: assam guwahati (place, not tea)
unfit: assam india (place, not tea)
unfit: assam state (place, not tea)
unfit: gauhati (place, not tea)
unfit: guwahati (place, not tea)
unfit: best tea for a cold (informational)
unfit: best tea for weight loss (informational)
unfit: best green tea for health (informational)
unfit: best green tea for weight loss (informational)
unfit: catechins (informational)
unfit: egcg (informational)
unfit: fat loss tea (informational)
unfit: green tea and cholesterol (informational)
unfit: green tea and weight loss (informational)
unfit: green tea antioxidants (informational)
unfit: green tea cholesterol (informational)
unfit: green tea fat loss (informational)
unfit: green tea for weight loss (informational)
unfit: green tea health (informational)
unfit: green tea helps in weight loss (informational)
unfit: green tea inflammation (informational)
unfit: green tea lower cholesterol (informational)
unfit: matcha and weight loss (informational)
unfit: matcha antioxidants (informational)
unfit: matcha for weight loss (informational)
unfit: matcha green tea for weight loss (informational)
unfit: matcha tea and weight loss (informational)
unfit: matcha tea for weight loss (informational)
unfit: matcha tea ceremony (informational)
unfit: tea antioxidant (informational)
unfit: tea diet (informational)
unfit: camellia sinensis tea (informational botanical term)
unfit: cough tea (remedy search, off-topic)
unfit: tea and honey (off-topic)
unfit: tea with honey and lemon (off-topic recipe)
unfit: green tea supplements (supplement, another kind of product)
unfit: bottled green tea (ready-to-drink beverage, another kind of product)
unfit: unsweetened green tea (ready-to-drink beverage, another kind of product)
unfit: green tea drink (ready-to-drink beverage, another kind of product)
unfit: thai green tea (cafe drink)
unfit: jasmine milk tea (cafe drink)
unfit: matcha drink (cafe drink)
unfit: matcha lattes (cafe drink)
unfit: iced matcha (cafe drink)
unfit: banana matcha (cafe drink)
unfit: lavender matcha (cafe drink)
unfit: mango matcha (cafe drink)
unfit: strawberry matcha (cafe drink)
unfit: ube matcha (cafe drink)
unfit: boba matcha (bubble tea drink)
unfit: boba tea matcha (bubble tea drink)
unfit: matcha boba (bubble tea drink)
unfit: matcha boba tea (bubble tea drink)
unfit: matcha bubble tea (bubble tea drink)
unfit: matcha green tea boba (bubble tea drink)
unfit: matcha tea boba (bubble tea drink)
unfit: tapioca balls (off-topic)
unfit: raspberry leaves (herbal, off-topic)
unfit: black elderberry tea (herbal tea, not in catalog)
unfit: pu erh (dark tea, not in catalog)
unfit: dahongpao (oolong tea, not in catalog)
unfit: teagreen (unclear, off-topic)
unfit: minty green (unclear, off-topic)
unfit: matcha en (unclear, off-topic)
unfit: matcha cita (unclear, off-topic)
unfit: matchamatcha (unclear, likely brand)
unfit: matcha energy (energy product, another kind of product)
unfit: tea and chai (spiced chai blend, not in catalog)
unfit: tea chai tea (spiced chai blend, not in catalog)
unfit: masala chai (spiced chai blend, not in catalog)
unfit: masala chai tea (spiced chai blend, not in catalog)
unfit: masala tea (spiced chai blend, not in catalog)
unfit: spice chai (spiced chai blend, not in catalog)
unfit: decaf chai (spiced chai blend, not in catalog)
unfit: decaf chai tea (spiced chai blend, not in catalog)
unfit: decaffeinated chai tea (spiced chai blend, not in catalog)
unfit: chai tea black tea (spiced chai blend, not in catalog)
unfit: hot cinnamon tea (spiced chai blend, not in catalog)
```
