begin;
create function public.offer_pool(p jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare item jsonb; pool_id uuid:=gen_random_uuid(); offer_id uuid;
begin
 if not public.role_is('buyer') or jsonb_typeof(p->'offers') is distinct from 'array' or jsonb_array_length(p->'offers') not between 2 and 200 then raise exception 'Invalid shared load.'; end if;
 for item in select value from jsonb_array_elements(p->'offers') order by value->>'listing_id' loop
   offer_id:=public.workflow_core('offer',item||jsonb_build_object('requirement_id',p->>'requirement_id','expires_at',p->>'expires_at'));
   update public.bids set pool_ref=pool_id where id=offer_id;
 end loop;
 return pool_id;
end $$;
alter table public.bids add column pool_ref uuid;
revoke all on function public.offer_pool(jsonb) from public;
grant execute on function public.offer_pool(jsonb) to authenticated;
commit;
