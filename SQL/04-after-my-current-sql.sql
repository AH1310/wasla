-- وصلة | ترقية إضافية بعد تشغيل SQL الذي أرسلته (الذي أنشأ profiles/listings/categories...)
-- لا تشغّل ملف reset مرة أخرى. هذا الملف لا يحذف أي بيانات، ويمكن إعادة تشغيله بأمان.
begin;

-- بيانات الاتصال في الملف الشخصي وصورة الإعلان.
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists whatsapp text;
alter table public.listings add column if not exists image_url text;
alter table public.listings add column if not exists views_count bigint not null default 0;
alter table public.listings add column if not exists expires_at timestamptz;
alter table public.listings add column if not exists country text;
alter table public.listings add column if not exists city text;
alter table public.listings add column if not exists work_mode text not null default 'remote' check (work_mode in ('remote','onsite','hybrid'));

create unique index if not exists profiles_username_lower_uidx on public.profiles (lower(username));
create index if not exists listings_search_title_idx on public.listings using gin (
  to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(description,''))
);
create index if not exists listings_active_created_idx on public.listings(status, created_at desc);

-- مزامنة الهاتف والواتساب اللذين أُدخلا وقت التسجيل إلى الملف الشخصي.
update public.profiles p
set phone = nullif(u.raw_user_meta_data->>'phone',''),
    whatsapp = nullif(u.raw_user_meta_data->>'whatsapp','')
from auth.users u
where p.id = u.id
  and (p.phone is null or p.whatsapp is null);

-- تحديث مشغل إنشاء الحساب حتى تُحفظ بيانات الهاتف والواتساب للحسابات الجديدة أيضًا.
create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_name text;
  candidate text;
  suffix integer := 0;
begin
  base_name := lower(coalesce(new.raw_user_meta_data->>'username',''));
  base_name := regexp_replace(base_name, '[^a-z0-9_]', '', 'g');
  if char_length(base_name) < 3 then
    base_name := 'user_' || substr(replace(new.id::text,'-',''),1,8);
  end if;
  base_name := substr(base_name,1,24);
  candidate := base_name;
  while exists(select 1 from public.profiles where username = candidate) loop
    suffix := suffix + 1;
    candidate := substr(base_name,1, greatest(3, 24-char_length(suffix::text)-1)) || '_' || suffix::text;
  end loop;

  insert into public.profiles(id, username, display_name, phone, whatsapp)
  values (
    new.id,
    candidate,
    coalesce(nullif(new.raw_user_meta_data->>'display_name',''), candidate),
    nullif(new.raw_user_meta_data->>'phone',''),
    nullif(new.raw_user_meta_data->>'whatsapp','')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- أقسام إضافية متوافقة مع المنصة متعددة الدول.
insert into public.categories(name,slug,description,sort_order) values
('تطوير مواقع','web-development','تصميم وتطوير المواقع والمتاجر',16),
('تطبيقات الهاتف','mobile-apps','تطبيقات Android وiOS',17),
('ذكاء اصطناعي','artificial-intelligence','حلول وأدوات الذكاء الاصطناعي',18),
('أمن سيبراني','cybersecurity','الأمن السيبراني والحماية',19),
('استضافة ودومينات','hosting-domains','الاستضافة والنطاقات',20),
('خدمات قانونية','legal-services','خدمات واستشارات قانونية',21),
('خدمات مالية ومحاسبة','finance-accounting','المحاسبة والخدمات المالية',22),
('موارد بشرية','human-resources','التوظيف وإدارة الموارد البشرية',23),
('فعاليات ومناسبات','events','الفعاليات وتنظيم المناسبات',24),
('منتجات رقمية','digital-products','قوالب وملفات ومنتجات رقمية',25),
('سيارات','cars','سيارات ومركبات',26)
on conflict (slug) do update set name=excluded.name, description=excluded.description, is_active=true;

-- مساحة عامة لصور الإعلانات، مع السماح بالرفع داخل مجلد صاحب الحساب فقط.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wasla-listing-images', 'wasla-listing-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true, file_size_limit=5242880, allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "wasla listing images public read" on storage.objects;
create policy "wasla listing images public read"
on storage.objects for select to anon, authenticated
using (bucket_id = 'wasla-listing-images');

drop policy if exists "wasla listing images owner upload" on storage.objects;
create policy "wasla listing images owner upload"
on storage.objects for insert to authenticated
with check (bucket_id = 'wasla-listing-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "wasla listing images owner update" on storage.objects;
create policy "wasla listing images owner update"
on storage.objects for update to authenticated
using (bucket_id = 'wasla-listing-images' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'wasla-listing-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "wasla listing images owner delete" on storage.objects;
create policy "wasla listing images owner delete"
on storage.objects for delete to authenticated
using (bucket_id = 'wasla-listing-images' and (storage.foldername(name))[1] = auth.uid()::text);

commit;

-- تسجيل الدخول باسم المستخدم:
-- انشر Edge Function الموجودة في supabase/functions/login-by-username
-- وأضف SUPABASE_URL وSUPABASE_ANON_KEY وSUPABASE_SERVICE_ROLE_KEY كـ Secrets في Supabase.
-- لا تضع service role key في config.js أو GitHub.
