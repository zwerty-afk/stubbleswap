begin;
create table public.payment_events (
  event_id text primary key,
  order_id text not null,
  event_type text not null,
  created_at timestamptz not null default now()
);
alter table public.payment_events enable row level security;
revoke all on public.payment_events from anon,authenticated;

create function public.reserve_payment(contract_ref uuid, payment_purpose text)
returns public.payments language plpgsql security definer set search_path='' as $$
declare
  deal public.contracts%rowtype;
  previous public.payments%rowtype;
  result public.payments%rowtype;
  advance public.payments%rowtype;
  amount bigint;
begin
  select * into strict deal from public.contracts where id=contract_ref and buyer=auth.uid() for update;
  select * into previous from public.payments where contract_id=deal.id and purpose=payment_purpose;
  if previous.id is not null then
    if previous.state='created' then return previous; end if;
    raise exception 'A payment already exists for this stage. Check its current status.';
  end if;
  if payment_purpose='advance' then
    if not exists(select 1 from public.pledges p join public.listings l on l.field_id=p.field_id
      where l.id=deal.listing_id and p.farmer=deal.farmer and p.deadline>=current_date and p.tonnes>=deal.tonnes)
      or exists(select 1 from public.payments where contract_id=deal.id and purpose='balance')
      or exists(select 1 from public.collections where contract_id=deal.id and state in ('picked_up','delivered'))
      then raise exception 'An active pledge covering this contract is required for an advance.'; end if;
    amount:=round(deal.amount*20);
  elsif payment_purpose='balance' then
    if not exists(select 1 from public.collections where contract_id=deal.id and state='delivered')
      then raise exception 'Record delivery before paying the balance.'; end if;
    select * into advance from public.payments where contract_id=deal.id and purpose='advance' for update;
    if advance.id is not null and advance.state not in ('captured','refunded','failed')
      then raise exception 'The outstanding advance must be reconciled first.'; end if;
    amount:=round(deal.amount*100) - case when advance.state='captured' then advance.amount_paise else 0 end;
  else raise exception 'Invalid payment purpose.';
  end if;
  if amount<100 then raise exception 'The payment amount is below the gateway minimum.'; end if;
  insert into public.payments(contract_id,buyer,farmer,purpose,amount_paise)
    values(deal.id,deal.buyer,deal.farmer,payment_purpose,amount) returning * into result;
  return result;
end $$;
revoke all on function public.reserve_payment(uuid,text) from public;
grant execute on function public.reserve_payment(uuid,text) to authenticated;

create function public.record_payment_event(event_ref text,order_ref text,payment_ref text,event_name text,event_amount bigint,event_currency text)
returns void language plpgsql security definer set search_path='' as $$
declare item public.payments%rowtype;
begin
  select * into item from public.payments where order_id=order_ref for update;
  if item.id is null then raise exception 'Payment order is not ready.'; end if;
  if exists(select 1 from public.payment_events where event_id=event_ref) then return; end if;
  if event_amount<>item.amount_paise or event_currency<>'INR' or (item.payment_id is not null and item.payment_id<>payment_ref)
    then raise exception 'Payment details do not match.'; end if;
  if event_name='payment.captured' and item.state='created' then
    update public.payments set state='captured',payment_id=payment_ref where id=item.id;
  elsif event_name='refund.processed' and item.state in ('created','captured') then
    update public.payments set state='refunded',payment_id=payment_ref where id=item.id;
  end if;
  insert into public.payment_events(event_id,order_id,event_type) values(event_ref,order_ref,event_name)
    on conflict(event_id) do nothing;
end $$;
revoke all on function public.record_payment_event(text,text,text,text,bigint,text) from public;
grant execute on function public.record_payment_event(text,text,text,text,bigint,text) to service_role;
grant select,update(order_id,state) on public.payments to service_role;
commit;
