# Brief: home-display-copy

## What

Add a `display-copy` route to `write-satellite-content`. For one named site it writes `sites/<site>/04-content/home-display.json`: a homepage headline and up to three short display lines, drawn only from that site's verified home body and records. Each field carries its own claim evidence, and the route checks each field with the content lane's existing proper-noun and claim rule. The home body file and `subroutines/targeted/page-kind-home.md` stay as they are. Sites that never enter the homepage design phase never need the file.

## Why

Satellite homepages open with an h1 reading "Home", because the renderer prints the page title (#366). A designed homepage needs a real headline. That headline is copy, so it must come from the content lane and pass the content lane's checks instead of being invented by the design step.

## Done-criteria

1. Running the `display-copy` route for one fixture site writes `04-content/home-display.json` with `schema_version` 1, `headline` `{text, claims}` and `lines` (zero to three `{text, claims}`), where `claims` are the content lane's existing `ClaimBinding` entries. It changes no other file under `04-content/`. (A,B)
2. Verification checks each display field with the same proper-noun and claim implementation the page bodies use, with the site's existing factual context, and without page-only link-placement checks. (A,B)
   - A field holding a proper noun the site's records do not know is rejected, naming the field and the term.
   - A field with a missing or invalid binding, where the claim rule requires one, is rejected the same way.
   - A sourced field with valid evidence is accepted.
   - The check does not claim to establish the truth of arbitrary prose.
3. The route's writer instructions state that rule from the same definition the check uses. (A,B)
4. A site with no `home-display.json` passes content verification exactly as before.
