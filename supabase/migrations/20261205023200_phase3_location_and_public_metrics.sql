alter table public.profiles
  add column if not exists city text check (city is null or char_length(city) <= 120),
  add column if not exists region text check (region is null or char_length(region) <= 120);

alter table public.profiles
  alter column latitude type numeric(5, 2) using latitude::numeric(5, 2),
  alter column longitude type numeric(6, 2) using longitude::numeric(6, 2);

create or replace function public.get_community_stats()
returns table (users bigint, experiences bigint, plants bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*) from public.profiles),
    (select count(*) from public.experiences where status = 'approved'),
    (select count(*) from public.plants where status = 'approved');
$$;

create or replace function public.get_public_experience_previews(max_results integer default 6)
returns table (
  id uuid,
  title text,
  body_preview text,
  plant_name text,
  result text,
  moon_phase_at_sowing text,
  moon_illumination smallint,
  image_url text,
  image_alt_text text,
  vote_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    e.id,
    e.title,
    left(e.body, 180),
    p.common_name,
    e.result,
    e.moon_phase_at_sowing,
    e.moon_illumination,
    photo.url,
    photo.alt_text,
    count(r.id)
  from public.experiences as e
  join public.plants as p on p.id = e.plant_id and p.status = 'approved'
  left join public.reactions as r on r.experience_id = e.id
  left join lateral (
    select m.url, m.alt_text
    from public.media as m
    where m.entity_type = 'experience'
      and m.entity_id = e.id
      and m.status = 'approved'
    order by m.created_at
    limit 1
  ) as photo on true
  where e.status = 'approved'
  group by e.id, p.common_name, photo.url, photo.alt_text
  order by count(r.id) desc, e.created_at desc
  limit greatest(1, least(coalesce(max_results, 6), 6));
$$;

revoke all on function public.get_community_stats() from public;
revoke all on function public.get_public_experience_previews(integer) from public;
grant execute on function public.get_community_stats() to anon, authenticated;
grant execute on function public.get_public_experience_previews(integer) to anon, authenticated;
