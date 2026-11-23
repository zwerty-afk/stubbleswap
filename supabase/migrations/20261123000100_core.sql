begin;
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
set local search_path=public,extensions;

create type public.member_role as enum ('farmer','buyer','logistics','admin');
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role public.member_role not null,
  name text not null check (length(name) between 1 and 100),
  created_at timestamptz not null default now()
);
create function public.create_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id,role,name) values (
    new.id, case new.raw_user_meta_data->>'role'
      when 'buyer' then 'buyer'::public.member_role
      when 'logistics' then 'logistics'::public.member_role
      else 'farmer'::public.member_role end,
    coalesce(nullif(left(trim(new.raw_user_meta_data->>'name'),100),''),'Member')
  );
  return new;
end $$;
create trigger stubbleswap_create_profile after insert on auth.users for each row execute function public.create_profile();
create function public.role_is(desired public.member_role) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role=desired)
$$;

create table public.fields (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles,
  name text not null check(length(name) between 1 and 100),
  place text not null check(length(place) between 2 and 240),
  crop text not null check(crop in ('Rice','Wheat','Maize','Sugarcane','Cotton','Millet','Pulses','Oilseeds','Other')),
  acres numeric not null check(acres>0 and acres<=100000),
  harvest_date date not null,
  lat double precision not null check(lat between 6 and 38),
  lon double precision not null check(lon between 67 and 98),
  centre extensions.geography(point,4326) generated always as (extensions.st_setsrid(extensions.st_makepoint(lon,lat),4326)::extensions.geography) stored,
  boundary extensions.geometry(polygon,4326),
  created_at timestamptz not null default now()
);
create index fields_centre_idx on public.fields using gist(centre);
create index fields_owner_idx on public.fields(owner);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  field_id uuid not null references public.fields,
  owner uuid not null default auth.uid() references public.profiles,
  tonnes numeric not null check(tonnes>0 and tonnes<=100000),
  moisture numeric not null check(moisture between 0 and 100),
  state text not null default 'open' check(state in ('open','contracted','withdrawn')),
  created_at timestamptz not null default now()
);
create unique index listing_one_commitment_idx on public.listings(field_id) where state in ('open','contracted');
create table public.requirements (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles,
  name text not null check(length(name) between 2 and 100),
  crop text not null check(crop in ('Rice','Wheat','Maize','Sugarcane','Cotton','Millet','Pulses','Oilseeds','Other')),
  place text not null check(length(place) between 2 and 240),
  lat double precision not null check(lat between 6 and 38),
  lon double precision not null check(lon between 67 and 98),
  tonnes numeric not null check(tonnes>0 and tonnes<=100000),
  max_moisture numeric not null check(max_moisture between 0 and 100),
  radius_km numeric not null check(radius_km>0 and radius_km<=2500),
  price numeric not null check(price>0 and price<=1000000),
  deadline date not null,
  created_at timestamptz not null default now()
);
create index requirements_crop_idx on public.requirements(crop,deadline);

create table public.bids (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings,
  requirement_id uuid not null references public.requirements,
  buyer uuid not null references public.profiles,
  farmer uuid not null references public.profiles,
  price numeric not null check(price>0 and price<=1000000),
  expires_at timestamptz not null,
  state text not null default 'open' check(state in ('open','accepted','declined','countered')),
  previous_bid uuid references public.bids,
  proposed_by uuid not null references public.profiles,
  created_at timestamptz not null default now()
);
create index bids_parties_idx on public.bids(farmer,buyer,listing_id);
create unique index bids_one_accept_idx on public.bids(listing_id) where state='accepted';
create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  bid_id uuid not null unique references public.bids,
  listing_id uuid not null unique references public.listings,
  farmer uuid not null references public.profiles,
  buyer uuid not null references public.profiles,
  tonnes numeric not null check(tonnes>0),
  price numeric not null check(price>0),
  amount numeric generated always as (round(tonnes*price,2)) stored,
  created_at timestamptz not null default now()
);
create table public.pledges (
  id uuid primary key default gen_random_uuid(),
  farmer uuid not null references public.profiles,
  field_id uuid not null references public.fields,
  tonnes numeric not null check(tonnes>0 and tonnes<=100000),
  deadline date not null,
  created_at timestamptz not null default now(),
  unique(field_id,deadline)
);
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles,
  registration text not null check(length(registration) between 2 and 32),
  capacity numeric not null check(capacity>0 and capacity<=100),
  service_area text not null check(length(service_area) between 2 and 240),
  created_at timestamptz not null default now(),
  unique(owner,registration)
);
create table public.collections (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null unique references public.contracts,
  farmer uuid not null references public.profiles,
  buyer uuid not null references public.profiles,
  provider uuid not null references public.profiles,
  vehicle_id uuid references public.vehicles,
  pickup_date date not null,
  evidence text check(length(evidence)<=1000),
  state text not null default 'assigned' check(state in ('assigned','confirmed','declined','picked_up','delivered')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null unique references public.collections,
  farmer uuid not null references public.profiles,
  locality text not null,
  status text not null check(status in ('verified','revoked')),
  public_summary text not null check(length(public_summary) between 12 and 1000),
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '1 year'
);
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid not null references public.profiles,
  action text not null,
  subject uuid not null,
  created_at timestamptz not null default now()
);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts,
  buyer uuid not null references public.profiles,
  farmer uuid not null references public.profiles,
  purpose text not null check(purpose in ('advance','balance')),
  amount_paise bigint not null check(amount_paise>0),
  order_id text unique,
  payment_id text unique,
  state text not null default 'creating' check(state in ('creating','created','captured','refunded','failed')),
  created_at timestamptz not null default now(),
  unique(contract_id,purpose)
);

do $$ declare t text; begin
  foreach t in array array['profiles','fields','listings','requirements','bids','contracts','pledges','vehicles','collections','certificates','audit_log','payments'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon,authenticated',t);
    execute format('grant select on public.%I to authenticated',t);
  end loop;
end $$;
grant insert (name,place,crop,acres,harvest_date,lat,lon) on public.fields to authenticated;
grant insert (name,crop,place,lat,lon,tonnes,max_moisture,radius_km,price,deadline) on public.requirements to authenticated;
grant insert (registration,capacity,service_area) on public.vehicles to authenticated;
create policy profiles_read on public.profiles for select to authenticated using(id=auth.uid() or public.role_is('admin'));
create policy fields_read on public.fields for select to authenticated using(owner=auth.uid() or public.role_is('admin'));
create policy fields_create on public.fields for insert to authenticated with check(owner=auth.uid() and public.role_is('farmer'));
create policy listing_read on public.listings for select to authenticated using(owner=auth.uid() or public.role_is('admin'));
create policy requirements_read on public.requirements for select to authenticated using(owner=auth.uid() or public.role_is('admin') or (public.role_is('farmer') and deadline>=current_date));
create policy requirements_create on public.requirements for insert to authenticated with check(owner=auth.uid() and public.role_is('buyer') and deadline>=current_date);
create policy bids_read on public.bids for select to authenticated using(auth.uid() in (buyer,farmer) or public.role_is('admin'));
create policy contracts_read on public.contracts for select to authenticated using(auth.uid() in (buyer,farmer) or public.role_is('admin'));
create policy pledges_read on public.pledges for select to authenticated using(farmer=auth.uid() or public.role_is('admin'));
create policy vehicles_read on public.vehicles for select to authenticated using(owner=auth.uid() or public.role_is('admin'));
create policy vehicles_create on public.vehicles for insert to authenticated with check(owner=auth.uid() and public.role_is('logistics'));
create policy collection_read on public.collections for select to authenticated using(auth.uid() in (buyer,farmer,provider) or public.role_is('admin'));
create policy certificates_read on public.certificates for select to authenticated using(farmer=auth.uid() or public.role_is('admin'));
create policy audit_read on public.audit_log for select to authenticated using(public.role_is('admin'));
create policy payments_read on public.payments for select to authenticated using(auth.uid() in (buyer,farmer) or public.role_is('admin'));

create function public.market_supply()
returns table(id uuid, crop text, place text, lat double precision, lon double precision, tonnes numeric, moisture numeric)
language sql stable security definer set search_path='' as $$
  select l.id,f.crop,f.place,round(f.lat::numeric,2)::float8,round(f.lon::numeric,2)::float8,l.tonnes,l.moisture
  from public.listings l join public.fields f on f.id=l.field_id
  where l.state='open' and (public.role_is('buyer') or public.role_is('admin'))
  order by l.created_at desc limit 200
$$;

create function public.logistics_directory()
returns table(id uuid,name text,service_area text,capacity numeric)
language sql stable security definer set search_path='' as $$
  select p.id,p.name,v.service_area,max(v.capacity) from public.profiles p
  join public.vehicles v on p.id=v.owner
  where p.role='logistics' and (public.role_is('buyer') or public.role_is('admin'))
  group by p.id,p.name,v.service_area order by p.name limit 200
$$;

create function public.certificate_public(cert uuid)
returns table(id uuid,status text,public_summary text,issued_at timestamptz,expires_at timestamptz)
language sql stable security definer set search_path='' as $$
  select c.id,case when c.status='verified' and c.expires_at<now() then 'expired' else c.status end,
  c.public_summary,c.issued_at,c.expires_at from public.certificates c where c.id=cert
$$;

create function public.verified_collection_count()
returns bigint language sql stable security definer set search_path='' as $$
  select count(*) from public.certificates where status='verified' and expires_at>=now()
$$;

revoke all on function public.create_profile(),public.role_is(public.member_role),public.market_supply(),public.logistics_directory(),public.certificate_public(uuid),public.verified_collection_count() from public;
grant execute on function public.role_is(public.member_role),public.market_supply(),public.logistics_directory() to authenticated;
grant execute on function public.certificate_public(uuid),public.verified_collection_count() to anon,authenticated;
alter publication supabase_realtime add table public.fields,public.listings,public.requirements,public.bids,public.contracts,public.pledges,public.vehicles,public.collections,public.certificates,public.payments;
commit;
