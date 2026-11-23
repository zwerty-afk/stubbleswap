begin;

-- Match the signup trigger for existing accounts with a StubbleSwap role.
insert into public.profiles (id, role, name)
select id,
       (raw_user_meta_data->>'role')::public.member_role,
       coalesce(nullif(left(trim(raw_user_meta_data->>'name'),100),''),'Member')
from auth.users
where raw_user_meta_data->>'role' in ('farmer', 'buyer', 'logistics')
on conflict (id) do nothing;

commit;
