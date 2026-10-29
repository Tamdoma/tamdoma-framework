# Brief: contact-form-profiles

## What

Each satellite site's contact form follows the field profile the network plan drew for that site (`contact_pair.field_profile` on the sitemap contact page). The site-design contract checks the template's one form against that profile, field names and required state, instead of requiring name, email and message on every site. The profile catalog holds at least 16 profiles, no two with the same set of field names (B), covering split first and last name, full name, phone or none, and name and email required or optional. The current 8 profiles keep their ids and field sets; new profiles are added beside them (C). The draw gives every site in a network a different profile. The change ships as a new renderer version; sites pinned to older renderers keep their frozen rule.

## Why

Tamdoma/tamdoma-framework#469: the package contract hard-codes `CONTACT_FIELDS = ['name', 'email', 'message']`, so every site's form shares those three names, a fingerprint the operator rejected ("We don't want to leave fingerprints around"). The plan already draws a per-site field profile and carries it to the sitemap and brief, but the package path ignores it.

## Done-criteria

1. A contact template whose form fields match its site's drawn profile passes the site-design check and builds with the new renderer version, for a profile with first and last name fields and no message field. Shown red on the base.
2. A contact template whose form fields differ from its site's profile (a missing profile field, an extra named field, or a required mismatch) fails the site-design check with `SITE_PACKAGE_CONTACT_FORM` naming the difference, and fails the build with the existing `SITE_PACKAGE_INVALID` carrying that detail (B).
3. Exactly one form and no action attribute stay required.
4. The catalog holds at least 16 profiles and no two profiles share the same set of field names (B).
5. In a 16-site network, affected sites draw profiles different from each other and from read-only peers' recorded profiles; a network with more sites than the catalog has profiles halts with the existing exhaustion code. Peers' recorded profiles are not changed (B).
6. The designer instructions state the profile rule from the same contract text the checker enforces, and the site-design unit receives its site's drawn profile (B).
7. New sites use the new renderer version; a site pinned to 1.12.1 still builds through its frozen bundle unchanged. (A, settling B F10) The current shared checker applies the profile rule to every package it checks. (B) A site pinned to 1.12.1 that is redesigned to a split-name, no-message profile is upgraded by design-prep to the new renderer and builds with it; a packaged, pinned site with no design unit in the run keeps its pin (C).
8. (C) The committed fixture network's contact templates match their sites' drawn profiles.
