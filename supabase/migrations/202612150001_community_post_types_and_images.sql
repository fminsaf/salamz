alter table public.community_posts
  add column if not exists post_type text not null default 'regular',
  add column if not exists image_path text;

alter table public.community_posts
  drop constraint if exists community_posts_post_type_check;

alter table public.community_posts
  add constraint community_posts_post_type_check
  check (post_type in (
    'regular',
    'help_request',
    'help_offer',
    'lend',
    'borrow',
    'event'
  ));

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'community-post-images',
  'community-post-images',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Community members can view post images" on storage.objects;
create policy "Community members can view post images"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'community-post-images'
    and exists (
      select 1
      from public.community_memberships m
      where m.community_id::text = (storage.foldername(name))[1]
        and m.user_id = auth.uid()
    )
  );

drop policy if exists "Members can upload community post images" on storage.objects;
create policy "Members can upload community post images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'community-post-images'
    and (storage.foldername(name))[2] = auth.uid()::text
    and exists (
      select 1
      from public.community_memberships m
      where m.community_id::text = (storage.foldername(name))[1]
        and m.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete their community post images" on storage.objects;
create policy "Users can delete their community post images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'community-post-images'
    and (storage.foldername(name))[2] = auth.uid()::text
  );
