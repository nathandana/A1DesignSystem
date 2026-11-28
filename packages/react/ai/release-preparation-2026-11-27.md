# Release preparation for Nov. 27, 2026

## Candidate

| Deliverable | Version | Scope |
| --- | --- | --- |
| A1 Web | 0.40.0 | Billboard configurators, centered component previews, backlog read recovery and visit analytics diagnostics |
| React | 0.35.0 | SplitBanner and BackgroundBanner, responsive Calendar navigation and day indicators, selected navigation contrast and embedded navigation |
| MCP | 0.6.0 | Billboard discovery and JSON contracts, plus React 0.35.0 setup |
| Labs | 0.101.1 | Categorized templates, including events, dashboards, checkout and product details |

The local release also includes the private SCE planning presentation and roadmap from the previous integration. The public React registry version at preparation was 0.34.2.

## Before production

The read-only production schema check found that the visit recorder lacks its `p_visitor_context` argument and the audit table lacks its `visitor_context` column. Apply the transactional [visit-context migration](../../../apps/a1-web/supabase/migrations/20260801_a1_site_visit_context.sql) during rollout. Then run `npm run check:a1-web:supabase` against the production database.

The backlog deployment instructions pair A1-2805 with the A1-2806 duplicate cleanup and uniqueness constraint. This candidate contains A1-2805. The A1-2806 migration is absent from the release tree. Resolve that dependency before promoting Web. [Backlog deployment instructions](access-control.md#supabase-error-verification-a1-2805)

Pushing the release branch starts npm publication. After production prerequisites are satisfied, use the [npm release workflow](npm-releases.md) and repeat the hosted checks. The Web and MCP production rollback deploy IDs recorded during preparation are `6ae804a5f2a7d6f424e0217d` and `6ae804a5a13f9e7675f4d0f2`, respectively.

## Hosted verification

- Both billboard configurators rendered controls, editable content and snippets. Calendar filled its centered preview and passed its target-size scan. The six entry assets referenced by the Web HTML matched the production-context build byte for byte. [Web draft](https://6b0a382be55368e3b75c268b--a1designsystem.netlify.app)
- MCP initialized as 0.6.0, returned both billboard contracts and advertised React 0.35.0. The preview endpoint accepted a starter page, returned the exact stored document by ID and returned the expected 404 for a missing preview. [MCP draft](https://6b0a37141e955418c7ed711d--a1mcp.netlify.app/mcp)
- All 180 Labs unit tests and 11 hosted browser tests passed, including direct navigation, preview controls and code for all 93 layouts across 10 categories. [Labs draft](https://6b0a382b43ebb5e87641433e--a1design-labs.netlify.app)

## Candidate verification

- React server rendering, TypeScript declarations, tarball validation, component history, generated MCP discovery and all six publication-script tests passed.
- The private SCE unit suite passed all 20 tests. Its production build and all five browser tests passed.
- Reviewed and refreshed 23 Web screenshot baselines for the new component preview spacing and centering. The first route run also caught an overlapping Calendar toolbar. The component now takes the available inline width in centered grid frames. Its focused visual and accessibility regression passed.
- The full `npm run release:a1-web:check` passed on the corrected candidate. It covered 31 pattern tests, 18 JSON tests, 54 service tests, 51 main browser tests and 24 isolated browser tests. All 293 release routes passed visual and blocking accessibility checks. Lint reported one existing Kitchen Sink story warning. The CSS gate passed.

## Production rollout

Both Web prerequisites were completed on Nov. 27. The production analytics schema check passed after the visit-context migration. The [A1-2806 migration](../../../apps/a1-web/supabase/migrations/20261127_a1_2806_figma_story_duplicates.sql) was rehearsed with rollback before application. All 662 Figma tickets remain. The 564 redundant tickets link to their canonical stories, leaving 98 canonical tickets. The unique index rejected a second canonical ticket in the rehearsal.

The Web, Labs and MCP drafts above were promoted to production. Both billboard configurators and the Calendar target-size check passed on A1 Web. Labs passed all 11 browser checks, covering all 93 template pages. MCP reported 0.6.0, returned both billboard contracts and React 0.35.0 setup, and stored and returned an exact starter-page snapshot.

The release workflow and main integration are tracked in [PR 62](https://github.com/nathandana/A1DesignSystem/pull/62).

The full hosted parity check found that MCP 0.6.0 returned both billboards through pattern discovery but omitted them from component discovery. MCP 0.6.1 adds both registry entries and checks every formal pattern during index generation. The corrected draft and production deploy `6b0a3c84af99c517bb7dec24` passed parity checks for all seven formal patterns.
