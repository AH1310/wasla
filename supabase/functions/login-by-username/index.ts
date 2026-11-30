import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { ...cors, "Content-Type": "application/json" } });

  try {
    const { username, password } = await req.json();
    const cleanUsername = String(username || "").trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername) || typeof password !== "string" || password.length < 1) {
      return new Response(JSON.stringify({ error: "بيانات الدخول غير صحيحة." }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
    }

    const url = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    if (!url || !anonKey || !serviceKey) throw new Error("Function secrets are not configured");

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: profile, error: profileError } = await admin
      .from("profiles").select("id").eq("username", cleanUsername).maybeSingle();
    if (profileError || !profile) {
      return new Response(JSON.stringify({ error: "اسم المستخدم أو كلمة المرور غير صحيحة." }), { status: 401, headers: { ...cors, "Content-Type": "application/json" } });
    }

    const { data: userData, error: userError } = await admin.auth.admin.getUserById(profile.id);
    const email = userData?.user?.email;
    if (userError || !email) {
      return new Response(JSON.stringify({ error: "تعذر التحقق من بيانات الحساب." }), { status: 401, headers: { ...cors, "Content-Type": "application/json" } });
    }

    const publicClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await publicClient.auth.signInWithPassword({ email, password });
    if (authError || !authData.session) {
      return new Response(JSON.stringify({ error: "اسم المستخدم أو كلمة المرور غير صحيحة." }), { status: 401, headers: { ...cors, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ session: authData.session }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
  } catch (_error) {
    return new Response(JSON.stringify({ error: "تعذر تسجيل الدخول الآن. حاول مرة أخرى." }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
