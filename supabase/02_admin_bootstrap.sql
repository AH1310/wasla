-- ============================================================
-- WASLA — 02_admin_bootstrap.sql
-- يُنفَّذ يدوياً من مالك مشروع Supabase، بعد:
--   1) تشغيل 01_schema.sql
--   2) إنشاء الحساب ah10med2013@gmail.com من صفحة التسجيل في الموقع
-- لا يمنح هذا الملف أي صلاحية تلقائياً، ولا يُستدعى من الواجهة.
-- ============================================================

update public.profiles p
set role = 'admin'
from auth.users u
where p.id = u.id
  and lower(u.email) = 'ah10med2013@gmail.com';

-- تحقق: يجب أن يظهر صف واحد بدور admin
select p.id, p.username, u.email, p.role, p.status
from public.profiles p
join auth.users u on u.id = p.id
where lower(u.email) = 'ah10med2013@gmail.com';

-- سجل تدقيق لعملية الترقية الأولى
insert into public.admin_audit_logs (admin_id, action, target_type, target_id, details)
select p.id, 'bootstrap_admin', 'profile', p.id::text, '{"source":"02_admin_bootstrap.sql"}'::jsonb
from public.profiles p
join auth.users u on u.id = p.id
where lower(u.email) = 'ah10med2013@gmail.com' and p.role = 'admin';
