-- ترقية اختيارية بعد تنفيذ 02-wasla-setup.sql
-- آمنة لإعادة التشغيل: تضيف حقول الهاتف وواتساب للملفات الشخصية وتضبط الفهارس.
begin;
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists whatsapp text;
alter table public.listings add column if not exists phone text;
alter table public.listings add column if not exists whatsapp text;
create unique index if not exists profiles_username_lower_uidx on public.profiles (lower(username));
create index if not exists listings_search_title_idx on public.listings using gin (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(description,'')));
commit;

-- مهم: تسجيل الدخول باسم المستخدم مع Supabase Auth يحتاج وظيفة خادمية آمنة
-- (Edge Function) أو إضافة مزود مصادقة مخصص؛ لا تكشف عناوين البريد عبر RPC عامة.
-- الواجهة تقبل اسم المستخدم أو البريد؛ اسم المستخدم يحتاج تفعيل هذا المكوّن الخادمي.
