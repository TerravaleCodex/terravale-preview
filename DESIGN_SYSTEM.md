# Terravale — design conventions

- Dark Codex aesthetic, readable compact navigation and responsive content. Preserve supported theme settings and use current CSS custom properties (see `site-overrides/v2-discord-atelier.css`), including modal/backdrop surfaces.
- Keep visual changes scoped to native V2 surfaces. Preserve existing mounted native controls and their authorised actions rather than recreating business logic.
- Desktop sidebar collapses to an accessible icon rail; mobile has consistent open/close navigation. Avoid redundant width caps and preserve accessible focus/key interaction.
- Cards and galleries fill the available width using responsive equal columns; keep portrait and avatar sizing consistent with fallback initials. Long titles must not displace action controls.
- Character sheets prioritise gameplay: contextual Quick Access for starred resources, dedicated filterable Resources tab, avoid empty panels. Use class-specific layouts where existing approvals call for them. Display only available resources and never fabricate a gameplay rule.
- Preserve owner/DM boundaries, visibility indicators and protected actions in account, character, campaign, Treasury and Session Room UI.
- Prefer compact flat filters and direct controls. Match item, spell and boon reader typography and theme; preserve source meaning. Avoid unnecessary accordion nesting or overlays.
- Keep public Codex reading, player workflows and DM tools distinguishable. Visual polish cannot grant access to restricted content.

Current theme options and exact layout are defined in the live overlay. Earlier README theme descriptions may be historical; inspect the active controls before changing them.
