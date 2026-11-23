begin;
alter table public.listings add column stored_since date, add column storage_cover text check(storage_cover in ('covered','open'));
alter function public.workflow(text,jsonb) rename to workflow_core;
revoke all on function public.workflow_core(text,jsonb) from authenticated, public;
create function public.workflow(action text,p jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
  if action='list' and (p->>'stored_since')::date>current_date then raise exception 'Storage start must be today or earlier.'; end if;
  result:=public.workflow_core(action,p);
  if action='list' then
    update public.listings set stored_since=(p->>'stored_since')::date,storage_cover=p->>'storage_cover' where id=result;
  end if;
  return result;
end $$;
revoke all on function public.workflow(text,jsonb) from public;
grant execute on function public.workflow(text,jsonb) to authenticated;
create function public.market_lots()
returns table(id uuid,crop text,place text,lat double precision,lon double precision,tonnes numeric,moisture numeric,stored_since date,storage_cover text)
language sql stable security definer set search_path='' as $$
select s.*,l.stored_since,l.storage_cover from public.market_supply() s join public.listings l on s.id=l.id
$$;
revoke all on function public.market_lots() from public;
grant execute on function public.market_lots() to authenticated;
commit;
