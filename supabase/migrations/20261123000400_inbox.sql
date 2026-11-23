begin;
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient uuid not null references public.profiles on delete cascade,
  category text not null check(category in ('offer','agreement','pickup','certificate')),
  status text not null,
  subject uuid not null,
  seen_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_inbox_idx on public.notifications(recipient,created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
create policy notifications_read on public.notifications for select to authenticated using (recipient=auth.uid());
alter publication supabase_realtime add table public.notifications;

create function public.notify_workflow() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  case tg_table_name
    when 'bids' then
      if tg_op='INSERT' then
        insert into public.notifications(recipient,category,status,subject)
        values(case when new.proposed_by=new.farmer then new.buyer else new.farmer end,'offer',
          case when new.previous_bid is null then 'received' else 'countered' end,new.id);
      end if;
    when 'contracts' then
      insert into public.notifications(recipient,category,status,subject)
        values(new.buyer,'agreement','accepted',new.id),(new.farmer,'agreement','accepted',new.id);
    when 'collections' then
      if tg_op='INSERT' or old.state is distinct from new.state then
        insert into public.notifications(recipient,category,status,subject)
          values(new.farmer,'pickup',new.state,new.id),(new.buyer,'pickup',new.state,new.id);
        if new.state='assigned' then
          insert into public.notifications(recipient,category,status,subject) values(new.provider,'pickup','assigned',new.id);
        end if;
      end if;
    when 'certificates' then
      if tg_op='INSERT' or old.status is distinct from new.status then
        insert into public.notifications(recipient,category,status,subject) values(new.farmer,'certificate',new.status,new.id);
      end if;
  end case;
  return new;
end $$;
revoke all on function public.notify_workflow() from public;
create trigger notify_offer after insert on public.bids for each row execute function public.notify_workflow();
create trigger notify_contract after insert on public.contracts for each row execute function public.notify_workflow();
create trigger notify_collection after insert or update of state on public.collections for each row execute function public.notify_workflow();
create trigger notify_certificate after insert or update of status on public.certificates for each row execute function public.notify_workflow();

create function public.mark_notifications_read()
returns void language sql security definer set search_path='' as $$
  update public.notifications set seen_at=now() where recipient=auth.uid() and seen_at is null
$$;
revoke all on function public.mark_notifications_read() from public;
grant execute on function public.mark_notifications_read() to authenticated;
commit;
