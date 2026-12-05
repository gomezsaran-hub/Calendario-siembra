-- Manual RLS check. Replace the UUIDs with two existing auth.users:
-- USER_A owns the experience; USER_B is the regular user running the checks.
begin;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'USER_B_UUID', true);
select set_config('request.jwt.claims', '{"sub":"USER_B_UUID","role":"authenticated"}', true);

do $$
declare
  visible_count integer;
  changed_count integer;
begin
  select count(*) into visible_count
  from public.experiences
  where id = 'EXPERIENCE_OWNED_BY_USER_A_UUID';

  if visible_count <> 0 then
    raise exception 'RLS failure: user B can read user A experience';
  end if;

  update public.experiences
  set body = 'unauthorized modification'
  where id = 'EXPERIENCE_OWNED_BY_USER_A_UUID';
  get diagnostics changed_count = row_count;

  if changed_count <> 0 then
    raise exception 'RLS failure: user B modified user A experience';
  end if;

  update public.profiles
  set role = 'admin'
  where id = 'USER_B_UUID';

  if (select role from public.profiles where id = 'USER_B_UUID') <> 'user' then
    raise exception 'RLS failure: user B changed their own role';
  end if;
end;
$$;

rollback;
