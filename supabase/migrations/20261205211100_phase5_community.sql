create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create table public.community_settings (
  setting_key text primary key,
  setting_value integer not null check (setting_value between 1 and 1000),
  updated_at timestamptz not null default now()
);

insert into public.community_settings (setting_key, setting_value)
values ('experience_trust_threshold', 3)
on conflict (setting_key) do nothing;

create trigger set_community_settings_updated_at
  before update on public.community_settings
  for each row execute function public.set_updated_at();

alter table public.community_settings enable row level security;
create policy "Moderators view community settings"
  on public.community_settings for select to authenticated
  using ((select public.is_moderator()));
create policy "Admins update community settings"
  on public.community_settings for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
grant select, update on public.community_settings to authenticated;
revoke update on public.community_settings from authenticated;
grant update (setting_value) on public.community_settings to authenticated;
create trigger audit_admin_mutations
  after insert or update or delete on public.community_settings
  for each row execute function public.audit_admin_action();

alter table public.experiences
  add column moderation_note text check (moderation_note is null or char_length(moderation_note) <= 1000),
  add column media_revision integer not null default 0 check (media_revision >= 0),
  add column search_text text not null default '';

alter table public.comments
  add column parent_id uuid references public.comments(id) on delete cascade,
  add column edited_at timestamptz;

alter table public.comments alter column status set default 'approved';

alter table public.favorites
  alter column experience_id drop not null,
  add column entity_type text not null default 'experience'
    check (entity_type in ('experience', 'plant')),
  add column plant_id uuid references public.plants(id) on delete cascade;

alter table public.reports
  add column reason_code text not null default 'other'
    check (reason_code in ('spam', 'harassment', 'misinformation', 'copyright', 'inappropriate', 'other')),
  add column note text check (note is null or char_length(note) <= 1000);

insert into public.favorites (user_id, experience_id, entity_type, plant_id, created_at)
select user_id, null, 'plant', plant_id, created_at
from public.plant_favorites
on conflict do nothing;

with duplicate_reports as (
  select
    id,
    row_number() over (
      partition by reporter_id, target_type, target_id
      order by created_at, id
    ) as duplicate_number
  from public.reports
)
delete from public.reports as report
using duplicate_reports
where report.id = duplicate_reports.id
  and duplicate_reports.duplicate_number > 1;

alter table public.favorites
  drop constraint if exists favorites_entity_check;
alter table public.favorites
  add constraint favorites_entity_check
  check (
    (entity_type = 'experience' and experience_id is not null and plant_id is null)
    or (entity_type = 'plant' and experience_id is null and plant_id is not null)
  );

create unique index if not exists favorites_user_plant_unique_idx
  on public.favorites(user_id, plant_id)
  where entity_type = 'plant';
create index if not exists experiences_status_created_id_idx
  on public.experiences(status, created_at desc, id desc);
create index if not exists experiences_status_country_created_idx
  on public.experiences(status, country_code, created_at desc);
create index if not exists experiences_status_phase_idx
  on public.experiences(status, moon_phase_at_sowing);
create index if not exists experiences_search_text_trgm_idx
  on public.experiences using gin (search_text extensions.gin_trgm_ops);
create index if not exists comments_parent_created_idx
  on public.comments(experience_id, parent_id, created_at);
create index if not exists comments_user_created_idx
  on public.comments(user_id, created_at desc);
create unique index if not exists reports_reporter_target_unique_idx
  on public.reports(reporter_id, target_type, target_id);
create index if not exists favorites_experience_user_idx
  on public.favorites(experience_id, user_id)
  where entity_type = 'experience';

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  notification_type text not null check (
    notification_type in (
      'comment',
      'reaction_helpful',
      'reaction_try',
      'experience_approved',
      'experience_rejected',
      'experience_hidden',
      'comment_hidden',
      'media_hidden'
    )
  ),
  entity_type text not null check (entity_type in ('experience', 'comment')),
  entity_id uuid not null,
  dedupe_key text not null unique,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

alter table public.notifications enable row level security;
create policy "Users read their notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Users update their notifications"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
grant select, update on public.notifications to authenticated;
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;
create index notifications_user_unread_idx
  on public.notifications(user_id, created_at desc)
  where read_at is null;

create or replace function public.normalize_community_search(input_text text)
returns text
language sql
immutable
strict
parallel safe
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, input_text));
$$;

create or replace function public.refresh_experience_search_text()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.search_text := public.normalize_community_search(new.title || ' ' || new.body);
  return new;
end;
$$;

create trigger refresh_experience_search_text
  before insert or update of title, body on public.experiences
  for each row execute function public.refresh_experience_search_text();

update public.experiences
set search_text = public.normalize_community_search(title || ' ' || body)
where search_text = '';

create or replace function public.assign_experience_moderation_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  approved_count integer;
  trust_threshold integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));

  select setting_value into trust_threshold
  from public.community_settings
  where setting_key = 'experience_trust_threshold';

  select count(*) into approved_count
  from public.experiences
  where user_id = new.user_id and status = 'approved';

  new.status := case
    when approved_count < coalesce(trust_threshold, 3) then 'pending'
    else 'approved'
  end;
  new.moderation_note := null;
  return new;
end;
$$;

create or replace function public.prevent_unprivileged_status_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not (select public.is_moderator()) then
    if tg_table_name = 'experiences' and old.user_id = (select auth.uid()) then
      if old.title is distinct from new.title
        or old.body is distinct from new.body
        or old.plant_id is distinct from new.plant_id
        or old.sown_at is distinct from new.sown_at
        or old.result is distinct from new.result
        or old.tips is distinct from new.tips
        or old.country_code is distinct from new.country_code
        or old.region is distinct from new.region
        or old.media_revision is distinct from new.media_revision then
        new.status := 'pending';
        new.moderation_note := null;
      else
        new.status := old.status;
        new.moderation_note := old.moderation_note;
      end if;
    elsif to_jsonb(new) ? 'status'
      and to_jsonb(old) ->> 'status' is distinct from to_jsonb(new) ->> 'status' then
      new.status := old.status;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.validate_community_experience()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.sown_at > current_date then
    raise exception 'Sowing date cannot be in the future' using errcode = '22007';
  end if;
  return new;
end;
$$;

create trigger validate_community_experience
  before insert or update on public.experiences
  for each row execute function public.validate_community_experience();

create or replace function public.validate_community_comment()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  parent_comment public.comments%rowtype;
begin
  new.body := btrim(regexp_replace(new.body, '<[^>]*>', '', 'g'));
  if char_length(new.body) not between 1 and 4000 then
    raise exception 'Comment must contain between 1 and 4000 characters' using errcode = '22023';
  end if;

  if tg_op = 'INSERT' then
    new.status := 'approved';
  elsif new.body is distinct from old.body then
    new.edited_at := now();
  end if;

  if new.parent_id is not null then
    select * into parent_comment
    from public.comments
    where id = new.parent_id;

    if not found
      or parent_comment.parent_id is not null
      or parent_comment.experience_id <> new.experience_id
      or parent_comment.status <> 'approved' then
      raise exception 'Replies must reference a visible top-level comment in the same experience'
        using errcode = '22023';
    end if;
  end if;
  return new;
end;
$$;

create trigger validate_community_comment
  before insert or update on public.comments
  for each row execute function public.validate_community_comment();

create or replace function public.enforce_community_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid;
  action_limit integer;
  action_window interval;
  action_count integer;
begin
  actor_id := coalesce(
    (to_jsonb(new) ->> 'reporter_id')::uuid,
    (to_jsonb(new) ->> 'user_id')::uuid
  );

  if tg_table_name = 'comments' then
    action_limit := 5;
    action_window := interval '1 minute';
  elsif tg_table_name = 'experiences' then
    action_limit := 3;
    action_window := interval '1 hour';
  else
    action_limit := 10;
    action_window := interval '1 hour';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(tg_table_name || ':' || actor_id::text, 0)
  );

  if tg_table_name = 'comments' then
    select count(*) into action_count
    from public.comments
    where user_id = actor_id and created_at > now() - action_window;
  elsif tg_table_name = 'experiences' then
    select count(*) into action_count
    from public.experiences
    where user_id = actor_id and created_at > now() - action_window;
  else
    select count(*) into action_count
    from public.reports
    where reporter_id = actor_id and created_at > now() - action_window;
  end if;

  if action_count >= action_limit then
    raise exception 'Community rate limit exceeded' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger rate_limit_community_experiences
  before insert on public.experiences
  for each row execute function public.enforce_community_rate_limit();
create trigger rate_limit_community_comments
  before insert on public.comments
  for each row execute function public.enforce_community_rate_limit();
create trigger rate_limit_community_reports
  before insert on public.reports
  for each row execute function public.enforce_community_rate_limit();

create or replace function public.validate_community_report()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  target_status text;
begin
  if new.reason_code not in ('spam', 'harassment', 'misinformation', 'copyright', 'inappropriate', 'other') then
    raise exception 'Invalid report reason' using errcode = '22023';
  end if;

  if new.target_type = 'experience' then
    select status into target_status from public.experiences where id = new.target_id;
  elsif new.target_type = 'comment' then
    select status into target_status from public.comments where id = new.target_id;
  elsif new.target_type = 'media' then
    select status into target_status from public.media where id = new.target_id;
  else
    select status into target_status from public.plants where id = new.target_id;
  end if;

  if target_status is distinct from 'approved' then
    raise exception 'Only approved community content can be reported' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger validate_community_report
  before insert on public.reports
  for each row execute function public.validate_community_report();

create or replace function public.save_community_experience(
  p_experience_id uuid,
  p_plant_id uuid,
  p_title text,
  p_body text,
  p_sown_at date,
  p_result text,
  p_tips text,
  p_country_code text,
  p_region text,
  p_media jsonb
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  actor_user_id uuid := (select auth.uid());
  experience_id uuid;
  item jsonb;
  image_source text;
  image_url text;
  existing_media jsonb := '[]'::jsonb;
  requested_media jsonb := '[]'::jsonb;
  media_changed boolean := true;
  experience_content_changed boolean;
begin
  if actor_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_media is null or jsonb_typeof(p_media) <> 'array' then
    raise exception 'At most six images are allowed' using errcode = '22023';
  end if;
  if jsonb_array_length(p_media) > 6 then
    raise exception 'At most six images are allowed' using errcode = '22023';
  end if;
  if p_sown_at > current_date then
    raise exception 'Sowing date cannot be in the future' using errcode = '22007';
  end if;
  if not exists (
    select 1 from public.plants
    where id = p_plant_id and status = 'approved'
  ) then
    raise exception 'An approved plant is required' using errcode = '22023';
  end if;

  if p_experience_id is null then
    insert into public.experiences (
      user_id, plant_id, title, body, sown_at, result, tips, country_code, region
    )
    values (
      actor_user_id, p_plant_id, p_title, p_body, p_sown_at, p_result, p_tips, p_country_code, p_region
    )
    returning id into experience_id;
  else
    if not exists (
      select 1
      from public.experiences as current_experience
      where current_experience.id = p_experience_id
        and current_experience.user_id = actor_user_id
    ) then
      raise exception 'Experience not found or not editable' using errcode = '42501';
    end if;

    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'url', media.url,
          'source', media.source,
          'altText', media.alt_text,
          'attribution', media.attribution
        )
        order by media.url, media.source, media.alt_text, media.attribution
      ),
      '[]'::jsonb
    )
    into existing_media
    from public.media as media
    where media.entity_type = 'experience'
      and media.entity_id = p_experience_id
      and media.owner_id = actor_user_id;
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'url', incoming.value ->> 'url',
          'source', incoming.value ->> 'source',
          'altText', incoming.value -> 'altText',
          'attribution', incoming.value -> 'attribution'
        )
        order by
          incoming.value ->> 'url',
          incoming.value ->> 'source',
          incoming.value -> 'altText',
          incoming.value -> 'attribution'
      ),
      '[]'::jsonb
    )
    into requested_media
    from jsonb_array_elements(p_media) as incoming(value);
    media_changed := existing_media is distinct from requested_media;

    select exists (
      select 1
      from public.experiences as current_experience
      where current_experience.id = p_experience_id
        and current_experience.user_id = actor_user_id
        and (
          current_experience.plant_id is distinct from p_plant_id
          or current_experience.title is distinct from p_title
          or current_experience.body is distinct from p_body
          or current_experience.sown_at is distinct from p_sown_at
          or current_experience.result is distinct from p_result
          or current_experience.tips is distinct from p_tips
          or current_experience.country_code is distinct from p_country_code
          or current_experience.region is distinct from p_region
        )
    )
    into experience_content_changed;

    if not experience_content_changed and not media_changed then
      return p_experience_id;
    end if;

    update public.experiences
    set plant_id = p_plant_id,
        title = p_title,
        body = p_body,
        sown_at = p_sown_at,
        result = p_result,
        tips = p_tips,
        country_code = p_country_code,
        region = p_region,
        media_revision = media_revision + case when media_changed then 1 else 0 end
    where id = p_experience_id and user_id = actor_user_id
    returning id into experience_id;
    if experience_id is null then
      raise exception 'Experience not found or not editable' using errcode = '42501';
    end if;

    if media_changed then
      delete from public.media
      where entity_type = 'experience'
        and entity_id = experience_id
        and media.owner_id = actor_user_id;
    end if;
  end if;

  if p_experience_id is null or media_changed then
    for item in select value from jsonb_array_elements(p_media)
    loop
    image_source := item ->> 'source';
    image_url := item ->> 'url';
    if image_source is null
      or image_source not in ('upload', 'external')
      or image_url is null
      or char_length(image_url) > 2048
      or (image_source = 'external' and image_url !~* '^https://')
      or (
        image_source = 'upload'
        and image_url !~* '^https://'
        and image_url !~* '^http://(localhost|127\.0\.0\.1|\[::1\])(:[0-9]+)?(/|$)'
      )
      or char_length(coalesce(item ->> 'altText', '')) > 500
      or char_length(coalesce(item ->> 'attribution', '')) > 500 then
      raise exception 'Invalid experience image' using errcode = '22023';
    end if;

    insert into public.media (
      owner_id, entity_type, entity_id, url, source, alt_text, attribution
    )
    values (
      actor_user_id,
      'experience',
      experience_id,
      image_url,
      image_source,
      nullif(item ->> 'altText', ''),
      nullif(item ->> 'attribution', '')
    );
    end loop;
  end if;

  return experience_id;
end;
$$;

revoke all on function public.save_community_experience(uuid, uuid, text, text, date, text, text, text, text, jsonb) from public;
grant execute on function public.save_community_experience(uuid, uuid, text, text, date, text, text, text, text, jsonb) to authenticated;

create or replace function public.get_community_feed(
  p_limit integer default 20,
  p_offset integer default 0,
  p_sort text default 'recent',
  p_plant_id uuid default null,
  p_plant_type text default null,
  p_season text default null,
  p_hemisphere text default 'north',
  p_phase text default null,
  p_country_code text default null,
  p_climate text default null,
  p_result text default null,
  p_near_country text default null,
  p_favorites_only boolean default false,
  p_search text default null
)
returns table (
  id uuid,
  user_id uuid,
  username text,
  avatar_url text,
  avatar_alt_text text,
  plant_id uuid,
  plant_slug text,
  plant_name text,
  plant_type text,
  title text,
  body text,
  sown_at date,
  result text,
  moon_phase_at_sowing text,
  moon_illumination smallint,
  country_code text,
  region text,
  created_at timestamptz,
  image_url text,
  image_alt_text text,
  image_attribution text,
  helpful_count bigint,
  try_count bigint,
  comment_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with feed as (
    select
      experience.id,
      experience.user_id,
      profile.username,
      profile.avatar_url,
      profile.avatar_alt_text,
      experience.plant_id,
      plant.slug as plant_slug,
      plant.common_name as plant_name,
      plant.type as plant_type,
      experience.title,
      case
        when (select auth.uid()) is null then left(experience.body, 240)
        else experience.body
      end as body,
      experience.sown_at,
      experience.result,
      experience.moon_phase_at_sowing,
      experience.moon_illumination,
      experience.country_code,
      experience.region,
      experience.created_at,
      photo.url as image_url,
      photo.alt_text as image_alt_text,
      photo.attribution as image_attribution,
      coalesce(reaction_counts.helpful_count, 0)::bigint as helpful_count,
      coalesce(reaction_counts.try_count, 0)::bigint as try_count,
      coalesce(comment_counts.comment_count, 0)::bigint as comment_count
    from public.experiences as experience
    join public.plants as plant on plant.id = experience.plant_id
    left join public.public_profiles as profile on profile.id = experience.user_id
    left join lateral (
      select media.url, media.alt_text, media.attribution
      from public.media as media
      where media.entity_type = 'experience'
        and media.entity_id = experience.id
        and media.status = 'approved'
      order by media.created_at, media.id
      limit 1
    ) as photo on true
    left join lateral (
      select
        count(*) filter (where reaction.reaction = 'helpful') as helpful_count,
        count(*) filter (where reaction.reaction = 'try') as try_count
      from public.reactions as reaction
      where reaction.experience_id = experience.id
    ) as reaction_counts on true
    left join lateral (
      select count(*) as comment_count
      from public.comments as comment
      where comment.experience_id = experience.id
        and comment.status in ('approved', 'hidden')
    ) as comment_counts on true
    where experience.status = 'approved'
      and plant.status = 'approved'
      and (p_plant_id is null or experience.plant_id = p_plant_id)
      and (p_plant_type is null or plant.type = p_plant_type)
      and (p_phase is null or experience.moon_phase_at_sowing = p_phase)
      and (p_country_code is null or experience.country_code = p_country_code)
      and (p_result is null or experience.result = p_result)
      and (p_near_country is null or experience.country_code = p_near_country)
      and (
        p_climate is null or exists (
          select 1 from public.plant_regions as region
          where region.plant_id = plant.id and region.climate_zone = p_climate
        )
      )
      and (
        p_season is null
        or p_season = 'tropical'
        or (
          p_hemisphere = 'north'
          and (
            (p_season = 'spring' and extract(month from experience.sown_at) between 3 and 5)
            or (p_season = 'summer' and extract(month from experience.sown_at) between 6 and 8)
            or (p_season = 'autumn' and extract(month from experience.sown_at) between 9 and 11)
            or (p_season = 'winter' and extract(month from experience.sown_at) in (12, 1, 2))
          )
        )
        or (
          p_hemisphere = 'south'
          and (
            (p_season = 'spring' and extract(month from experience.sown_at) between 9 and 11)
            or (p_season = 'summer' and extract(month from experience.sown_at) in (12, 1, 2))
            or (p_season = 'autumn' and extract(month from experience.sown_at) between 3 and 5)
            or (p_season = 'winter' and extract(month from experience.sown_at) between 6 and 8)
          )
        )
      )
      and (
        p_search is null
        or experience.search_text like '%' || public.normalize_community_search(p_search) || '%' escape '\'
      )
      and (
        not p_favorites_only
        or exists (
          select 1 from public.favorites as favorite
          where favorite.user_id = (select auth.uid())
            and favorite.entity_type = 'experience'
            and favorite.experience_id = experience.id
        )
      )
  )
  select
    feed.id, feed.user_id, feed.username, feed.avatar_url, feed.avatar_alt_text,
    feed.plant_id, feed.plant_slug, feed.plant_name, feed.plant_type, feed.title,
    feed.body, feed.sown_at, feed.result, feed.moon_phase_at_sowing,
    feed.moon_illumination, feed.country_code, feed.region, feed.created_at,
    feed.image_url, feed.image_alt_text, feed.image_attribution, feed.helpful_count,
    feed.try_count, feed.comment_count
  from feed
  order by
    case when p_sort = 'helpful' then feed.helpful_count end desc nulls last,
    case when p_sort = 'comments' then feed.comment_count end desc nulls last,
    feed.created_at desc,
    feed.id desc
  limit least(greatest(coalesce(p_limit, 20), 1), 50)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

create or replace function public.get_experience_comments(
  p_experience_id uuid,
  p_offset integer default 0,
  p_limit integer default 30
)
returns table (
  id uuid,
  experience_id uuid,
  user_id uuid,
  username text,
  avatar_url text,
  body text,
  status text,
  parent_id uuid,
  created_at timestamptz,
  edited_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    comment.id,
    comment.experience_id,
    comment.user_id,
    profile.username,
    profile.avatar_url,
    case
      when comment.status = 'hidden' and not (select public.is_moderator())
        then null::text
      else comment.body
    end as body,
    comment.status,
    comment.parent_id,
    comment.created_at,
    comment.edited_at
  from public.comments as comment
  join public.experiences as experience on experience.id = comment.experience_id
  left join public.public_profiles as profile on profile.id = comment.user_id
  where comment.experience_id = p_experience_id
    and (select auth.uid()) is not null
    and (experience.status = 'approved' or experience.user_id = (select auth.uid()) or (select public.is_moderator()))
    and (
      comment.status in ('approved', 'hidden')
      or comment.user_id = (select auth.uid())
      or (select public.is_moderator())
    )
  order by comment.created_at, comment.id
  limit least(greatest(coalesce(p_limit, 30), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

create or replace function public.get_experience_interaction_counts(p_experience_id uuid)
returns table (helpful_count bigint, try_count bigint, comment_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*) from public.reactions where experience_id = experience.id and reaction = 'helpful'),
    (select count(*) from public.reactions where experience_id = experience.id and reaction = 'try'),
    (select count(*) from public.comments where experience_id = experience.id and status in ('approved', 'hidden'))
  from public.experiences as experience
  where experience.id = p_experience_id
    and (
      experience.status = 'approved'
      or experience.user_id = (select auth.uid())
      or (select public.is_moderator())
    );
$$;

create or replace function public.get_public_plant_moon_stats(p_plant_id uuid)
returns table (moon_phase_at_sowing text, total_count bigint, success_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    experience.moon_phase_at_sowing,
    count(*)::bigint,
    count(*) filter (where experience.result = 'success')::bigint
  from public.experiences as experience
  join public.plants as plant on plant.id = experience.plant_id
  where experience.plant_id = p_plant_id
    and experience.status = 'approved'
    and plant.status = 'approved'
    and experience.moon_phase_at_sowing is not null
  group by experience.moon_phase_at_sowing;
$$;

create or replace function public.create_community_notification(
  recipient_id uuid,
  sender_id uuid,
  event_type text,
  content_type text,
  content_id uuid,
  unique_key text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if recipient_id is null or sender_id is null or recipient_id = sender_id then
    return;
  end if;
  insert into public.notifications (
    user_id, actor_id, notification_type, entity_type, entity_id, dedupe_key
  )
  values (recipient_id, sender_id, event_type, content_type, content_id, unique_key)
  on conflict (dedupe_key) do nothing;
end;
$$;

create or replace function public.notify_community_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  experience_owner uuid;
begin
  if tg_table_name = 'comments' and tg_op = 'INSERT' then
    select user_id into experience_owner
    from public.experiences where id = new.experience_id;
    perform public.create_community_notification(
      experience_owner, new.user_id, 'comment', 'experience', new.experience_id,
      'comment:' || new.id::text
    );
  elsif tg_table_name = 'reactions' and tg_op = 'INSERT' then
    select user_id into experience_owner
    from public.experiences where id = new.experience_id;
    perform public.create_community_notification(
      experience_owner,
      new.user_id,
      case when new.reaction = 'helpful' then 'reaction_helpful' else 'reaction_try' end,
      'experience',
      new.experience_id,
      'reaction:' || new.experience_id::text || ':' || new.user_id::text || ':' || new.reaction
    );
  elsif tg_table_name = 'experiences' and tg_op = 'UPDATE'
    and old.status is distinct from new.status
    and new.status in ('approved', 'rejected', 'hidden') then
    perform public.create_community_notification(
      new.user_id,
      (select auth.uid()),
      case
        when new.status = 'approved' then 'experience_approved'
        when new.status = 'rejected' then 'experience_rejected'
        else 'experience_hidden'
      end,
      'experience',
      new.id,
      'experience-status:' || new.id::text || ':' || new.status
    );
  elsif tg_table_name = 'comments' and tg_op = 'UPDATE'
    and old.status is distinct from new.status
    and new.status = 'hidden' then
    perform public.create_community_notification(
      new.user_id, (select auth.uid()), 'comment_hidden', 'comment', new.id,
      'comment-hidden:' || new.id::text
    );
  elsif tg_table_name = 'media' and tg_op = 'UPDATE'
    and old.status is distinct from new.status
    and new.status = 'hidden'
    and new.entity_type = 'experience' then
    perform public.create_community_notification(
      new.owner_id,
      (select auth.uid()),
      'media_hidden',
      'experience',
      new.entity_id,
      'media-hidden:' || new.id::text
    );
  end if;
  return coalesce(new, old);
end;
$$;

revoke all on function public.enforce_community_rate_limit() from public, anon, authenticated;
revoke all on function public.notify_community_activity() from public, anon, authenticated;
revoke all on function public.create_community_notification(uuid, uuid, text, text, uuid, text) from public, anon, authenticated;

create trigger notify_new_community_comments
  after insert on public.comments
  for each row execute function public.notify_community_activity();
create trigger notify_new_community_reactions
  after insert on public.reactions
  for each row execute function public.notify_community_activity();
create trigger notify_community_experience_status
  after update of status on public.experiences
  for each row execute function public.notify_community_activity();
create trigger notify_community_comment_status
  after update of status on public.comments
  for each row execute function public.notify_community_activity();
create trigger notify_community_media_status
  after update of status on public.media
  for each row execute function public.notify_community_activity();

drop policy if exists "Approved comments are public" on public.comments;
drop policy if exists "Users create comments on visible experiences" on public.comments;
drop policy if exists "Authors edit their comments" on public.comments;
drop policy if exists "Authors or moderators delete comments" on public.comments;
create policy "Comment rows are private except to their author and moderators"
  on public.comments for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_moderator()));
create policy "Users comment on approved experiences"
  on public.comments for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.experiences
      where id = experience_id and status = 'approved'
    )
  );
create policy "Authors edit their visible comments"
  on public.comments for update to authenticated
  using (
    (user_id = (select auth.uid()) and status <> 'hidden')
    or (select public.is_moderator())
  )
  with check (user_id = (select auth.uid()) or (select public.is_moderator()));
create policy "Authors or moderators delete comments"
  on public.comments for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_moderator()));

drop policy if exists "Users see and manage their own reactions" on public.reactions;
create policy "Users read their own reactions"
  on public.reactions for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Users react to approved experiences"
  on public.reactions for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.experiences
      where id = experience_id and status = 'approved'
    )
  );
create policy "Users remove their own reactions"
  on public.reactions for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users see and manage their own favorites" on public.favorites;
create policy "Users read their own favorites"
  on public.favorites for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Users save approved content"
  on public.favorites for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      (entity_type = 'experience' and exists (
        select 1 from public.experiences
        where id = experience_id and status = 'approved'
      ))
      or (entity_type = 'plant' and exists (
        select 1 from public.plants
        where id = plant_id and status = 'approved'
      ))
    )
  );
create policy "Users remove their own favorites"
  on public.favorites for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "Public can read approved user badges"
  on public.user_badges for select to anon, authenticated
  using (
    exists (
      select 1 from public.public_profiles
      where public_profiles.id = user_id
    )
    and exists (
      select 1 from public.badges
      where badges.id = badge_id and badges.status = 'approved'
    )
  );

grant execute on function public.get_community_feed(integer, integer, text, uuid, text, text, text, text, text, text, text, text, boolean, text) to anon, authenticated;
revoke all on function public.get_experience_comments(uuid, integer, integer) from public, anon;
grant execute on function public.get_experience_comments(uuid, integer, integer) to authenticated;
grant execute on function public.get_experience_interaction_counts(uuid) to anon, authenticated;
grant execute on function public.get_public_plant_moon_stats(uuid) to anon, authenticated;

comment on function public.get_community_feed(integer, integer, text, uuid, text, text, text, text, text, text, text, text, boolean, text)
  is 'Returns a paginated feed of approved experiences and aggregate interaction counts only.';
comment on function public.get_experience_comments(uuid, integer, integer)
  is 'Returns visible comments and redacts the body of comments hidden by moderators.';
comment on function public.get_public_plant_moon_stats(uuid)
  is 'Returns aggregate success counts by lunar phase for approved experiences only.';
