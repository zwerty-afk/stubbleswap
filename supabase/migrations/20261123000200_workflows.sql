begin;
create function public.workflow(action text,p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid:=auth.uid();
  result uuid;
  field public.fields%rowtype;
  listing public.listings%rowtype;
  req public.requirements%rowtype;
  bid public.bids%rowtype;
  contract public.contracts%rowtype;
  collection public.collections%rowtype;
  vehicle public.vehicles%rowtype;
  next_state text;
  total_committed numeric;
  distance numeric;
begin
  if actor is null then raise exception 'Sign in to continue.'; end if;
  case action
    when 'list' then
      select * into strict field from public.fields where id=(p->>'field_id')::uuid and owner=actor;
      if not public.role_is('farmer') then raise exception 'Farmer membership is required.'; end if;
      insert into public.listings(field_id,owner,tonnes,moisture)
        values(field.id,actor,(p->>'tonnes')::numeric,(p->>'moisture')::numeric) returning id into result;
    when 'pledge' then
      select * into strict field from public.fields where id=(p->>'field_id')::uuid and owner=actor;
      if not public.role_is('farmer') or (p->>'deadline')::date<current_date then raise exception 'Choose a valid field and deadline.'; end if;
      insert into public.pledges(farmer,field_id,tonnes,deadline)
        values(actor,field.id,(p->>'tonnes')::numeric,(p->>'deadline')::date) returning id into result;
    when 'offer' then
      select * into strict listing from public.listings where id=(p->>'listing_id')::uuid and state='open' for update;
      select * into strict req from public.requirements where id=(p->>'requirement_id')::uuid and owner=actor;
      select * into strict field from public.fields where id=listing.field_id;
      distance:=extensions.st_distance(field.centre,extensions.st_setsrid(extensions.st_makepoint(req.lon,req.lat),4326)::extensions.geography)/1000;
      if not public.role_is('buyer') or req.deadline<current_date or req.crop<>field.crop
        or req.max_moisture<listing.moisture or req.tonnes<listing.tonnes or distance>req.radius_km
        or (p->>'expires_at')::timestamptz<=now()
        or (p->>'expires_at')::timestamptz >= (req.deadline+1)::timestamp at time zone 'Asia/Kolkata'
        then raise exception 'This listing and offer must fit the procurement requirement.'; end if;
      if exists(select 1 from public.bids b where b.listing_id=listing.id and b.buyer=actor and b.state='open' and b.expires_at>now()) then
        raise exception 'You already have an active offer for this listing.';
      end if;
      insert into public.bids(listing_id,requirement_id,buyer,farmer,price,expires_at,proposed_by)
        values(listing.id,req.id,actor,listing.owner,(p->>'price')::numeric,(p->>'expires_at')::timestamptz,actor) returning id into result;
    when 'accept','decline','counter' then
      select * into strict bid from public.bids where id=(p->>'id')::uuid and actor in (farmer,buyer);
      select * into strict listing from public.listings where id=bid.listing_id and state='open' for update;
      select * into strict bid from public.bids where id=bid.id and state='open' and expires_at>now() for update;
      if actor=bid.proposed_by then raise exception 'Only the recipient can respond to this offer.'; end if;
      if action='accept' then
        select * into strict req from public.requirements where id=bid.requirement_id and deadline>=current_date for update;
        select coalesce(sum(c.tonnes),0) into total_committed from public.contracts c join public.bids b on c.bid_id=b.id where b.requirement_id=req.id;
        if total_committed+listing.tonnes>req.tonnes then raise exception 'The buyer has already committed their remaining demand.'; end if;
        update public.bids b set state=case when b.id=bid.id then 'accepted' else 'declined' end where b.listing_id=listing.id and b.state='open';
        update public.listings set state='contracted' where id=listing.id;
        insert into public.contracts(bid_id,listing_id,farmer,buyer,tonnes,price)
          values(bid.id,listing.id,bid.farmer,bid.buyer,listing.tonnes,bid.price) returning id into result;
      elsif action='counter' then
        update public.bids set state='countered' where id=bid.id;
        insert into public.bids(listing_id,requirement_id,buyer,farmer,price,expires_at,previous_bid,proposed_by)
          values(bid.listing_id,bid.requirement_id,bid.buyer,bid.farmer,(p->>'price')::numeric,bid.expires_at,bid.id,actor) returning id into result;
      else
        update public.bids set state='declined' where id=bid.id returning id into result;
      end if;
    when 'assign' then
      select * into strict contract from public.contracts where id=(p->>'contract_id')::uuid and buyer=actor for update;
      if not exists(select 1 from public.vehicles v where v.owner=(p->>'provider')::uuid) or (p->>'pickup_date')::date<current_date
        then raise exception 'Select a logistics provider and a future pickup date.'; end if;
      insert into public.collections(contract_id,buyer,farmer,provider,pickup_date)
        values(contract.id,actor,contract.farmer,(p->>'provider')::uuid,(p->>'pickup_date')::date)
        on conflict(contract_id) do update set provider=excluded.provider,pickup_date=excluded.pickup_date,state='assigned',vehicle_id=null,evidence=null,updated_at=now()
        where public.collections.state='declined' returning id into result;
      if result is null then raise exception 'This contract already has an active assignment.'; end if;
    when 'collection' then
      select * into strict collection from public.collections where id=(p->>'id')::uuid and provider=actor for update;
      next_state:=p->>'state';
      if not ((collection.state='assigned' and next_state in ('confirmed','declined'))
          or (collection.state='confirmed' and next_state='picked_up')
          or (collection.state='picked_up' and next_state='delivered')) then raise exception 'This collection cannot move to that status.'; end if;
      if next_state='confirmed' then
        select * into strict vehicle from public.vehicles where id=(p->>'vehicle_id')::uuid and owner=actor;
      end if;
      if next_state='delivered' and coalesce(length(trim(p->>'evidence')),0)<8 then
        raise exception 'Enter the delivery evidence reference.';
      end if;
      update public.collections set state=next_state,updated_at=now(),
        vehicle_id=coalesce(vehicle.id,collection.vehicle_id),evidence=coalesce(p->>'evidence',collection.evidence)
        where id=collection.id returning id into result;
    when 'certify' then
      if not public.role_is('admin') then raise exception 'Administrator access is required.'; end if;
      select * into strict collection from public.collections where id=(p->>'id')::uuid and state='delivered' and evidence is not null for update;
      select * into strict contract from public.contracts where id=collection.contract_id;
      select f.* into strict field from public.fields f join public.listings l on l.field_id=f.id where l.id=contract.listing_id;
      if coalesce((p->>'reviewed')::boolean,false)=false then raise exception 'Confirm the delivery evidence was reviewed.'; end if;
      insert into public.certificates(collection_id,farmer,locality,status,public_summary)
        values(collection.id,contract.farmer,field.place,'verified',
          'An administrator reviewed the recorded delivery evidence. This certificate verifies the collection record. Satellite observation gaps and other field activity remain outside its coverage.')
        returning id into result;
    when 'revoke' then
      if not public.role_is('admin') then raise exception 'Administrator access is required.'; end if;
      update public.certificates set status='revoked' where id=(p->>'id')::uuid and status='verified' returning id into result;
    else raise exception 'Unknown workflow action.';
  end case;
  if result is null then raise exception 'This record is not available.'; end if;
  insert into public.audit_log(actor,action,subject) values(actor,action,result);
  return result;
end $$;
revoke all on function public.workflow(text,jsonb) from public;
grant execute on function public.workflow(text,jsonb) to authenticated;
commit;
