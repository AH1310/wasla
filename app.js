/* ============================================================
   WASLA — app.js (الجزء الأول: الإعداد، اللغة، الوضع، المصادقة، التوجيه)
   ============================================================ */
(function () {
  "use strict";

  const CFG = window.WASLA_CONFIG;
  const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });

  /* ---------- أدوات عامة ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(state.lang === "ar" ? "ar-EG" : "en-GB") : "");
  const fmtMoney = (n, cur) => (n == null ? "—" : `${Number(n).toLocaleString(state.lang === "ar" ? "ar-EG" : "en-GB")} ${cur || CFG.DEFAULT_CURRENCY}`);
  const onlyDigits = (s) => String(s || "").replace(/\D/g, "");

  function toast(msg, ok = true) {
    const el = $("#toast");
    el.textContent = msg;
    el.style.background = ok ? "" : "var(--danger)";
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 3200);
  }

  /* ---------- الحالة ---------- */
  const state = {
    lang: localStorage.getItem("wasla.lang") || CFG.DEFAULT_LANG,
    theme: localStorage.getItem("wasla.theme") || "light",
    user: null,
    profile: null,
    categories: [],
  };

  /* ---------- الترجمة ---------- */
  const I18N = {
    ar: {
      "nav.services": "الخدمات", "nav.projects": "المشاريع", "nav.jobs": "الوظائف",
      "nav.listings": "الإعلانات", "nav.categories": "التصنيفات", "nav.about": "من نحن",
      "nav.contact": "اتصل بنا", "nav.privacy": "سياسة الخصوصية", "nav.terms": "الشروط",
      "search.placeholder": "ابحث...", "footer.tagline": "منصة تربط الخدمات والمشاريع والوظائف والإعلانات.",
      "footer.partners": "مشاريع أخرى:",
      "auth.login": "تسجيل الدخول", "auth.signup": "إنشاء حساب", "auth.logout": "خروج",
      "auth.email": "البريد الإلكتروني", "auth.password": "كلمة المرور", "auth.forgot": "نسيت كلمة المرور؟",
      "auth.username": "اسم المستخدم", "auth.display": "الاسم الظاهر", "auth.reset": "إرسال رابط الاستعادة",
      "auth.newpass": "كلمة المرور الجديدة", "auth.save_pass": "حفظ كلمة المرور",
      "common.save": "حفظ", "common.cancel": "إلغاء", "common.loading": "جارٍ التحميل...",
      "common.empty": "لا توجد عناصر حالياً.", "common.publish": "نشر", "common.approve": "قبول",
      "common.reject": "رفض", "common.delete": "حذف", "common.report": "إبلاغ", "common.fav": "مفضلة",
      "common.message": "محادثة داخل المنصة", "common.view": "عرض", "common.back": "رجوع",
      "common.login_required": "سجّل الدخول أولاً للمتابعة.", "common.all": "الكل",
      "common.status": "الحالة", "common.title": "العنوان", "common.description": "الوصف",
      "common.price": "السعر", "common.category": "التصنيف", "common.country": "الدولة",
      "common.city": "المدينة", "common.images": "الصور", "common.search_btn": "بحث",
      "home.hero_title": "وصلة… كل ما تحتاجه في مكان واحد",
      "home.hero_sub": "خدمات، مشاريع مستقلة، وظائف، وإعلانات — بتجربة واحدة واضحة وآمنة.",
      "home.cta_services": "تصفح الخدمات", "home.cta_post": "انشر الآن",
      "home.stats": "إحصائيات حقيقية", "home.stat_members": "الأعضاء", "home.stat_services": "الخدمات",
      "home.stat_projects": "المشاريع", "home.stat_jobs": "الوظائف", "home.stat_listings": "الإعلانات",
      "home.latest": "أحدث", "home.see_all": "عرض الكل",
      "svc.new": "نشر خدمة", "svc.delivery": "مدة التسليم (أيام)", "svc.none": "لا توجد خدمات معتمدة بعد.",
      "prj.new": "نشر مشروع", "prj.budget_min": "الحد الأدنى للميزانية", "prj.budget_max": "الحد الأعلى للميزانية",
      "prj.duration": "المدة (أيام)", "prj.none": "لا توجد مشاريع مفتوحة بعد.",
      "prj.propose": "تقديم عرض", "prj.amount": "قيمة العرض", "prj.msg": "رسالة العرض",
      "job.new": "نشر وظيفة", "job.none": "لا توجد وظائف معتمدة بعد.", "job.apply": "التقديم على الوظيفة",
      "job.cv": "السيرة الذاتية (PDF)", "job.cover": "ملاحظة مختصرة", "job.type": "نوع الدوام",
      "job.company_needed": "أنشئ شركة أولاً من صفحة ملفك الشخصي.", "job.company_name": "اسم الشركة",
      "lst.new": "نشر إعلان", "lst.none": "لا توجد إعلانات معتمدة بعد.", "lst.condition": "حالة السلعة",
      "lst.search_hint": "ابحث بالكلمات أو اختر التصنيف",
      "contact.wa": "واتساب", "contact.tg": "تيليجرام", "contact.call": "اتصال",
      "contact.chat": "محادثة", "contact.none": "لم يُفعّل مقدم العرض وسائل تواصل ظاهرة.",
      "profile.edit": "تعديل الملف", "profile.bio": "نبذة شخصية", "profile.city": "المدينة",
      "profile.country": "الدولة", "profile.lang": "اللغة المفضلة", "profile.avatar": "صورة شخصية",
      "profile.privacy": "إعدادات الخصوصية", "profile.show_phone": "إظهار رقم الاتصال",
      "profile.show_wa": "إظهار واتساب", "profile.show_tg": "إظهار تيليجرام", "profile.show_chat": "السماح بالمحادثات",
      "profile.public": "ملف شخصي عام", "profile.whatsapp": "رقم واتساب (+...)", "profile.telegram": "اسم مستخدم تيليجرام",
      "profile.phone": "رقم الهاتف (+...)", "profile.saved": "تم حفظ الملف الشخصي.",
      "chat.title": "المحادثات", "chat.none": "لا توجد محادثات بعد.", "chat.send": "إرسال", "chat.write": "اكتب رسالة...",
      "admin.title": "لوحة الإدارة", "admin.denied": "هذه الصفحة متاحة للأدمن فقط.",
      "admin.members": "إجمالي الأعضاء", "admin.pending": "بانتظار المراجعة", "admin.users": "المستخدمون",
      "admin.reports": "البلاغات", "admin.cats": "التصنيفات", "admin.audit": "سجل النشاطات",
      "admin.suspend": "تعليق", "admin.ban": "حظر", "admin.activate": "تفعيل", "admin.new_cat": "تصنيف جديد",
      "admin.slug": "المعرّف (slug)", "admin.name_ar": "الاسم بالعربية", "admin.name_en": "الاسم بالإنجليزية",
      "admin.kind": "النوع", "admin.none": "لا يوجد.",
      "contact.title": "اتصل بنا", "contact.msg": "رسالتك", "contact.sent": "تم استلام رسالتك، شكراً لك.",
      "legal.note": "نص مبدئي يحتاج مراجعة قانونية قبل الإطلاق الرسمي.",
      "err.generic": "حدث خطأ، حاول مرة أخرى.", "err.username_taken": "اسم المستخدم محجوز، اختر اسماً آخر.",
      "err.username_format": "اسم المستخدم: 3–24 حرفاً، إنجليزي صغير وأرقام وشرطة سفلية فقط.",
      "err.login": "البريد أو كلمة المرور غير صحيحة.", "err.suspended": "هذا الحساب موقوف.",
      "reset.sent": "أرسلنا رابط الاستعادة إلى بريدك.", "reset.done": "تم تغيير كلمة المرور بنجاح.",
      "signup.ok": "تم إنشاء الحساب.", "login.ok": "أهلاً بعودتك!", "logout.ok": "تم تسجيل الخروج.",
      "common.not_found": "العنصر غير موجود أو غير متاح.", "common.saved": "تم الحفظ.",
      "common.sent": "تم الإرسال.", "common.fav_added": "أُضيف إلى المفضلة.", "common.fav_removed": "أُزيل من المفضلة.",
      "report.sent": "تم استلام البلاغ.", "report.reason": "سبب البلاغ",
      "common.id_contact": "المعرّف", "common.rejection": "سبب الرفض (اختياري)",
    },
    en: {
      "nav.services": "Services", "nav.projects": "Projects", "nav.jobs": "Jobs",
      "nav.listings": "Classifieds", "nav.categories": "Categories", "nav.about": "About",
      "nav.contact": "Contact", "nav.privacy": "Privacy", "nav.terms": "Terms",
      "search.placeholder": "Search...", "footer.tagline": "A platform connecting services, projects, jobs and classifieds.",
      "footer.partners": "Other projects:",
      "auth.login": "Log in", "auth.signup": "Sign up", "auth.logout": "Log out",
      "auth.email": "Email", "auth.password": "Password", "auth.forgot": "Forgot password?",
      "auth.username": "Username", "auth.display": "Display name", "auth.reset": "Send reset link",
      "auth.newpass": "New password", "auth.save_pass": "Save password",
      "common.save": "Save", "common.cancel": "Cancel", "common.loading": "Loading...",
      "common.empty": "Nothing here yet.", "common.publish": "Publish", "common.approve": "Approve",
      "common.reject": "Reject", "common.delete": "Delete", "common.report": "Report", "common.fav": "Favorite",
      "common.message": "Message on WASLA", "common.view": "View", "common.back": "Back",
      "common.login_required": "Please log in to continue.", "common.all": "All",
      "common.status": "Status", "common.title": "Title", "common.description": "Description",
      "common.price": "Price", "common.category": "Category", "common.country": "Country",
      "common.city": "City", "common.images": "Images", "common.search_btn": "Search",
      "home.hero_title": "WASLA — everything you need in one place",
      "home.hero_sub": "Services, freelance projects, jobs and classifieds — one clear, safe experience.",
      "home.cta_services": "Browse services", "home.cta_post": "Post now",
      "home.stats": "Live stats", "home.stat_members": "Members", "home.stat_services": "Services",
      "home.stat_projects": "Projects", "home.stat_jobs": "Jobs", "home.stat_listings": "Listings",
      "home.latest": "Latest", "home.see_all": "See all",
      "svc.new": "Post a service", "svc.delivery": "Delivery (days)", "svc.none": "No approved services yet.",
      "prj.new": "Post a project", "prj.budget_min": "Minimum budget", "prj.budget_max": "Maximum budget",
      "prj.duration": "Duration (days)", "prj.none": "No open projects yet.",
      "prj.propose": "Submit proposal", "prj.amount": "Offer amount", "prj.msg": "Proposal message",
      "job.new": "Post a job", "job.none": "No approved jobs yet.", "job.apply": "Apply",
      "job.cv": "CV (PDF)", "job.cover": "Short note", "job.type": "Employment type",
      "job.company_needed": "Create a company first from your profile.", "job.company_name": "Company name",
      "lst.new": "Post a listing", "lst.none": "No approved listings yet.", "lst.condition": "Item condition",
      "lst.search_hint": "Search by keyword or pick a category",
      "contact.wa": "WhatsApp", "contact.tg": "Telegram", "contact.call": "Call",
      "contact.chat": "Chat", "contact.none": "The provider has not enabled any public contact method.",
      "profile.edit": "Edit profile", "profile.bio": "Bio", "profile.city": "City",
      "profile.country": "Country", "profile.lang": "Preferred language", "profile.avatar": "Avatar",
      "profile.privacy": "Privacy settings", "profile.show_phone": "Show phone number",
      "profile.show_wa": "Show WhatsApp", "profile.show_tg": "Show Telegram", "profile.show_chat": "Allow in-app chat",
      "profile.public": "Public profile", "profile.whatsapp": "WhatsApp number (+...)", "profile.telegram": "Telegram username",
      "profile.phone": "Phone (+...)", "profile.saved": "Profile saved.",
      "chat.title": "Messages", "chat.none": "No conversations yet.", "chat.send": "Send", "chat.write": "Write a message...",
      "admin.title": "Admin panel", "admin.denied": "This page is for admins only.",
      "admin.members": "Total members", "admin.pending": "Awaiting review", "admin.users": "Users",
      "admin.reports": "Reports", "admin.cats": "Categories", "admin.audit": "Audit log",
      "admin.suspend": "Suspend", "admin.ban": "Ban", "admin.activate": "Activate", "admin.new_cat": "New category",
      "admin.slug": "Slug", "admin.name_ar": "Arabic name", "admin.name_en": "English name",
      "admin.kind": "Kind", "admin.none": "None.",
      "contact.title": "Contact us", "contact.msg": "Your message", "contact.sent": "Thanks, we received your message.",
      "legal.note": "Draft text — requires legal review before official launch.",
      "err.generic": "Something went wrong, please try again.", "err.username_taken": "This username is taken, choose another.",
      "err.username_format": "Username: 3–24 chars, lowercase letters, digits and underscores only.",
      "err.login": "Email or password is incorrect.", "err.suspended": "This account is suspended.",
      "reset.sent": "We sent a reset link to your email.", "reset.done": "Password changed successfully.",
      "signup.ok": "Account created.", "login.ok": "Welcome back!", "logout.ok": "Logged out.",
      "common.not_found": "Item not found or not available.", "common.saved": "Saved.",
      "common.sent": "Sent.", "common.fav_added": "Added to favorites.", "common.fav_removed": "Removed from favorites.",
      "report.sent": "Report received.", "report.reason": "Reason for report",
      "common.id_contact": "ID", "common.rejection": "Rejection reason (optional)",
    },
  };
  const t = (k) => (I18N[state.lang] && I18N[state.lang][k]) || I18N.ar[k] || k;
  const catName = (c) => (state.lang === "ar" ? c.name_ar : c.name_en);

  function applyStaticI18n() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
    document.documentElement.dataset.theme = state.theme;
    document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => (el.placeholder = t(el.dataset.i18nPlaceholder)));
    document.title = state.lang === "ar" ? "وصلة WASLA" : "WASLA";
    $("#langBtn").textContent = state.lang === "ar" ? "EN" : "عربي";
    $("#themeBtn").textContent = state.theme === "dark" ? "☀️" : "🌙";
  }

  function setLang(l) {
    state.lang = l;
    localStorage.setItem("wasla.lang", l);
    applyStaticI18n();
    renderAuth();
    route();
  }
  function setTheme(th) {
    state.theme = th;
    localStorage.setItem("wasla.theme", th);
    applyStaticI18n();
  }

  /* ---------- الجلسة والملف الشخصي ---------- */
  async function loadProfile() {
    state.profile = null;
    if (!state.user) return;
    const { data } = await sb.from("profiles").select("*").eq("id", state.user.id).maybeSingle();
    state.profile = data || null;
    if (data && data.preferred_lang && data.preferred_lang !== state.lang) {
      state.lang = data.preferred_lang;
      localStorage.setItem("wasla.lang", state.lang);
      applyStaticI18n();
    }
  }
  const isAdmin = () => !!(state.profile && state.profile.role === "admin");

  async function loadCategories() {
    const { data } = await sb.from("categories").select("*").eq("is_active", true).order("sort_order");
    state.categories = data || [];
  }

  function renderAuth() {
    const box = $("#authArea");
    if (!state.user) {
      box.innerHTML = `<a class="btn sm" href="#/login">${t("auth.login")}</a>
                       <a class="btn sm navy" href="#/signup">${t("auth.signup")}</a>`;
      return;
    }
    const p = state.profile;
    const name = esc(p ? p.display_name : state.user.email);
    const initial = esc((p ? p.display_name : state.user.email || "?").charAt(0).toUpperCase());
    const avatar = p && p.avatar_url ? `<img class="avatar" src="${esc(p.avatar_url)}" alt="">` : `<span class="avatar">${initial}</span>`;
    box.innerHTML = `
      <a class="user-chip" href="#/me">${avatar}<span>${name}</span></a>
      ${isAdmin() ? `<a class="btn sm orange" href="#/admin">${t("admin.title")}</a>` : ""}
      <a class="btn sm ghost" href="#/chat">💬</a>
      <button class="btn sm ghost" id="logoutBtn" type="button">${t("auth.logout")}</button>`;
    $("#logoutBtn").onclick = logout;
  }

  async function logout() {
    await sb.auth.signOut();
    toast(t("logout.ok"));
    location.hash = "#/";
  }

  /* ---------- مصادقة ---------- */
  const USERNAME_RE = /^[a-z0-9_]{3,24}$/;

  async function signup(e) {
    e.preventDefault();
    const f = e.target;
    const username = f.username.value.trim().toLowerCase();
    const display = f.display.value.trim();
    const email = f.email.value.trim();
    const password = f.password.value;
    const msg = $("#authMsg");
    msg.className = "";
    if (!USERNAME_RE.test(username)) return (msg.className = "error", msg.textContent = t("err.username_format"));
    if (password.length < 8) return (msg.className = "error", msg.textContent = state.lang === "ar" ? "كلمة المرور 8 أحرف على الأقل." : "Password must be at least 8 characters.");

    // فحص مبدئي للعرض فقط؛ التفرد الحقيقي مفروض بفهرس قاعدة البيانات
    const { data: free } = await sb.rpc("username_available", { p_username: username });
    if (free === false) return (msg.className = "error", msg.textContent = t("err.username_taken"));

    const { data, error } = await sb.auth.signUp({
      email, password,
      options: { data: { username, display_name: display }, emailRedirectTo: CFG.SITE_URL + "/" },
    });
    if (error) {
      const m = (error.message || "").toLowerCase();
      let text = t("err.generic");
      if (m.includes("invalid_username")) text = t("err.username_format");
      else if (m.includes("duplicate") || m.includes("unique") || m.includes("profiles_username")) text = t("err.username_taken");
      else if (m.includes("already")) text = state.lang === "ar" ? "هذا البريد مسجل بالفعل." : "This email is already registered.";
      return (msg.className = "error", msg.textContent = text);
    }
    if (data.session) {
      toast(t("signup.ok"));
      location.hash = "#/me";
    } else {
      msg.className = "success";
      msg.textContent = t("signup.ok");
    }
  }

  async function login(e) {
    e.preventDefault();
    const f = e.target;
    const msg = $("#authMsg");
    msg.className = "";
    const { data, error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
    if (error) return (msg.className = "error", msg.textContent = t("err.login"));
    if (data.user) {
      await loadProfile();
      if (state.profile && state.profile.status !== "active") {
        await sb.auth.signOut();
        return (msg.className = "error", msg.textContent = t("err.suspended"));
      }
      toast(t("login.ok"));
      location.hash = "#/";
    }
  }

  async function sendReset(e) {
    e.preventDefault();
    const msg = $("#authMsg");
    const { error } = await sb.auth.resetPasswordForEmail(e.target.email.value.trim(), {
      redirectTo: CFG.SITE_URL + "/#/reset",
    });
    msg.className = error ? "error" : "success";
    msg.textContent = error ? t("err.generic") : t("reset.sent");
  }

  async function setNewPassword(e) {
    e.preventDefault();
    const msg = $("#authMsg");
    const pw = e.target.password.value;
    if (pw.length < 8) return (msg.className = "error", msg.textContent = "8+");
    const { error } = await sb.auth.updateUser({ password: pw });
    msg.className = error ? "error" : "success";
    msg.textContent = error ? t("err.generic") : t("reset.done");
    if (!error) setTimeout(() => (location.hash = "#/"), 1200);
  }

  // ملاحظة: لا نستدعي استعلامات Supabase داخل الـ callback مباشرة (قد يسبب deadlock في supabase-js)
  sb.auth.onAuthStateChange((event, session) => {
    state.user = session ? session.user : null;
    if (event === "PASSWORD_RECOVERY") location.hash = "#/reset";
    setTimeout(async () => {
      await loadProfile();
      renderAuth();
      if (event === "SIGNED_OUT") route();
    }, 0);
  });

  /* ---------- أدوات واجهة مشتركة ---------- */
  function badge(status) {
    return `<span class="badge ${esc(status)}">${esc(status)}</span>`;
  }
  function requireLogin() {
    if (!state.user) {
      toast(t("common.login_required"), false);
      location.hash = "#/login";
      return false;
    }
    return true;
  }
  function imageUrl(path) {
    if (!path) return "";
    if (/^https?:\/\//.test(path)) return path;
    return sb.storage.from("listing-images").getPublicUrl(path).data.publicUrl;
  }
  async function uploadImages(files, folder) {
    const urls = [];
    for (const file of Array.from(files || []).slice(0, 6)) {
      if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) continue;
      const path = `${state.user.id}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${file.name.replace(/[^\w.-]/g, "_")}`;
      const { error } = await sb.storage.from("listing-images").upload(path, file, { upsert: false });
      if (!error) urls.push(path);
    }
    return urls;
  }
  function emptyState(key) {
    return `<div class="empty">${t(key)}</div>`;
  }

  /* ---------- التوجيه ---------- */
  const routes = [];
  function on(pattern, handler) {
    routes.push({ re: new RegExp("^" + pattern.replace(/:(\w+)/g, "([^/]+)") + "$"), handler });
  }
  async function route() {
    const hash = (location.hash || "#/").replace(/^#/, "").split("?")[0] || "/";
    document.querySelectorAll(".nav a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + hash));
    $("#mainNav").classList.remove("open");
    const app = $("#app");
    app.innerHTML = `<p class="muted">${t("common.loading")}</p>`;
    for (const r of routes) {
      const m = hash.match(r.re);
      if (m) {
        try { await r.handler(...m.slice(1)); }
        catch (err) { console.error(err); app.innerHTML = `<p class="error">${t("err.generic")}</p>`; }
        app.focus();
        window.scrollTo(0, 0);
        return;
      }
    }
    app.innerHTML = `<div class="empty"><h2>404</h2><p>${t("common.not_found")}</p><a class="btn" href="#/">${t("common.back")}</a></div>`;
  }

  /* ---------- تهيئة ---------- */
  async function init() {
    applyStaticI18n();
    $("#langBtn").onclick = () => setLang(state.lang === "ar" ? "en" : "ar");
    $("#themeBtn").onclick = () => setTheme(state.theme === "dark" ? "light" : "dark");
    $("#navToggle").onclick = () => $("#mainNav").classList.toggle("open");
    $("#globalSearch").onsubmit = (e) => {
      e.preventDefault();
      const q = $("#searchInput").value.trim();
      location.hash = "#/search?q=" + encodeURIComponent(q);
    };

    const { data } = await sb.auth.getSession();
    state.user = data.session ? data.session.user : null;
    await Promise.all([loadProfile(), loadCategories()]);
    renderAuth();
    await route();
    window.addEventListener("hashchange", route);
    setTimeout(() => $("#splash").classList.add("done"), 400);
    setTimeout(() => ($("#splash").style.display = "none"), 1000);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }


  /* ===================== الجزء الثاني: الصفحات ===================== */

  const SECTION = {
    services: { table: "services", type: "service", newKey: "svc.new", noneKey: "svc.none", route: "services" },
    projects: { table: "projects", type: "project", newKey: "prj.new", noneKey: "prj.none", route: "projects" },
    jobs: { table: "jobs", type: "job", newKey: "job.new", noneKey: "job.none", route: "jobs" },
    listings: { table: "listings", type: "listing", newKey: "lst.new", noneKey: "lst.none", route: "listings" },
  };

  function catOptions(kind, selected) {
    return `<option value="">—</option>` + state.categories
      .filter((c) => c.kind === kind)
      .map((c) => `<option value="${esc(c.id)}" ${c.id === selected ? "selected" : ""}>${esc(catName(c))}</option>`).join("");
  }

  function cardFor(kind, row) {
    const href = `#/${SECTION[kind].route}/${row.id}`;
    const thumb = (row.images && row.images[0]) ? `<img class="card-thumb" src="${esc(imageUrl(row.images[0]))}" alt="" loading="lazy">` : "";
    let price = "";
    if (kind === "services") price = `<div class="price">${fmtMoney(row.price, row.currency)}</div>`;
    if (kind === "listings") price = `<div class="price">${fmtMoney(row.price, row.currency)}</div>`;
    if (kind === "projects") price = `<div class="price">${fmtMoney(row.budget_min, row.currency)} – ${fmtMoney(row.budget_max, row.currency)}</div>`;
    if (kind === "jobs") price = `<div class="muted small">${esc(t("job.type"))}: ${esc(row.employment_type)}</div>`;
    return `<a class="card" href="${href}">${thumb}<h3>${esc(row.title)}</h3>${price}
            <div class="small muted">${esc(row.city || row.country_code || "")} · ${fmtDate(row.created_at)}</div></a>`;
  }

  async function renderList(kind, opts = {}) {
    const cfg = SECTION[kind];
    let q = sb.from(cfg.table).select("*").order("created_at", { ascending: false }).limit(60);
    const statusCol = kind === "projects" ? ["open", "in_progress", "completed"] : ["approved"];
    if (kind === "listings") q = sb.from(cfg.table).select("*").eq("status", "active").order("created_at", { ascending: false }).limit(60);
    else if (kind === "jobs") q = sb.from(cfg.table).select("*").eq("status", "open").order("created_at", { ascending: false }).limit(60);
    else if (kind === "projects") q = sb.from(cfg.table).select("*").in("status", statusCol).order("created_at", { ascending: false }).limit(60);
    else q = sb.from(cfg.table).select("*").eq("status", "approved").order("created_at", { ascending: false }).limit(60);
    if (opts.category) q = q.eq("category_id", opts.category);
    if (opts.query) q = q.ilike("title", `%${opts.query}%`);
    const { data, error } = await q;
    if (error) throw error;
    const title = t("nav." + kind);
    const catFilter = `<select id="catFilter" aria-label="${esc(t("common.category"))}" style="width:auto">
        <option value="">${esc(t("common.all"))}</option>${catOptions(kind, opts.category).replace('<option value="">—</option>', "")}</select>`;
    const search = `<input type="search" id="listSearch" value="${esc(opts.query || "")}" placeholder="${esc(t("common.search_btn"))}" style="width:auto;min-width:200px">`;
    const newBtn = state.user ? `<a class="btn navy" href="#/new/${kind}">${esc(t(cfg.newKey))}</a>` : `<a class="btn navy" href="#/login">${esc(t(cfg.newKey))}</a>`;
    $("#app").innerHTML = `
      <div class="section-head"><h1>${esc(title)}</h1>${newBtn}</div>
      <div class="btn-row" style="margin-bottom:14px">${catFilter}${search}</div>
      ${kind === "listings" ? `<p class="muted small">${esc(t("lst.search_hint"))}</p>` : ""}
      ${data && data.length ? `<div class="grid">${data.map((r) => cardFor(kind, r)).join("")}</div>` : emptyState(cfg.noneKey)}`;
    const go = () => {
      const qs = new URLSearchParams();
      const c = $("#catFilter").value, s = $("#listSearch").value.trim();
      if (c) qs.set("c", c);
      if (s) qs.set("q", s);
      location.hash = `#/${cfg.route}${qs.toString() ? "?" + qs.toString() : ""}`;
    };
    $("#catFilter").onchange = go;
    $("#listSearch").onchange = go;
  }

  async function renderDetail(kind, id) {
    const cfg = SECTION[kind];
    const { data: row } = await sb.from(cfg.table).select("*").eq("id", id).maybeSingle();
    if (!row) return ($("#app").innerHTML = emptyState("common.not_found"));
    const isOwner = !!state.user && (row.owner_id === state.user.id || row.posted_by === state.user.id);
    const ownerId = row.owner_id || (kind === "jobs" ? row.posted_by : null);
    const { data: owner } = ownerId ? await sb.from("profiles").select("*").eq("id", ownerId).maybeSingle() : { data: null };

    const cat = state.categories.find((c) => c.id === row.category_id);
    const gallery = (row.images || []).length ? `<div class="gallery">${row.images.map((p) => `<img src="${esc(imageUrl(p))}" alt="" loading="lazy">`).join("")}</div>` : "";
    let facts = "";
    if (kind === "services") facts = `<p><strong>${esc(t("common.price"))}:</strong> ${fmtMoney(row.price, row.currency)}</p><p><strong>${esc(t("svc.delivery"))}:</strong> ${row.delivery_days}</p>`;
    if (kind === "projects") facts = `<p><strong>${esc(t("prj.budget_min"))}:</strong> ${fmtMoney(row.budget_min, row.currency)}</p><p><strong>${esc(t("prj.budget_max"))}:</strong> ${fmtMoney(row.budget_max, row.currency)}</p><p><strong>${esc(t("prj.duration"))}:</strong> ${row.duration_days ?? "—"}</p>`;
    if (kind === "jobs") facts = `<p><strong>${esc(t("job.type"))}:</strong> ${esc(row.employment_type)}</p>`;
    if (kind === "listings") facts = `<p><strong>${esc(t("common.price"))}:</strong> ${fmtMoney(row.price, row.currency)}</p><p><strong>${esc(t("lst.condition"))}:</strong> ${esc(row.condition || "—")}</p>`;

    const contact = owner && !isOwner ? contactButtons(owner, row) : "";
    const actions = [];
    if (isOwner || isAdmin()) actions.push(`<button class="btn sm danger" id="delBtn" type="button">${t("common.delete")}</button>`);
    if (state.user && !isOwner) {
      actions.push(`<button class="btn sm ghost" id="favBtn" type="button">${t("common.fav")}</button>`);
      actions.push(`<button class="btn sm ghost" id="repBtn" type="button">${t("common.report")}</button>`);
    }
    const applyBlock = kind === "projects" ? projectProposalBlock(row, isOwner) : kind === "jobs" ? jobApplyBlock(row) : "";

    $("#app").innerHTML = `
      <a href="#/${cfg.route}">← ${esc(t("common.back"))}</a>
      <div class="detail" style="margin-top:12px">
        <div class="panel">
          <div class="btn-row">${badge(row.status)} ${cat ? `<span class="badge">${esc(catName(cat))}</span>` : ""}</div>
          <h1>${esc(row.title)}</h1>
          <p class="muted small">${fmtDate(row.created_at)} · ${esc(row.city || "")} ${esc(row.country_code || "")}</p>
          ${facts}
          ${gallery}
          <h3>${esc(t("common.description"))}</h3>
          <p style="white-space:pre-wrap">${esc(row.description)}</p>
          ${row.rejection_reason ? `<p class="error">${esc(row.rejection_reason)}</p>` : ""}
          <div class="btn-row" style="margin-top:14px">${actions.join("")}</div>
        </div>
        <aside class="panel">
          <h3>${owner ? esc(owner.display_name) : ""}</h3>
          ${owner ? `<p class="muted small">@${esc(owner.username)}</p>` : ""}
          ${contact}
          ${applyBlock}
        </aside>
      </div>`;

    if ($("#delBtn")) $("#delBtn").onclick = async () => {
      if (!confirm(state.lang === "ar" ? "هل تريد الحذف؟" : "Delete this item?")) return;
      const { error } = await sb.from(cfg.table).delete().eq("id", id);
      if (error) return toast(t("err.generic"), false);
      if (isAdmin() && !isOwner) await logAudit("delete_" + cfg.type, cfg.type, id);
      toast(t("common.saved"));
      location.hash = `#/${cfg.route}`;
    };
    if ($("#favBtn")) $("#favBtn").onclick = async () => {
      const { error } = await sb.from("favorites").insert({ user_id: state.user.id, item_type: cfg.type, item_id: id });
      toast(error ? t("err.generic") : t("common.fav_added"), !error);
    };
    if ($("#repBtn")) $("#repBtn").onclick = async () => {
      const reason = prompt(t("report.reason"));
      if (!reason || reason.trim().length < 5) return;
      const { error } = await sb.from("reports").insert({ reporter_id: state.user.id, item_type: cfg.type, item_id: id, reason: reason.trim() });
      toast(error ? t("err.generic") : t("report.sent"), !error);
    };
    bindProposalForm(row);
    bindApplyForm(row);
    bindChatButton(owner);
  }

  function contactButtons(owner, row) {
    const parts = [];
    if (owner.show_whatsapp && owner.whatsapp) {
      parts.push(`<a class="btn sm wa" target="_blank" rel="noopener" href="https://wa.me/${esc(onlyDigits(owner.whatsapp))}?text=${encodeURIComponent(row.title)}">${t("contact.wa")}</a>`);
    }
    if (owner.show_telegram && owner.telegram) {
      parts.push(`<a class="btn sm tg" target="_blank" rel="noopener" href="https://t.me/${esc(owner.telegram.replace(/^@/, ""))}">${t("contact.tg")}</a>`);
    }
    if (owner.show_phone && owner.phone) {
      parts.push(`<a class="btn sm navy" href="tel:${esc(owner.phone)}">${t("contact.call")}</a>`);
    }
    if (owner.show_chat) {
      parts.push(`<button class="btn sm orange" id="chatBtn" type="button">${t("common.message")}</button>`);
    }
    return parts.length ? `<div class="contact-bar">${parts.join("")}</div>` : `<p class="muted small">${t("contact.none")}</p>`;
  }

  function bindChatButton(owner) {
    const b = $("#chatBtn");
    if (!b || !owner) return;
    b.onclick = async () => {
      if (!requireLogin()) return;
      const conv = await getOrCreateConversation(owner.id);
      if (conv) location.hash = "#/chat/" + conv;
    };
  }

  async function getOrCreateConversation(otherId) {
    const me = state.user.id;
    if (me === otherId) return null;
    const [a, b] = me < otherId ? [me, otherId] : [otherId, me];
    const { data: found } = await sb.from("conversations").select("id").eq("user_a", a).eq("user_b", b).maybeSingle();
    if (found) return found.id;
    const { data, error } = await sb.from("conversations").insert({ user_a: a, user_b: b }).select("id").single();
    if (error) { toast(t("err.generic"), false); return null; }
    return data.id;
  }

  function projectProposalBlock(row, isOwner) {
    if (isOwner || row.status !== "open") return "";
    if (!state.user) return `<p><a href="#/login">${t("common.login_required")}</a></p>`;
    return `<h3>${t("prj.propose")}</h3>
      <form class="form" id="propForm">
        <div class="field"><label>${t("prj.amount")}</label><input name="amount" type="number" min="0" step="1" required></div>
        <div class="field"><label>${t("prj.duration")}</label><input name="days" type="number" min="1" max="730" required></div>
        <div class="field"><label>${t("prj.msg")}</label><textarea name="message" minlength="10" maxlength="3000" required></textarea></div>
        <button class="btn orange" type="submit">${t("common.publish")}</button>
      </form>`;
  }
  function bindProposalForm(row) {
    const f = $("#propForm");
    if (!f) return;
    f.onsubmit = async (e) => {
      e.preventDefault();
      const { error } = await sb.from("proposals").insert({
        project_id: row.id, freelancer_id: state.user.id,
        amount: Number(f.amount.value), duration_days: Number(f.days.value), message: f.message.value.trim(),
      });
      toast(error ? t("err.generic") : t("common.sent"), !error);
      if (!error) f.reset();
    };
  }

  function jobApplyBlock(row) {
    if (row.status !== "open") return "";
    if (!state.user) return `<p><a href="#/login">${t("common.login_required")}</a></p>`;
    return `<h3>${t("job.apply")}</h3>
      <form class="form" id="applyForm">
        <div class="field"><label>${t("job.cv")}</label><input name="cv" type="file" accept="application/pdf" required></div>
        <div class="field"><label>${t("job.cover")}</label><textarea name="note" maxlength="2000"></textarea></div>
        <button class="btn orange" type="submit">${t("common.publish")}</button>
      </form>`;
  }
  function bindApplyForm(row) {
    const f = $("#applyForm");
    if (!f) return;
    f.onsubmit = async (e) => {
      e.preventDefault();
      const file = f.cv.files[0];
      if (!file || file.type !== "application/pdf" || file.size > 5 * 1024 * 1024) return toast(t("err.generic"), false);
      const path = `${state.user.id}/${Date.now()}-cv.pdf`;
      const up = await sb.storage.from("cvs").upload(path, file);
      if (up.error) return toast(t("err.generic"), false);
      const { error } = await sb.from("job_applications").insert({
        job_id: row.id, applicant_id: state.user.id, cv_path: path, cover_note: f.note.value.trim() || null,
      });
      toast(error ? t("err.generic") : t("common.sent"), !error);
      if (!error) f.reset();
    };
  }

  /* ---------- نماذج النشر ---------- */
  async function renderNew(kind) {
    if (!requireLogin()) return;
    if (!state.profile || state.profile.status !== "active") return ($("#app").innerHTML = `<p class="error">${t("err.suspended")}</p>`);
    const cfg = SECTION[kind];
    const currency = CFG.DEFAULT_CURRENCY;
    let fields = "";
    if (kind === "services") fields = `
      <div class="field"><label>${t("common.price")} (${currency})</label><input name="price" type="number" min="0" step="1" required></div>
      <div class="field"><label>${t("svc.delivery")}</label><input name="delivery" type="number" min="1" max="365" required></div>`;
    if (kind === "projects") fields = `
      <div class="row"><div class="field"><label>${t("prj.budget_min")}</label><input name="bmin" type="number" min="0" required></div>
      <div class="field"><label>${t("prj.budget_max")}</label><input name="bmax" type="number" min="0" required></div></div>
      <div class="field"><label>${t("prj.duration")}</label><input name="duration" type="number" min="1" max="730"></div>`;
    if (kind === "jobs") fields = `
      <div class="field"><label>${t("job.company_name")}</label><input name="company" required></div>
      <div class="field"><label>${t("job.type")}</label><select name="etype">
        <option value="remote">Remote</option><option value="full_time">Full-time</option>
        <option value="part_time">Part-time</option><option value="contract">Contract</option><option value="internship">Internship</option></select></div>`;
    if (kind === "listings") fields = `
      <div class="row"><div class="field"><label>${t("common.price")} (${currency})</label><input name="price" type="number" min="0"></div>
      <div class="field"><label>${t("lst.condition")}</label><select name="condition">
        <option value="new">new</option><option value="like_new">like_new</option><option value="used">used</option><option value="for_parts">for_parts</option><option value="service">service</option></select></div></div>`;

    $("#app").innerHTML = `
      <h1>${esc(t(cfg.newKey))}</h1>
      <div class="panel" style="max-width:760px">
        <form class="form" id="newForm">
          <div class="field"><label>${t("common.title")}</label><input name="title" minlength="5" maxlength="150" required></div>
          <div class="field"><label>${t("common.category")}</label><select name="category">${catOptions(kind)}</select></div>
          <div class="field"><label>${t("common.description")}</label><textarea name="description" minlength="20" required></textarea></div>
          ${fields}
          <div class="row"><div class="field"><label>${t("common.city")}</label><input name="city"></div>
          <div class="field"><label>${t("common.country")}</label><input name="country" value="${esc(state.profile.country_code || CFG.DEFAULT_COUNTRY)}" maxlength="2"></div></div>
          ${kind === "services" || kind === "listings" ? `<div class="field"><label>${t("common.images")}</label><input name="images" type="file" accept="image/*" multiple></div>` : ""}
          <p class="muted small">${state.lang === "ar" ? "سيظهر منشورك بعد مراجعة الإدارة." : "Your post will appear after admin review."}</p>
          <p id="newMsg"></p>
          <button class="btn navy" type="submit">${t("common.publish")}</button>
        </form>
      </div>`;

    $("#newForm").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      const msg = $("#newMsg");
      const base = {
        owner_id: state.user.id,
        title: f.title.value.trim(),
        description: f.description.value.trim(),
        category_id: f.category.value || null,
        city: f.city.value.trim() || null,
        country_code: (f.country.value || CFG.DEFAULT_COUNTRY).toUpperCase(),
        currency,
      };
      let row = null;
      if (kind === "services") {
        row = { ...base, price: Number(f.price.value), delivery_days: Number(f.delivery.value), status: "pending" };
        row.images = await uploadImages(f.images && f.images.files, "services");
      } else if (kind === "projects") {
        row = { ...base, budget_min: Number(f.bmin.value), budget_max: Number(f.bmax.value), duration_days: f.duration.value ? Number(f.duration.value) : null, status: "pending" };
      } else if (kind === "listings") {
        row = { ...base, price: f.price.value ? Number(f.price.value) : null, condition: f.condition.value, status: "pending" };
        row.images = await uploadImages(f.images && f.images.files, "listings");
      } else if (kind === "jobs") {
        // الوظائف تحتاج شركة؛ ننشئها تلقائياً إن لم تكن موجودة
        const { data: company, error: cErr } = await sb.from("companies").insert({
          owner_id: state.user.id, name: f.company.value.trim(), country_code: base.country_code, city: base.city,
        }).select("id").single();
        if (cErr) return (msg.className = "error", msg.textContent = t("err.generic"));
        const { error: mErr } = await sb.from("company_members").insert({ company_id: company.id, user_id: state.user.id, role: "owner" });
        if (mErr) return (msg.className = "error", msg.textContent = t("err.generic"));
        const { owner_id, ...jobBase } = base; // جدول الوظائف لا يحتوي owner_id
        row = { ...jobBase, company_id: company.id, posted_by: state.user.id,
                employment_type: f.etype.value, status: "pending" };
      }
      if (kind === "services" || kind === "projects") delete row.city; // هذان الجدولان لا يحتويان عمود city
      const table = cfg.table;
      const { data, error } = await sb.from(table).insert(row).select("id").single();
      if (error) { msg.className = "error"; msg.textContent = t("err.generic"); return; }
      toast(t("common.saved"));
      location.hash = `#/${cfg.route}/${data.id}`;
    };
  }

  /* ---------- الصفحة الرئيسية ---------- */
  async function renderHome() {
    const count = async (table, filter) => {
      let q = sb.from(table).select("id", { count: "exact", head: true });
      if (filter) q = filter(q);
      const { count: c } = await q;
      return c ?? 0;
    };
    const [members, services, projects, jobs, listings] = await Promise.all([
      count("profiles"),
      count("services", (q) => q.eq("status", "approved")),
      count("projects", (q) => q.in("status", ["open", "in_progress", "completed"])),
      count("jobs", (q) => q.eq("status", "open")),
      count("listings", (q) => q.eq("status", "active")),
    ]);
    const latest = async (table, filter) => {
      let q = sb.from(table).select("*").order("created_at", { ascending: false }).limit(4);
      if (filter) q = filter(q);
      return (await q).data || [];
    };
    const [ls, lp, lj, ll] = await Promise.all([
      latest("services", (q) => q.eq("status", "approved")),
      latest("projects", (q) => q.in("status", ["open", "in_progress", "completed"])),
      latest("jobs", (q) => q.eq("status", "open")),
      latest("listings", (q) => q.eq("status", "active")),
    ]);
    const block = (kind, rows) => `
      <div class="section-head"><h2>${esc(t("nav." + kind))}</h2><a href="#/${SECTION[kind].route}">${esc(t("home.see_all"))}</a></div>
      ${rows.length ? `<div class="grid">${rows.map((r) => cardFor(kind, r)).join("")}</div>` : `<p class="muted">${esc(t("common.empty"))}</p>`}`;

    $("#app").innerHTML = `
      <section class="hero">
        <h1>${esc(t("home.hero_title"))}</h1>
        <p class="muted">${esc(t("home.hero_sub"))}</p>
        <div class="hero-actions">
          <a class="btn orange" href="#/services">${esc(t("home.cta_services"))}</a>
          <a class="btn ghost" href="#/${state.user ? "new/services" : "signup"}" style="color:#fff;border-color:#fff">${esc(t("home.cta_post"))}</a>
        </div>
      </section>
      <h2 style="margin-top:28px">${esc(t("home.stats"))}</h2>
      <div class="stats">
        <div class="stat"><strong>${members}</strong>${esc(t("home.stat_members"))}</div>
        <div class="stat"><strong>${services}</strong>${esc(t("home.stat_services"))}</div>
        <div class="stat"><strong>${projects}</strong>${esc(t("home.stat_projects"))}</div>
        <div class="stat"><strong>${jobs}</strong>${esc(t("home.stat_jobs"))}</div>
        <div class="stat"><strong>${listings}</strong>${esc(t("home.stat_listings"))}</div>
      </div>
      ${block("services", ls)}${block("projects", lp)}${block("jobs", lj)}${block("listings", ll)}`;
  }

  /* ---------- التصنيفات والبحث ---------- */
  async function renderCategories() {
    const kinds = ["service", "project", "job", "listing"];
    const sections = kinds.map((k) => {
      const list = state.categories.filter((c) => c.kind === k);
      const route = { service: "services", project: "projects", job: "jobs", listing: "listings" }[k];
      return `<h2>${esc(t("nav." + route))}</h2><div class="btn-row">${list.map((c) =>
        `<a class="badge" href="#/${route}?c=${esc(c.id)}" style="padding:8px 14px">${esc(catName(c))}</a>`).join("")}</div>`;
    }).join("");
    $("#app").innerHTML = `<h1>${esc(t("nav.categories"))}</h1>${sections}`;
  }

  async function renderSearch(q) {
    const term = (q || "").trim();
    if (!term) return ($("#app").innerHTML = `<p class="muted">${esc(t("search.placeholder"))}</p>`);
    const [s, p, j, l] = await Promise.all([
      sb.from("services").select("*").eq("status", "approved").ilike("title", `%${term}%`).limit(12),
      sb.from("projects").select("*").in("status", ["open", "in_progress", "completed"]).ilike("title", `%${term}%`).limit(12),
      sb.from("jobs").select("*").eq("status", "open").ilike("title", `%${term}%`).limit(12),
      sb.from("listings").select("*").eq("status", "active").ilike("title", `%${term}%`).limit(12),
    ]);
    const group = (kind, res) => res.data && res.data.length
      ? `<h2>${esc(t("nav." + SECTION[kind].route))}</h2><div class="grid">${res.data.map((r) => cardFor(kind, r)).join("")}</div>` : "";
    const html = group("services", s) + group("projects", p) + group("jobs", j) + group("listings", l);
    $("#app").innerHTML = html || emptyState("common.empty");
  }


  /* ===================== الجزء الثالث: الحساب، المحادثات، الإدارة، التوجيه ===================== */

  function qs() {
    const i = (location.hash || "").indexOf("?");
    return new URLSearchParams(i >= 0 ? location.hash.slice(i + 1) : "");
  }

  async function logAudit(action, targetType, targetId, details = {}) {
    if (!state.user) return;
    await sb.from("admin_audit_logs").insert({
      admin_id: state.user.id, action, target_type: targetType, target_id: String(targetId), details,
    });
  }

  /* ---------- صفحات المصادقة ---------- */
  function renderLogin() {
    $("#app").innerHTML = `
      <div class="panel" style="max-width:460px;margin:auto">
        <h1>${t("auth.login")}</h1>
        <form class="form" id="loginForm">
          <div class="field"><label>${t("auth.email")}</label><input name="email" type="email" autocomplete="email" required></div>
          <div class="field"><label>${t("auth.password")}</label><input name="password" type="password" autocomplete="current-password" required></div>
          <button class="btn navy" type="submit">${t("auth.login")}</button>
        </form>
        <p id="authMsg"></p>
        <p><a href="#/forgot">${t("auth.forgot")}</a> · <a href="#/signup">${t("auth.signup")}</a></p>
      </div>`;
    $("#loginForm").onsubmit = login;
  }
  function renderSignup() {
    $("#app").innerHTML = `
      <div class="panel" style="max-width:460px;margin:auto">
        <h1>${t("auth.signup")}</h1>
        <form class="form" id="signupForm">
          <div class="field"><label>${t("auth.display")}</label><input name="display" maxlength="60" required></div>
          <div class="field"><label>${t("auth.username")}</label>
            <input name="username" pattern="[a-z0-9_]{3,24}" minlength="3" maxlength="24" autocomplete="username" required>
            <span class="hint">a-z · 0-9 · _ (3–24)</span></div>
          <div class="field"><label>${t("auth.email")}</label><input name="email" type="email" autocomplete="email" required></div>
          <div class="field"><label>${t("auth.password")}</label><input name="password" type="password" minlength="8" autocomplete="new-password" required></div>
          <button class="btn navy" type="submit">${t("auth.signup")}</button>
        </form>
        <p id="authMsg"></p>
        <p><a href="#/login">${t("auth.login")}</a></p>
      </div>`;
    $("#signupForm").onsubmit = signup;
  }
  function renderForgot() {
    $("#app").innerHTML = `
      <div class="panel" style="max-width:460px;margin:auto">
        <h1>${t("auth.forgot")}</h1>
        <form class="form" id="forgotForm">
          <div class="field"><label>${t("auth.email")}</label><input name="email" type="email" required></div>
          <button class="btn navy" type="submit">${t("auth.reset")}</button>
        </form>
        <p id="authMsg"></p>
      </div>`;
    $("#forgotForm").onsubmit = sendReset;
  }
  function renderReset() {
    $("#app").innerHTML = `
      <div class="panel" style="max-width:460px;margin:auto">
        <h1>${t("auth.newpass")}</h1>
        <form class="form" id="resetForm">
          <div class="field"><label>${t("auth.newpass")}</label><input name="password" type="password" minlength="8" required></div>
          <button class="btn navy" type="submit">${t("auth.save_pass")}</button>
        </form>
        <p id="authMsg"></p>
      </div>`;
    $("#resetForm").onsubmit = setNewPassword;
  }

  /* ---------- الملف الشخصي ---------- */
  async function renderMe() {
    if (!requireLogin()) return;
    const p = state.profile;
    if (!p) return ($("#app").innerHTML = `<p class="error">${t("err.generic")}</p>`);
    const chk = (name, v, label) => `<label class="check"><input type="checkbox" name="${name}" ${v ? "checked" : ""}> ${esc(label)}</label>`;
    $("#app").innerHTML = `
      <div class="section-head"><h1>${t("profile.edit")}</h1>
        <a class="btn ghost sm" href="#/u/${esc(p.username)}">${t("common.view")}</a></div>
      <div class="detail">
        <div class="panel">
          <form class="form" id="profileForm">
            <div class="field"><label>${t("auth.display")}</label><input name="display_name" maxlength="60" value="${esc(p.display_name)}" required></div>
            <div class="field"><label>${t("auth.username")}</label><input value="${esc(p.username)}" disabled><span class="hint">@${esc(p.username)}</span></div>
            <div class="field"><label>${t("profile.bio")}</label><textarea name="bio" maxlength="500">${esc(p.bio || "")}</textarea></div>
            <div class="row">
              <div class="field"><label>${t("profile.city")}</label><input name="city" value="${esc(p.city || "")}"></div>
              <div class="field"><label>${t("profile.country")}</label>
                <select name="country_code"><option value="EG" ${p.country_code === "EG" ? "selected" : ""}>Egypt — EG</option></select></div>
            </div>
            <div class="field"><label>${t("profile.lang")}</label>
              <select name="preferred_lang"><option value="ar" ${p.preferred_lang === "ar" ? "selected" : ""}>العربية</option>
              <option value="en" ${p.preferred_lang === "en" ? "selected" : ""}>English</option></select></div>
            <div class="field"><label>${t("profile.avatar")}</label><input name="avatar" type="file" accept="image/*"></div>
            <div class="row">
              <div class="field"><label>${t("profile.phone")}</label><input name="phone" value="${esc(p.phone || "")}" placeholder="+20..."></div>
              <div class="field"><label>${t("profile.whatsapp")}</label><input name="whatsapp" value="${esc(p.whatsapp || "")}" placeholder="+20..."></div>
            </div>
            <div class="field"><label>${t("profile.telegram")}</label><input name="telegram" value="${esc(p.telegram || "")}" placeholder="@username"></div>
            <fieldset style="border:1px solid var(--border);border-radius:12px;padding:12px">
              <legend><strong>${t("profile.privacy")}</strong></legend>
              ${chk("profile_public", p.profile_public, t("profile.public"))}
              ${chk("show_whatsapp", p.show_whatsapp, t("profile.show_wa"))}
              ${chk("show_telegram", p.show_telegram, t("profile.show_tg"))}
              ${chk("show_phone", p.show_phone, t("profile.show_phone"))}
              ${chk("show_chat", p.show_chat, t("profile.show_chat"))}
            </fieldset>
            <p id="profMsg"></p>
            <button class="btn navy" type="submit">${t("common.save")}</button>
          </form>
        </div>
        <aside class="panel">
          <p>${esc(state.user.email)}</p>
          <p class="muted small">${esc(p.role)} · ${badge(p.status)}</p>
          <a class="btn ghost sm" href="#/chat">💬 ${t("chat.title")}</a>
          <p style="margin-top:12px"><a href="#/forgot">${t("auth.forgot")}</a></p>
        </aside>
      </div>`;

    $("#profileForm").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      const msg = $("#profMsg");
      const phone = f.phone.value.trim();
      const wa = f.whatsapp.value.trim();
      if ((phone && !/^\+[1-9][0-9]{6,14}$/.test(phone)) || (wa && !/^\+[1-9][0-9]{6,14}$/.test(wa))) {
        msg.className = "error"; msg.textContent = state.lang === "ar" ? "أدخل الرقم بصيغة دولية مثل +201001234567" : "Use international format, e.g. +201001234567";
        return;
      }
      const update = {
        display_name: f.display_name.value.trim(),
        bio: f.bio.value.trim() || null,
        city: f.city.value.trim() || null,
        country_code: f.country_code.value,
        preferred_lang: f.preferred_lang.value,
        phone: phone || null,
        whatsapp: wa || null,
        telegram: f.telegram.value.trim() || null,
        profile_public: f.profile_public.checked,
        show_whatsapp: f.show_whatsapp.checked,
        show_telegram: f.show_telegram.checked,
        show_phone: f.show_phone.checked,
        show_chat: f.show_chat.checked,
      };
      if (f.avatar.files[0]) {
        const file = f.avatar.files[0];
        if (file.type.startsWith("image/") && file.size <= 3 * 1024 * 1024) {
          const path = `${state.user.id}/avatar-${Date.now()}.${(file.name.split(".").pop() || "jpg").replace(/[^\w]/g, "")}`;
          const up = await sb.storage.from("avatars").upload(path, file, { upsert: false });
          if (!up.error) update.avatar_url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
        }
      }
      const { error } = await sb.from("profiles").update(update).eq("id", state.user.id);
      if (error) { msg.className = "error"; msg.textContent = t("err.generic"); return; }
      await loadProfile();
      renderAuth();
      applyStaticI18n();
      msg.className = "success"; msg.textContent = t("profile.saved");
    };
  }

  async function renderPublicProfile(username) {
    const { data: p } = await sb.from("profiles").select("*").eq("username", username.toLowerCase()).maybeSingle();
    if (!p || (!p.profile_public && !(state.user && state.user.id === p.id))) {
      return ($("#app").innerHTML = emptyState("common.not_found"));
    }
    const [svc, lst] = await Promise.all([
      sb.from("services").select("*").eq("owner_id", p.id).eq("status", "approved").limit(12),
      sb.from("listings").select("*").eq("owner_id", p.id).eq("status", "active").limit(12),
    ]);
    const isMe = state.user && state.user.id === p.id;
    $("#app").innerHTML = `
      <div class="panel" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">
        ${p.avatar_url ? `<img class="avatar lg" src="${esc(p.avatar_url)}" alt="">` : `<span class="avatar lg">${esc(p.display_name.charAt(0))}</span>`}
        <div>
          <h1 style="margin:0">${esc(p.display_name)}</h1>
          <p class="muted">@${esc(p.username)} · ${esc(p.city || "")} ${esc(p.country_code || "")}</p>
          <p>${esc(p.bio || "")}</p>
          ${isMe ? `<a class="btn ghost sm" href="#/me">${t("profile.edit")}</a>` : contactButtons(p, { title: p.display_name })}
        </div>
      </div>
      <h2 style="margin-top:22px">${t("nav.services")}</h2>
      ${svc.data && svc.data.length ? `<div class="grid">${svc.data.map((r) => cardFor("services", r)).join("")}</div>` : `<p class="muted">${t("common.empty")}</p>`}
      <h2 style="margin-top:22px">${t("nav.listings")}</h2>
      ${lst.data && lst.data.length ? `<div class="grid">${lst.data.map((r) => cardFor("listings", r)).join("")}</div>` : `<p class="muted">${t("common.empty")}</p>`}`;
    bindChatButton(p);
  }

  /* ---------- المحادثات ---------- */
  async function renderChatIndex() {
    if (!requireLogin()) return;
    const me = state.user.id;
    const { data: convs } = await sb.from("conversations").select("*").or(`user_a.eq.${me},user_b.eq.${me}`).order("last_message_at", { ascending: false });
    if (!convs || !convs.length) return ($("#app").innerHTML = `<h1>${t("chat.title")}</h1>${emptyState("chat.none")}`);
    const otherIds = [...new Set(convs.map((c) => (c.user_a === me ? c.user_b : c.user_a)))];
    const { data: others } = await sb.from("profiles").select("id,display_name,username,avatar_url").in("id", otherIds);
    const byId = Object.fromEntries((others || []).map((o) => [o.id, o]));
    $("#app").innerHTML = `<h1>${t("chat.title")}</h1><div class="grid">${convs.map((c) => {
      const o = byId[c.user_a === me ? c.user_b : c.user_a] || { display_name: "—", username: "" };
      return `<a class="card" href="#/chat/${esc(c.id)}"><h3>${esc(o.display_name)}</h3>
              <div class="small muted">@${esc(o.username)} · ${fmtDate(c.last_message_at)}</div></a>`;
    }).join("")}</div>`;
  }

  async function renderConversation(id) {
    if (!requireLogin()) return;
    const me = state.user.id;
    const { data: conv } = await sb.from("conversations").select("*").eq("id", id).maybeSingle();
    if (!conv) return ($("#app").innerHTML = emptyState("common.not_found"));
    const otherId = conv.user_a === me ? conv.user_b : conv.user_a;
    const { data: other } = await sb.from("profiles").select("display_name,username").eq("id", otherId).maybeSingle();
    const { data: msgs } = await sb.from("messages").select("*").eq("conversation_id", id).order("created_at").limit(200);
    const draw = (list) => list.map((m) => `<div class="bubble ${m.sender_id === me ? "me" : ""}">${esc(m.body)}
        <span class="time">${new Date(m.created_at).toLocaleTimeString(state.lang === "ar" ? "ar-EG" : "en-GB", { hour: "2-digit", minute: "2-digit" })}</span></div>`).join("");
    $("#app").innerHTML = `
      <a href="#/chat">← ${t("common.back")}</a>
      <div class="panel" style="margin-top:12px">
        <h2>${other ? esc(other.display_name) : ""}</h2>
        <div class="chat" id="chatBox">${draw(msgs || [])}</div>
        <form class="form" id="msgForm" style="margin-top:12px;grid-template-columns:1fr auto">
          <input name="body" maxlength="4000" placeholder="${esc(t("chat.write"))}" required autocomplete="off">
          <button class="btn navy" type="submit">${t("chat.send")}</button>
        </form>
      </div>`;
    const box = $("#chatBox");
    box.scrollTop = box.scrollHeight;
    $("#msgForm").onsubmit = async (e) => {
      e.preventDefault();
      const body = e.target.body.value.trim();
      if (!body) return;
      const { data, error } = await sb.from("messages").insert({ conversation_id: id, sender_id: me, body }).select("*").single();
      if (error) return toast(t("err.generic"), false);
      box.insertAdjacentHTML("beforeend", draw([data]));
      box.scrollTop = box.scrollHeight;
      e.target.reset();
    };
  }

  /* ---------- الإدارة ---------- */
  async function renderAdmin(tab = "moderation") {
    if (!requireLogin()) return;
    if (!isAdmin()) return ($("#app").innerHTML = `<div class="empty">${t("admin.denied")}</div>`);
    const tabs = [
      ["moderation", t("admin.pending")], ["users", t("admin.users")], ["reports", t("admin.reports")],
      ["cats", t("admin.cats")], ["audit", t("admin.audit")],
    ];
    const tabBar = `<div class="tabs">${tabs.map(([k, l]) => `<a class="btn sm ${tab === k ? "navy" : "ghost"}" href="#/admin/${k}">${esc(l)}</a>`).join("")}</div>`;

    const [mem, pend] = await Promise.all([
      sb.from("profiles").select("id", { count: "exact", head: true }),
      Promise.all(["services", "projects", "jobs", "listings"].map((tb) =>
        sb.from(tb).select("id", { count: "exact", head: true }).eq("status", "pending"))),
    ]);
    const pendingTotal = pend.reduce((a, r) => a + (r.count || 0), 0);
    const stats = `<div class="stats">
      <div class="stat"><strong>${mem.count ?? 0}</strong>${t("admin.members")}</div>
      <div class="stat"><strong>${pendingTotal}</strong>${t("admin.pending")}</div></div>`;

    let body = "";
    if (tab === "moderation") body = await adminModeration();
    if (tab === "users") body = await adminUsers();
    if (tab === "reports") body = await adminReports();
    if (tab === "cats") body = await adminCategories();
    if (tab === "audit") body = await adminAudit();

    $("#app").innerHTML = `<h1>${t("admin.title")}</h1>${stats}${tabBar}<div id="adminBody">${body}</div>`;
    bindAdmin(tab);
  }

  async function adminModeration() {
    const groups = await Promise.all(["services", "projects", "jobs", "listings"].map(async (tb) => {
      const { data } = await sb.from(tb).select("id,title,status,created_at").eq("status", "pending").order("created_at").limit(50);
      return { tb, rows: data || [] };
    }));
    const total = groups.reduce((a, g) => a + g.rows.length, 0);
    if (!total) return `<p class="muted">${t("admin.none")}</p>`;
    return groups.filter((g) => g.rows.length).map((g) => `
      <h3>${esc(t("nav." + g.tb))}</h3>
      <table class="table"><thead><tr><th>${t("common.title")}</th><th>${t("common.status")}</th><th></th></tr></thead><tbody>
      ${g.rows.map((r) => `<tr>
        <td><a href="#/${g.tb}/${r.id}">${esc(r.title)}</a></td>
        <td>${badge(r.status)}</td>
        <td class="btn-row">
          <button class="btn sm ok" data-mod="approve" data-tb="${g.tb}" data-id="${r.id}" type="button">${t("common.approve")}</button>
          <button class="btn sm danger" data-mod="reject" data-tb="${g.tb}" data-id="${r.id}" type="button">${t("common.reject")}</button>
        </td></tr>`).join("")}
      </tbody></table>`).join("");
  }

  async function adminUsers() {
    const { data } = await sb.from("profiles").select("id,username,display_name,role,status,created_at").order("created_at", { ascending: false }).limit(100);
    return `<table class="table"><thead><tr><th>${t("auth.username")}</th><th>${t("auth.display")}</th><th>${t("common.status")}</th><th></th></tr></thead><tbody>
      ${(data || []).map((u) => `<tr>
        <td>@${esc(u.username)}</td><td>${esc(u.display_name)} ${u.role === "admin" ? "👑" : ""}</td><td>${badge(u.status)}</td>
        <td class="btn-row">
          ${u.role === "admin" ? "" : `
          <button class="btn sm ghost" data-user="suspended" data-id="${u.id}" type="button">${t("admin.suspend")}</button>
          <button class="btn sm danger" data-user="banned" data-id="${u.id}" type="button">${t("admin.ban")}</button>
          <button class="btn sm navy" data-user="active" data-id="${u.id}" type="button">${t("admin.activate")}</button>`}
        </td></tr>`).join("")}
      </tbody></table>`;
  }

  async function adminReports() {
    const { data } = await sb.from("reports").select("*").order("created_at", { ascending: false }).limit(100);
    if (!data || !data.length) return `<p class="muted">${t("admin.none")}</p>`;
    return `<table class="table"><thead><tr><th>${t("report.reason")}</th><th>${t("common.status")}</th><th></th></tr></thead><tbody>
      ${data.map((r) => `<tr><td>${esc(r.item_type)} · ${esc(r.reason)}</td><td>${badge(r.status)}</td>
        <td class="btn-row">
          <button class="btn sm navy" data-rep="resolved" data-id="${r.id}" type="button">${t("common.approve")}</button>
          <button class="btn sm ghost" data-rep="dismissed" data-id="${r.id}" type="button">${t("common.reject")}</button>
        </td></tr>`).join("")}</tbody></table>`;
  }

  async function adminCategories() {
    const { data } = await sb.from("categories").select("*").order("kind").order("sort_order");
    return `
      <table class="table"><thead><tr><th>slug</th><th>${t("admin.name_ar")}</th><th>${t("admin.name_en")}</th><th>${t("admin.kind")}</th><th></th></tr></thead><tbody>
      ${(data || []).map((c) => `<tr><td>${esc(c.slug)}</td><td>${esc(c.name_ar)}</td><td>${esc(c.name_en)}</td><td>${esc(c.kind)}</td>
        <td><button class="btn sm ghost" data-cat-toggle="${c.id}" data-on="${c.is_active}" type="button">${c.is_active ? "✔" : "✖"}</button></td></tr>`).join("")}
      </tbody></table>
      <h3 style="margin-top:20px">${t("admin.new_cat")}</h3>
      <form class="form" id="catForm" style="max-width:640px">
        <div class="row"><div class="field"><label>${t("admin.slug")}</label><input name="slug" pattern="[a-z0-9-]{2,60}" required></div>
        <div class="field"><label>${t("admin.kind")}</label><select name="kind"><option value="service">service</option><option value="project">project</option><option value="job">job</option><option value="listing">listing</option></select></div></div>
        <div class="row"><div class="field"><label>${t("admin.name_ar")}</label><input name="name_ar" required></div>
        <div class="field"><label>${t("admin.name_en")}</label><input name="name_en" required></div></div>
        <button class="btn navy" type="submit">${t("common.save")}</button>
      </form>`;
  }

  async function adminAudit() {
    const { data } = await sb.from("admin_audit_logs").select("*").order("created_at", { ascending: false }).limit(100);
    if (!data || !data.length) return `<p class="muted">${t("admin.none")}</p>`;
    return `<table class="table"><thead><tr><th>${t("common.status")}</th><th>target</th><th>date</th></tr></thead><tbody>
      ${data.map((a) => `<tr><td>${esc(a.action)}</td><td>${esc(a.target_type)} ${esc(a.target_id)}</td><td>${fmtDate(a.created_at)}</td></tr>`).join("")}</tbody></table>`;
  }

  function bindAdmin(tab) {
    const body = $("#adminBody");
    body.onclick = async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.mod) {
        const status = b.dataset.mod === "approve" ? "approved" : "rejected";
        const tb = b.dataset.tb;
        const finalStatus = tb === "projects" ? (status === "approved" ? "open" : "rejected")
          : tb === "jobs" ? (status === "approved" ? "open" : "rejected")
          : tb === "listings" ? (status === "approved" ? "active" : "rejected")
          : status;
        let reason = null;
        if (status === "rejected") reason = prompt(t("common.rejection")) || null;
        const patch = { status: finalStatus };
        if (status === "rejected") patch.rejection_reason = reason;
        const { error } = await sb.from(tb).update(patch).eq("id", b.dataset.id);
        if (error) return toast(t("err.generic"), false);
        await logAudit(`${b.dataset.mod}_${tb}`, tb, b.dataset.id, { status: finalStatus });
        toast(t("common.saved"));
        return renderAdmin("moderation");
      }
      if (b.dataset.user) {
        const { error } = await sb.from("profiles").update({ status: b.dataset.user }).eq("id", b.dataset.id);
        if (error) return toast(t("err.generic"), false);
        await logAudit(`user_${b.dataset.user}`, "profile", b.dataset.id);
        toast(t("common.saved"));
        return renderAdmin("users");
      }
      if (b.dataset.rep) {
        const { error } = await sb.from("reports").update({ status: b.dataset.rep }).eq("id", b.dataset.id);
        if (error) return toast(t("err.generic"), false);
        await logAudit(`report_${b.dataset.rep}`, "report", b.dataset.id);
        return renderAdmin("reports");
      }
      if (b.dataset.catToggle) {
        const on = b.dataset.on !== "true";
        const { error } = await sb.from("categories").update({ is_active: on }).eq("id", b.dataset.catToggle);
        if (error) return toast(t("err.generic"), false);
        await logAudit("category_toggle", "category", b.dataset.catToggle, { is_active: on });
        await loadCategories();
        return renderAdmin("cats");
      }
    };
    const cf = $("#catForm");
    if (cf) cf.onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      const row = { slug: f.slug.value.trim(), kind: f.kind.value, name_ar: f.name_ar.value.trim(), name_en: f.name_en.value.trim() };
      const { data, error } = await sb.from("categories").insert(row).select("id").single();
      if (error) return toast(t("err.generic"), false);
      await logAudit("category_create", "category", data.id, row);
      await loadCategories();
      toast(t("common.saved"));
      renderAdmin("cats");
    };
  }

  /* ---------- صفحات ثابتة ---------- */
  function renderStatic(title, bodyHtml) {
    $("#app").innerHTML = `<div class="panel"><h1>${esc(title)}</h1>${bodyHtml}</div>`;
  }
  function renderAbout() {
    renderStatic(state.lang === "ar" ? "من نحن" : "About", `<p>${state.lang === "ar"
      ? "وصلة منصة عربية تجمع الخدمات المصغرة والمشاريع المستقلة والوظائف والإعلانات في تجربة واحدة. نبدأ من مصر ونتوسع إلى دول أخرى."
      : "WASLA brings micro-services, freelance projects, jobs and classifieds into one platform. We start in Egypt and plan to expand."}</p>
      <p class="muted small">${t("legal.note")}</p>`);
  }
  function renderContact() {
    const ar = state.lang === "ar";
    $("#app").innerHTML = `
      <div class="panel" style="max-width:600px">
        <h1>${t("contact.title")}</h1>
        <form class="form" id="contactForm">
          <div class="field"><label>${t("auth.display")}</label><input name="name" required></div>
          <div class="field"><label>${t("auth.email")}</label><input name="email" type="email" required></div>
          <div class="field"><label>${t("contact.msg")}</label><textarea name="message" minlength="10" required></textarea></div>
          <button class="btn navy" type="submit">${ar ? "فتح البريد وإرسال" : "Open email to send"}</button>
        </form>
        <p class="muted small">${ar ? "يفتح هذا النموذج برنامج البريد على جهازك؛ لا تُحفظ الرسالة داخل الموقع حالياً." : "This opens your email app; messages are not stored on the site yet."}</p>
      </div>`;
    $("#contactForm").onsubmit = (e) => {
      e.preventDefault();
      const f = e.target;
      const subject = encodeURIComponent(`WASLA contact — ${f.name.value}`);
      const bodyTxt = encodeURIComponent(`${f.message.value}\n\n— ${f.name.value} <${f.email.value}>`);
      location.href = `mailto:ah10med2013@gmail.com?subject=${subject}&body=${bodyTxt}`;
    };
  }
  function renderPrivacy() {
    renderStatic(state.lang === "ar" ? "سياسة الخصوصية" : "Privacy policy", `<p>${state.lang === "ar"
      ? "نجمع البيانات التي تزودنا بها لتشغيل الحساب، ونعرض للزوار فقط ما تسمح بإظهاره في ملفك. لا نعرض رقم هاتفك أو حساباتك إلا إذا فعّلت ذلك."
      : "We collect what you give us to run your account. Visitors only see what you choose to show in your profile."}</p>
      <p class="muted small">${t("legal.note")}</p>`);
  }
  function renderTerms() {
    renderStatic(state.lang === "ar" ? "الشروط والأحكام" : "Terms", `<p>${state.lang === "ar"
      ? "باستخدامك للمنصة توافق على نشر محتوى صحيح ومشروع، واحترام المستخدمين الآخرين، والامتناع عن الاحتيال."
      : "By using WASLA you agree to post accurate, lawful content, respect other users and avoid fraud."}</p>
      <p class="muted small">${t("legal.note")}</p>`);
  }

  /* ---------- تسجيل المسارات ---------- */
  on("/", renderHome);
  on("/services", () => renderList("services", { category: qs().get("c"), query: qs().get("q") }));
  on("/projects", () => renderList("projects", { category: qs().get("c"), query: qs().get("q") }));
  on("/jobs", () => renderList("jobs", { category: qs().get("c"), query: qs().get("q") }));
  on("/listings", () => renderList("listings", { category: qs().get("c"), query: qs().get("q") }));
  on("/services/:id", (id) => renderDetail("services", id));
  on("/projects/:id", (id) => renderDetail("projects", id));
  on("/jobs/:id", (id) => renderDetail("jobs", id));
  on("/listings/:id", (id) => renderDetail("listings", id));
  on("/new/:kind", (k) => { if (SECTION[k]) return renderNew(k); return renderHome(); });
  on("/categories", renderCategories);
  on("/search", () => renderSearch(qs().get("q")));
  on("/login", renderLogin);
  on("/signup", renderSignup);
  on("/forgot", renderForgot);
  on("/reset", renderReset);
  on("/me", renderMe);
  on("/u/:username", renderPublicProfile);
  on("/chat", renderChatIndex);
  on("/chat/:id", renderConversation);
  on("/admin", () => renderAdmin("moderation"));
  on("/admin/:tab", (tab) => renderAdmin(tab));
  on("/about", renderAbout);
  on("/contact", renderContact);
  on("/privacy", renderPrivacy);
  on("/terms", renderTerms);


  document.addEventListener("DOMContentLoaded", init);
})();
