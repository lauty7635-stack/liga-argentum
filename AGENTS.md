<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## League architecture
- Keep authenticated league pages under `_authenticated` and account forms public; the client gate prevents SSR session loops.
- Read and mutate league data with the generated Cloud client and RLS; roles in user_roles are the source of authority.
- Share league query options and invalidate the league key after every mutation so team rosters stay consistent.
- Parse CSV in the client-safe league module and reject the whole batch on invalid rows; constraints and RLS enforce writes in Cloud.
- Keep visual tokens and shared sports layout styles in styles.css for consistent desktop and mobile presentation.
- Team SELECT policies must require an assigned league role, while preserving cross-team reads for both league roles; authenticated accounts alone are not league membership.
- Market window SELECT must require an assigned admin or player role, because sign-in alone is not league membership; keep window changes admin-only.
- Keep tournament logic in `src/lib/tournaments.ts` and Fixture UI in `tournament-panel.tsx`; reuse league teams and private chat rather than duplicating them.
- Configure participants and generate tournament matches through admin-checked transactional functions; only `scheduled_at` is writable directly by match owners or admin, so result and fixture fields remain protected.
- Keep tournament selectors and the own-team filter in Fixture search parameters; invalidate tournament queries after every change so schedules and lists agree.

- Wrap text adjacent to icons, inputs or line breaks on public account screens in stable elements so visual-editor or translation text replacements cannot invalidate React sibling removals.

- Validate username/invitation registration in the auth lifecycle trigger, not only in the UI, so direct Auth calls cannot bypass league membership.
- Store invitation hashes in an RLS-locked settings table; expose only admin-authorized rotation and narrow registration checks.
- Serialize market operations and admin roster/budget changes with the same transaction lock; active auction reservations must never be spent by offers, reversals or admin edits.
- Keep auction settlement in a restricted database function, invoked on auction reads and by the database scheduler, so time and ownership are authoritative without an open client.
- Generate market news and private notices in transactional database operations; never publish pending offers or chat content.
