-- Orders for the street's group purchase of Christmas lights.
-- Tables are closed to the API (RLS on, no policies). The website calls the SECURITY DEFINER
-- functions below with the publishable key, server-side only. Every function checks its own
-- access: an order's secret edit token, or the organiser's admin key (stored hashed).

create extension if not exists pgcrypto with schema extensions;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  house_id text not null unique,
  house_number text not null,
  name text not null check (char_length(name) between 1 and 80),
  contact text check (contact is null or char_length(contact) <= 120),
  note text check (note is null or char_length(note) <= 500),
  items jsonb not null,
  total_cents integer not null check (total_cents >= 0),
  edit_token uuid not null default gen_random_uuid(),
  paid boolean not null default false,
  paid_cents integer,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.app_secrets (
  key text primary key,
  value text not null
);

create table public.facade_reports (
  id uuid primary key default gen_random_uuid(),
  house_id text not null,
  message text not null check (char_length(message) between 1 and 1000),
  contact text check (contact is null or char_length(contact) <= 120),
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;
alter table public.app_secrets enable row level security;
alter table public.facade_reports enable row level security;
revoke all on public.orders, public.app_secrets, public.facade_reports from anon, authenticated;

create or replace function public.is_admin(p_key text)
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1 from app_secrets
    where key = 'admin_key_sha256'
      and value = encode(extensions.digest(coalesce(p_key, ''), 'sha256'), 'hex')
  );
$$;

-- Public: which houses take part and what they ordered. No names or contact details.
create or replace function public.public_orders()
returns table (house_id text, items jsonb)
language sql
stable
security definer
set search_path = public
as $$
  select house_id, items from orders order by created_at;
$$;

create or replace function public.create_order(
  p_house_id text,
  p_house_number text,
  p_name text,
  p_contact text,
  p_note text,
  p_items jsonb,
  p_total_cents integer
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token uuid;
begin
  insert into orders (house_id, house_number, name, contact, note, items, total_cents)
  values (p_house_id, p_house_number, trim(p_name), nullif(trim(p_contact), ''), nullif(trim(p_note), ''), p_items, p_total_cents)
  returning edit_token into v_token;
  return v_token;
exception
  when unique_violation then
    raise exception 'already_ordered';
end;
$$;

create or replace function public.get_order(p_token uuid)
returns setof orders
language sql
stable
security definer
set search_path = public
as $$
  select * from orders where edit_token = p_token;
$$;

create or replace function public.update_order(
  p_token uuid,
  p_name text,
  p_contact text,
  p_note text,
  p_items jsonb,
  p_total_cents integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update orders
  set name = trim(p_name),
      contact = nullif(trim(p_contact), ''),
      note = nullif(trim(p_note), ''),
      items = p_items,
      total_cents = p_total_cents,
      updated_at = now()
  where edit_token = p_token;
  if not found then
    raise exception 'not_found';
  end if;
end;
$$;

create or replace function public.cancel_order(p_token uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from orders where edit_token = p_token and not paid;
  if not found then
    raise exception 'not_cancellable';
  end if;
end;
$$;

create or replace function public.report_facade(p_house_id text, p_message text, p_contact text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into facade_reports (house_id, message, contact)
  values (p_house_id, trim(p_message), nullif(trim(p_contact), ''));
$$;

create or replace function public.admin_orders(p_key text)
returns setof orders
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not is_admin(p_key) then
    raise exception 'forbidden';
  end if;
  return query select * from orders order by house_number::text;
end;
$$;

create or replace function public.admin_reports(p_key text)
returns setof facade_reports
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not is_admin(p_key) then
    raise exception 'forbidden';
  end if;
  return query select * from facade_reports order by created_at desc;
end;
$$;

create or replace function public.admin_set_paid(p_key text, p_id uuid, p_paid boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not is_admin(p_key) then
    raise exception 'forbidden';
  end if;
  update orders
  set paid = p_paid,
      paid_cents = case when p_paid then total_cents else null end,
      paid_at = case when p_paid then now() else null end
  where id = p_id;
end;
$$;

create or replace function public.admin_delete_order(p_key text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not is_admin(p_key) then
    raise exception 'forbidden';
  end if;
  delete from orders where id = p_id;
end;
$$;

revoke all on function public.is_admin(text) from public, anon, authenticated;
grant execute on function
  public.public_orders(),
  public.create_order(text, text, text, text, text, jsonb, integer),
  public.get_order(uuid),
  public.update_order(uuid, text, text, text, jsonb, integer),
  public.cancel_order(uuid),
  public.report_facade(text, text, text),
  public.admin_orders(text),
  public.admin_reports(text),
  public.admin_set_paid(text, uuid, boolean),
  public.admin_delete_order(text, uuid)
to anon;
