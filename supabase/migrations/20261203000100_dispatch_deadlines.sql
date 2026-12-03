begin;

create function public.dispatch_lots()
returns table(
  id uuid, crop text, place text, lat double precision, lon double precision,
  tonnes numeric, moisture numeric, stored_since date, storage_cover text, clearance_deadline date
)
language sql stable security definer set search_path='' as $$
  select supply.*, pledge.deadline
  from public.market_lots() supply
  join public.listings listing on listing.id = supply.id
  left join lateral (
    select p.deadline
    from public.pledges p
    where p.field_id = listing.field_id
      and p.farmer = listing.owner
      and p.deadline >= (now() at time zone 'Asia/Kolkata')::date
    order by p.deadline
    limit 1
  ) pledge on true;
$$;

revoke all on function public.dispatch_lots() from public;
grant execute on function public.dispatch_lots() to authenticated;

commit;
