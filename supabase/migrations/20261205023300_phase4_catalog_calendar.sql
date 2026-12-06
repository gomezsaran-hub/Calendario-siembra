alter table public.plants
  add column if not exists soil_type text
    check (soil_type is null or char_length(soil_type) <= 300),
  add column if not exists common_pests text[] not null default '{}'
    check (cardinality(common_pests) <= 24),
  add column if not exists alternative_names text[] not null default '{}'
    check (cardinality(alternative_names) <= 24),
  add column if not exists moon_group text not null default 'general'
    check (moon_group in ('leaf', 'fruit', 'root', 'flower', 'general'));

alter table public.plant_regions
  add column if not exists sowing_seasons text[] not null default '{}'
    check (sowing_seasons <@ array['dry', 'rainy']::text[]),
  add column if not exists harvest_seasons text[] not null default '{}'
    check (harvest_seasons <@ array['dry', 'rainy']::text[]);

alter table public.personal_calendar_events
  add column if not exists completed boolean not null default false,
  add column if not exists repeat_every_days integer
    check (repeat_every_days is null or repeat_every_days between 1 and 3650),
  add column if not exists repeat_until date
    check (repeat_until is null or repeat_until >= event_date);

alter table public.personal_calendar_events
  drop constraint if exists personal_calendar_events_event_type_check;

alter table public.personal_calendar_events
  add constraint personal_calendar_events_event_type_check
    check (event_type in ('sow', 'water', 'transplant', 'fertilize', 'harvest', 'other')),
  add constraint personal_calendar_events_repeat_until_check
    check (repeat_until is null or repeat_every_days is not null);

create table public.plant_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plant_id uuid not null references public.plants(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, plant_id)
);

create table public.plant_edit_proposals (
  id uuid primary key default gen_random_uuid(),
  plant_id uuid not null references public.plants(id) on delete cascade,
  proposed_by uuid not null references public.profiles(id) on delete cascade,
  proposed_changes jsonb not null
    check (
      jsonb_typeof(proposed_changes) = 'object'
      and octet_length(proposed_changes::text) <= 20000
      and (
        not (proposed_changes ? 'common_pests')
        or (
          case
            when jsonb_typeof(proposed_changes -> 'common_pests') = 'array'
              then jsonb_array_length(proposed_changes -> 'common_pests') <= 24
            else false
          end
        )
      )
      and (
        not (proposed_changes ? 'alternative_names')
        or (
          case
            when jsonb_typeof(proposed_changes -> 'alternative_names') = 'array'
              then jsonb_array_length(proposed_changes -> 'alternative_names') <= 24
            else false
          end
        )
      )
    ),
  note text check (note is null or char_length(note) <= 2000),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index plants_alternative_names_gin_idx
  on public.plants using gin (alternative_names);
create index plants_moon_group_idx on public.plants(moon_group);
create index plant_regions_climate_hemisphere_idx
  on public.plant_regions(climate_zone, hemisphere);
create index plant_regions_sowing_months_gin_idx
  on public.plant_regions using gin (sowing_months);
create index personal_calendar_user_type_date_idx
  on public.personal_calendar_events(user_id, event_type, event_date);
create index plant_edit_proposals_status_date_idx
  on public.plant_edit_proposals(status, created_at);
create index plant_edit_proposals_owner_date_idx
  on public.plant_edit_proposals(proposed_by, created_at desc);
create index plant_favorites_plant_idx on public.plant_favorites(plant_id);

create trigger set_updated_at before update on public.plant_edit_proposals
  for each row execute function public.set_updated_at();

alter table public.plant_favorites enable row level security;
alter table public.plant_edit_proposals enable row level security;

create policy "Users manage their own plant favorites"
  on public.plant_favorites for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.plants
      where id = plant_id and status = 'approved'
    )
  );

create policy "Authors and moderators view plant edit proposals"
  on public.plant_edit_proposals for select to authenticated
  using (proposed_by = (select auth.uid()) or (select public.is_moderator()));
create policy "Users submit plant edit proposals"
  on public.plant_edit_proposals for insert to authenticated
  with check (
    proposed_by = (select auth.uid())
    and status = 'pending'
    and exists (
      select 1 from public.plants
      where id = plant_id and status = 'approved'
    )
  );
create policy "Moderators review plant edit proposals"
  on public.plant_edit_proposals for update to authenticated
  using ((select public.is_moderator()))
  with check ((select public.is_moderator()));
create policy "Authors remove pending proposals"
  on public.plant_edit_proposals for delete to authenticated
  using (
    (proposed_by = (select auth.uid()) and status = 'pending')
    or (select public.is_moderator())
  );

grant select, insert, delete on public.plant_favorites to authenticated;
grant select, insert, update, delete on public.plant_edit_proposals to authenticated;

create trigger audit_plant_edit_proposals
  after insert or update or delete on public.plant_edit_proposals
  for each row execute function public.audit_admin_action();

create or replace function public.review_plant_edit_proposal(
  p_proposal_id uuid,
  p_approve boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  proposal public.plant_edit_proposals%rowtype;
begin
  if not (select public.is_moderator()) then
    raise exception 'Moderator access required' using errcode = '42501';
  end if;

  select * into proposal
  from public.plant_edit_proposals
  where id = p_proposal_id
  for update;

  if not found then
    raise exception 'Plant edit proposal not found' using errcode = 'P0002';
  end if;
  if proposal.status <> 'pending' then
    raise exception 'Plant edit proposal has already been reviewed' using errcode = '55000';
  end if;

  if p_approve then
    update public.plants as plant
    set common_name = coalesce(proposal.proposed_changes ->> 'common_name', plant.common_name),
        scientific_name = case
          when proposal.proposed_changes ? 'scientific_name'
            then nullif(proposal.proposed_changes ->> 'scientific_name', '')
          else plant.scientific_name
        end,
        type = coalesce(proposal.proposed_changes ->> 'type', plant.type),
        description = case
          when proposal.proposed_changes ? 'description'
            then nullif(proposal.proposed_changes ->> 'description', '')
          else plant.description
        end,
        image_url = case
          when proposal.proposed_changes ? 'image_url'
            then nullif(proposal.proposed_changes ->> 'image_url', '')
          else plant.image_url
        end,
        image_source = case
          when proposal.proposed_changes ? 'image_source'
            then nullif(proposal.proposed_changes ->> 'image_source', '')
          else plant.image_source
        end,
        image_alt_text = case
          when proposal.proposed_changes ? 'image_alt_text'
            then nullif(proposal.proposed_changes ->> 'image_alt_text', '')
          else plant.image_alt_text
        end,
        attribution = case
          when proposal.proposed_changes ? 'attribution'
            then nullif(proposal.proposed_changes ->> 'attribution', '')
          else plant.attribution
        end,
        water = case
          when proposal.proposed_changes ? 'water'
            then nullif(proposal.proposed_changes ->> 'water', '')
          else plant.water
        end,
        light = case
          when proposal.proposed_changes ? 'light'
            then nullif(proposal.proposed_changes ->> 'light', '')
          else plant.light
        end,
        soil_type = case
          when proposal.proposed_changes ? 'soil_type'
            then nullif(proposal.proposed_changes ->> 'soil_type', '')
          else plant.soil_type
        end,
        common_pests = case
          when proposal.proposed_changes ? 'common_pests'
            then array(select jsonb_array_elements_text(proposal.proposed_changes -> 'common_pests'))
          else plant.common_pests
        end,
        alternative_names = case
          when proposal.proposed_changes ? 'alternative_names'
            then array(select jsonb_array_elements_text(proposal.proposed_changes -> 'alternative_names'))
          else plant.alternative_names
        end,
        moon_group = coalesce(proposal.proposed_changes ->> 'moon_group', plant.moon_group),
        sowing_depth_cm = case
          when proposal.proposed_changes ? 'sowing_depth_cm'
            then nullif(proposal.proposed_changes ->> 'sowing_depth_cm', '')::numeric
          else plant.sowing_depth_cm
        end,
        spacing_cm = case
          when proposal.proposed_changes ? 'spacing_cm'
            then nullif(proposal.proposed_changes ->> 'spacing_cm', '')::numeric
          else plant.spacing_cm
        end,
        days_to_germinate = case
          when proposal.proposed_changes ? 'days_to_germinate'
            then nullif(proposal.proposed_changes ->> 'days_to_germinate', '')::integer
          else plant.days_to_germinate
        end,
        days_to_harvest = case
          when proposal.proposed_changes ? 'days_to_harvest'
            then nullif(proposal.proposed_changes ->> 'days_to_harvest', '')::integer
          else plant.days_to_harvest
        end
    where plant.id = proposal.plant_id
      and plant.status = 'approved';

    if not found then
      raise exception 'Approved plant not found for proposal' using errcode = 'P0002';
    end if;
  end if;

  update public.plant_edit_proposals
  set status = case when p_approve then 'approved' else 'rejected' end,
      reviewed_by = (select auth.uid()),
      reviewed_at = now()
  where id = proposal.id;
end;
$$;

revoke all on function public.review_plant_edit_proposal(uuid, boolean) from public;
grant execute on function public.review_plant_edit_proposal(uuid, boolean) to authenticated;

create or replace function public.get_public_plant_experience_counts()
returns table (plant_id uuid, experience_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select experience.plant_id, count(*)::bigint
  from public.experiences as experience
  join public.plants as plant on plant.id = experience.plant_id
  where experience.status = 'approved'
    and plant.status = 'approved'
  group by experience.plant_id;
$$;

revoke all on function public.get_public_plant_experience_counts() from public;
grant execute on function public.get_public_plant_experience_counts() to anon, authenticated;
