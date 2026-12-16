-- Membership records contain user IDs. The current client only needs each
-- authenticated user to read their own memberships; do not expose the full
-- membership directory to every signed-in user.
drop policy if exists "Authenticated users can view memberships"
  on public.community_memberships;

drop policy if exists "Users can view their own memberships"
  on public.community_memberships;

create policy "Users can view their own memberships"
  on public.community_memberships
  for select
  to authenticated
  using (user_id = auth.uid());
