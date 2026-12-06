-- Manual Phase 5 RLS checks.
-- Replace every placeholder with existing UUIDs before running in SQL Editor.
-- USER_A owns the private/pending records; USER_B is a regular user.
begin;

set local role anon;
do $$
declare
  row_count integer;
begin
  select count(*) into row_count
  from public.experiences
  where id = 'PENDING_EXPERIENCE_UUID';
  if row_count <> 0 then
    raise exception 'RLS failure: anonymous users can read a pending experience';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'USER_B_UUID', true);
select set_config('request.jwt.claims', '{"sub":"USER_B_UUID","role":"authenticated"}', true);

do $$
declare
  row_count integer;
  changed_count integer;
begin
  select count(*) into row_count
  from public.experiences
  where id = 'PENDING_EXPERIENCE_UUID';
  if row_count <> 0 then
    raise exception 'RLS failure: another user can read a pending experience';
  end if;

  select count(*) into row_count
  from public.comments
  where id = 'USER_A_COMMENT_UUID';
  if row_count <> 0 then
    raise exception 'RLS failure: a user can read another user''s comment row directly';
  end if;

  select count(*) into row_count
  from public.notifications
  where user_id = 'USER_A_UUID';
  if row_count <> 0 then
    raise exception 'RLS failure: a user can read another user''s notifications';
  end if;

  update public.comments
  set body = 'unauthorized modification'
  where id = 'USER_A_COMMENT_UUID';
  get diagnostics changed_count = row_count;
  if changed_count <> 0 then
    raise exception 'RLS failure: a user edited another user''s comment';
  end if;

  update public.profiles
  set role = 'admin'
  where id = 'USER_B_UUID';
  if (select role from public.profiles where id = 'USER_B_UUID') <> 'user' then
    raise exception 'RLS failure: a user changed their own role';
  end if;

  begin
    insert into public.reactions (experience_id, user_id, reaction)
    values ('PENDING_EXPERIENCE_UUID', 'USER_B_UUID', 'helpful');
    raise exception 'RLS failure: a user reacted to a pending experience';
  exception when insufficient_privilege then
    null;
  end;

  begin
    insert into public.favorites (user_id, entity_type, plant_id)
    values ('USER_B_UUID', 'plant', 'PENDING_PLANT_UUID');
    raise exception 'RLS failure: a user saved a pending plant';
  exception when insufficient_privilege then
    null;
  end;

  update public.experiences
  set status = 'approved'
  where id = 'USER_B_PENDING_EXPERIENCE_UUID'
    and user_id = 'USER_B_UUID';
  if (
    select status
    from public.experiences
    where id = 'USER_B_PENDING_EXPERIENCE_UUID'
  ) <> 'pending' then
    raise exception 'RLS failure: an author approved their own experience';
  end if;
end;
$$;

rollback;
