begin;

create table public.signup_voice_quota (
  scope text not null,
  bucket timestamptz not null,
  attempts integer not null check (attempts > 0),
  primary key (scope, bucket)
);

create index signup_voice_quota_bucket_idx on public.signup_voice_quota(bucket);
alter table public.signup_voice_quota enable row level security;
revoke all on table public.signup_voice_quota from public, anon, authenticated;

create function public.reserve_signup_voice(client_hash text)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  request_time timestamptz := clock_timestamp();
begin
  if client_hash is null or client_hash !~ '^[a-f0-9]{64}$' then
    return false;
  end if;

  delete from public.signup_voice_quota where bucket < request_time - interval '20 minutes';

  insert into public.signup_voice_quota as quota (scope, bucket, attempts)
  values (client_hash, date_bin(interval '10 minutes', request_time, '2000-01-01 UTC'::timestamptz), 1)
  on conflict (scope, bucket) do update set attempts = quota.attempts + 1 where quota.attempts < 6;
  if not found then
    return false;
  end if;

  insert into public.signup_voice_quota as quota (scope, bucket, attempts)
  values ('all', date_trunc('minute', request_time), 1)
  on conflict (scope, bucket) do update set attempts = quota.attempts + 1 where quota.attempts < 40;
  return found;
end;
$$;

revoke all on function public.reserve_signup_voice(text) from public, anon, authenticated;
grant execute on function public.reserve_signup_voice(text) to service_role;

commit;
