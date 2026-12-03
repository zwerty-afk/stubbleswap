begin;

create table public.demo_snapshots (
  member_id uuid primary key,
  version integer not null check(version > 0),
  snapshot jsonb not null check(jsonb_typeof(snapshot) = 'object' and octet_length(snapshot::text) <= 1000000),
  expires_at timestamptz not null
);

create index demo_snapshot_expiry_idx on public.demo_snapshots(expires_at);
alter table public.demo_snapshots enable row level security;
revoke all on table public.demo_snapshots from public, anon, authenticated;
grant select on table public.demo_snapshots to service_role;

create function public.save_demo_snapshot(member uuid, expected integer, payload jsonb)
returns boolean
language plpgsql security definer set search_path='' as $$
begin
  delete from public.demo_snapshots where expires_at <= now();

  if expected = 0 then
    insert into public.demo_snapshots(member_id, version, snapshot, expires_at)
    values(member, 1, payload, now() + interval '1 day')
    on conflict (member_id) do nothing;
  else
    update public.demo_snapshots
    set version = expected + 1, snapshot = payload, expires_at = now() + interval '1 day'
    where member_id = member and version = expected;
  end if;
  return found;
end;
$$;

revoke all on function public.save_demo_snapshot(uuid,integer,jsonb) from public, anon, authenticated;
grant execute on function public.save_demo_snapshot(uuid,integer,jsonb) to service_role;

commit;
