-- ScaleFlow / Multi-Product AI Business SaaS Schema (Idempotent)
-- Paste this entire file into Supabase SQL Editor and click RUN once.
-- Owner email locked to: scaleupgrowthofficial@gmail.com

create extension if not exists pgcrypto;

-- 1. Platform Owner Helper
create or replace function public.is_platform_owner()
returns boolean
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'scaleupgrowthofficial@gmail.com';
$$;

-- 2. Global Site Configuration (Brand, Products, Pricing, Coupons, Blog)
create table if not exists public.site_config (
  id text primary key,
  brand jsonb not null,
  products jsonb not null,
  plans jsonb not null,
  coupons jsonb not null,
  blog_posts jsonb not null,
  updated_at timestamptz default now()
);

alter table public.site_config enable row level security;

drop policy if exists "site_config_public_read" on public.site_config;
create policy "site_config_public_read"
  on public.site_config for select
  to anon, authenticated
  using (true);

drop policy if exists "site_config_owner_write" on public.site_config;
create policy "site_config_owner_write"
  on public.site_config for all
  to authenticated
  using (public.is_platform_owner())
  with check (public.is_platform_owner());

-- 3. Inbound Website Enquiries (Demos, Waitlist, Contact Us)
create table if not exists public.inbound_enquiries (
  id text primary key,
  type text not null,
  product text not null,
  name text not null,
  business_name text default '',
  phone text not null,
  email text default '',
  city text default '',
  message text default '',
  status text default 'New',
  created_at timestamptz default now()
);

alter table public.inbound_enquiries enable row level security;

drop policy if exists "inbound_enquiries_public_insert" on public.inbound_enquiries;
create policy "inbound_enquiries_public_insert"
  on public.inbound_enquiries for insert
  to anon, authenticated
  with check (true);

drop policy if exists "inbound_enquiries_owner_select" on public.inbound_enquiries;
create policy "inbound_enquiries_owner_select"
  on public.inbound_enquiries for select
  to authenticated
  using (public.is_platform_owner());

drop policy if exists "inbound_enquiries_owner_update" on public.inbound_enquiries;
create policy "inbound_enquiries_owner_update"
  on public.inbound_enquiries for update
  to authenticated
  using (public.is_platform_owner())
  with check (public.is_platform_owner());

drop policy if exists "inbound_enquiries_owner_delete" on public.inbound_enquiries;
create policy "inbound_enquiries_owner_delete"
  on public.inbound_enquiries for delete
  to authenticated
  using (public.is_platform_owner());

-- 4. SaaS Customers Directory (Owner Admin)
create table if not exists public.saas_customers (
  id text primary key,
  owner_name text not null,
  business_name text not null,
  phone text default '',
  email text default '',
  city text default '',
  gstin text default '',
  plan_id text default 'growth',
  product_ids jsonb not null default '["sales-crm"]'::jsonb,
  billing_cycle text default 'annual',
  amount_paid integer default 0,
  status text default 'Trial',
  users_count integer default 1,
  joined_at timestamptz default now(),
  expires_at timestamptz default (now() + interval '7 days')
);

alter table public.saas_customers enable row level security;

drop policy if exists "saas_customers_owner_all" on public.saas_customers;
create policy "saas_customers_owner_all"
  on public.saas_customers for all
  to authenticated
  using (public.is_platform_owner())
  with check (public.is_platform_owner());

-- 5. Multi-Tenant Customer Workspaces
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid unique not null references auth.users(id) on delete cascade,
  business_name text default 'My Business',
  industry_preset text default 'msme',
  round_robin_enabled boolean default true,
  round_robin_index integer default 0,
  team jsonb not null default '[]'::jsonb,
  whatsapp_auto_welcome boolean default true,
  whatsapp_drip_enabled boolean default true,
  created_at timestamptz default now()
);

alter table public.workspaces enable row level security;

drop policy if exists "workspaces_owner_all" on public.workspaces;
create policy "workspaces_owner_all"
  on public.workspaces for all
  to authenticated
  using (auth.uid() = owner_user_id or public.is_platform_owner())
  with check (auth.uid() = owner_user_id or public.is_platform_owner());

-- 6. Leads Table (Tenant-Isolated)
create table if not exists public.leads (
  id text primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  company text default '',
  phone text default '',
  email text default '',
  city text default '',
  source text default 'Manual',
  stage text default 'New Lead',
  value integer default 0,
  assigned_to text default 'Owner',
  next_follow_up text default '',
  notes text default '',
  activities jsonb not null default '[]'::jsonb,
  created_at timestamptz default now(),
  last_activity_at timestamptz default now()
);

create index if not exists idx_leads_workspace on public.leads(workspace_id);

alter table public.leads enable row level security;

drop policy if exists "leads_workspace_all" on public.leads;
create policy "leads_workspace_all"
  on public.leads for all
  to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  );

-- 7. Live Trackable Quotations Table (Tenant-Isolated)
create table if not exists public.quotations (
  id text primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  quote_number text not null,
  lead_id text default '',
  customer_name text not null,
  customer_company text default '',
  customer_phone text default '',
  items jsonb not null default '[]'::jsonb,
  gst_percent integer default 18,
  status text default 'Sent',
  views integer default 0,
  last_viewed_at timestamptz,
  created_at timestamptz default now()
);

create index if not exists idx_quotations_workspace on public.quotations(workspace_id);

alter table public.quotations enable row level security;

drop policy if exists "quotations_workspace_all" on public.quotations;
create policy "quotations_workspace_all"
  on public.quotations for all
  to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  );

-- 8. Safe RPC: Auto-register newly signed-up user in Owner Admin Customers tab
create or replace function public.register_trial_customer(
  p_owner_name text,
  p_business_name text,
  p_email text,
  p_phone text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id text;
begin
  v_id := 'cust-' || lower(replace(coalesce(auth.uid()::text, gen_random_uuid()::text), '-', ''));
  insert into public.saas_customers (
    id, owner_name, business_name, phone, email, city, gstin,
    plan_id, billing_cycle, amount_paid, status, users_count, joined_at, expires_at
  )
  values (
    v_id,
    coalesce(nullif(trim(p_owner_name), ''), 'New User'),
    coalesce(nullif(trim(p_business_name), ''), 'My Business'),
    coalesce(trim(p_phone), ''),
    coalesce(trim(p_email), ''),
    '',
    '',
    'growth',
    'monthly',
    0,
    'Trial',
    1,
    now(),
    now() + interval '7 days'
  )
  on conflict (id) do nothing;
end;
$$;

grant execute on function public.register_trial_customer(text, text, text, text) to authenticated;

-- 9. Safe RPC: Public Live Quotation View Tracker
create or replace function public.get_and_track_quotation(p_quote_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quote public.quotations%rowtype;
  v_now timestamptz := now();
  v_act jsonb;
begin
  update public.quotations
  set
    views = coalesce(views, 0) + 1,
    status = case when status = 'Approved' then 'Approved' else 'Viewed' end,
    last_viewed_at = v_now
  where id = p_quote_id
  returning * into v_quote;

  if not found then
    return null;
  end if;

  if v_quote.lead_id is not null and v_quote.lead_id <> '' then
    v_act := jsonb_build_object(
      'id', 'act-' || extract(epoch from v_now)::bigint::text,
      'type', 'quote',
      'text', 'Buyer opened quotation #' || v_quote.quote_number || ' (view #' || v_quote.views || ')',
      'at', v_now
    );
    update public.leads
    set
      last_activity_at = v_now,
      activities = jsonb_build_array(v_act) || coalesce(activities, '[]'::jsonb)
    where id = v_quote.lead_id and workspace_id = v_quote.workspace_id;
  end if;

  return to_jsonb(v_quote);
end;
$$;

grant execute on function public.get_and_track_quotation(text) to anon, authenticated;

-- 10. Safe RPC: Public Quotation 1-Click Approval
create or replace function public.approve_public_quotation(p_quote_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quote public.quotations%rowtype;
  v_now timestamptz := now();
  v_act jsonb;
begin
  update public.quotations
  set
    status = 'Approved',
    last_viewed_at = v_now
  where id = p_quote_id
  returning * into v_quote;

  if not found then
    return null;
  end if;

  if v_quote.lead_id is not null and v_quote.lead_id <> '' then
    v_act := jsonb_build_object(
      'id', 'act-app-' || extract(epoch from v_now)::bigint::text,
      'type', 'quote',
      'text', 'Buyer APPROVED quotation #' || v_quote.quote_number || '!',
      'at', v_now
    );
    update public.leads
    set
      stage = 'Negotiation',
      last_activity_at = v_now,
      activities = jsonb_build_array(v_act) || coalesce(activities, '[]'::jsonb)
    where id = v_quote.lead_id and workspace_id = v_quote.workspace_id;
  end if;

  return to_jsonb(v_quote);
end;
$$;

grant execute on function public.approve_public_quotation(text) to anon, authenticated;

-- 11. Safe RPC: Public Lead Capture Form into Specific Workspace
create or replace function public.submit_public_lead(
  p_workspace_id uuid,
  p_name text,
  p_company text,
  p_phone text,
  p_city text,
  p_value integer,
  p_notes text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ws public.workspaces%rowtype;
  v_norm_phone text;
  v_existing_assignee text;
  v_team_len integer;
  v_assignee text := 'Owner';
  v_lead_id text;
  v_now timestamptz := now();
begin
  select * into v_ws from public.workspaces where id = p_workspace_id;
  if not found then
    return jsonb_build_object('added', false, 'error', 'workspace_not_found');
  end if;

  v_norm_phone := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10);

  if length(v_norm_phone) >= 10 then
    select assigned_to into v_existing_assignee
    from public.leads
    where workspace_id = p_workspace_id
      and right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 10) = v_norm_phone
    limit 1;

    if found then
      return jsonb_build_object(
        'added', false,
        'duplicate', true,
        'duplicate_assignee', v_existing_assignee
      );
    end if;
  end if;

  v_team_len := coalesce(jsonb_array_length(v_ws.team), 0);
  if v_team_len > 0 and v_ws.round_robin_enabled then
    v_assignee := coalesce(v_ws.team -> (v_ws.round_robin_index % v_team_len) ->> 'name', 'Owner');
    update public.workspaces
    set round_robin_index = round_robin_index + 1
    where id = p_workspace_id;
  elsif v_team_len > 0 then
    v_assignee := coalesce(v_ws.team -> 0 ->> 'name', 'Owner');
  end if;

  v_lead_id := 'lead-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);

  insert into public.leads (
    id, workspace_id, name, company, phone, email, city,
    source, stage, value, assigned_to, next_follow_up, notes, activities, created_at, last_activity_at
  )
  values (
    v_lead_id,
    p_workspace_id,
    trim(p_name),
    coalesce(trim(p_company), ''),
    coalesce(trim(p_phone), ''),
    '',
    coalesce(trim(p_city), ''),
    'Website Form',
    'New Lead',
    coalesce(p_value, 0),
    v_assignee,
    to_char(v_now at time zone 'Asia/Kolkata', 'YYYY-MM-DD"T"HH24:MI'),
    coalesce(trim(p_notes), 'Submitted via public smart lead form'),
    jsonb_build_array(
      jsonb_build_object(
        'id', 'act-' || extract(epoch from v_now)::bigint::text,
        'type', 'system',
        'text', 'Captured via public lead form — auto-assigned to ' || v_assignee,
        'at', v_now
      )
    ),
    v_now,
    v_now
  );

  return jsonb_build_object(
    'added', true,
    'lead_id', v_lead_id,
    'assigned_to', v_assignee
  );
end;
$$;

grant execute on function public.submit_public_lead(uuid, text, text, text, text, integer, text) to anon, authenticated;

-- 12. Explicit Role Table Grants (Required for Supabase 2026 default privileges)
grant usage on schema public to anon, authenticated;
grant select on public.site_config to anon, authenticated;
grant insert, update, delete on public.site_config to authenticated;
grant insert on public.inbound_enquiries to anon, authenticated;
grant select, update, delete on public.inbound_enquiries to authenticated;
grant select, insert, update, delete on public.saas_customers to authenticated;
grant select, insert, update, delete on public.workspaces to authenticated;
grant select, insert, update, delete on public.leads to authenticated;
grant select, insert, update, delete on public.quotations to authenticated;

-- 13. Additive Migrations for Existing Databases
alter table public.saas_customers
  add column if not exists product_ids jsonb not null default '["sales-crm"]'::jsonb;

-- 14. QR Check-In & Smart Pass Workspace Data (Optional Cloud Sync)
create table if not exists public.qr_workspaces (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

alter table public.qr_workspaces enable row level security;

drop policy if exists "qr_workspaces_owner_all" on public.qr_workspaces;
create policy "qr_workspaces_owner_all"
  on public.qr_workspaces for all
  to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  );

grant select, insert, update, delete on public.qr_workspaces to authenticated;

-- 15. Smart Attendance & Leave Workspace Data (Optional Cloud Sync)
create table if not exists public.attendance_workspaces (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

alter table public.attendance_workspaces enable row level security;

drop policy if exists "attendance_workspaces_owner_all" on public.attendance_workspaces;
create policy "attendance_workspaces_owner_all"
  on public.attendance_workspaces for all
  to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  );

grant select, insert, update, delete on public.attendance_workspaces to authenticated;

-- 16. HRM & Team Tasks Workspace Data (Optional Cloud Sync)
create table if not exists public.hrm_workspaces (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

alter table public.hrm_workspaces enable row level security;

drop policy if exists "hrm_workspaces_owner_all" on public.hrm_workspaces;
create policy "hrm_workspaces_owner_all"
  on public.hrm_workspaces for all
  to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  );

grant select, insert, update, delete on public.hrm_workspaces to authenticated;

-- 17. Restaurant AI & POS Workspace Data (Optional Cloud Sync)
create table if not exists public.restaurant_workspaces (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

alter table public.restaurant_workspaces enable row level security;

drop policy if exists "restaurant_workspaces_owner_all" on public.restaurant_workspaces;
create policy "restaurant_workspaces_owner_all"
  on public.restaurant_workspaces for all
  to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  );

grant select, insert, update, delete on public.restaurant_workspaces to authenticated;

-- 18. Hotel Management Suite (PMS) Workspace Data (Optional Cloud Sync)
create table if not exists public.hotel_workspaces (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

alter table public.hotel_workspaces enable row level security;

drop policy if exists "hotel_workspaces_owner_all" on public.hotel_workspaces;
create policy "hotel_workspaces_owner_all"
  on public.hotel_workspaces for all
  to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  );

grant select, insert, update, delete on public.hotel_workspaces to authenticated;

-- 19. Customer Self-Read Policy & Self-Serve Trial RPCs (Dashboard + Product Access Lock)
drop policy if exists "saas_customers_self_read" on public.saas_customers;
create policy "saas_customers_self_read"
  on public.saas_customers for select
  to authenticated
  using (
    public.is_platform_owner()
    or lower(coalesce(email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

create or replace function public.register_trial_customer_v2(
  p_owner_name text,
  p_business_name text,
  p_email text,
  p_phone text,
  p_city text,
  p_product_ids jsonb,
  p_users_count integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id text;
  v_products jsonb;
begin
  v_id := 'cust-' || lower(replace(coalesce(auth.uid()::text, gen_random_uuid()::text), '-', ''));
  v_products := case
    when p_product_ids is not null and jsonb_typeof(p_product_ids) = 'array' and jsonb_array_length(p_product_ids) > 0
      then p_product_ids
    else '["sales-crm"]'::jsonb
  end;

  insert into public.saas_customers (
    id, owner_name, business_name, phone, email, city, gstin,
    plan_id, product_ids, billing_cycle, amount_paid, status, users_count, joined_at, expires_at
  )
  values (
    v_id,
    coalesce(nullif(trim(p_owner_name), ''), 'New User'),
    coalesce(nullif(trim(p_business_name), ''), 'My Business'),
    coalesce(trim(p_phone), ''),
    lower(coalesce(trim(p_email), '')),
    coalesce(trim(p_city), ''),
    '',
    'growth',
    v_products,
    'annual',
    0,
    'Trial',
    greatest(1, coalesce(p_users_count, 1)),
    now(),
    now() + interval '7 days'
  )
  on conflict (id) do nothing;
end;
$$;

grant execute on function public.register_trial_customer_v2(text, text, text, text, text, jsonb, integer) to authenticated;

create or replace function public.unlock_trial_product(p_product_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_cust public.saas_customers%rowtype;
  v_next jsonb;
begin
  select * into v_cust
  from public.saas_customers
  where lower(coalesce(email, '')) = v_email
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'customer_not_found');
  end if;

  if v_cust.status <> 'Trial' then
    return jsonb_build_object('ok', false, 'error', 'not_trial');
  end if;

  v_next := coalesce(v_cust.product_ids, '["sales-crm"]'::jsonb);
  if not (v_next ? p_product_id) then
    v_next := v_next || jsonb_build_array(p_product_id);
    update public.saas_customers
    set product_ids = v_next
    where id = v_cust.id;
  end if;

  return jsonb_build_object('ok', true, 'product_ids', v_next);
end;
$$;

grant execute on function public.unlock_trial_product(text) to authenticated;

-- 20. AI Sales Closer Bot Workspace Data (Optional Cloud Sync)
create table if not exists public.bot_workspaces (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

alter table public.bot_workspaces enable row level security;

drop policy if exists "bot_workspaces_owner_all" on public.bot_workspaces;
create policy "bot_workspaces_owner_all"
  on public.bot_workspaces for all
  to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id
        and (w.owner_user_id = auth.uid() or public.is_platform_owner())
    )
  );

grant select, insert, update, delete on public.bot_workspaces to authenticated;

-- 21. 24-Hour Glitch Fix & Customer Feedback Hub
create table if not exists public.support_tickets (
  id text primary key,
  ticket_code text not null,
  user_email text not null,
  owner_name text default '',
  business_name text default '',
  phone text default '',
  product_id text default 'general',
  category text default 'Bug / Glitch',
  subject text not null,
  message text not null,
  status text default 'Open',
  owner_reply text default '',
  replied_at timestamptz,
  notified_email boolean default false,
  notified_whatsapp boolean default false,
  created_at timestamptz default now()
);

alter table public.support_tickets enable row level security;

drop policy if exists "support_tickets_select" on public.support_tickets;
create policy "support_tickets_select"
  on public.support_tickets for select
  to authenticated
  using (
    public.is_platform_owner()
    or lower(coalesce(user_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

drop policy if exists "support_tickets_insert" on public.support_tickets;
create policy "support_tickets_insert"
  on public.support_tickets for insert
  to authenticated
  with check (
    public.is_platform_owner()
    or lower(coalesce(user_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

drop policy if exists "support_tickets_owner_update" on public.support_tickets;
create policy "support_tickets_owner_update"
  on public.support_tickets for update
  to authenticated
  using (public.is_platform_owner())
  with check (public.is_platform_owner());

drop policy if exists "support_tickets_owner_delete" on public.support_tickets;
create policy "support_tickets_owner_delete"
  on public.support_tickets for delete
  to authenticated
  using (public.is_platform_owner());

grant select, insert, update, delete on public.support_tickets to authenticated;
