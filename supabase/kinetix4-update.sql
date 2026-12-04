-- Kinetix 4: server Home page, more role options, chat in voice channels
-- (already applied to the live project as migration kinetix4_home_roles_vcchat)

-- voice channels can have a text chat
alter table public.channels add column if not exists chat_enabled boolean not null default false;

-- server Home page
alter table public.servers add column if not exists about text not null default '';
alter table public.servers add column if not exists rules_channel uuid references public.channels(id) on delete set null;
alter table public.servers add column if not exists hello_channel uuid references public.channels(id) on delete set null;
alter table public.servers add column if not exists home_enabled boolean not null default true;
alter table public.servers drop constraint if exists servers_about_len;
alter table public.servers add constraint servers_about_len check (char_length(about) <= 1000);

-- role options
alter table public.roles add column if not exists icon text not null default '';
alter table public.roles add column if not exists color2 text;
alter table public.roles add column if not exists hoist boolean not null default true;
alter table public.roles add column if not exists mentionable boolean not null default true;
alter table public.roles add column if not exists auto_assign boolean not null default false;
alter table public.roles add column if not exists self_assign boolean not null default false;
alter table public.roles drop constraint if exists roles_icon_len;
alter table public.roles add constraint roles_icon_len check (char_length(icon) <= 16);
alter table public.roles drop constraint if exists roles_color2_fmt;
alter table public.roles add constraint roles_color2_fmt check (color2 is null or color2 ~ '^#[0-9a-fA-F]{6}$');

-- only the owner or an administrator may hand out the most powerful permissions
create or replace function public.is_server_admin(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.servers where id = sid and owner_id = auth.uid())
      or public.has_permission(sid, 'administrator')
$$;

create or replace function public.kx_role_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare big constant text[] := array['administrator','manage_server','manage_roles'];
        risky constant text[] := array['administrator','manage_server','manage_roles','manage_channels','manage_messages','manage_nicknames','kick_members'];
begin
  if auth.uid() is null then return new; end if; -- internal/server-side changes
  if exists (select 1 from unnest(big) b where b = any(new.permissions)
             and (tg_op = 'INSERT' or not b = any(old.permissions)))
     and not public.is_server_admin(new.server_id) then
    raise exception 'Only the server owner or an administrator can give a role Administrator, Manage server or Manage roles.';
  end if;
  if (new.auto_assign or new.self_assign) and new.permissions && risky then
    raise exception 'Roles that are given automatically or picked by members cannot have moderator permissions.';
  end if;
  if new.is_default then new.auto_assign := false; new.self_assign := false; end if;
  return new;
end $$;

drop trigger if exists roles_guard on public.roles;
create trigger roles_guard before insert or update on public.roles for each row execute function public.kx_role_guard();

create or replace function public.kx_member_role_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if exists (select 1 from public.roles r where r.id = new.role_id
             and r.permissions && array['administrator','manage_server','manage_roles'])
     and not public.is_server_admin(new.server_id) then
    raise exception 'Only the server owner or an administrator can give out this role.';
  end if;
  return new;
end $$;
drop trigger if exists member_roles_guard on public.member_roles;
create trigger member_roles_guard before insert on public.member_roles for each row execute function public.kx_member_role_guard();

-- auto roles for new members
create or replace function public.kx_auto_roles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.member_roles (server_id, user_id, role_id)
  select new.server_id, new.user_id, r.id from public.roles r
  where r.server_id = new.server_id and r.auto_assign and not r.is_default
  on conflict do nothing;
  return new;
end $$;
drop trigger if exists server_members_auto_roles on public.server_members;
create trigger server_members_auto_roles after insert on public.server_members for each row execute function public.kx_auto_roles();

-- members pick or drop a self-assignable role
create or replace function public.toggle_self_role(p_role uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare r public.roles; has boolean;
begin
  select * into r from public.roles where id = p_role;
  if not found or not r.self_assign or r.is_default then raise exception 'You cannot pick this role.'; end if;
  if not public.is_server_member(r.server_id) or public.is_banned() then raise exception 'Not a member of this server.'; end if;
  select exists (select 1 from public.member_roles where role_id = p_role and user_id = auth.uid()) into has;
  if has then delete from public.member_roles where role_id = p_role and user_id = auth.uid();
  else insert into public.member_roles (server_id, user_id, role_id) values (r.server_id, auth.uid(), p_role); end if;
  return not has;
end $$;

-- give an auto role to everyone who is already in the server
create or replace function public.give_role_to_all(p_role uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare r public.roles; n integer;
begin
  select * into r from public.roles where id = p_role;
  if not found or r.is_default then raise exception 'Role not found.'; end if;
  if not public.has_permission(r.server_id, 'manage_roles') then raise exception 'You do not have permission to do that.'; end if;
  if r.permissions && array['administrator','manage_server','manage_roles','manage_channels','manage_messages','manage_nicknames','kick_members'] then
    raise exception 'Only roles without moderator permissions can be given to everyone.';
  end if;
  insert into public.member_roles (server_id, user_id, role_id)
  select r.server_id, m.user_id, r.id from public.server_members m where m.server_id = r.server_id
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

-- last message time per channel, for the Home page
create or replace function public.channel_activity(p_sid uuid)
returns table (channel_id uuid, last_at timestamptz)
language sql stable set search_path = public as $$
  select m.channel_id, max(m.created_at) from public.messages m
  where m.channel_id in (select id from public.channels where server_id = p_sid)
    and public.is_server_member(p_sid)
  group by m.channel_id
$$;

-- voice channel chat only when it is switched on
create or replace function public.channel_accepts_messages(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.channels where id = cid and (kind <> 'voice' or chat_enabled))
$$;
drop policy if exists "messages insert" on public.messages;
create policy "messages insert" on public.messages for insert to authenticated
  with check (user_id = (select auth.uid()) and not public.is_banned()
              and public.has_permission(public.channel_server(channel_id), 'send_messages')
              and public.channel_accepts_messages(channel_id));

revoke execute on function public.toggle_self_role(uuid) from public, anon;
revoke execute on function public.give_role_to_all(uuid) from public, anon;
revoke execute on function public.channel_activity(uuid) from public, anon;
revoke execute on function public.is_server_admin(uuid) from public, anon;
grant execute on function public.toggle_self_role(uuid), public.give_role_to_all(uuid), public.channel_activity(uuid), public.is_server_admin(uuid) to authenticated;

-- editing your own message may only change its text (migration kinetix4_message_edit_guard)
create or replace function public.kx_message_update_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  new.channel_id := old.channel_id; new.user_id := old.user_id; new.created_at := old.created_at;
  new.reply_to := old.reply_to; new.attachments := old.attachments; new.pinned := old.pinned;
  if char_length(new.content) > 4000 then raise exception 'Messages can be at most 4000 characters.'; end if;
  if coalesce(btrim(new.content),'') = '' and jsonb_array_length(coalesce(new.attachments,'[]'::jsonb)) = 0 then
    raise exception 'A message cannot be empty. Delete it instead.';
  end if;
  return new;
end $$;
drop trigger if exists messages_update_guard on public.messages;
create trigger messages_update_guard before update on public.messages for each row execute function public.kx_message_update_guard();

-- tighten grants (migration kinetix4_tighten_grants)
revoke execute on function public.kx_role_guard(), public.kx_member_role_guard(), public.kx_auto_roles(), public.kx_message_update_guard() from public, anon, authenticated;
revoke execute on function public.channel_accepts_messages(uuid) from public, anon;
grant execute on function public.channel_accepts_messages(uuid) to authenticated;
