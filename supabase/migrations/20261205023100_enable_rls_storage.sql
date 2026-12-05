create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid()) and role in ('moderator', 'admin')
  );
$$;

create or replace view public.public_profiles
with (security_barrier = true)
as
select id, username, avatar_url, avatar_type, avatar_attribution, avatar_alt_text, country_code, bio, level
from public.profiles;

grant select on public.public_profiles to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_moderator() to anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.plants enable row level security;
alter table public.plant_regions enable row level security;
alter table public.plant_companions enable row level security;
alter table public.experiences enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.favorites enable row level security;
alter table public.reports enable row level security;
alter table public.personal_calendar_events enable row level security;
alter table public.tips enable row level security;
alter table public.proverbs enable row level security;
alter table public.badges enable row level security;
alter table public.user_badges enable row level security;
alter table public.avatar_gallery enable row level security;
alter table public.media enable row level security;
alter table public.audit_log enable row level security;

create policy "Profiles are visible to their owner and moderators"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_moderator()));
create policy "Users create their own profile"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()) and role = 'user');
create policy "Users update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));
create policy "Admins delete profiles"
  on public.profiles for delete to authenticated
  using ((select public.is_admin()));

create policy "Approved plants are public"
  on public.plants for select to anon, authenticated
  using (status = 'approved' or proposed_by = (select auth.uid()) or (select public.is_moderator()));
create policy "Users propose plants"
  on public.plants for insert to authenticated
  with check (proposed_by = (select auth.uid()) and status = 'pending');
create policy "Authors edit pending plant proposals"
  on public.plants for update to authenticated
  using (proposed_by = (select auth.uid()) and status in ('pending', 'rejected'))
  with check (proposed_by = (select auth.uid()) or (select public.is_moderator()));
create policy "Moderators delete plants"
  on public.plants for delete to authenticated
  using ((select public.is_moderator()));

create policy "Plant regions follow plant visibility"
  on public.plant_regions for select to anon, authenticated
  using (
    exists (
      select 1 from public.plants p
      where p.id = plant_id
        and (p.status = 'approved' or p.proposed_by = (select auth.uid()) or (select public.is_moderator()))
    )
  );
create policy "Owners or moderators manage plant regions"
  on public.plant_regions for all to authenticated
  using (
    (select public.is_moderator()) or exists (
      select 1 from public.plants p where p.id = plant_id and p.proposed_by = (select auth.uid())
    )
  )
  with check (
    (select public.is_moderator()) or exists (
      select 1 from public.plants p where p.id = plant_id and p.proposed_by = (select auth.uid())
    )
  );

create policy "Plant companions follow plant visibility"
  on public.plant_companions for select to anon, authenticated
  using (
    exists (
      select 1 from public.plants p
      where p.id = plant_id
        and (p.status = 'approved' or p.proposed_by = (select auth.uid()) or (select public.is_moderator()))
    )
  );
create policy "Moderators manage plant companions"
  on public.plant_companions for all to authenticated
  using ((select public.is_moderator()))
  with check ((select public.is_moderator()));

create policy "Approved experiences are public"
  on public.experiences for select to anon, authenticated
  using (status = 'approved' or user_id = (select auth.uid()) or (select public.is_moderator()));
create policy "Users create experiences"
  on public.experiences for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Authors edit their experiences"
  on public.experiences for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_moderator()))
  with check (user_id = (select auth.uid()) or (select public.is_moderator()));
create policy "Authors or moderators delete experiences"
  on public.experiences for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_moderator()));

create policy "Approved comments are public"
  on public.comments for select to anon, authenticated
  using (
    (
      status = 'approved'
      and exists (
        select 1 from public.experiences e
        where e.id = experience_id and e.status = 'approved'
      )
    )
    or user_id = (select auth.uid())
    or (select public.is_moderator())
  );
create policy "Users create comments on visible experiences"
  on public.comments for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.experiences e
      where e.id = experience_id and (e.status = 'approved' or e.user_id = (select auth.uid()))
    )
  );
create policy "Authors edit their comments"
  on public.comments for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_moderator()))
  with check (user_id = (select auth.uid()) or (select public.is_moderator()));
create policy "Authors or moderators delete comments"
  on public.comments for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_moderator()));

create policy "Users see and manage their own reactions"
  on public.reactions for all to authenticated
  using (user_id = (select auth.uid()) or (select public.is_moderator()))
  with check (user_id = (select auth.uid()) or (select public.is_moderator()));

create policy "Users see and manage their own favorites"
  on public.favorites for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Reporters and moderators can view reports"
  on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_moderator()));
create policy "Users submit reports"
  on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'pending');
create policy "Moderators resolve reports"
  on public.reports for update to authenticated
  using ((select public.is_moderator()))
  with check ((select public.is_moderator()));
create policy "Admins delete reports"
  on public.reports for delete to authenticated
  using ((select public.is_admin()));

create policy "Calendar events are private to their owner"
  on public.personal_calendar_events for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Approved tips are public"
  on public.tips for select to anon, authenticated
  using (status = 'approved' or (select public.is_moderator()));
create policy "Moderators manage tips"
  on public.tips for all to authenticated
  using ((select public.is_moderator()))
  with check ((select public.is_moderator()));

create policy "Approved proverbs are public"
  on public.proverbs for select to anon, authenticated
  using (status = 'approved' or (select public.is_moderator()));
create policy "Moderators manage proverbs"
  on public.proverbs for all to authenticated
  using ((select public.is_moderator()))
  with check ((select public.is_moderator()));

create policy "Approved badges are public"
  on public.badges for select to anon, authenticated
  using (status = 'approved' or (select public.is_moderator()));
create policy "Moderators manage badges"
  on public.badges for all to authenticated
  using ((select public.is_moderator()))
  with check ((select public.is_moderator()));

create policy "Users see their own badges"
  on public.user_badges for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_moderator()));
create policy "Moderators award badges"
  on public.user_badges for insert to authenticated
  with check ((select public.is_moderator()));
create policy "Moderators revoke badges"
  on public.user_badges for delete to authenticated
  using ((select public.is_moderator()));

create policy "Approved avatars are public"
  on public.avatar_gallery for select to anon, authenticated
  using (status = 'approved' or (select public.is_moderator()));
create policy "Moderators manage avatars"
  on public.avatar_gallery for all to authenticated
  using ((select public.is_moderator()))
  with check ((select public.is_moderator()));

create policy "Approved media and owner media are visible"
  on public.media for select to anon, authenticated
  using (
    owner_id = (select auth.uid())
    or (select public.is_moderator())
    or (
      status = 'approved'
      and (
        (entity_type = 'experience' and exists (
          select 1 from public.experiences e
          where e.id = entity_id and e.status = 'approved'
        ))
        or (entity_type = 'plant' and exists (
          select 1 from public.plants p
          where p.id = entity_id and p.status = 'approved'
        ))
        or (entity_type = 'profile' and exists (
          select 1 from public.profiles p where p.id = entity_id
        ))
      )
    )
  );
create policy "Users add their own media"
  on public.media for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "Owners edit media metadata"
  on public.media for update to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_moderator()))
  with check (owner_id = (select auth.uid()) or (select public.is_moderator()));
create policy "Owners or moderators delete media"
  on public.media for delete to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_moderator()));

create policy "Only admins read audit logs"
  on public.audit_log for select to authenticated
  using ((select public.is_admin()));

create or replace function public.audit_admin_action()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_record jsonb;
  new_record jsonb;
begin
  old_record := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
  new_record := case when tg_op = 'DELETE' then null else to_jsonb(new) end;
  insert into public.audit_log (actor_id, action, table_name, record_id, old_data, new_data)
  values (
    (select auth.uid()),
    tg_op,
    tg_table_name,
    coalesce(new_record ->> 'id', old_record ->> 'id')::uuid,
    old_record,
    new_record
  );
  return coalesce(new, old);
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'plants', 'plant_regions', 'plant_companions', 'experiences',
    'comments', 'reports', 'tips', 'proverbs', 'badges', 'user_badges',
    'avatar_gallery', 'media'
  ]
  loop
    execute format(
      'create trigger audit_admin_mutations after insert or update or delete on public.%I for each row execute function public.audit_admin_action()',
      table_name
    );
  end loop;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('experience-photos', 'experience-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('plant-images', 'plant-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Users list only their own uploaded images"
  on storage.objects for select to authenticated
  using (
    bucket_id in ('avatars', 'experience-photos', 'plant-images')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Users upload images to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('avatars', 'experience-photos', 'plant-images')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Users update images in their own folder"
  on storage.objects for update to authenticated
  using (
    bucket_id in ('avatars', 'experience-photos', 'plant-images')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id in ('avatars', 'experience-photos', 'plant-images')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Users delete images in their own folder"
  on storage.objects for delete to authenticated
  using (
    bucket_id in ('avatars', 'experience-photos', 'plant-images')
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
  );
