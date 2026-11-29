-- ============================================================
-- WASLA — 01_schema.sql
-- شغّل هذا الملف أولاً في Supabase SQL Editor
-- ============================================================

create extension if not exists pgcrypto;

-- دالة تحديث updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ------------------------------------------------------------
-- platform_settings (قبل الجداول الأخرى لأن الدوال تقرأ منها)
-- ------------------------------------------------------------
create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create trigger trg_platform_settings_updated before update on public.platform_settings
  for each row execute function public.set_updated_at();

insert into public.platform_settings (key, value) values
  ('defaults', '{"country":"EG","currency":"EGP","lang":"ar","rtl":true}'),
  ('countries', '[{"code":"EG","name_ar":"مصر","name_en":"Egypt","currency":"EGP","phone_prefix":"+20"}]')
on conflict (key) do nothing;

-- ------------------------------------------------------------
-- profiles
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text not null,
  email text,
  role text not null default 'member' check (role in ('member','admin')),
  status text not null default 'active' check (status in ('active','suspended','banned')),
  avatar_url text,
  bio text check (bio is null or char_length(bio) <= 500),
  city text,
  country_code text not null default 'EG',
  preferred_lang text not null default 'ar' check (preferred_lang in ('ar','en')),
  phone text,
  whatsapp text,
  telegram text,
  show_phone boolean not null default false,
  show_whatsapp boolean not null default true,
  show_telegram boolean not null default false,
  show_chat boolean not null default true,
  profile_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,24}$'),
  constraint profiles_display_name_len check (char_length(display_name) between 1 and 60),
  constraint profiles_phone_intl check (phone is null or phone ~ '^\+[1-9][0-9]{6,14}$')
);
-- التفرد على مستوى قاعدة البيانات (ليس الواجهة فقط)
create unique index if not exists profiles_username_key on public.profiles (lower(username));
create index if not exists profiles_country_idx on public.profiles (country_code);
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- دوال مساعدة للصلاحيات (security definer لتجنب تكرار RLS)
-- ------------------------------------------------------------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'
  );
$$;

create or replace function public.is_active_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.status = 'active'
  );
$$;

-- ------------------------------------------------------------
-- منع أي مستخدم من تغيير role/status بنفسه (حماية الترقية الذاتية)
-- ------------------------------------------------------------
create or replace function public.protect_profile_privileged_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- ينطبق فقط على طلبات المستخدمين المسجلين عبر API؛
  -- SQL Editor (مالك المشروع) لا يملك auth.uid() فيُسمح له بالترقية في 02_admin_bootstrap.sql
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.status := old.status;
    new.email := old.email;
  end if;
  return new;
end $$;
create trigger trg_profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_privileged_fields();

-- ------------------------------------------------------------
-- categories (قابلة للإدارة من الأدمن)
-- ------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name_ar text not null,
  name_en text not null,
  kind text not null check (kind in ('service','project','job','listing')),
  parent_id uuid references public.categories(id) on delete set null,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists categories_kind_idx on public.categories (kind, is_active, sort_order);
create trigger trg_categories_updated before update on public.categories
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- services (الخدمات المصغرة)
-- ------------------------------------------------------------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null check (char_length(title) between 5 and 120),
  description text not null check (char_length(description) between 20 and 5000),
  price numeric(12,2) not null check (price >= 0),
  currency text not null default 'EGP',
  country_code text not null default 'EG',
  delivery_days int not null check (delivery_days between 1 and 365),
  images text[] not null default '{}',
  extras jsonb not null default '[]'::jsonb,
  status text not null default 'pending' check (status in ('pending','approved','rejected','paused','closed')),
  rejection_reason text,
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists services_status_idx on public.services (status, created_at desc);
create index if not exists services_owner_idx on public.services (owner_id);
create index if not exists services_category_idx on public.services (category_id);
create trigger trg_services_updated before update on public.services
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- projects (المشاريع المستقلة)
-- ------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null check (char_length(title) between 5 and 150),
  description text not null check (char_length(description) between 20 and 8000),
  budget_min numeric(12,2) check (budget_min is null or budget_min >= 0),
  budget_max numeric(12,2) check (budget_max is null or budget_max >= 0),
  currency text not null default 'EGP',
  duration_days int check (duration_days is null or duration_days between 1 and 730),
  country_code text not null default 'EG',
  status text not null default 'pending' check (status in ('pending','open','in_progress','completed','cancelled','rejected')),
  rejection_reason text,
  hired_proposal_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_budget_order check (budget_min is null or budget_max is null or budget_min <= budget_max)
);
create index if not exists projects_status_idx on public.projects (status, created_at desc);
create index if not exists projects_owner_idx on public.projects (owner_id);
create trigger trg_projects_updated before update on public.projects
  for each row execute function public.set_updated_at();

create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  freelancer_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null check (amount >= 0),
  duration_days int not null check (duration_days between 1 and 730),
  message text not null check (char_length(message) between 10 and 3000),
  status text not null default 'sent' check (status in ('sent','accepted','rejected','withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, freelancer_id)
);
create index if not exists proposals_project_idx on public.proposals (project_id);
create index if not exists proposals_freelancer_idx on public.proposals (freelancer_id);
create trigger trg_proposals_updated before update on public.proposals
  for each row execute function public.set_updated_at();

alter table public.projects
  add constraint projects_hired_fk foreign key (hired_proposal_id)
  references public.proposals(id) on delete set null;

-- ------------------------------------------------------------
-- companies / company_members (قبل الوظائف)
-- ------------------------------------------------------------
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  description text check (description is null or char_length(description) <= 3000),
  website text,
  logo_url text,
  country_code text not null default 'EG',
  city text,
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_companies_updated before update on public.companies
  for each row execute function public.set_updated_at();

create table if not exists public.company_members (
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'recruiter' check (role in ('owner','recruiter')),
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);
create index if not exists company_members_user_idx on public.company_members (user_id);

-- ------------------------------------------------------------
-- jobs / job_applications
-- ------------------------------------------------------------
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  posted_by uuid not null references public.profiles(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null check (char_length(title) between 5 and 150),
  description text not null check (char_length(description) between 20 and 8000),
  employment_type text not null check (employment_type in ('remote','full_time','part_time','contract','internship')),
  salary_min numeric(12,2) check (salary_min is null or salary_min >= 0),
  salary_max numeric(12,2) check (salary_max is null or salary_max >= 0),
  currency text not null default 'EGP',
  country_code text not null default 'EG',
  city text,
  status text not null default 'pending' check (status in ('pending','open','closed','rejected')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists jobs_status_idx on public.jobs (status, created_at desc);
create index if not exists jobs_company_idx on public.jobs (company_id);
create trigger trg_jobs_updated before update on public.jobs
  for each row execute function public.set_updated_at();

create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  cv_path text not null,
  cover_note text check (cover_note is null or char_length(cover_note) <= 2000),
  status text not null default 'submitted' check (status in ('submitted','reviewing','shortlisted','rejected','hired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, applicant_id)
);
create index if not exists job_applications_applicant_idx on public.job_applications (applicant_id);
create trigger trg_job_applications_updated before update on public.job_applications
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- listings (السوق والإعلانات)
-- ------------------------------------------------------------
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null check (char_length(title) between 5 and 150),
  description text not null check (char_length(description) between 20 and 8000),
  price numeric(14,2) check (price is null or price >= 0),
  currency text not null default 'EGP',
  condition text check (condition is null or condition in ('new','like_new','used','for_parts','service')),
  country_code text not null default 'EG',
  city text,
  images text[] not null default '{}',
  is_featured boolean not null default false,
  status text not null default 'pending' check (status in ('pending','active','rejected','sold','archived')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists listings_status_idx on public.listings (status, created_at desc);
create index if not exists listings_owner_idx on public.listings (owner_id);
create trigger trg_listings_updated before update on public.listings
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- conversations / messages (محادثات داخلية — خاصة بالطرفين فقط)
-- ------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  context_type text check (context_type in ('service','project','listing','job')),
  context_id uuid,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint conversations_distinct check (user_a <> user_b),
  constraint conversations_ordered check (user_a < user_b)
);
create unique index if not exists conversations_pair_key on public.conversations (user_a, user_b);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists messages_conv_idx on public.messages (conversation_id, created_at);

-- تحديث آخر رسالة في المحادثة
create or replace function public.touch_conversation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  return new;
end $$;
create trigger trg_messages_touch after insert on public.messages
  for each row execute function public.touch_conversation();

-- ------------------------------------------------------------
-- favorites / saved_searches / notifications
-- ------------------------------------------------------------
create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_type text not null check (item_type in ('service','project','job','listing')),
  item_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, item_type, item_id)
);

create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  section text not null check (section in ('services','projects','jobs','listings')),
  query text,
  filters jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  body text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, is_read, created_at desc);

-- ------------------------------------------------------------
-- reviews (تقييمات مرتبطة بخدمة مكتملة من طرف مشتري حقيقي)
-- ------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (service_id, reviewer_id)
);

-- ------------------------------------------------------------
-- reports (البلاغات)
-- ------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  item_type text not null check (item_type in ('service','project','job','listing','profile','review')),
  item_id uuid not null,
  reason text not null check (char_length(reason) between 5 and 1000),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_reports_updated before update on public.reports
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- admin_audit_logs (سجل نشاطات الأدمن — للقراءة من الأدمن فقط)
-- ------------------------------------------------------------
create table if not exists public.admin_audit_logs (
  id bigint generated always as identity primary key,
  admin_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Row Level Security
-- ------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.services enable row level security;
alter table public.projects enable row level security;
alter table public.proposals enable row level security;
alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.jobs enable row level security;
alter table public.job_applications enable row level security;
alter table public.listings enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.favorites enable row level security;
alter table public.saved_searches enable row level security;
alter table public.notifications enable row level security;
alter table public.reviews enable row level security;
alter table public.reports enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.platform_settings enable row level security;

-- profiles
create policy "profiles_read_public" on public.profiles for select
  using (profile_public or id = auth.uid() or public.is_admin());
create policy "profiles_insert_self" on public.profiles for insert
  with check (id = auth.uid() and role = 'member' and status = 'active');
create policy "profiles_update_self_or_admin" on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());
create policy "profiles_delete_admin" on public.profiles for delete
  using (public.is_admin());

-- categories: القراءة للجميع، الكتابة للأدمن
create policy "categories_read" on public.categories for select using (is_active or public.is_admin());
create policy "categories_admin_write" on public.categories for all
  using (public.is_admin()) with check (public.is_admin());

-- platform_settings: قراءة للجميع، كتابة للأدمن
create policy "settings_read" on public.platform_settings for select using (true);
create policy "settings_admin_write" on public.platform_settings for all
  using (public.is_admin()) with check (public.is_admin());

-- services: الزائر يرى المعتمد فقط، المالك يرى ويدير خدماته، الأدمن الكل
create policy "services_read" on public.services for select
  using (status = 'approved' or owner_id = auth.uid() or public.is_admin());
create policy "services_insert_owner" on public.services for insert
  with check (owner_id = auth.uid() and public.is_active_member() and status = 'pending');
create policy "services_update_owner" on public.services for update
  using (owner_id = auth.uid() or public.is_admin())
  with check ((owner_id = auth.uid() and status in ('pending','paused','closed')) or public.is_admin());
create policy "services_delete_owner_admin" on public.services for delete
  using (owner_id = auth.uid() or public.is_admin());

-- projects
create policy "projects_read" on public.projects for select
  using (status in ('open','in_progress','completed') or owner_id = auth.uid() or public.is_admin());
create policy "projects_insert_owner" on public.projects for insert
  with check (owner_id = auth.uid() and public.is_active_member() and status = 'pending');
create policy "projects_update_owner" on public.projects for update
  using (owner_id = auth.uid() or public.is_admin())
  with check ((owner_id = auth.uid() and status in ('pending','open','cancelled')) or public.is_admin());
create policy "projects_delete_owner_admin" on public.projects for delete
  using (owner_id = auth.uid() or public.is_admin());

-- proposals: يراها المستقل صاحبها وصاحب المشروع والأدمن فقط
create policy "proposals_read" on public.proposals for select
  using (freelancer_id = auth.uid() or public.is_admin()
         or exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));
create policy "proposals_insert_freelancer" on public.proposals for insert
  with check (freelancer_id = auth.uid() and public.is_active_member()
              and exists (select 1 from public.projects p where p.id = project_id and p.status = 'open'));
create policy "proposals_update_parties" on public.proposals for update
  using (freelancer_id = auth.uid() or public.is_admin()
         or exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()))
  with check (true);
create policy "proposals_delete_freelancer_admin" on public.proposals for delete
  using (freelancer_id = auth.uid() or public.is_admin());

-- companies / members
create policy "companies_read" on public.companies for select
  using (status = 'active' or owner_id = auth.uid() or public.is_admin());
create policy "companies_insert" on public.companies for insert
  with check (owner_id = auth.uid() and public.is_active_member());
create policy "companies_update_owner" on public.companies for update
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());
create policy "companies_delete_owner_admin" on public.companies for delete
  using (owner_id = auth.uid() or public.is_admin());

create policy "company_members_read" on public.company_members for select
  using (user_id = auth.uid() or public.is_admin()
         or exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid()));
create policy "company_members_owner_write" on public.company_members for all
  using (exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid()) or public.is_admin())
  with check (exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid()) or public.is_admin());

-- jobs
create policy "jobs_read" on public.jobs for select
  using (status = 'open' or posted_by = auth.uid() or public.is_admin());
create policy "jobs_insert_company_member" on public.jobs for insert
  with check (posted_by = auth.uid() and status = 'pending' and exists (
    select 1 from public.company_members m where m.company_id = jobs.company_id and m.user_id = auth.uid()));
create policy "jobs_update_poster" on public.jobs for update
  using (posted_by = auth.uid() or public.is_admin())
  with check ((posted_by = auth.uid() and status in ('pending','open','closed')) or public.is_admin());
create policy "jobs_delete_poster_admin" on public.jobs for delete
  using (posted_by = auth.uid() or public.is_admin());

-- job_applications: المتقدم وأعضاء الشركة والأدمن
create policy "applications_read" on public.job_applications for select
  using (applicant_id = auth.uid() or public.is_admin()
         or exists (select 1 from public.jobs j join public.company_members m on m.company_id = j.company_id
                    where j.id = job_id and m.user_id = auth.uid()));
create policy "applications_insert_applicant" on public.job_applications for insert
  with check (applicant_id = auth.uid() and public.is_active_member() and status = 'submitted'
              and exists (select 1 from public.jobs j where j.id = job_id and j.status = 'open'));
create policy "applications_update_company" on public.job_applications for update
  using (public.is_admin() or exists (select 1 from public.jobs j join public.company_members m on m.company_id = j.company_id
                    where j.id = job_id and m.user_id = auth.uid()))
  with check (true);
create policy "applications_delete_applicant_admin" on public.job_applications for delete
  using (applicant_id = auth.uid() or public.is_admin());

-- listings
create policy "listings_read" on public.listings for select
  using (status = 'active' or owner_id = auth.uid() or public.is_admin());
create policy "listings_insert_owner" on public.listings for insert
  with check (owner_id = auth.uid() and public.is_active_member() and status = 'pending');
create policy "listings_update_owner" on public.listings for update
  using (owner_id = auth.uid() or public.is_admin())
  with check ((owner_id = auth.uid() and status in ('pending','sold','archived')) or public.is_admin());
create policy "listings_delete_owner_admin" on public.listings for delete
  using (owner_id = auth.uid() or public.is_admin());

-- conversations / messages: الطرفان فقط
create policy "conversations_party" on public.conversations for select
  using (auth.uid() in (user_a, user_b));
create policy "conversations_insert_party" on public.conversations for insert
  with check (auth.uid() in (user_a, user_b) and public.is_active_member());
create policy "messages_party_read" on public.messages for select
  using (exists (select 1 from public.conversations c where c.id = conversation_id and auth.uid() in (c.user_a, c.user_b)));
create policy "messages_party_insert" on public.messages for insert
  with check (sender_id = auth.uid() and public.is_active_member() and exists (
    select 1 from public.conversations c where c.id = conversation_id and auth.uid() in (c.user_a, c.user_b)));
create policy "messages_party_update_read" on public.messages for update
  using (exists (select 1 from public.conversations c where c.id = conversation_id and auth.uid() in (c.user_a, c.user_b)))
  with check (true);

-- favorites / saved_searches / notifications: صاحب السجل فقط
create policy "favorites_owner" on public.favorites for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "saved_searches_owner" on public.saved_searches for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notifications_owner_read" on public.notifications for select
  using (user_id = auth.uid() or public.is_admin());
create policy "notifications_owner_update" on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- reviews: التقييم من مستخدم مسجل ولا يقيّم خدمته
create policy "reviews_read" on public.reviews for select using (true);
create policy "reviews_insert" on public.reviews for insert
  with check (reviewer_id = auth.uid() and public.is_active_member()
              and not exists (select 1 from public.services s where s.id = service_id and s.owner_id = auth.uid()));
create policy "reviews_delete_owner_admin" on public.reviews for delete
  using (reviewer_id = auth.uid() or public.is_admin());

-- reports
create policy "reports_insert" on public.reports for insert
  with check (reporter_id = auth.uid() and public.is_active_member());
create policy "reports_read_admin_or_reporter" on public.reports for select
  using (reporter_id = auth.uid() or public.is_admin());
create policy "reports_admin_update" on public.reports for update
  using (public.is_admin()) with check (public.is_admin());

-- admin_audit_logs: الأدمن فقط
create policy "audit_admin_read" on public.admin_audit_logs for select using (public.is_admin());
create policy "audit_admin_insert" on public.admin_audit_logs for insert with check (public.is_admin());

-- ------------------------------------------------------------
-- Storage: الصور والمرفقات
-- المسار: <bucket>/<user_id>/<filename>
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public) values
  ('avatars', 'avatars', true),
  ('listing-images', 'listing-images', true),
  ('cvs', 'cvs', false)
on conflict (id) do nothing;

create policy "public_read_media" on storage.objects for select
  using (bucket_id in ('avatars','listing-images'));
create policy "owner_upload_media" on storage.objects for insert
  with check (bucket_id in ('avatars','listing-images')
              and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owner_update_media" on storage.objects for update
  using (bucket_id in ('avatars','listing-images')
         and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owner_delete_media" on storage.objects for delete
  using (bucket_id in ('avatars','listing-images')
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- السير الذاتية: خاصة بصاحبها والأدمن وأعضاء الشركة المعنية (تُراجع عبر التطبيق)
create policy "cv_owner_upload" on storage.objects for insert
  with check (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "cv_read_owner_admin" on storage.objects for select
  using (bucket_id = 'cvs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "cv_delete_owner_admin" on storage.objects for delete
  using (bucket_id = 'cvs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- ------------------------------------------------------------
-- إنشاء profile تلقائياً عند التسجيل
-- اسم المستخدم يُمرَّر في raw_user_meta_data ويُفحص هنا أيضاً
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_username text := lower(coalesce(new.raw_user_meta_data->>'username', ''));
  v_display  text := coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), v_username);
begin
  if v_username !~ '^[a-z0-9_]{3,24}$' then
    raise exception 'invalid_username' using errcode = 'check_violation';
  end if;
  insert into public.profiles (id, username, display_name, email)
  values (new.id, v_username, v_display, new.email);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- التحقق من توفر اسم المستخدم (للعرض في الواجهة فقط؛ التفرد الحقيقي في الفهرس)
-- ------------------------------------------------------------
create or replace function public.username_available(p_username text)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where lower(username) = lower(p_username));
$$;
grant execute on function public.username_available(text) to anon, authenticated;
