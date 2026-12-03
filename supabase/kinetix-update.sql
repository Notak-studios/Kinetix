-- =====================================================================
-- Kinetix 2 database update
-- ALREADY APPLIED to the kinetix project (awbtcrcexbeksktrndrx) on 3 Dec 2026
-- as migration "kinetix2_server_customization". Kept here for reference;
-- it is safe to run again.
-- =====================================================================
alter table public.servers add column if not exists welcome_text text not null default '';
alter table public.servers add column if not exists banner_color text default '#ff5103';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'servers_kx2_lengths') then
    alter table public.servers add constraint servers_kx2_lengths
      check (char_length(description) <= 200 and char_length(welcome_text) <= 400);
  end if;
end $$;

-- people with "manage_nicknames" (owner, administrator) can set other members' nicknames
drop policy if exists "members nickname by manager" on public.server_members;
create policy "members nickname by manager" on public.server_members for update to authenticated
  using (public.has_permission(server_id, 'manage_nicknames'))
  with check (public.has_permission(server_id, 'manage_nicknames'));

-- security fix: a role can only be given inside its own server
-- (before, someone with manage_roles in server A could attach a role from server B to themselves)
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'roles_id_server_key') then
    alter table public.roles add constraint roles_id_server_key unique (id, server_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'member_roles_role_same_server_fkey') then
    alter table public.member_roles add constraint member_roles_role_same_server_fkey
      foreign key (role_id, server_id) references public.roles(id, server_id) on delete cascade;
  end if;
end $$;

-- live updates when a server is customized
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'servers') then
    alter publication supabase_realtime add table public.servers;
  end if;
end $$;
