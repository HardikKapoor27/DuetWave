create table dw_events(
  id bigint generated always as identity primary key,
  room text not null, kind text not null check(kind in('chat','play','minute')),
  name text, body text check(length(body)<400000),
  user_id uuid not null default auth.uid(), at timestamptz not null default now());
create index on dw_events(room,at desc);
alter table dw_events enable row level security; -- no policies: access only through the functions below
create function dw_save(p_room text,p_kind text,p_name text,p_body text) returns void
language sql security definer set search_path=public as $$
  insert into dw_events(room,kind,name,body) select p_room,p_kind,p_name,p_body where auth.uid() is not null $$;
create function dw_load(p_room text) returns setof dw_events
language sql security definer set search_path=public as $$
  select * from dw_events where room=p_room and auth.uid() is not null order by at desc limit 5000 $$;
