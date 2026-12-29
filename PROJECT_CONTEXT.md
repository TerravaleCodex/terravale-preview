# Terravale Living Codex — project context

Baseline: 2026-12-18, V2.87 release label with current overlay head `96eda7ae`.

The live Codex is a campaign and character platform, public lore library and Tv5e rules reference. This repository is the public preview/deployment repository. The original editable source and private canon/administration are separate; do not assume they are accessible here.

- Repository: [terravale-preview](https://github.com/TerravaleCodex/terravale-preview)
- Live entrance: https://terravalecodex.github.io/terravale-preview/
- The root opens Babylon. Preserve V2 authentication callbacks and the separate archive. Retired paths use site-overrides/legacy-entry.html.
- Local-only development preview at /terravale-preview/babylon/ built with tools/build-babylon.py from the checksum-pinned V5.77.3 runtime archive plus reviewed V5.77.4 through V5.77.28 patches. Only ship reviewed static app files. Never include browser exports or live connections. Preserve the preview storage namespace across updates.
- Living Codex maintenance page: https://terravalecodex.github.io/terravale-preview/veiled-codex/
- `.preview-v239-approved/`: approved source baseline and manifest used by the build.
- `site-overrides/`: scoped versioned JS/CSS, public-safe datasets, entrance assets and auth integrations. Current UI work generally belongs here.
- `tools/overlay-v239-with-discord.py`: builds the hosted V2 overlay on the approved source; preserve original source and checksums.
- `.github/workflows/deploy.yml`: CI validation, build and Pages publish to `published/` (generated output).
- `tests/`: focused JS/Python regression tests used in CI.
- `site-overrides/sql/`: reviewed/proposed migrations and database-side rules. Source presence alone does not establish production application.
- `neon-staging-auth/` (published route): isolated Neon migration/staging; not the live V2 client.

## Authority and data
- Live V2 Discord account context and native Supabase operations remain active in current source (e.g. `v255-native-wallet.js`). Neon migration remains staged; do not treat staging, SQL proposals or audit endpoints as a production cutover.
- Preserve verified account identity, stable TVUID allocation, owner/DM permissions, approval lifecycle, and private-sheet/session snapshot separation.
- Public and restricted lore must remain separated. Public compiled output may include restricted placeholders but not private source content. No private campaign records, account metadata or credentials in documentation/build output.
- Tv5e combines approved 2014 rules with selected 2024 rules and bespoke systems. Use the approved registry, source-backed rules and DM-approved build. Do not infer unspecified mechanics, invent recovery or alter canon without approval. Current public client is not the full canon vault.

The existing README includes historical release notes and older preview-state descriptions. Use current workflow, overlay code and explicit latest decisions to resolve any conflict.


## Next priority — urgent, intentionally deferred (2026-12-25)
Live Codex Discord OAuth: external code exchanges OJr9 and qdTM failed with provider-side oauth2 invalid_client. The Supabase and Neon callbacks are registered; verify/synchronize the current Discord client secret in both active Supabase and Neon staging configurations before resuming this repair. Do not rotate either independently, expose credentials, or change live authentication during Babylon work. A full real-user login test remains outstanding.

## Babylon V5.77.4 — integration-first
Custom ancestry authoring, publication, campaign import, native ability bonuses, speed, size and pinned traits; explicit edition separation. New Tv5e campaigns no longer include the 2014 ancestry pack automatically; old explicitly enabled packs remain intact. Maintain the local-only namespace, no database connection and no live V2 changes. Finish custom-setting coverage before the bug sweep, then mobile and tablet shell work.


## Babylon V5.77.5 — authored magic
Spell Forge, author-owned immutable revisions, campaign-scoped spell import and class-list eligibility, slot/point/cantrip casting, optional ritual and concentration, opt-in class/subclass spell list configuration. Class Forge full/half/pact templates use SRD 5.2.1 capacities; custom effects remain DM-adjudicated. Campaigns cannot disable an authored spell still in a character's spellbook or concentration. No live data connection. Existing Tv5e rule/content and live Codex untouched. Urgent deferred Discord secret repair remains a separate live task.

## Babylon V5.77.6
Level-based selection limits and subclass grants of exact campaign-enabled authored spell revisions. Automatic grants consume normal casting resources. Existing class snapshots remain pinned. Live authentication is separate and unchanged by this release.

## Babylon V5.77.7
The Public Codex opens with shared sidebar navigation, grouped edition links, saved references and mobile filters. Advanced spell controls remain under Spells. Forge is visible and requires opt-in when disabled. No authentication or database changes.

## Babylon V5.77.8
Play includes a read-only Campaign Codex drawn from enabled campaign copies. The Elysium Babylon glyph now marks the header. First-run catalogue inserts share a transaction. The hosted builder groups runtime assets by dependency order with content hashes. Keep the deferred search script separate.

## Babylon V5.77.9
The Elysium-style luminous book replaces the navigation glyph. Offline icons are embedded and the Pages builder emits hashed PNGs. Class listings identify showcase examples separately from rulesets. Reader sections and the Ancestry Forge header share consistent spacing.

## Babylon V5.77.10
Removed V5.11 demo seeding and restore controls. Old fixture IDs stay out of discovery without modifying saved or campaign copies. Core labels use the system pack and owner. Transparent PNGs and responsive spacing for Forge, library, Play and Codex.

## Babylon V5.77.11

Desktop Play now renders the character directory directly. Keep portrait, export, approval and feature hooks on the roster cards. Campaign changes use the existing campaign selection flow and return from open sheets or references to the new table's list. DM content controls are accessible directly via #/campaign-codex/manage. The DM vault retains its own campaign picker. No storage migration or live connections.

## Babylon V5.77.12

Play → Campaigns → Wayfarers’ demo opens #/campaigns/wayfarers. Import creates a local Tv5e campaign using seven curated presets only. Reopening resumes the local copy. No live players, accounts or session data are included. The local owner controls all sheets. Keep preset flavour separate from mechanical grants.

## Babylon V5.77.13

Desktop settings now have six sections. Leave demo archives the local Wayfarers copy and Rejoin restores it. TV-DEMO opens the demo page. Delete campaign requires ownership, DM membership and a matching name. Deletion is local and scoped by campaign, party and character IDs. No V2 or live database change.

## Babylon V5.77.14

Desktop Session Room places initiative, selected combatant, chat, dice and activity in the viewport. The Abilities button opens the current character’s resources in a popover. Keep older fixed-height session styles scoped to narrow screens. Featured characters are shortcuts independent of roster sorting, with the main character linked from the dashboard. Campaign Codex still uses campaign-scoped entries and role checks.

## Babylon V5.77.15

Desktop Play uses shared navigation sizing. The character overview exposes Quick Access backed by the native charge controls in Resources. Session Room has six local panel orders per profile, a bottom-aligned chat composer, owned player seats, DM initiative following with optional inspection, and actor-specific roll tools. Creature attacks and checks take manual values. The preview remains local-only. To revert, restore the previous builder and project context and remove only the 5.77.15 overlay.

## Babylon V5.77.16

Desktop Features & feats now reads saved, level-gated class and subclass rules. Overview keeps hidden charge controls for Quick Access. Resources owns the full class controls. Fixed equipment inspection duplication, Divine to Spellbook switching, Play campaign selector alignment and the HP amount workflow. Keep the preview browser-local.

## Babylon V5.77.17

The desktop sheet supports reordering per character and browser profile via ⇄. Advancement keeps a collapsible backstory unless the separate tab is enabled. Spell selection and advancement use grouped names and explicit edition choices while retaining the original spell IDs. The feature reader separates embedded level headings from single-feature descriptions. Keep the preview browser-local.

## Babylon V5.77.18

Desktop Forge clarifies optional player choices, aligns spell components and offers a searchable divine source picker. The sheet keeps the feature reader mounted and pairs a spell list with one spell detail pane. Learning groups editions while preserving their separate IDs. The preview uses existing local saves.

## Babylon V5.77.19

Desktop Session Room offers a six-option visual layout selector and ready spells for the rolling character. Casts and concentration use the existing character-state operations. Regular sheet editing and specialist spell controls remain on the sheet. No demo spell list has been auto-granted.

## Babylon V5.77.20

The desktop Session Room accepts optional initiative targets on new casts. Combat activity exposes Spell effects to DMs. The character HP path uses the existing combat health operation and concentration queue. HP adjustments for creatures use local initiative state. One application per cast and target is tracked in the local combat log. Attack, save and resistance decisions remain with the DM.

## Babylon V5.77.21

The desktop layout selector positions the two smaller panels in the requested order. Wayfarers with no previously saved spell selections get starter spells for Aster, Elira and Pip. Overview opens a ready spell directly in Spellbook. Casting, initiative targets and DM spell effects work inline on the sheet and in the Session Room. Saves remain local.

## Babylon V5.77.22

Desktop Session Room adds character tabs for health and stats, spells, inventory, and abilities and feats. Character identity and HP stay visible. Inventory is read-only. The room shares unlocked rule entries with the full sheet. NPCs retain the existing inspector.

## Babylon V5.77.23

Desktop character health controls preview damage absorption, capped healing and temporary HP replacement. Presets and the stepper only set the amount. The three actions use the existing combat transaction and permissions.

## Babylon V5.77.24

Desktop Session Room defaults to full-height chat with dice inside the sheet. Layout keeps previous preferences and includes the integrated option. Overview has direct spell casting. Inventory shows recorded properties and supports local named dice shortcuts. Jack of All Trades is automatic for eligible untrained checks and rolled initiative, with a local per-character toggle. Manual initiative scores stay unchanged.

## Babylon V5.77.25

Desktop Session Room uses a single layout with full-height chat. Checks and Dice are peer tabs. Per-character tab preferences are local. Turn controls sit with the tracker. Both sheets use the same saved charge pools and show base plus temporary HP. The mini spell reader supports level selection beside Cast. No live database integration or user deletion. Future migration should seed a clean isolated target from core 2014, 2024, Tv5e and Wayfarers fixtures.

## Babylon V5.77.26

The default entry opens Babylon. The old dashboard route links to Babylon and forwards OAuth callbacks to the archived V2 build in the same directory. The unlisted archive uses existing V2 permissions. GitHub Pages is public and cannot restrict a static file to one owner. Do not add privileged login shortcuts. Babylon stays local while the database migration is staged.

On desktop the inspected character owns its checks, skills, saves and rolls. Session tabs use a per-character ordering and visibility dialog. Same-character updates prepare data before changing the DOM.

## Babylon V5.77.27

The shared visibleHealth display uses a continuous health colour ramp and shaded bars. Temporary HP starts blue and reaches purple when the total reaches twice maximum HP. Base HP and damage rules are unchanged.

## Babylon V5.77.28

DM override is available on the zero-HP mini sheet. Fatal results remove the roll control and reuse the full sheet's DM-only override transaction. Public saves remain local.

## Babylon online preview

The opt-in /babylon/online/ entry uses managed Neon Auth and the babylondemo staging Function. Its CSP allows only these services. The main Babylon client remains local and never imports credentials. The staging account gets an independent Wayfarers roster with limited charge spending. No local or legacy campaign is imported. OAuth provider success must be checked separately from synthetic UI and database tests.

## V5.78 · Babylon accounts

The online preview offers Discord sign-in. Verified accounts receive a permanent server-assigned TvUID and editable display name. New members start at TV-002. TV-001 stays reserved. Profile edits require a matching revision. Keep the owner binding private. No bulk migration of Codex accounts. The preview still uses an isolated demo roster. Full OAuth return and account display require a signed-in browser check.

## V5.79 · Shared Wayfarers tables

Each registered user owns one demo campaign. Assign a character by registered TvUID in the online character sheet. An assignment grants shared party vitals and control of that character. Removing the last assignment removes membership. Both online views use the same revision for HP, temporary HP, class charges, assignments and backstory. Visible tabs refresh every 15 seconds and on visibility change. Inventory and stats are read-only. Local saves, independent campaigns and full Session Room features remain separate. Test with two signed-in accounts before wider rollout.

## V5.80 · TV-DEMO

The non-login TV-DEMO system account owns the Wayfarers source campaign and seven master characters. Personal tables retain their IDs, seats, item identifiers and revisions. Gameplay writes store overrides. Reads combine these with the shared records. Reset requires the table DM, confirmation and a matching revision for every character. It clears gameplay overrides and keeps assignments. Existing tabs with old revisions cannot overwrite the reset. The browser-only game and Codex accounts are unchanged. Authenticated two-user testing remains separate.

## V5.81 · Campaign membership

The online preview has My campaigns alongside the demo. Create a named Tv5e, 5e 2014 or 5e 2024 campaign. The creator is DM. Invitations target registered TvUIDs and appear in My campaigns. Pending invitations hide the roster. Leaving, removal and revocation invalidate the membership ID. Custom campaigns currently store membership and ruleset selection only. The demo roster, resets and assignments remain separate. Browser tests use simulated sessions. Verify Discord with two accounts before wider rollout.

## V5.82 · Online Forge

Forge stores private rules text and up to 40 exact published dependencies per draft. Creators can publish immutable versions and allow branches per release. History shows earlier releases, authorship by TvUID and the original branch point. Only TV-000 can manage works owned by TV-DEMO. Published content is readable by authenticated Babylon accounts. Custom campaign adoption, structured mechanics and offline Forge imports remain separate. Browser tests use simulated sessions.

## V5.83 · Campaign rules

Open My campaigns → Campaign rules to pin immutable published Forge releases and compare versions. Approving an update changes the default for newcomers. Joined players keep their previous versions until they accept. DM rollback restores a checkpoint including previous choices for continuing memberships. A new seat uses the restored default. Membership-level text snapshots do not recalculate character sheets. Review notifications appear inside My campaigns. Authenticated two-account testing is still needed.

## V5.84 · Online characters

My characters opens the private archive. My campaigns → Characters supports new drafts, independent same-ruleset archive copies, submission, withdrawal, DM feedback, approval and shared HP edits. Membership and sheet stamps are checked on the server. Approved snapshots remain effective while changes are proposed. A changed Forge pin requires a new draft for approval. Fixed-average HP and unarmoured base AC are baseline calculations. Scores are manual. Forge mechanics are text references with a manually reviewed die. Campaign sheets require the original active membership. Local imports, inventory, spellcasting, full class automation and custom campaign Session Room sync remain separate. Test DM and player logins before wider rollout.

## Campaign Session Room

My campaigns → Session Room uses the party field returned by the existing characters list for joined members and DMs. The babylon_preview character_sheet function selects approved records only and excludes removed seats. Other players get public vitals, name, level and class. Only the DM and owner get the approved combat details and write stamp. Room and sheet use the same health commands. Visible rooms poll /session every five seconds. The Wayfarers demo remains separate. The DM rolls initiative for the approved party using d20 + DEX. The DM or active owner can mark actions and advance the turn. The last 100 messages are shared with current campaign members. The /kit endpoint tracks manually entered equipment and core spells for approved sheets and archives. Session Rooms poll open kit panels. Forge /organise stores shared tags, creator collections and private favourites separately from published versions. Online Community Codex uses /library to list publications, optional creator profiles and private saved folders. No automatic account names. DMs can review campaign collections via /collections, including additions, changes, exclusions and removals. The server validates the complete selection against release and pin versions before calling pin_review atomically. Exclusions and removals preserve existing pins. Automated equipment effects and custom spell mechanics remain outstanding. Test two independent Discord sessions before wider rollout.

## In-app notifications · 5.91
Babylon Online uses /inbox for the account bell. Keep delivery entirely in-app. Do not add email, browser notifications, push or permission prompts. The bell checks every 30 seconds while visible. Inbox entries reflect current access, active requests and decisions. Read status, archiving and category mutes are account-wide. Resolved or revoked events can disappear even from Archived. Social blocking removes requests, friendships and follows in both directions. It does not alter shared campaign access. Only the TV-000 account can publish or withdraw global in-app posts. Never send real announcements during tests.
