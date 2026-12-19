-- Post comments are visible only to members of the community that owns the post.
create table if not exists public.community_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists community_post_comments_post_created_idx
  on public.community_post_comments (post_id, created_at asc);

alter table public.community_post_comments enable row level security;

drop policy if exists "Community members can read post comments"
  on public.community_post_comments;
create policy "Community members can read post comments"
  on public.community_post_comments
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.community_posts p
      join public.community_memberships m
        on m.community_id = p.community_id
      where p.id = community_post_comments.post_id
        and m.user_id = auth.uid()
    )
  );

drop policy if exists "Community members can comment on posts"
  on public.community_post_comments;
create policy "Community members can comment on posts"
  on public.community_post_comments
  for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and exists (
      select 1
      from public.community_posts p
      join public.community_memberships m
        on m.community_id = p.community_id
      where p.id = community_post_comments.post_id
        and m.user_id = auth.uid()
    )
  );

drop policy if exists "Authors can delete their own post comments"
  on public.community_post_comments;
create policy "Authors can delete their own post comments"
  on public.community_post_comments
  for delete
  to authenticated
  using (author_id = auth.uid());

grant select, insert, delete on public.community_post_comments to authenticated;
