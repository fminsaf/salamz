-- Community discovery, memberships, and per-community discussions.
create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 3 and 60),
  description text not null default '' check (char_length(description) <= 240),
  location text check (location is null or char_length(location) <= 80),
  category text not null default 'Neighbourhood',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists communities_name_location_unique
  on public.communities (lower(name), coalesce(lower(location), ''));

create table if not exists public.community_memberships (
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'moderator', 'member')),
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

create index if not exists community_memberships_user_id_idx
  on public.community_memberships (user_id, joined_at desc);

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists community_posts_feed_idx
  on public.community_posts (community_id, created_at desc);

alter table public.communities enable row level security;
alter table public.community_memberships enable row level security;
alter table public.community_posts enable row level security;

drop policy if exists "Anyone can discover communities" on public.communities;
create policy "Anyone can discover communities"
  on public.communities for select to authenticated using (true);

drop policy if exists "Authenticated users can view memberships" on public.community_memberships;
create policy "Authenticated users can view memberships"
  on public.community_memberships for select to authenticated using (true);

drop policy if exists "Users can join public communities" on public.community_memberships;
create policy "Users can join public communities"
  on public.community_memberships for insert to authenticated
  with check (
    user_id = auth.uid()
    and role = 'member'
    and exists (
      select 1 from public.communities c
      where c.id = community_memberships.community_id
    )
  );

drop policy if exists "Users can leave communities they joined" on public.community_memberships;
create policy "Users can leave communities they joined"
  on public.community_memberships for delete to authenticated
  using (user_id = auth.uid() and role <> 'owner');

drop policy if exists "Members can read their community posts" on public.community_posts;
create policy "Members can read their community posts"
  on public.community_posts for select to authenticated
  using (
    exists (
      select 1 from public.community_memberships m
      where m.community_id = community_posts.community_id
        and m.user_id = auth.uid()
    )
  );

drop policy if exists "Members can publish community posts" on public.community_posts;
create policy "Members can publish community posts"
  on public.community_posts for insert to authenticated
  with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.community_memberships m
      where m.community_id = community_posts.community_id
        and m.user_id = auth.uid()
    )
  );

drop policy if exists "Authors can delete their own community posts" on public.community_posts;
create policy "Authors can delete their own community posts"
  on public.community_posts for delete to authenticated
  using (author_id = auth.uid());

create or replace function public.create_community(
  p_name text,
  p_description text default '',
  p_location text default null,
  p_category text default 'Neighbourhood'
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  new_community_id uuid;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to create a community.';
  end if;

  if char_length(trim(coalesce(p_name, ''))) not between 3 and 60 then
    raise exception 'Community names must be between 3 and 60 characters.';
  end if;

  insert into public.communities (name, description, location, category, created_by)
  values (
    trim(p_name),
    left(trim(coalesce(p_description, '')), 240),
    nullif(left(trim(coalesce(p_location, '')), 80), ''),
    coalesce(nullif(trim(p_category), ''), 'Neighbourhood'),
    auth.uid()
  )
  returning id into new_community_id;

  insert into public.community_memberships (community_id, user_id, role)
  values (new_community_id, auth.uid(), 'owner');

  return new_community_id;
end;
$$;

revoke all on function public.create_community(text, text, text, text) from public;
grant execute on function public.create_community(text, text, text, text) to authenticated;

grant select on public.communities to authenticated;
grant select, insert, delete on public.community_memberships to authenticated;
grant select, insert, delete on public.community_posts to authenticated;
