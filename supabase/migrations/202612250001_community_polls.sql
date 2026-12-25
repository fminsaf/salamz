create table if not exists public.community_polls (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  question text not null check (char_length(trim(question)) between 1 and 240),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (id, community_id),
  check (expires_at > created_at)
);

create index if not exists community_polls_community_created_idx
  on public.community_polls (community_id, created_at desc);

create table if not exists public.community_poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.community_polls(id) on delete cascade,
  label text not null check (char_length(trim(label)) between 1 and 100),
  created_at timestamptz not null default now(),
  unique (id, poll_id)
);

create index if not exists community_poll_options_poll_idx
  on public.community_poll_options (poll_id);

create table if not exists public.community_poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.community_polls(id) on delete cascade,
  option_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (poll_id, user_id),
  foreign key (option_id, poll_id)
    references public.community_poll_options(id, poll_id) on delete cascade
);

create index if not exists community_poll_votes_option_idx
  on public.community_poll_votes (option_id);

alter table public.community_polls enable row level security;
alter table public.community_poll_options enable row level security;
alter table public.community_poll_votes enable row level security;

create policy "Community members can view polls"
  on public.community_polls for select to authenticated
  using (exists (
    select 1 from public.community_memberships m
    where m.community_id = community_polls.community_id and m.user_id = auth.uid()
  ));

create policy "Community members can create polls"
  on public.community_polls for insert to authenticated
  with check (
    author_id = auth.uid()
    and expires_at > now()
    and exists (
      select 1 from public.community_memberships m
      where m.community_id = community_polls.community_id and m.user_id = auth.uid()
    )
  );

create policy "Poll authors can delete their polls"
  on public.community_polls for delete to authenticated
  using (author_id = auth.uid());

create policy "Community members can view poll options"
  on public.community_poll_options for select to authenticated
  using (exists (
    select 1 from public.community_polls p
    join public.community_memberships m on m.community_id = p.community_id
    where p.id = community_poll_options.poll_id and m.user_id = auth.uid()
  ));

create policy "Poll authors can add options"
  on public.community_poll_options for insert to authenticated
  with check (exists (
    select 1 from public.community_polls p
    where p.id = community_poll_options.poll_id
      and p.author_id = auth.uid()
      and p.expires_at > now()
  ));

create policy "Members can view poll votes"
  on public.community_poll_votes for select to authenticated
  using (exists (
    select 1 from public.community_polls p
    join public.community_memberships m on m.community_id = p.community_id
    where p.id = community_poll_votes.poll_id and m.user_id = auth.uid()
  ));

create policy "Members can vote once in open polls"
  on public.community_poll_votes for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.community_polls p
      join public.community_memberships m
        on m.community_id = p.community_id and m.user_id = auth.uid()
      join public.community_poll_options o
        on o.poll_id = p.id and o.id = community_poll_votes.option_id
      where p.id = community_poll_votes.poll_id
        and p.expires_at > now()
    )
  );

create or replace function public.cast_community_poll_vote(p_poll_id uuid, p_option_id uuid)
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to vote.';
  end if;

  insert into public.community_poll_votes (poll_id, option_id, user_id)
  select p.id, o.id, auth.uid()
  from public.community_polls p
  join public.community_poll_options o on o.poll_id = p.id and o.id = p_option_id
  join public.community_memberships m on m.community_id = p.community_id and m.user_id = auth.uid()
  where p.id = p_poll_id and p.expires_at > now();

  if not found then
    raise exception 'This poll is closed or the selected option is invalid.';
  end if;
exception
  when unique_violation then
    raise exception 'You have already voted in this poll.';
end;
$$;

revoke all on function public.cast_community_poll_vote(uuid, uuid) from public;
grant execute on function public.cast_community_poll_vote(uuid, uuid) to authenticated;

grant select, insert, delete on public.community_polls to authenticated;
grant select, insert on public.community_poll_options to authenticated;
grant select on public.community_poll_votes to authenticated;
