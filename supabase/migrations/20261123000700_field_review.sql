begin;
alter table public.certificates add column field_review_reference text;
alter function public.workflow(text,jsonb) rename to workflow_storage;
revoke all on function public.workflow_storage(text,jsonb) from authenticated,public;
create function public.workflow(action text,p jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 result:=public.workflow_storage(action,p);
 if action='certify' then
   if coalesce(length(trim(p->>'field_review_reference')),0) not between 8 and 500 then raise exception 'Record the clean-field inspection reference.'; end if;
   update public.certificates set field_review_reference=trim(p->>'field_review_reference'),
   public_summary='An administrator reviewed the delivery evidence and the clean-field inspection record for this collection. The review covers the documented inspection period.' where id=result;
 end if;
 return result;
end $$;
revoke all on function public.workflow(text,jsonb) from public;
grant execute on function public.workflow(text,jsonb) to authenticated;
alter function public.reserve_payment(uuid,text) rename to reserve_base;
revoke all on function public.reserve_base(uuid,text) from authenticated,public;
create function public.reserve_payment(contract_ref uuid,payment_purpose text) returns public.payments language plpgsql security definer set search_path='' as $$
declare item public.payments%rowtype; deal public.contracts%rowtype;
begin
 select * into strict deal from public.contracts where id=contract_ref and buyer=auth.uid() for update;
 if payment_purpose='balance' and not exists(select 1 from public.certificates cert join public.collections c on cert.collection_id=c.id where c.contract_id=deal.id and c.state='delivered' and cert.status='verified' and cert.expires_at>now() and cert.field_review_reference is not null) then raise exception 'Record delivery and verify the clean-field inspection before paying the balance.'; end if;
 item:=public.reserve_base(contract_ref,payment_purpose);
 -- A confirmed pickup reduces fulfilment uncertainty. Keep the base advance for every eligible pledge.
 if payment_purpose='advance' and item.state='creating' and exists(
   select 1 from public.collections c where c.contract_id=deal.id and c.state='confirmed' and c.vehicle_id is not null
 ) then
   update public.payments set amount_paise=round(deal.amount*25) where id=item.id returning * into item;
 end if;
 return item;
end $$;
revoke all on function public.reserve_payment(uuid,text) from public;
grant execute on function public.reserve_payment(uuid,text) to authenticated;
commit;
