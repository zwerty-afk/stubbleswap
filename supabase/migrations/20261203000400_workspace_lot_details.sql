begin;

create index bids_buyer_created_idx on public.bids(buyer,created_at desc);
create index collections_provider_created_idx on public.collections(provider,created_at desc);

create function public.workspace_lot_details()
returns table(id uuid, crop text, place text, tonnes numeric, stored_since date, pickup_contract_id uuid)
language sql stable security definer set search_path='' as $$
  with recent_offers as (
    select bid.listing_id
    from public.bids bid
    where bid.buyer = auth.uid()
    order by bid.created_at desc, bid.id
    limit 200
  ), assigned as (
    select deal.listing_id, pickup.contract_id
    from public.collections pickup
    join public.contracts deal on deal.id = pickup.contract_id
    where pickup.provider = auth.uid()
    order by pickup.created_at desc, pickup.id
    limit 200
  ), relevant as (
    select listing_id from recent_offers
    union
    select listing_id from assigned
  )
  select lot.id, field.crop, field.place, lot.tonnes, lot.stored_since, assigned.contract_id
  from relevant
  join public.listings lot on lot.id = relevant.listing_id
  join public.fields field on field.id = lot.field_id
  left join assigned on assigned.listing_id = lot.id;
$$;

revoke all on function public.workspace_lot_details() from public, anon;
grant execute on function public.workspace_lot_details() to authenticated;

commit;
