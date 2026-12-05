create extension if not exists pgcrypto with schema extensions;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 32),
  avatar_url text,
  avatar_attribution text check (avatar_attribution is null or char_length(avatar_attribution) <= 500),
  avatar_alt_text text check (avatar_alt_text is null or char_length(avatar_alt_text) <= 500),
  avatar_type text not null default 'gallery' check (avatar_type in ('upload', 'external', 'gallery')),
  avatar_source text check (avatar_source in ('upload', 'external')),
  country_code text check (country_code is null or country_code ~ '^[A-Z]{2}$'),
  bio text check (bio is null or char_length(bio) <= 500),
  latitude numeric(4, 1) check (latitude is null or latitude between -90 and 90),
  longitude numeric(4, 1) check (longitude is null or longitude between -180 and 180),
  hemisphere text check (hemisphere is null or hemisphere in ('north', 'south', 'tropical')),
  role text not null default 'user' check (role in ('user', 'moderator', 'admin')),
  level integer not null default 1 check (level > 0),
  suspended_at timestamptz,
  suspended_reason text,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.plants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  common_name text not null,
  scientific_name text,
  type text not null check (type in ('vegetable', 'fruit', 'herb', 'flower', 'tree', 'medicinal', 'ornamental', 'fungus')),
  description text,
  image_url text,
  image_alt_text text check (image_alt_text is null or char_length(image_alt_text) <= 500),
  image_source text check (image_source in ('upload', 'external')),
  attribution text,
  moon_phase_recommended text,
  sowing_depth_cm numeric(6, 2) check (sowing_depth_cm is null or sowing_depth_cm >= 0),
  spacing_cm numeric(6, 2) check (spacing_cm is null or spacing_cm >= 0),
  days_to_germinate integer check (days_to_germinate is null or days_to_germinate >= 0),
  days_to_harvest integer check (days_to_harvest is null or days_to_harvest >= 0),
  water text,
  light text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'hidden')),
  proposed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.plant_regions (
  id uuid primary key default gen_random_uuid(),
  plant_id uuid not null references public.plants(id) on delete cascade,
  climate_zone text not null default 'temperate',
  hemisphere text not null check (hemisphere in ('north', 'south', 'tropical')),
  sowing_months smallint[] not null default '{}'
    check (sowing_months <@ array[1,2,3,4,5,6,7,8,9,10,11,12]::smallint[]),
  harvest_months smallint[] not null default '{}'
    check (harvest_months <@ array[1,2,3,4,5,6,7,8,9,10,11,12]::smallint[]),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (plant_id, climate_zone, hemisphere)
);

create table public.plant_companions (
  id uuid primary key default gen_random_uuid(),
  plant_id uuid not null references public.plants(id) on delete cascade,
  companion_id uuid not null references public.plants(id) on delete cascade,
  relation text not null check (relation in ('friend', 'foe')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (plant_id, companion_id),
  check (plant_id <> companion_id)
);

create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plant_id uuid not null references public.plants(id) on delete restrict,
  title text not null check (char_length(title) between 3 and 160),
  body text not null check (char_length(body) between 1 and 10000),
  sown_at date not null,
  moon_phase_at_sowing text,
  moon_illumination smallint check (moon_illumination is null or moon_illumination between 0 and 100),
  country_code text check (country_code is null or country_code ~ '^[A-Z]{2}$'),
  region text check (region is null or char_length(region) <= 120),
  result text not null check (result in ('success', 'average', 'failure')),
  tips text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references public.experiences(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reactions (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references public.experiences(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null check (reaction in ('helpful', 'try')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (experience_id, user_id, reaction)
);

create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references public.experiences(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (experience_id, user_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('experience', 'comment', 'media', 'plant')),
  target_id uuid not null,
  reason text not null check (char_length(reason) between 3 and 1000),
  status text not null default 'pending' check (status in ('pending', 'resolved', 'dismissed')),
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.personal_calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plant_id uuid references public.plants(id) on delete set null,
  event_type text not null check (event_type in ('sow', 'water', 'harvest', 'other')),
  event_date date not null,
  notes text check (notes is null or char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tips (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  category text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.proverbs (
  id uuid primary key default gen_random_uuid(),
  saying text not null,
  culture text not null,
  source text,
  is_tradition boolean not null default true,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.badges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null,
  icon_url text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  badge_id uuid not null references public.badges(id) on delete cascade,
  awarded_by uuid references public.profiles(id) on delete set null,
  awarded_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, badge_id)
);

create table public.avatar_gallery (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  asset_url text not null,
  category text not null,
  status text not null default 'approved' check (status in ('pending', 'approved', 'rejected', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.media (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  entity_type text not null check (entity_type in ('profile', 'experience', 'plant')),
  entity_id uuid not null,
  url text not null,
  source text not null check (source in ('upload', 'external')),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  alt_text text check (alt_text is null or char_length(alt_text) <= 500),
  attribution text check (attribution is null or char_length(attribution) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  table_name text not null,
  record_id uuid,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_country_idx on public.profiles(country_code);
create index profiles_role_idx on public.profiles(role);
create index plants_status_type_idx on public.plants(status, type);
create index plant_regions_plant_hemisphere_idx on public.plant_regions(plant_id, hemisphere);
create index plant_companions_plant_idx on public.plant_companions(plant_id);
create index experiences_plant_status_date_idx on public.experiences(plant_id, status, sown_at desc);
create index experiences_country_status_idx on public.experiences(country_code, status);
create index experiences_user_date_idx on public.experiences(user_id, created_at desc);
create index comments_experience_status_idx on public.comments(experience_id, status);
create index reactions_experience_idx on public.reactions(experience_id);
create index favorites_user_date_idx on public.favorites(user_id, created_at desc);
create index reports_status_date_idx on public.reports(status, created_at desc);
create index personal_calendar_user_date_idx on public.personal_calendar_events(user_id, event_date);
create index user_badges_user_idx on public.user_badges(user_id);
create index media_entity_status_idx on public.media(entity_type, entity_id, status);
create index media_owner_date_idx on public.media(owner_id, created_at desc);
create index audit_log_actor_date_idx on public.audit_log(actor_id, created_at desc);
create unique index tips_title_category_unique on public.tips(title, category);
create unique index proverbs_saying_unique on public.proverbs(saying);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'plants', 'plant_regions', 'plant_companions', 'experiences',
    'comments', 'reactions', 'favorites', 'reports', 'personal_calendar_events',
    'tips', 'proverbs', 'badges', 'user_badges', 'avatar_gallery', 'media', 'audit_log'
  ]
  loop
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      table_name
    );
  end loop;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base_username text;
  final_username text;
begin
  base_username := lower(regexp_replace(
    coalesce(new.raw_user_meta_data ->> 'username', split_part(coalesce(new.email, 'grower'), '@', 1)),
    '[^a-z0-9_]+',
    '_',
    'g'
  ));
  base_username := trim(both '_' from base_username);
  if char_length(base_username) < 3 then
    base_username := 'grower';
  end if;
  base_username := left(base_username, 20);
  final_username := base_username;

  begin
    insert into public.profiles (id, username)
    values (new.id, final_username)
    on conflict (id) do nothing;
  exception when unique_violation then
    final_username := left(base_username, 15) || '_' || left(replace(new.id::text, '-', ''), 12);
    insert into public.profiles (id, username)
    values (new.id, final_username)
    on conflict (id) do nothing;
  end;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.set_experience_moon_phase()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  phase_fraction numeric;
begin
  phase_fraction := mod(
    mod((new.sown_at - date '2000-01-06')::numeric, 29.530588853) + 29.530588853,
    29.530588853
  ) / 29.530588853;

  new.moon_illumination := round(
    ((1 - cos(phase_fraction * 2 * pi())) / 2) * 100
  )::smallint;
  new.moon_phase_at_sowing := case
    when phase_fraction < 0.03 or phase_fraction >= 0.97 then 'new'
    when phase_fraction < 0.22 then 'waxing_crescent'
    when phase_fraction < 0.28 then 'first_quarter'
    when phase_fraction < 0.47 then 'waxing_gibbous'
    when phase_fraction < 0.53 then 'full'
    when phase_fraction < 0.72 then 'waning_gibbous'
    when phase_fraction < 0.78 then 'last_quarter'
    else 'waning_crescent'
  end;
  return new;
end;
$$;

create trigger set_experience_moon_phase
  before insert or update on public.experiences
  for each row execute function public.set_experience_moon_phase();

create or replace function public.assign_experience_moderation_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  approved_count integer;
begin
  select count(*) into approved_count
  from public.experiences
  where user_id = new.user_id and status = 'approved';

  new.status := case when approved_count < 3 then 'pending' else 'approved' end;
  return new;
end;
$$;

create trigger assign_experience_moderation_status
  before insert on public.experiences
  for each row execute function public.assign_experience_moderation_status();

create or replace function public.assign_media_moderation_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  approved_count integer;
begin
  if new.entity_type = 'experience' then
    select count(*) into approved_count
    from public.experiences
    where user_id = new.owner_id and status = 'approved';
    new.status := case when approved_count < 3 then 'pending' else 'approved' end;
  else
    new.status := 'approved';
  end if;
  return new;
end;
$$;

create trigger assign_media_moderation_status
  before insert on public.media
  for each row execute function public.assign_media_moderation_status();

create or replace function public.prevent_unprivileged_status_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not (select public.is_moderator()) then
    if to_jsonb(new) ? 'status'
      and to_jsonb(old) ->> 'status' is distinct from to_jsonb(new) ->> 'status' then
      new.status := old.status;
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_plant_status before update on public.plants
  for each row execute function public.prevent_unprivileged_status_change();
create trigger guard_experience_status before update on public.experiences
  for each row execute function public.prevent_unprivileged_status_change();
create trigger guard_comment_status before update on public.comments
  for each row execute function public.prevent_unprivileged_status_change();
create trigger guard_media_status before update on public.media
  for each row execute function public.prevent_unprivileged_status_change();

create or replace function public.guard_profile_privileged_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) = old.id and not (select public.is_admin()) then
    new.role := old.role;
    new.suspended_at := old.suspended_at;
    new.suspended_reason := old.suspended_reason;
  end if;
  return new;
end;
$$;

create trigger guard_profile_privileged_fields before update on public.profiles
  for each row execute function public.guard_profile_privileged_fields();
