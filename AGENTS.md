<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture
- Responsible-user and stock-recipient inputs share optional name suggestions from sector users, current equipment owners and user history, querying only names with pagination; free text remains valid.
- Data access uses the browser Supabase client with RLS (authenticated team = full access) via shared queryOptions in src/lib/inventario.ts; keeps one source for query keys.
- User usage history (historico_usuarios) is maintained by DB triggers on equipamentos.usuario_responsavel; never write it from the app.
- Sector access credentials use owner-scoped RLS and authenticated server functions with AES-GCM encryption under a server-only key; never include credentials in reports, AI input, or list queries.
- The TI sector embeds the same stock view as the global stock page; status remains the single source for availability and stock creation defaults to stock status.
- Term PDFs capture the validated issuing user's display name (email fallback) at issuance; signed/link terms persist that identity in their data so later downloads preserve the original TI responsible.
- The Patrimônio equipment tab filters by status and stores its editable sending reason separately from general observations; batch sending PDFs read saved reasons without changing equipment status.
- Admin features (team list, password reset, admin toggle) go through SECURITY DEFINER DB functions that check has_role; works locally without the service key. Never check admin client-side.
- Permissions: roles admin/tecnico in user_roles (no role = read-only usuario); RLS on app tables allows SELECT to all, INSERT/UPDATE via pode_editar(), DELETE admin only. UI gating via usePapel is cosmetic.
- User creation/deletion uses supabaseAdmin in admin.functions.ts after has_role check; public signup is disabled.
- Remote term signing uses unguessable tokens on public.termos, read/signed only through SECURITY DEFINER functions granted to anon (/assinar/$token).

- Global search (Ctrl+K) lives in src/components/busca-global.tsx and reads only non-secret columns; never add passwords to search or the quick store card.
- Equipment with status "Enviado ao patrimônio" is shown only in the Patrimônio tab; generating the sending term stamps enviado_patrimonio_em/por (issuer display name) on the selected equipment.
