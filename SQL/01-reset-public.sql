-- تحذير: هذا السكربت يحذف كل الكائنات داخل schema public بالكامل.
-- يشمل الجداول والعروض والدوال والأنواع والتسلسلات والسياسات التابعة لها.
-- لا يحذف مستخدمي Supabase Auth ولا ملفات Storage.
-- نفّذه فقط على مشروع وصلة الصحيح وبعد التأكد من عدم وجود بيانات تحتاجها.

begin;

drop schema if exists public cascade;
create schema public;

grant all on schema public to postgres;
grant all on schema public to service_role;
grant usage on schema public to anon, authenticated;

commit;
