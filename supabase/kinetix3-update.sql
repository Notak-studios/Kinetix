-- Kinetix 3 database update
-- ALREADY APPLIED to the kinetix project on 4 Dec 2026 as migration "kinetix3_profiles_attachments".
-- Kept for reference; safe to run again.
alter table public.profiles add column if not exists avatar_frame text not null default 'none';
alter table public.profiles add column if not exists nameplate   text not null default 'none';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_avatar_frame_check') then
    alter table public.profiles add constraint profiles_avatar_frame_check check (avatar_frame ~ '^[a-z0-9_-]{1,24}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_nameplate_check') then
    alter table public.profiles add constraint profiles_nameplate_check check (nameplate ~ '^[a-z0-9_-]{1,24}$');
  end if;
end $$;
alter table public.messages    drop constraint if exists messages_content_check;
alter table public.messages    add  constraint messages_content_check
  check (char_length(content) <= 4000 and (char_length(content) >= 1 or jsonb_array_length(attachments) > 0));
alter table public.dm_messages drop constraint if exists dm_messages_content_check;
alter table public.dm_messages add  constraint dm_messages_content_check
  check (char_length(content) <= 4000 and (char_length(content) >= 1 or jsonb_array_length(attachments) > 0));
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'messages_attachments_check') then
    alter table public.messages add constraint messages_attachments_check check (jsonb_typeof(attachments) = 'array' and jsonb_array_length(attachments) <= 10);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'dm_messages_attachments_check') then
    alter table public.dm_messages add constraint dm_messages_attachments_check check (jsonb_typeof(attachments) = 'array' and jsonb_array_length(attachments) <= 10);
  end if;
end $$;
