(() => {
  "use strict";
  const C = window.WASLA_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const arabCountries = ["مصر","السعودية","الإمارات","الكويت","قطر","البحرين","عمان","الأردن","لبنان","سوريا","العراق","فلسطين","اليمن","المغرب","الجزائر","تونس","ليبيا","السودان","موريتانيا","الصومال","جيبوتي","جزر القمر"];
  const arabOnlineCategories = new Set(["خدمات مصغرة","مشاريع وأعمال","وظائف عن بعد","برمجة وتقنية","تطوير مواقع","تطبيقات الهاتف","ذكاء اصطناعي","أمن سيبراني","استضافة ودومينات","تصميم وإبداع","تسويق ومبيعات","كتابة وترجمة","تعليم وتدريب","استشارات وأعمال","خدمات قانونية","خدمات مالية ومحاسبة","موارد بشرية","منتجات رقمية","صحة ولياقة","تصوير وفيديو"]);
  const categories = ["منتجات","خدمات مصغرة","مشاريع وأعمال","وظائف عن بعد","السوق والإعلانات","برمجة وتقنية","تطوير مواقع","تطبيقات الهاتف","ذكاء اصطناعي","أمن سيبراني","استضافة ودومينات","تصميم وإبداع","تسويق ومبيعات","كتابة وترجمة","تعليم وتدريب","استشارات وأعمال","خدمات قانونية","خدمات مالية ومحاسبة","موارد بشرية","عقارات","خدمات منزلية","صحة ولياقة","تصوير وفيديو","فعاليات ومناسبات","منتجات رقمية","أخرى"];
  let supabase = null, session = null, profile = null, authMode = "signup", currentFilter = "", deferredInstallPrompt = null, currentLang = "ar", editingListingId = null, catalogMode = "", catalogListingType = "", catalogSearchTimer = 0;
  let favoriteIds = new Set();
  let ready = false, backendStarted = false;
  const escapeHtml = (v="") => String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const toast = (msg) => { const el=$("#toast"); el.textContent=msg; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),3200); };
  const show = id => { const d=$("#"+id); if(d && !d.open) d.showModal(); };
  const close = id => { const d=$("#"+id); if(d?.open) d.close(); };
  const isAdmin = () => !!(session?.user?.email && profile?.role==="admin" && session.user.email.toLowerCase()===String(C.ADMIN_EMAIL).toLowerCase());
  function openCatalog(mode,category="",preserveType=false){
    catalogMode=mode;currentFilter=category||(mode==="products"?"منتجات":"");if(!preserveType)catalogListingType="";$("#catalogSearch").value="";$("#categoryFilter").value=currentFilter;
    const en=currentLang==="en";$("#catalogEyebrow").textContent=mode==="products"?(en?"Egypt marketplace":"سوق مصر"):(en?"Arab digital services":"خدمات العالم العربي");
    $("#catalogTitle").textContent=mode==="products"?(en?"Products in Egypt":"سوق المنتجات في مصر"):(en?"Freelancers & online services":"البرمجة والخدمات للمستقلين");
    $("#catalogDescription").textContent=mode==="products"?(en?"Buy and sell products across Egypt. Browse listings or publish a product.":"تصفّح المنتجات المعروضة داخل مصر أو انشر منتجك للبيع."):(en?"Explore programming, digital services, remote projects and jobs across Arab countries.":"تصفّح البرمجة والخدمات الرقمية والمشاريع والوظائف عن بُعد في الدول العربية.");
    $("#catalogPage").classList.remove("hidden");document.body.classList.add("catalog-open");window.scrollTo({top:0,behavior:"auto"});buildCatalogChips();loadListings();
  }
  function closeCatalog(){catalogMode="";catalogListingType="";$("#catalogPage").classList.add("hidden");document.body.classList.remove("catalog-open");window.scrollTo({top:0,behavior:"auto"});}
  function buildCatalogChips(){
    const en=currentLang==="en",names=catalogMode==="products"?["منتجات"]:["الكل",...arabOnlineCategories],box=$("#catalogChips"),categoryEnglish={"خدمات مصغرة":"Freelance services","مشاريع وأعمال":"Projects & business","وظائف عن بعد":"Remote jobs","برمجة وتقنية":"Programming & technology","تطوير مواقع":"Web development","تطبيقات الهاتف":"Mobile apps","ذكاء اصطناعي":"Artificial intelligence","أمن سيبراني":"Cybersecurity","استضافة ودومينات":"Hosting & domains","تصميم وإبداع":"Design & creative","تسويق ومبيعات":"Marketing & sales","كتابة وترجمة":"Writing & translation","تعليم وتدريب":"Education & training","استشارات وأعمال":"Business consulting","خدمات قانونية":"Legal services","خدمات مالية ومحاسبة":"Finance & accounting","موارد بشرية":"Human resources","منتجات رقمية":"Digital products","صحة ولياقة":"Health & fitness","تصوير وفيديو":"Photo & video"};box.replaceChildren();
    for(const name of names){const value=name==="الكل"?"":name,button=document.createElement("button");button.type="button";button.dataset.catalogCategory=value;button.className=(currentFilter===value||(!value&&!currentFilter))?"active":"";button.textContent=en?(categoryEnglish[value]||value||"All services"):name==="الكل"?"كل الخدمات":name;box.append(button);}
    const types=catalogMode==="products"?[["","All products","الكل"],["منتج للبيع","Products for sale","منتجات للبيع"],["إعلان للبيع","Sale listings","إعلانات للبيع"]]:[["","All","الكل"],["خدمة","Services","الخدمات"],["مشروع","Projects","المشاريع"],["وظيفة","Jobs","الوظائف"],["طلب خدمة","Service requests","طلبات الخدمات"]],tabs=$("#catalogTypeTabs");tabs.replaceChildren();
    for(const [value,english,label] of types){const button=document.createElement("button");button.type="button";button.dataset.catalogType=value;button.className=catalogListingType===value?"active":"";button.textContent=en?english:label;tabs.append(button);}
  }
  function openPostForAccount(forceType=""){
    if(!session){setAuthMode("signup");show("authDialog");return;}
    editingListingId=null;$("#postForm").reset();const type=forceType||(catalogMode==="freelance"&&catalogListingType?catalogListingType:(session.user.user_metadata?.account_type==="seller"?"منتج للبيع":"خدمة"));$("#postType").value=type;const defaultCategory=type==="منتج للبيع"?"منتجات":(arabOnlineCategories.has(currentFilter)?currentFilter:"خدمات مصغرة");if([...$("#postCategory").options].some(o=>o.value===defaultCategory))$("#postCategory").value=defaultCategory;syncOtherCategory();syncPostType();$("#postDialog .modal-heading h2").textContent=type==="منتج للبيع"?"أضف منتجًا للبيع":"أضف إعلانًا جديدًا";show("postDialog");
  }
  function initPhoneInputs(){
    const list=$("#allDialCodes");if(window.intlTelInput?.getCountryData&&list){const existing=new Set([...list.options].map(o=>o.value));for(const country of window.intlTelInput.getCountryData()){const code="+"+country.dialCode;if(existing.has(code))continue;const option=document.createElement("option");option.value=code;option.label=country.name;list.append(option);existing.add(code);}return true;}
    if(!document.getElementById("dialCodeDataScript")){const script=document.createElement("script");script.id="dialCodeDataScript";script.src="https://cdn.jsdelivr.net/npm/intl-tel-input@25.3.1/build/js/intlTelInput.min.js";script.async=true;script.onload=()=>initPhoneInputs();script.onerror=()=>console.warn("Could not load code suggestions; calling codes can still be typed manually.");document.head.appendChild(script);}return false;
  }
  function internationalPhone(selector){
    const input=$(selector);if(!input)return "";const raw=input.value.trim();if(!raw)return "";const digits=raw.replace(/\D/g,"");if(!digits)return "";if(raw.startsWith("+"))return "+"+digits;if(raw.startsWith("00"))return "+"+digits.slice(2);const codeInput=input.dataset.countryCode?$(input.dataset.countryCode):null;const codeDigits=(codeInput?.value||"+20").replace(/\D/g,"")||"20";return "+"+codeDigits+digits.replace(/^0/,"");
  }
  function restoreInternationalPhone(selector,value){const input=$(selector);if(!input)return;const raw=String(value||"").trim();if(!raw){input.value="";return;}if(!raw.startsWith("+")){input.value=raw;return;}const codeInput=input.dataset.countryCode?$(input.dataset.countryCode):null;const codes=[...($("#allDialCodes")?.options||[])].map(o=>o.value.replace(/\D/g,"")).filter(Boolean).sort((a,b)=>b.length-a.length);const digits=raw.replace(/\D/g,"");const prefix=codes.find(code=>digits.startsWith(code));if(prefix&&codeInput){codeInput.value="+"+prefix;input.value=digits.slice(prefix.length);}else input.value=raw;}
  async function fillCategories(){
    let list=categories;if(ready){const r=await supabase.from("categories").select("name").eq("is_active",true).order("sort_order");if(!r.error&&r.data?.length)list=r.data.map(x=>x.name);}
    const options=list.map(c=>"<option value='"+escapeHtml(c)+"'>"+escapeHtml(c)+"</option>").join("");$("#categoryFilter").querySelectorAll("option:not(:first-child)").forEach(x=>x.remove());$("#categoryFilter").insertAdjacentHTML("beforeend",options);$("#postCategory").innerHTML=options;if(catalogMode)buildCatalogChips();
    syncOtherCategory();
  }
  function syncOtherCategory(){const selected=$("#postCategory")?.value,wrap=$("#otherCategoryLabel"),input=$("#otherCategory");if(!wrap||!input)return;const active=selected==="أخرى";wrap.classList.toggle("hidden",!active);input.required=active;if(!active)input.value="";}
  function syncPostType(){const product=$("#postType")?.value==="منتج للبيع",country=$("#postCountry"),category=$("#postCategory"),selected=category?.value;const regional=!product&&arabOnlineCategories.has(selected);if(country){country.readOnly=!regional;if(!regional)country.value="مصر";country.placeholder=regional?"اختر دولة عربية":"داخل مصر فقط";}if(product&&category&&[...category.options].some(o=>o.value==="منتجات")){category.value="منتجات";syncOtherCategory();}}
  function setAuthMode(mode){
    authMode=mode;
    $$("[data-auth-mode]").forEach(b=>b.classList.toggle("active",b.dataset.authMode===mode));
    $("#nameLabel").classList.toggle("hidden",mode==="login");
    $("#usernameLabel").classList.toggle("hidden",mode==="login");
    $("#signupAccountTypeLabel").classList.toggle("hidden",mode==="login");
    $("#signupPhoneLabel").classList.toggle("hidden",mode==="login");
    $("#signupWhatsappLabel").classList.toggle("hidden",mode==="login");
    $("#confirmPasswordLabel").classList.toggle("hidden",mode==="login");
    $("#confirmPassword").required=mode!=="login";
    $("#password").autocomplete=mode==="login"?"current-password":"new-password";
    const en=currentLang==="en";
    $("#authTitle").textContent=en?(mode==="login"?"Log in":"Join Wasla"):(mode==="login"?"تسجيل الدخول":"انضم إلى وصلة");
    $("#authSubmit").textContent=en?(mode==="login"?"Log in":"Create account"):(mode==="login"?"دخول":"إنشاء الحساب");
    $("#identityLabel").firstChild.textContent=en?(mode==="login"?"Email or username":"Email address"):(mode==="login"?"البريد الإلكتروني أو اسم المستخدم":"البريد الإلكتروني");
    $("#email").placeholder=en?(mode==="login"?"name@example.com or username":"name@example.com"):(mode==="login"?"name@example.com أو username":"name@example.com");
    $("#email").type="text";
    $("#authMessage").textContent="";
  }
  async function refreshProfile(){
    if(!session?.user){profile=null;updateHeader();return;}
    const {data,error}=await supabase.from("profiles").select("id,username,display_name,avatar_url,phone,whatsapp,bio,role").eq("id",session.user.id).maybeSingle();
    if(error) console.warn(error);
    profile=data?{...data,account_type:session.user.user_metadata?.account_type||"freelancer"}:null; updateHeader();
  }
  function updateHeader(){
    if($("#authOpen")) $("#authOpen").classList.toggle("hidden",!!session);
    if($("#postOpen")) $("#postOpen").classList.toggle("hidden",!session);
    const avatar=$("#accountBtn");
    if(avatar){avatar.classList.remove("hidden");avatar.replaceChildren();if(profile?.avatar_url){const image=document.createElement("img");image.src=profile.avatar_url;image.alt=profile.display_name||profile.username||"صورة الحساب";avatar.append(image);}else avatar.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="12" cy="9" r="5" fill="currentColor"/><path d="M3 28c.4-6.2 3.7-10 9-10 3.4 0 5.8 1.5 7.3 4.1l5.2-5.2a2.1 2.1 0 0 1 3 3L20 26.4c-.8 1-1.8 1.6-3 1.6H3Z" fill="currentColor"/></svg>';avatar.title=session?(currentLang==="en"?"My account":"حسابي"):(currentLang==="en"?"Log in or create an account":"تسجيل الدخول أو إنشاء حساب");}
    if($("#drawerLogin")) $("#drawerLogin").textContent=currentLang==="en"?(session?"My account / Log out":"Log in / Sign up"):(session?"حسابي / تسجيل الخروج":"تسجيل الدخول / إنشاء حساب");
    if($("#adminOpen")) $("#adminOpen").classList.toggle("hidden",!isAdmin());
    if($("#drawerAdmin")) $("#drawerAdmin").classList.toggle("hidden",!isAdmin());
    $("#accountName").textContent=profile?.display_name||profile?.username||"حسابي";
  }
  async function loadListings(){
    if(!ready){$("#listingStatus").textContent="";$("#catalogStatus").textContent="";return;}
    $("#listingStatus").textContent=currentLang==="en"?"Loading listings...":"جاري تحميل الإعلانات...";$("#catalogStatus").textContent=$("#listingStatus").textContent;
    let q=supabase.from("listings").select("id,title,description,category,listing_type,price,currency,country,city,work_mode,created_at,whatsapp,telegram,phone,show_contact,image_url,profiles!listings_owner_id_fkey(username,display_name)").eq("status","active");if(!isAdmin())q=q.neq("category","سيارات");
    const sort=$("#sortListings")?.value||"newest";
    if(sort==="price_low") q=q.order("price",{ascending:true,nullsFirst:false});
    else if(sort==="price_high") q=q.order("price",{ascending:false,nullsFirst:false});
    else if(sort==="title") q=q.order("title",{ascending:true});
    else q=q.order("created_at",{ascending:false});
    if(catalogMode==="products")q=q.eq("category","منتجات");
    else if(currentFilter)q=q.eq("category",currentFilter);
    else if(catalogMode==="freelance")q=q.in("category",[...arabOnlineCategories]);
    if(catalogListingType)q=q.eq("listing_type",catalogListingType);
    if(!isAdmin())q=q.in("country",arabCountries);
    q=q.limit(300);
    const term=(catalogMode?$("#catalogSearch").value:$("#searchInput").value).trim();
    if(term) q=q.or(`title.ilike.%${term}%,description.ilike.%${term}%,country.ilike.%${term}%,city.ilike.%${term}%`);
    const {data,error}=await q;
    if(error){$("#listingStatus").textContent="";console.error(error);return;}
    const visible=(data||[]).filter(x=>catalogMode==="products"?x.category==="منتجات"&&x.country==="مصر":catalogMode==="freelance"?arabOnlineCategories.has(x.category)&&arabCountries.includes(x.country):isAdmin()||(arabOnlineCategories.has(x.category)?arabCountries.includes(x.country):x.country==="مصر")).slice(0,48);
    const status=visible.length?(currentLang==="en"?`${visible.length} listings found`:`تم العثور على ${visible.length} إعلان`):(currentLang==="en"?"No listings have been published yet. Be the first to post!":"لا توجد إعلانات منشورة حاليًا. كن أول من يضيف إعلانًا!");
    $("#listingStatus").textContent=status;$("#catalogStatus").textContent=status;const cards=visible.map(renderListing).join("");$("#listingGrid").innerHTML=cards;$("#catalogGrid").innerHTML=cards;
  }
  async function loadFavorites(){
    favoriteIds=new Set();
    if(!session?.user || !ready) return;
    const {data,error}=await supabase.from("favorites").select("listing_id").eq("user_id",session.user.id);
    if(!error) favoriteIds=new Set((data||[]).map(x=>x.listing_id));
  }
  async function toggleFavorite(id){
    if(!session?.user){setAuthMode("login");show("authDialog");toast(currentLang==="en"?"Log in to save favorites":"سجل الدخول لحفظ الإعلانات في المفضلة");return;}
    const exists=favoriteIds.has(id);
    const result=exists?await supabase.from("favorites").delete().eq("user_id",session.user.id).eq("listing_id",id):await supabase.from("favorites").insert({user_id:session.user.id,listing_id:id});
    if(result.error){toast(currentLang==="en"?"Could not update favorites":"تعذر تحديث المفضلة");return;}
    if(exists)favoriteIds.delete(id);else favoriteIds.add(id);
    await loadListings();
    toast(currentLang==="en"?(exists?"Removed from favorites":"Added to favorites"):(exists?"تمت الإزالة من المفضلة":"أُضيف إلى المفضلة"));
  }
  async function openFavorites(){
    if(!session?.user){setAuthMode("login");show("authDialog");return;}
    const {data,error}=await supabase.from("favorites").select("listing_id").eq("user_id",session.user.id);
    if(error){toast("تعذر تحميل المفضلة");return;}
    const ids=(data||[]).map(x=>x.listing_id);
    if(!ids.length){toast(currentLang==="en"?"Your favorites list is empty":"قائمة المفضلة فارغة");return;}
    currentFilter=""; $("#categoryFilter").value=""; $("#searchInput").value="";
    const {data:listings,error:listingError}=await supabase.from("listings").select("id,title,description,category,listing_type,price,currency,country,city,created_at,whatsapp,telegram,phone,show_contact,image_url,profiles!listings_owner_id_fkey(username,display_name)").in("id",ids).eq("status","active");
    if(listingError){toast("تعذر تحميل الإعلانات المحفوظة");return;}
    favoriteIds=new Set(ids); $("#listingStatus").textContent=currentLang==="en"?"Your saved listings":"إعلاناتك المحفوظة"; $("#listingGrid").innerHTML=(listings||[]).map(renderListing).join(""); close("accountDialog"); $("#listings").scrollIntoView({behavior:"smooth"});
  }
  function renderListing(x){
    const en=currentLang==="en", p=x.profiles||{}, contact=x.show_contact;
    const catEn={"منتجات":"Products","خدمات مصغرة":"Microservices","مشاريع وأعمال":"Projects & Business","وظائف عن بعد":"Remote Jobs","السوق والإعلانات":"Marketplace","برمجة وتقنية":"Technology","تطوير مواقع":"Web Development","تطبيقات الهاتف":"Mobile Apps","ذكاء اصطناعي":"Artificial Intelligence","تصميم وإبداع":"Design & Creative","تسويق ومبيعات":"Marketing & Sales","كتابة وترجمة":"Writing & Translation","تعليم وتدريب":"Education & Training","عقارات":"Real Estate","خدمات قانونية":"Legal Services","خدمات مالية ومحاسبة":"Finance & Accounting","موارد بشرية":"Human Resources","فعاليات ومناسبات":"Events","منتجات رقمية":"Digital Products","أمن سيبراني":"Cybersecurity","استضافة ودومينات":"Hosting & Domains","خدمات منزلية":"Home Services","صحة ولياقة":"Health & Fitness","تصوير وفيديو":"Photo & Video"};
    const typeEn={"خدمة":"Service","مشروع":"Project","وظيفة":"Job","منتج للبيع":"Product for sale","إعلان للبيع":"For sale","طلب خدمة":"Service request"};
    const links=contact?[
      x.whatsapp?`<a href="https://wa.me/${encodeURIComponent(x.whatsapp.replace(/\D/g,''))}" target="_blank" rel="noopener">WhatsApp</a>`:"",
      x.telegram?`<a href="${escapeHtml(x.telegram)}" target="_blank" rel="noopener">Telegram</a>`:"",
      x.phone?`<a href="tel:${escapeHtml(x.phone)}">${en?"Call":"اتصال"}</a>`:""
    ].filter(Boolean).join(""):"";
    return `<article class="listing-card">${x.image_url?`<img class="listing-image" src="${escapeHtml(x.image_url)}" alt="${escapeHtml(x.title)}" loading="lazy">`:""}<div class="listing-top"><span class="listing-category">${escapeHtml(en?(catEn[x.category]||x.category):x.category)}</span><span class="listing-type">${escapeHtml(en?(typeEn[x.listing_type]||x.listing_type):x.listing_type)}</span><button class="favorite-toggle ${favoriteIds.has(x.id)?"saved":""}" data-favorite="${x.id}" aria-label="${favoriteIds.has(x.id)?(en?"Remove from favorites":"إزالة من المفضلة"):(en?"Add to favorites":"أضف للمفضلة")}">${favoriteIds.has(x.id)?"♥":"♡"}</button></div><h3>${escapeHtml(x.title)}</h3><p>${escapeHtml(x.description).slice(0,190)}${x.description.length>190?"…":""}</p><div class="listing-meta"><span>${[x.city,x.country].filter(Boolean).map(escapeHtml).join(", ")||""}</span><span>${en?"by":"بواسطة"} ${escapeHtml(p.display_name||p.username||(en?"Wasla member":"عضو وصلة"))}</span><span>${new Date(x.created_at).toLocaleDateString(en?"en-US":"ar-EG")}</span></div><div class="listing-bottom"><b>${x.price!==null&&x.price!==undefined?`${Number(x.price).toLocaleString(en?"en-US":"ar-EG")} ${escapeHtml(x.currency||"")}`:(en?"Contact for price":"تواصل لمعرفة السعر")}</b><div class="contact-links">${links||(en?"<small>Contact options unavailable</small>":"<small>التواصل عبر المنصة قريبًا</small>")}</div></div></article>`;
  }

  async function handleAuth(e){
    e.preventDefault(); if(!ready){$("#authMessage").textContent="إعداد Supabase غير مكتمل.";return;}
    let identity=$("#email").value.trim(), password=$("#password").value;
    if(authMode==="signup" && password!==$("#confirmPassword").value){$("#authMessage").textContent="كلمتا المرور غير متطابقتين.";return;}
    $("#authSubmit").disabled=true; $("#authMessage").textContent="لحظة من فضلك...";
    try{
      if(authMode==="signup"){
        const email=identity;
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("أدخل بريدًا إلكترونيًا صحيحًا لإنشاء الحساب.");
        const username=$("#username").value.trim().toLowerCase();
        if(!/^[a-z0-9_]{3,24}$/.test(username)) throw new Error("اسم المستخدم يجب أن يكون 3–24 حرفًا إنجليزيًا صغيرًا أو رقمًا أو _");
        const {data,error}=await supabase.auth.signUp({email,password,options:{data:{username,display_name:$("#displayName").value.trim()||username,phone:internationalPhone("#signupPhone"),whatsapp:internationalPhone("#signupWhatsapp"),account_type:$("#signupAccountType").value}}});
        if(error) throw error;
        if(data.session){session=data.session;await refreshProfile();close("authDialog");toast("تم إنشاء حسابك بنجاح.");}
        else $("#authMessage").textContent="تم إرسال طلب التسجيل. إذا كان تأكيد البريد مفعّلًا، افتح رسالة التأكيد ثم سجل الدخول.";
      }else{
        if(identity.includes("@")){
          const {data,error}=await supabase.auth.signInWithPassword({email:identity,password}); if(error) throw error;
          session=data.session;
        }else{
          const {data,error}=await supabase.functions.invoke("login-by-username",{body:{username:identity.toLowerCase(),password}});
          if(error || !data?.session) throw new Error(data?.error || "تسجيل الدخول باسم المستخدم يحتاج نشر وظيفة login-by-username الموجودة داخل مجلد supabase/functions.");
          const {data:sessionData,error:setError}=await supabase.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
          if(setError) throw setError; session=sessionData.session;
        }
        await refreshProfile(); close("authDialog"); toast("أهلًا بعودتك.");
      }
    }catch(err){$("#authMessage").textContent=err.message||"حدث خطأ غير متوقع.";}
    finally{$("#authSubmit").disabled=false;}
  }
  function fillProfileForm(){
    if(!profile)return;$("#profileDisplayName").value=profile.display_name||"";$("#profileUsername").value=profile.username||"";$("#profileBio").value=profile.bio||"";$("#profileAccountType").value=profile.account_type||"freelancer";$("#profilePreview").src=profile.avatar_url||"./assets/wasla-logo.png";$("#profileAvatar").value="";$("#profileMessage").textContent="";
    restoreInternationalPhone("#profilePhone",profile.phone);restoreInternationalPhone("#profileWhatsapp",profile.whatsapp);
  }
  async function handleProfileSave(e){
    e.preventDefault();if(!session?.user){toast("سجل الدخول أولًا");return;}const message=$("#profileMessage"),button=$("#saveProfile");const username=$("#profileUsername").value.trim().toLowerCase();if(!/^[a-z0-9_]{3,24}$/.test(username)){message.textContent="اسم المستخدم يجب أن يكون 3–24 حرفًا إنجليزيًا صغيرًا أو رقمًا أو _";return;}
    button.disabled=true;message.textContent="جاري حفظ بيانات الحساب...";try{let avatarUrl=profile?.avatar_url||null;const file=$("#profileAvatar").files?.[0];if(file){if(file.size>5*1024*1024)throw new Error("حجم الصورة يجب ألا يتجاوز 5 ميجابايت.");if(!/^image\/(jpeg|png|webp)$/.test(file.type))throw new Error("اختر صورة JPG أو PNG أو WebP.");const ext=file.type.split("/")[1].replace("jpeg","jpg"),path=session.user.id+"/avatars/"+crypto.randomUUID()+"."+ext;const up=await supabase.storage.from("wasla-listing-images").upload(path,file,{upsert:false,contentType:file.type});if(up.error)throw up.error;avatarUrl=supabase.storage.from("wasla-listing-images").getPublicUrl(path).data.publicUrl;}
    const {data:metadataData,error:metadataError}=await supabase.auth.updateUser({data:{...session.user.user_metadata,account_type:$("#profileAccountType").value}});if(metadataError)throw metadataError;if(metadataData?.user)session={...session,user:metadataData.user};
    const update={display_name:$("#profileDisplayName").value.trim(),username,phone:internationalPhone("#profilePhone")||null,whatsapp:internationalPhone("#profileWhatsapp")||null,bio:$("#profileBio").value.trim(),avatar_url:avatarUrl};const {error}=await supabase.from("profiles").update(update).eq("id",session.user.id);if(error)throw error;await refreshProfile();fillProfileForm();message.textContent="تم حفظ بيانات الحساب.";toast("تم تحديث حسابك.");
    }catch(err){message.textContent=err.message||"تعذر حفظ بيانات الحساب.";}finally{button.disabled=false;}
  }
  async function handlePost(e){
    e.preventDefault(); if(!session){close("postDialog");show("authDialog");return;}
    const selectedCategory=$("#postCategory").value,customCategory=$("#otherCategory").value.trim();if(selectedCategory==="أخرى"&&!customCategory){$("#otherCategory").focus();toast("اكتب اسم القسم الذي تريده.");return;}
    let imageUrl=null; const imageFile=$("#postImage")?.files?.[0];
    if(imageFile){
      if(imageFile.size>5*1024*1024){toast("حجم الصورة يجب ألا يتجاوز 5 ميجابايت.");return;}
      if(!/^image\/(jpeg|png|webp)$/.test(imageFile.type)){toast("اختر صورة JPG أو PNG أو WebP.");return;}
      const ext=(imageFile.name.split(".").pop()||"jpg").toLowerCase();
      const path=`${session.user.id}/${crypto.randomUUID()}.${ext}`;
      const up=await supabase.storage.from("wasla-listing-images").upload(path,imageFile,{upsert:false,contentType:imageFile.type});
      if(up.error){toast("لم نتمكن من رفع الصورة. شغّل ملف SQL الإضافي أولًا.");return;}
      imageUrl=supabase.storage.from("wasla-listing-images").getPublicUrl(path).data.publicUrl;
    }
    const product=$("#postType").value==="منتج للبيع",category=product?"منتجات":(selectedCategory==="أخرى"?customCategory:selectedCategory),regional=!product&&arabOnlineCategories.has(selectedCategory),country=regional?$("#postCountry").value.trim():"مصر";if(regional&&!arabCountries.includes(country)){$("#postMessage").textContent="اختر دولة عربية من القائمة للخدمات الرقمية والعمل عن بُعد.";return;}const payload={owner_id:session.user.id,title:$("#postTitle").value.trim(),category,listing_type:$("#postType").value,description:$("#postDescription").value.trim(),price:$("#postPrice").value?Number($("#postPrice").value):null,whatsapp:internationalPhone("#postWhatsapp")||null,telegram:$("#postTelegram").value.trim()||null,phone:internationalPhone("#postPhone")||null,currency:$("#postCurrency").value||"EGP",country,city:$("#postCity").value.trim()||null,work_mode:regional?"remote":"onsite",show_contact:$("#showContact").checked};
    if(imageUrl)payload.image_url=imageUrl;
    $("#postMessage").textContent=editingListingId?"جاري حفظ التعديلات...":"جاري إرسال الإعلان...";
    const result=editingListingId?await supabase.from("listings").update(payload).eq("id",editingListingId).eq("owner_id",session.user.id):await supabase.from("listings").insert({...payload,status:"pending"});
    if(result.error){$("#postMessage").textContent=result.error.message;return;}
    const wasEditing=!!editingListingId; editingListingId=null;
    $("#postMessage").textContent=wasEditing?"تم حفظ التعديلات.":"تم إرسال إعلانك للمراجعة. سيظهر بعد موافقة الإدارة.";
    $("#postForm").reset(); $("#postDialog .modal-heading h2").textContent="أضف إعلانًا جديدًا";
    toast(wasEditing?"تم حفظ التعديلات.":"تم إرسال الإعلان للمراجعة."); await loadListings();
  }
  async function handleFeedback(e){e.preventDefault();if(!session?.user){close("feedbackDialog");setAuthMode("login");show("authDialog");return;}const button=$("#feedbackSubmit"),message=$("#feedbackMessage");button.disabled=true;message.textContent="جاري إرسال رسالتك...";try{const {error}=await supabase.from("feedback").insert({user_id:session.user.id,kind:$("#feedbackType").value,title:$("#feedbackTitle").value.trim(),body:$("#feedbackBody").value.trim()});if(error)throw error;$("#feedbackForm").reset();message.textContent="وصلت رسالتك إلى الإدارة، شكرًا لك.";toast("تم إرسال الشكوى أو الاقتراح.");setTimeout(()=>close("feedbackDialog"),900);}catch(err){message.textContent=err.message||"تعذر إرسال الرسالة.";}finally{button.disabled=false;}}
  async function openMyListings(){
    if(!session){setAuthMode("login");show("authDialog");return;}
    show("myListingsDialog"); const box=$("#myListingsBox"); box.textContent="جاري تحميل إعلاناتك...";
    const {data,error}=await supabase.from("listings").select("id,title,category,status,created_at").eq("owner_id",session.user.id).order("created_at",{ascending:false});
    if(error){box.textContent="تعذر تحميل الإعلانات: "+error.message;return;}
    box.innerHTML=(data||[]).map(x=>`<div class="admin-row"><div><b>${escapeHtml(x.title)}</b><small>${escapeHtml(x.category)} · ${escapeHtml(x.status)}</small></div><div class="admin-buttons"><button data-edit="${x.id}">تعديل</button><button data-remove="${x.id}">حذف</button></div></div>`).join("")||"لا توجد إعلانات في حسابك حتى الآن.";
  }
  async function editMyListing(id){
    const {data,error}=await supabase.from("listings").select("*").eq("id",id).eq("owner_id",session.user.id).single();
    if(error||!data){toast("تعذر فتح الإعلان للتعديل.");return;}
    editingListingId=id; close("myListingsDialog");
    $("#postTitle").value=data.title||""; const hasCategory=[...$("#postCategory").options].some(o=>o.value===data.category);$("#postCategory").value=hasCategory?(data.category||categories[0]):"أخرى";$("#otherCategory").value=hasCategory?"":(data.category||"");syncOtherCategory(); $("#postType").value=data.listing_type||"خدمة";syncPostType();
    $("#postDescription").value=data.description||""; $("#postPrice").value=data.price??""; $("#postCurrency").value=data.currency||"EGP"; $("#postCountry").value=data.country||""; syncPostType(); $("#postCity").value=data.city||""; restoreInternationalPhone("#postWhatsapp",data.whatsapp); $("#postTelegram").value=data.telegram||""; restoreInternationalPhone("#postPhone",data.phone); $("#showContact").checked=!!data.show_contact; $("#postImage").value="";
    $("#postDialog .modal-heading h2").textContent="تعديل إعلانك"; $("#postMessage").textContent=""; show("postDialog");
  }
  async function removeMyListing(id){
    if(!session||!confirm("هل تريد حذف هذا الإعلان نهائيًا؟"))return;
    const {error}=await supabase.from("listings").delete().eq("id",id).eq("owner_id",session.user.id);
    if(error){toast("تعذر حذف الإعلان: "+error.message);return;}
    toast("تم حذف الإعلان."); await openMyListings(); await loadListings();
  }
  let activeAdminView="listings";
  function adminCopy(ar,en){return currentLang==="en"?en:ar;}
  async function openAdmin(view="listings"){if(!isAdmin()){toast("ليس لديك صلاحية الوصول إلى لوحة الإدارة.");return;}show("adminDialog");setAdminView(view);}
  function setAdminView(view){if(!isAdmin())return;activeAdminView=view;document.querySelectorAll("[data-admin-view]").forEach(b=>b.classList.toggle("active",b.dataset.adminView===view));document.querySelectorAll(".admin-view").forEach(p=>p.classList.toggle("hidden",p.id!=="admin"+view[0].toUpperCase()+view.slice(1)));const title=$("#adminPanelTitle"),tab=document.querySelector('[data-admin-view="'+view+'"]');if(title&&tab)title.textContent=tab.textContent.replace(tab.querySelector("span")?.textContent||"","").trim();const f={listings:loadAdminListings,categories:loadAdminCategories,users:loadAdminUsers,reports:loadAdminReports,feedback:loadAdminFeedback,files:loadAdminFiles,messages:loadAdminMessages,favorites:loadAdminFavorites}[view];if(f)f();}
  async function loadAdminListings(){const box=$("#adminListings");box.textContent=adminCopy("جاري التحميل...","Loading...");const {data,error}=await supabase.from("listings").select("id,title,category,status,image_url,created_at,profiles!listings_owner_id_fkey(username)").order("created_at",{ascending:false}).limit(500);if(error){box.textContent=error.message;return;}box.innerHTML=(data||[]).map(x=>"<div class=admin-row><div><b>"+escapeHtml(x.title)+"</b><small>"+escapeHtml(x.category)+" · "+escapeHtml(x.profiles?.username||"")+" · "+escapeHtml(x.status)+(x.image_url?" · يحتوي صورة":"")+"</small></div><div class=admin-buttons><button data-approve='"+x.id+"'>"+adminCopy("نشر","Publish")+"</button><button data-reject='"+x.id+"'>"+adminCopy("رفض","Reject")+"</button><button data-delete='"+x.id+"'>"+adminCopy("حذف الإعلان","Delete listing")+"</button></div></div>").join("")||adminCopy("لا توجد إعلانات.","No listings.");}
  async function loadAdminUsers(){const box=$("#adminUsers");box.textContent=adminCopy("جاري التحميل...","Loading...");const {data,error}=await supabase.from("profiles").select("id,username,display_name,role,created_at").order("created_at",{ascending:false}).limit(300);if(error){box.textContent=error.message;return;}box.innerHTML=(data||[]).map(x=>"<div class=admin-row><div><b>"+escapeHtml(x.display_name||x.username||"—")+"</b><small>@"+escapeHtml(x.username||"")+" · "+escapeHtml(x.role)+" · "+escapeHtml(x.id)+"</small></div><div class=admin-buttons><button data-user-role='"+x.id+"' data-next-role='"+(x.role==="admin"?"user":"admin")+"' "+(x.id===session.user.id?"disabled":"")+">"+(x.role==="admin"?adminCopy("إلغاء الإدارة","Remove admin"):adminCopy("ترقية إلى أدمن","Make admin"))+"</button><button data-user-delete='"+x.id+"' "+(x.id===session.user.id?"disabled":"")+">"+adminCopy("حذف الحساب","Delete account")+"</button></div></div>").join("")||adminCopy("لا توجد حسابات.","No accounts.");}
  async function loadAdminCategories(){const box=$("#adminCategories");box.innerHTML="<button class='btn btn-primary' id=adminAddCategory>"+adminCopy("＋ إضافة قسم","＋ Add category")+"</button><p>"+adminCopy("عدّل الأقسام وحالتها من هنا.","Manage categories and their visibility here.")+"</p>";const {data,error}=await supabase.from("categories").select("id,name,slug,description,sort_order,is_active").order("sort_order");if(error){box.insertAdjacentHTML("beforeend","<p>"+escapeHtml(error.message)+"</p>");return;}box.insertAdjacentHTML("beforeend",(data||[]).map(x=>"<div class=admin-row data-category='"+x.id+"'><div class=category-edit><input data-cat-name value='"+escapeHtml(x.name)+"' aria-label='اسم القسم'><input data-cat-description value='"+escapeHtml(x.description||"")+"' aria-label='الوصف'><label><input data-cat-active type=checkbox "+(x.is_active?"checked":"")+"> "+adminCopy("نشط","Active")+"</label></div><div class=admin-buttons><button data-category-save='"+x.id+"'>"+adminCopy("حفظ","Save")+"</button><button data-category-delete='"+x.id+"'>"+adminCopy("حذف","Delete")+"</button></div></div>").join(""));$("#adminAddCategory").onclick=async()=>{const name=prompt(adminCopy("اسم القسم الجديد:","New category name:"));if(!name?.trim())return;const slug="wasla-"+crypto.randomUUID().slice(0,12);const result=await supabase.from("categories").insert({name:name.trim(),slug,sort_order:999,is_active:true});if(result.error)toast(result.error.message);else{toast(adminCopy("تمت إضافة القسم.","Category added."));await fillCategories();loadAdminCategories();}};}
  async function loadAdminReports(){const box=$("#adminReports");box.textContent=adminCopy("جاري التحميل...","Loading...");const {data,error}=await supabase.from("reports").select("id,listing_id,reporter_id,reason,status,created_at").order("created_at",{ascending:false}).limit(200);if(error){box.textContent=error.message;return;}box.innerHTML=(data||[]).map(x=>"<div class=admin-row><div><b>"+escapeHtml(x.reason)+"</b><small>"+adminCopy("الإعلان","Listing")+": "+escapeHtml(x.listing_id)+" · "+adminCopy("الحالة","Status")+": "+escapeHtml(x.status)+"</small></div><div class=admin-buttons><select data-report-status='"+x.id+"'><option value=open "+(x.status==="open"?"selected":"")+">"+adminCopy("مفتوح","Open")+"</option><option value=reviewed "+(x.status==="reviewed"?"selected":"")+">"+adminCopy("تمت المراجعة","Reviewed")+"</option><option value=closed "+(x.status==="closed"?"selected":"")+">"+adminCopy("مغلق","Closed")+"</option></select><button data-report-save='"+x.id+"'>"+adminCopy("حفظ","Save")+"</button><button data-report-delete='"+x.id+"'>"+adminCopy("حذف","Delete")+"</button></div></div>").join("")||adminCopy("لا توجد بلاغات.","No reports.");}
  async function loadAdminFeedback(){const box=$("#adminFeedback");box.textContent=adminCopy("جاري تحميل الشكاوى والاقتراحات...","Loading feedback...");const {data,error}=await supabase.from("feedback").select("id,user_id,kind,title,body,status,created_at").order("created_at",{ascending:false}).limit(300);if(error){box.textContent=error.message;return;}box.innerHTML=(data||[]).map(x=>"<div class=admin-row><div><b>"+escapeHtml(x.title)+" · "+escapeHtml(x.kind)+"</b><small>"+escapeHtml(x.body)+"<br>"+new Date(x.created_at).toLocaleString()+" · "+escapeHtml(x.status)+"</small></div><div class=admin-buttons><select data-feedback-status='"+x.id+"'><option value=open "+(x.status==="open"?"selected":"")+">مفتوحة</option><option value=reviewed "+(x.status==="reviewed"?"selected":"")+">قيد المراجعة</option><option value=closed "+(x.status==="closed"?"selected":"")+">مغلقة</option></select><button data-feedback-save='"+x.id+"'>حفظ</button><button data-feedback-delete='"+x.id+"'>حذف</button></div></div>").join("")||"لا توجد شكاوى أو اقتراحات حتى الآن.";}
  async function collectStorageFiles(dir="",depth=0){if(depth>8)return[];const {data,error}=await supabase.storage.from("wasla-listing-images").list(dir,{limit:1000});if(error)throw error;const out=[];for(const item of data||[]){const path=dir?dir+"/"+item.name:item.name;if(item.id===null)out.push(...await collectStorageFiles(path,depth+1));else out.push(path);}return out;}
  async function removeListingImage(url){if(!url)return;try{const marker="/storage/v1/object/public/wasla-listing-images/",at=url.indexOf(marker);if(at>=0){const path=decodeURIComponent(url.slice(at+marker.length));if(path)await supabase.storage.from("wasla-listing-images").remove([path]);}}catch(err){console.warn("Listing image cleanup failed:",err);}}
  async function loadAdminFiles(){const box=$("#adminFiles");box.textContent="جاري تحميل الصور والملفات...";try{const files=await collectStorageFiles();box.innerHTML=files.map(path=>"<div class=admin-row><div><b>"+escapeHtml(path.split("/").pop())+"</b><small>"+escapeHtml(path)+"</small></div><div class=admin-buttons><button data-storage-delete='"+escapeHtml(path)+"'>حذف الملف</button></div></div>").join("")||"لا توجد ملفات مرفوعة.";}catch(err){box.textContent="تعذر تحميل الملفات: "+(err.message||err);}}
  async function loadAdminMessages(){const box=$("#adminMessages");box.textContent=adminCopy("جاري التحميل...","Loading...");const {data,error}=await supabase.from("messages").select("id,sender_id,recipient_id,listing_id,body,created_at,read_at").order("created_at",{ascending:false}).limit(200);if(error){box.textContent=error.message;return;}box.innerHTML=(data||[]).map(x=>"<div class=admin-row><div><b>"+escapeHtml(x.body).slice(0,250)+"</b><small>"+adminCopy("من","From")+": "+escapeHtml(x.sender_id)+" → "+escapeHtml(x.recipient_id)+" · "+new Date(x.created_at).toLocaleString()+"</small></div><div class=admin-buttons><button data-message-delete='"+x.id+"'>"+adminCopy("حذف","Delete")+"</button></div></div>").join("")||adminCopy("لا توجد رسائل.","No messages.");}
  async function loadAdminFavorites(){const box=$("#adminFavorites");box.textContent=adminCopy("جاري التحميل...","Loading...");const {data,error}=await supabase.from("favorites").select("user_id,listing_id,created_at").order("created_at",{ascending:false}).limit(300);if(error){box.textContent=error.message;return;}box.innerHTML=(data||[]).map(x=>"<div class=admin-row><div><b>"+adminCopy("إعلان محفوظ","Saved listing")+": "+escapeHtml(x.listing_id)+"</b><small>"+adminCopy("الحساب","Account")+": "+escapeHtml(x.user_id)+" · "+new Date(x.created_at).toLocaleString()+"</small></div><div class=admin-buttons><button data-favorite-delete='"+x.user_id+"' data-listing-id='"+x.listing_id+"'>"+adminCopy("حذف","Delete")+"</button></div></div>").join("")||adminCopy("لا توجد مفضلات.","No favorites.");}
  async function adminAction(id,patch,remove=false){
    if(!isAdmin())return;
    if(remove){const {data:item}=await supabase.from("listings").select("image_url").eq("id",id).maybeSingle();const result=await supabase.from("listings").delete().eq("id",id);if(result.error){toast(result.error.message);return;}await removeListingImage(item?.image_url);}else{const result=await supabase.from("listings").update(patch).eq("id",id);if(result.error){toast(result.error.message);return;}}
    toast(remove?"تم حذف الإعلان وملفه.":"تم تحديث الإعلان.");loadAdminListings();loadListings();
  }
  const translations = {
    "الرئيسية":"Home","كل الأقسام":"All categories","جميع المجالات":"Explore all","الخدمات المستقلة":"Freelance","المستقلين":"Freelancers","مستقلون وصناع الخدمات":"Freelancers and service providers","الشكاوى والاقتراحات لتطوير الموقع":"Complaints and suggestions","الشكاوى والاقتراحات":"Feedback","الملفات والصور":"Files and images","الحسابات":"Accounts","حذف الحساب":"Delete account","البرمجة والتقنية":"Technology","تصفح الإعلانات":"Browse listings","مساعد وصلة":"Wasla assistant","طريقة الاستخدام":"How it works","خدمات وروابط خارجية":"Explore more","كار مصر":"Car Masr","Web Store":"Web Store","مطور الموقع AH13":"Website developer AH13","حسابك والمعلومات":"Account & information","تسجيل الدخول / إنشاء حساب":"Login / Sign up","أضف إعلانك أو خدمتك":"Post a listing or service","شروط الاستخدام":"Terms of use","سياسة الخصوصية":"Privacy policy","تنزيل التطبيق":"Install app","تواصل مع المطور":"Contact developer","خطوات التثبيت":"Installation steps","مطور الموقع":"Website developer","الإعلانات":"Listings","الأقسام":"Categories","البلاغات":"Reports","الرسائل":"Messages","حفظ":"Save","تحكم في محتوى وصلة وبياناتها من مكان واحد.":"Manage Wasla content and data in one place.","الوضع الليلي / النهاري":"Dark / light mode","تسجيل الدخول":"Log in","انضم إلى وصلة":"Join Wasla","انشر إعلانك مجانًا":"Post for free","اكتشف الأقسام":"Explore categories","كل ما تبحث عنه،":"Everything you need,","تجده على وصلة.":"find it on Wasla.","منصة واحدة... فرص بلا حدود":"One platform… endless opportunities","خدمات، مشاريع، وظائف، ومتاجر إعلانات — مساحة عربية تجمع أصحاب المهارات بالفرص والعملاء.":"Services, projects, jobs and marketplace listings — connecting talent with opportunities worldwide.","ابحث الآن":"Search now","الأكثر بحثًا:":"Popular searches:","تصميم":"Design","برمجة":"Development","تسويق":"Marketing","تعليم":"Education","أقسام تفتح لك":"Categories that open","آفاقًا جديدة":"new opportunities","الخدمات المصغرة":"Microservices","المشاريع والأعمال":"Projects & business","وظائف عن بُعد":"Remote jobs","السوق والإعلانات":"Marketplace","تصميم وإبداع":"Design & creative","تسويق ومبيعات":"Marketing & sales","كتابة وترجمة":"Writing & translation","تعليم وتدريب":"Learning & training","عقارات":"Real estate","خدمات منزلية":"Home services","السوق المستقلة":"Freelance marketplace","سوق الخدمات":"Services marketplace","مساعد وصلة للبحث الذكي":"Wasla smart search assistant","اقترح لي":"Suggest","أحدث ما نُشر على":"Latest on","تحديث القائمة":"Refresh","ترتيب النتائج":"Sort results","الأحدث أولًا":"Newest first","السعر: الأقل أولًا":"Price: low to high","السعر: الأعلى أولًا":"Price: high to low","الاسم أبجديًا":"Alphabetical","المفضلة ♥":"Favorites ♥","كيف تعمل":"How it works","نزّل تطبيق":"Install the","تنزيل وصلة":"Install Wasla","مستعد تبدأ على وصلة؟":"Ready to get started?","انضم إلى وصلة الآن":"Join Wasla now","سياسة الخصوصية":"Privacy policy","استخدام واضح وآمن":"Clear and safe use","البريد الإلكتروني أو اسم المستخدم":"Email or username","اسم المستخدم (فريد)":"Username (unique)","اسم العرض":"Display name","رقم الهاتف":"Phone number","رقم واتساب":"WhatsApp number","مفتاح الدولة":"Country calling code","كلمة المرور":"Password","تأكيد كلمة المرور":"Confirm password","إنشاء الحساب":"Create account","حساب جديد":"Create account","البريد الإلكتروني":"Email","أضف إعلانًا جديدًا":"Create a listing","السعر (اختياري)":"Price (optional)","التفاصيل":"Description","صورة الإعلان":"Listing image","إرسال الإعلان":"Submit listing","لوحة الإدارة":"Admin panel","إعلاناتي":"My listings","تسجيل الخروج":"Log out","©":"©",
    "وصلة تجمع الفرص والخدمات في مكان واحد ✦ ابدأ رحلتك الآن":"Wasla brings opportunities and services together ✦ Start your journey",
    "خدمات، مشاريع، وظائف، ومتاجر إعلانات — مساحة عربية تجمع أصحاب المهارات بالفرص والعملاء.":"Services, projects, jobs and marketplace listings — connecting talent with opportunities worldwide.",
    "اختر المجال المناسب لك وابدأ في اكتشاف الفرص والخدمات.":"Choose a field and start discovering opportunities and services.",
    "اعرض خدمة محددة بسعر ومدة وتسليمات واضحة، أو انشر مشروعًا واستقبل عروض المستقلين.":"Offer a service with clear pricing and delivery, or post a project and receive freelancer proposals.",
    "اكتب ما تحتاجه، وسنقترح عليك القسم المناسب وكلمات بحث تساعدك في الوصول إلى الخدمة أو المستقل المناسب.":"Describe what you need. We will suggest a category and useful search terms to help you find the right service or freelancer.",
    "باستخدام وصلة، توافق على نشر محتوى قانوني وصحيح، واحترام حقوق الآخرين، وعدم استخدام المنصة للاحتيال أو الإساءة أو نشر محتوى مخالف. يحق للإدارة مراجعة الإعلانات أو إخفاؤها عند مخالفة الشروط.":"By using Wasla, you agree to post lawful and accurate content, respect others’ rights, and avoid fraud, abuse, or prohibited content. The team may review or hide listings that violate these terms.",
    "تُستخدم بيانات الحساب لتشغيل خدمات المنصة وإدارة الإعلانات. لا تظهر وسائل التواصل إلا إذا اخترت إظهارها في إعلانك. تجنب مشاركة كلمات المرور أو البيانات الحساسة.":"Account information is used to operate the platform and manage listings. Contact details are shown only when you choose to display them. Never share passwords or sensitive information.",
    "ثبّت الموقع على هاتفك أو حاسوبك للوصول إليه بسرعة، إذا كان متصفحك يدعم التثبيت.":"Install the site on your phone or computer for quick access, if your browser supports installation.",
    "افتح وصلة في Chrome أو Edge أو Safari المدعوم.":"Open Wasla in a supported browser such as Chrome, Edge or Safari.",
    "اضغط «تنزيل وصلة» أو افتح قائمة المتصفح.":"Tap Install Wasla or open your browser menu.",
    "اختر تثبيت / Add to Home Screen ثم وافق.":"Choose Install or Add to Home Screen, then confirm.",
    "افتح وصلة من أيقونتها مثل أي تطبيق.":"Open Wasla from its icon like any other app.",
    "سجل أو ادخل إلى حسابك للمتابعة.":"Create an account or log in to continue.",
    "ثلاث خطوات تفصلك عن فرصتك.":"Three simple steps to your next opportunity.",
    "أنشئ حسابك":"Create your account","انشر أو اكتشف":"Post or explore","تواصل واتفق":"Connect and agree",
    "كل ما تبحث عنه،":"Everything you are looking for,","تجده على وصلة.":"you can find on Wasla.","منصة واحدة... فرص بلا حدود":"One platform. Limitless opportunities.",
    "منصة واحدة... فرص بلا حدود":"One platform. Limitless opportunities.","اكتشف الفرص":"Explore opportunities","انشر إعلانك مجانًا":"Post your listing for free",
    "اعمل بحرية واستقبل العملاء":"Work freely and reach clients","سوق الخدمات":"Services marketplace","المستقلة":"freelance","الخدمات المصغرة":"Microservices",
    "خدمة جاهزة بسعر محدد، معرض أعمال، مدة تنفيذ وتعديلات.":"A packaged service with clear pricing, portfolio, delivery time and revisions.",
    "انشر تفاصيل مشروعك واستقبل عروضًا من المستقلين وقارن بينها.":"Post your project and receive and compare freelancer proposals.",
    "اكتشف أصحاب المهارات وخبراتهم وتخصصاتهم من الإعلانات المنشورة.":"Discover skilled professionals and their specialties through published listings.",
    "تصفح الخدمات":"Browse services","تصفح المشاريع":"Browse projects","اكتشف المستقلين":"Find freelancers",
    "حلول رقمية من مكان واحد":"Digital solutions in one place","البرمجة":"Development","والتقنية":"and technology",
    "مواقع وتطبيقات، متاجر إلكترونية، ذكاء اصطناعي، قواعد بيانات، أمن معلومات، وصيانة تقنية.":"Websites, apps, online stores, AI, databases, cybersecurity and technical support.",
    "ميزة تساعدك تبدأ أسرع":"A smarter way to get started","مساعد وصلة":"Wasla assistant","للبحث الذكي":"Smart search",
    "أحدث ما نُشر على":"Latest listings on","مساحة الفرص":"Your opportunity hub","تحديث القائمة":"Refresh listings",
    "وجهتك لعالم السيارات":"Your destination for cars","اكتشف السيارات والعروض في مصر.":"Explore cars and offers in Egypt.","انتقل إلى كار مصر":"Visit Car Masr",
    "تطبيقاتك في مكان واحد":"Your apps in one place","اعرض تطبيقك واكتشف تطبيقات جديدة.":"Showcase your app and discover new apps.","انتقل إلى Web Store":"Visit Web Store",
    "وصلة معك في كل مكان":"Wasla goes wherever you go","نزّل تطبيق":"Install the Wasla app","ثبّت الموقع على هاتفك أو حاسوبك للوصول إليه بسرعة، إذا كان متصفحك يدعم التثبيت.":"Install Wasla on your phone or computer for quick access, where supported.",
    "اضغط «تنزيل وصلة» أو افتح قائمة المتصفح.":"Tap Install Wasla or open your browser menu.","افتح وصلة في Chrome أو Edge أو Safari المدعوم.":"Open Wasla in a supported browser such as Chrome, Edge or Safari.",
    "ببساطة ووضوح":"Simple and clear","كيف تعمل":"How it works","ثلاث خطوات تفصلك عن فرصتك.":"Three steps to your next opportunity.",
    "مستعد تبدأ على وصلة؟":"Ready to start with Wasla?","أنشئ حسابك وكن جزءًا من مجتمع الفرص.":"Create an account and join the opportunity community.",
    "باستخدام وصلة، توافق على نشر محتوى قانوني وصحيح، واحترام حقوق الآخرين، وعدم استخدام المنصة للاحتيال أو الإساءة أو نشر محتوى مخالف. يحق للإدارة مراجعة الإعلانات أو إخفاؤها عند مخالفة الشروط.":"By using Wasla, you agree to post lawful and accurate content, respect others’ rights and avoid fraud or abuse. Listings may be reviewed or removed when they violate these terms.",
    "تُستخدم بيانات الحساب لتشغيل خدمات المنصة وإدارة الإعلانات. لا تظهر وسائل التواصل إلا إذا اخترت إظهارها في إعلانك. تجنب مشاركة كلمات المرور أو البيانات الحساسة.":"Account information is used to operate the platform. Contact details appear only when you choose to show them. Never share passwords or sensitive information.",
    "اسم المستخدم (فريد)":"Username (unique)","البريد الإلكتروني":"Email address","البريد الإلكتروني أو اسم المستخدم":"Email or username",
    "رقم الهاتف":"Phone number","رقم واتساب":"WhatsApp number","مفتاح الدولة":"Country code","تأكيد كلمة المرور":"Confirm password",
    "أضف إعلانًا جديدًا":"Create a listing","عنوان الإعلان":"Listing title","القسم":"Category","نوع الإعلان":"Listing type","السعر (اختياري)":"Price (optional)",
    "التفاصيل":"Description","صورة الإعلان":"Listing image","رقم واتساب (اختياري)":"WhatsApp (optional)","رابط تيليجرام (اختياري)":"Telegram link (optional)","رقم الهاتف (اختياري)":"Phone (optional)",
    "إظهار وسائل التواصل في الإعلان":"Show contact details on this listing","إرسال الإعلان":"Submit listing","تعديل إعلانك":"Edit your listing","إعلاناتي":"My listings","حذف":"Delete","تعديل":"Edit",
    "تسجيل الخروج":"Log out","لوحة الإدارة":"Admin panel","نشر":"Publish","رفض":"Reject","حسابك على وصلة":"Your Wasla account","عدّل بيانات ملفك الشخصي وصورة حسابك.":"Edit your profile details and account photo.","صورة الحساب":"Profile photo","نبذة عنك":"About you","اكتب نبذة قصيرة عنك":"Write a short bio","حفظ بيانات الحساب":"Save profile","تم حفظ بيانات الحساب.":"Profile saved.",
    "سياسة الخصوصية":"Privacy policy","شروط الاستخدام":"Terms of use","طريقة الاستخدام":"How to use Wasla","تواصل مع المطور":"Contact the developer",
    "الرئيسية":"Home","كل الأقسام":"All categories","تسجيل الدخول / إنشاء حساب":"Log in / Sign up","أضف إعلانك أو خدمتك":"Post a listing or service",
    "وصلة تجمع الفرص والخدمات في مكان واحد":"Wasla brings opportunities and services together","ابدأ رحلتك الآن":"Start your journey","قائمة وصلة":"Wasla menu","خدمات وروابط خارجية":"External services and links","حسابك والمعلومات":"Your account and information","الوضع الليلي / النهاري":"Dark / light mode",
    "واجهة عربية سهلة":"Easy Arabic interface","أقسام متنوعة":"Multiple categories","تواصل مباشر":"Direct contact","كل الأقسام":"All categories","اعمل بحرية واستقبل العملاء":"Work freely and reach clients","اعرض خدمة محددة بسعر ومدة وتسليمات واضحة، أو انشر مشروعًا واستقبل عروض المستقلين.":"Offer a service with clear pricing and delivery, or post a project and receive freelancer proposals.",
    "المشاريع والعروض":"Projects and proposals","ملفات المستقلين":"Freelancer profiles","خدمة جاهزة بسعر محدد، معرض أعمال، مدة تنفيذ وتعديلات.":"A ready-to-order service with fixed pricing, portfolio, delivery time and revisions.","انشر تفاصيل مشروعك واستقبل عروضًا من المستقلين وقارن بينها.":"Publish your project and receive and compare freelancer proposals.","اكتشف أصحاب المهارات وخبراتهم وتخصصاتهم من الإعلانات المنشورة.":"Discover skilled people, their experience and specialties through listings.",
    "حلول رقمية من مكان واحد":"Digital solutions in one place","مواقع وتطبيقات، متاجر إلكترونية، ذكاء اصطناعي، قواعد بيانات، أمن معلومات، وصيانة تقنية.":"Websites, apps, online stores, AI, databases, cybersecurity and technical support.","تطوير مواقع":"Web development","تطبيقات Android و iOS":"Android and iOS apps","متاجر إلكترونية":"Online stores","واجهات UI/UX":"UI/UX interfaces","قواعد بيانات":"Databases","اختبار وبرمجيات":"Software testing","دعم فني":"Technical support",
    "ميزة تساعدك تبدأ أسرع":"A feature to help you get started faster","اكتب ما تحتاجه، وسنقترح عليك القسم المناسب وكلمات بحث تساعدك في الوصول إلى الخدمة أو المستقل المناسب.":"Tell us what you need. We will suggest a category and search terms to help you find the right service or freelancer.",
    "أكثر من مجرد منصة":"More than a platform","وصلة أقرب طريق":"Wasla is the shortest path","بينك وبين":"between you and","فرصتك القادمة.":"your next opportunity.","انشر ما تقدمه، اكتشف ما تحتاجه، وتواصل بالطريقة التي تناسبك.":"Offer what you do, discover what you need and connect your way.","ابدأ بالنشر الآن":"Start posting now","مساحة الفرص":"Your opportunity hub","جاري تحميل الإعلانات...":"Loading listings...",
    "وجهتك لعالم السيارات":"Your destination for cars","اكتشف السيارات والعروض في مصر.":"Discover cars and offers in Egypt.","انتقل إلى كار مصر":"Go to Car Masr","تطبيقاتك في مكان واحد":"Your apps in one place","اعرض تطبيقك واكتشف تطبيقات جديدة.":"Showcase your app and discover new apps.","انتقل إلى Web Store":"Go to Web Store",
    "وصلة معك في كل مكان":"Wasla goes everywhere with you","ثبّت الموقع على هاتفك أو حاسوبك للوصول إليه بسرعة، إذا كان متصفحك يدعم التثبيت.":"Install the site on your phone or computer for quick access, where supported.","اضغط تنزيل، ثم وافق على رسالة التثبيت التي يعرضها المتصفح. إذا لم تظهر، استخدم قائمة المتصفح واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».":"Tap Install and approve the browser prompt. If it does not appear, open the browser menu and choose Install app or Add to Home Screen.",
    "افتح وصلة في Chrome أو Edge أو Safari المدعوم.":"Open Wasla in a supported browser such as Chrome, Edge or Safari.","اضغط «تنزيل وصلة» أو افتح قائمة المتصفح.":"Tap Install Wasla or open your browser menu.","اختر تثبيت / Add to Home Screen ثم وافق.":"Choose Install or Add to Home Screen, then confirm.","افتح وصلة من أيقونتها مثل أي تطبيق.":"Open Wasla from its icon like any other app.",
    "سجل بياناتك واختر اسم مستخدم فريدًا لا يتكرر.":"Register your details and choose a unique username.","أضف إعلانك أو تصفح الخدمات والمشاريع والوظائف.":"Post a listing or browse services, projects and jobs.","تواصل مع صاحب الإعلان عبر الوسيلة التي أتاحها.":"Contact the listing owner through the method they provide.","تواصل واتفق":"Connect and agree","مستعد تبدأ على وصلة؟":"Ready to start with Wasla?","أنشئ حسابك وكن جزءًا من مجتمع الفرص.":"Create an account and join the opportunity community.",
    "باستخدام وصلة، توافق على نشر محتوى قانوني وصحيح، واحترام حقوق الآخرين، وعدم استخدام المنصة للاحتيال أو الإساءة أو نشر محتوى مخالف. يحق للإدارة مراجعة الإعلانات أو إخفاؤها عند مخالفة الشروط.":"By using Wasla, you agree to post lawful content, respect others’ rights and avoid fraud or abuse. Listings may be reviewed or removed when they violate these terms.","تُستخدم بيانات الحساب لتشغيل خدمات المنصة وإدارة الإعلانات. لا تظهر وسائل التواصل إلا إذا اخترت إظهارها في إعلانك. تجنب مشاركة كلمات المرور أو البيانات الحساسة.":"Account information is used to operate the platform. Contact details appear only when you choose to show them. Never share passwords or sensitive information.",
    "وصلة — منصة عالمية تجمع المستقلين والعملاء والفرص في مساحة واحدة.":"Wasla — a global platform connecting freelancers, clients and opportunities.","استكشف":"Explore","روابطنا":"Our links","مطور AH13":"AH13 developer","حسابك":"Your account","أحدث الإعلانات":"Latest listings","كيف تعمل":"How it works",
    "مرحبًا بك":"Welcome","سجل أو ادخل إلى حسابك للمتابعة.":"Sign up or log in to continue.","حساب جديد":"Sign up","اسمك":"Your name","3–24 حرفًا إنجليزيًا صغيرًا أو رقمًا أو _":"3–24 lowercase English letters, numbers or underscores","رقم الهاتف مع مفتاح الدولة":"Phone number with country code","اختر مفتاح الدولة":"Choose country code","كلمة المرور":"Password","8 أحرف على الأقل":"At least 8 characters","أعد كتابة كلمة المرور":"Re-enter your password","شارك فرصتك":"Share your opportunity","املأ التفاصيل ليظهر إعلانك بعد مراجعة إعدادات النشر.":"Complete the details. Your listing will appear after review.","عنوان الإعلان":"Listing title","اكتب عنوانًا واضحًا":"Enter a clear title","القسم":"Category","نوع الإعلان":"Listing type","خدمة":"Service","مشروع":"Project","وظيفة":"Job","إعلان للبيع":"For sale","طلب خدمة":"Service request","السعر (اختياري)":"Price (optional)","اشرح ما تقدمه أو ما تبحث عنه...":"Describe what you offer or need...","رقم واتساب (اختياري)":"WhatsApp number (optional)","مثال: 2010xxxxxxx":"Example: 2010xxxxxxx","رابط تيليجرام (اختياري)":"Telegram link (optional)","رقم الهاتف (اختياري)":"Phone number (optional)","مثال: أحتاج تصميم متجر إلكتروني":"Example: I need an online store design","إظهار وسائل التواصل في الإعلان":"Show contact details on the listing","إدارة إعلاناتك":"Manage your listings","يمكنك تعديل بيانات إعلانك أو حذفه. النشر يظل خاضعًا لمراجعة الإدارة.":"Edit or delete your listings. Publishing remains subject to review.","حسابي":"My account","إدارة وصلة":"Manage Wasla","مراجعة الإعلانات وإدارتها.":"Review and manage listings.","إعلاناتي":"My listings","لوحة الإدارة":"Admin panel","تسجيل الخروج":"Log out","تعديل":"Edit","حذف":"Delete","نشر":"Publish","رفض":"Reject","العملة":"Currency","الدولة":"Country","المدينة":"City","اكتب الدولة":"Enter country","المدينة أو المنطقة":"City or region","جنيه مصري":"Egyptian Pound",
    "ابحث عن خدمة، مشروع، وظيفة أو إعلان...":"Search for services, projects, jobs or listings...","ابحث الآن":"Search now","الأكثر بحثًا:":"Popular searches:","خدمات مصغرة":"Microservices","مشاريع وأعمال":"Projects & Business","وظائف عن بعد":"Remote Jobs","السوق والإعلانات":"Marketplace","برمجة وتقنية":"Technology","تطوير مواقع":"Web Development","تطبيقات الهاتف":"Mobile Apps","ذكاء اصطناعي":"Artificial Intelligence","استشارات وأعمال":"Business Consulting","سيارات":"Cars","صحة ولياقة":"Health & Fitness","تصوير وفيديو":"Photo & Video","أخرى":"Other","جميع المجالات":"All categories","تصفح المجالات والإعلانات":"Browse categories and listings","تصفح الإعلانات":"Browse listings","تصفح الخدمات":"Browse services","تصفح المشاريع":"Browse projects","الخدمات المنزلية":"Home Services","الاستشارات والأعمال":"Business Consulting","السيارات":"Cars","الصحة واللياقة":"Health & Fitness","التصوير والفيديو":"Photo & Video","أقسام أخرى":"Other categories"
  };
  Object.assign(translations,{"سوق مصر • والمهارات العربية":"Egypt's marketplace • Arab talent","بيع واشتري":"Buy and sell","بسهولة على وصلة.":"easily on Wasla.","سوق مصري للمنتجات والإعلانات، ومساحة للمستقلين العرب لعرض الخدمات والوصول إلى العملاء.":"An Egyptian marketplace for products and listings, plus a space for Arab freelancers to reach clients.","تصفّح المنتجات":"Browse products","أضف منتجك أو خدمتك":"Post a product or service","سوق مصر للمنتجات والخدمات":"Egypt marketplace for products and services","من مصر والعالم العربي":"From Egypt and the Arab world","منتج للبيع":"Product for sale","منتجات":"Products","سوق المنتجات في مصر":"Egypt products marketplace","بيع وشراء داخل مصر":"Buy and sell in Egypt","سوق المنتجات":"Products marketplace","المستقلون":"Freelancers","السيارات — كار مصر":"Cars — Car Masr","اختر وجهتك":"Choose where to go","كل احتياجك في":"Everything you need in","مكان واحد":"one place","وصلة للسوق المصري والبيع المباشر، مع قسم مستقلين مفتوح لمهارات العالم العربي.":"Wasla for local buying and selling in Egypt, with an open freelancer section for Arab talent.","سوق محلي للبيع والشراء":"Local marketplace","منتجات معروضة في":"Products listed in","مصر":"Egypt","أجهزة، أثاث، ملابس، أدوات منزلية، منتجات رقمية، وأشياء كثيرة. أضف صورًا وسعرًا ومكانًا واضحًا، ثم تواصل مباشرة مع صاحب المنتج.":"Electronics, furniture, clothing, home goods, digital products and more. Add photos, a price and location, then contact the seller directly.","تصفّح المنتجات":"Browse products","＋ أضف منتجًا للبيع":"＋ Post a product","صور حقيقية ووصف واضح":"Clear descriptions and photos","السوق المصري":"Egypt marketplace","اتفاق مباشر بين الطرفين":"Deal directly with the seller","افتح كل الأقسام":"Browse all categories","قسم المستقلين يفتح كل أقسام وصلة لتصل إلى المهارة أو الفرصة التي تبحث عنها.":"The freelancer section opens every Wasla category, so you can find the skill or opportunity you need.","ابحث عن منتج أو خدمة أو فرصة...":"Search for products, services or opportunities...","واجهة عربية سهلة":"Easy Arabic interface","سوق مصري واضح":"A clear Egyptian marketplace","صور وأسعار مباشرة":"Photos and prices up front","تواصل بين البائع والمشتري":"Direct seller and buyer contact","وجهتك لعالم السيارات":"Your destination for cars","اكتشف السيارات والعروض في مصر.":"Discover cars and offers across Egypt.","وصلة | منصة عالمية للخدمات والفرص":"Wasla | Egypt marketplace for products and services","وصلة — سوق مصر للمنتجات والخدمات":"Wasla — Egypt marketplace for products and services","بيع واشتري بسهولة":"Buy and sell easily"});
  Object.assign(translations,{"نوع حسابك":"Account type","نوع الحساب":"Account type","مستقل — أقدم خدمات رقمية":"Freelancer — I offer digital services","بائع منتجات — أعرض منتجات للبيع":"Product seller — I sell products","سوق مصر":"Egypt marketplace","سوق العالم العربي":"Arab marketplace","البرمجة والخدمات للمستقلين":"Programming & freelancer services","تصفّح المنتجات المعروضة داخل مصر أو انشر منتجك للبيع.":"Browse products listed in Egypt or publish one for sale.","تصفّح البرمجة والخدمات الرقمية والمشاريع والوظائف عن بُعد في الدول العربية.":"Browse programming, digital services, projects and remote jobs across Arab countries.","＋ انشر هنا":"+ Post here","ابحث داخل هذا القسم":"Search this section"});
  function translatePage(lang){
    currentLang=lang; const en=lang==="en"; document.documentElement.lang=lang; document.documentElement.dir=en?"ltr":"rtl";
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let node;
    while(node=walker.nextNode()){
      const raw=node.nodeValue; const trimmed=raw.trim(); if(!trimmed)continue;
      if(en){ if(!node.__ar)node.__ar=raw; let out=raw; for(const [ar,eng] of Object.entries(translations).sort((a,b)=>b[0].length-a[0].length)){ if(trimmed===ar || trimmed.includes(ar)){out=out.replaceAll(ar,eng);} } node.nodeValue=out; }
      else if(node.__ar) node.nodeValue=node.__ar;
    }
    const placeholders={"ابحث عن خدمة، مشروع، وظيفة أو إعلان...":"Search for services, projects, jobs or listings...","ابحث عن منتج أو خدمة أو فرصة...":"Search for products, services or opportunities...","ابحث داخل هذا القسم":"Search this section","مثال: أحتاج تصميم متجر إلكتروني":"e.g. I need an online store design","اكتب ما تحتاجه":"Describe what you need","username":"username","name@example.com أو username":"name@example.com or username","اسمك":"Your name","رقم الهاتف مع مفتاح الدولة":"Phone number with country code","اختر مفتاح الدولة":"Choose country code","أعد كتابة كلمة المرور":"Re-enter your password","اكتب عنوانًا واضحًا":"Enter a clear title","اشرح ما تقدمه أو ما تبحث عنه...":"Describe what you offer or need...","مثال: 2010xxxxxxx":"Example: 2010xxxxxxx","اكتب الدولة":"Enter country","المدينة أو المنطقة":"City or region"};
    $$('input,textarea').forEach(el=>{if(en){if(!el.dataset.arPlaceholder)el.dataset.arPlaceholder=el.placeholder;el.placeholder=placeholders[el.placeholder]||el.placeholder;}else if(el.dataset.arPlaceholder)el.placeholder=el.dataset.arPlaceholder;});
    $("#langBtn").textContent=en?"عربي":"EN";
    document.title=en?"Wasla | Egypt Marketplace for Products & Services":"وصلة | سوق مصر للمنتجات والخدمات";
    try{localStorage.setItem("wasla-language",lang);}catch(e){}
  }
  function toggleTheme(){document.body.classList.toggle("dark");const dark=document.body.classList.contains("dark");const top=$("#themeTopToggle"), drawer=$("#themeToggle"),admin=$("#adminThemeToggle");if(top)top.textContent=dark?"☀":"☾";if(drawer)drawer.textContent=currentLang==="en"?(dark?"☀ Light mode":"☾ Dark mode"):(dark?"☀ الوضع النهاري":"☾ الوضع الليلي");if(admin)admin.textContent=currentLang==="en"?(dark?"☀ Light mode":"☾ Dark mode"):(dark?"☀ الوضع النهاري":"☾ الوضع الليلي");try{localStorage.setItem("wasla-theme",dark?"dark":"light");}catch(e){}}
  function assistantSuggest(query){
    const q=query.toLowerCase();if(/سيار|مركب|car|vehicle|auto/i.test(q)){const result=$("#assistantResult");result.replaceChildren(document.createTextNode(currentLang==="en"?"For car listings, visit Car Masr: ":"لسوق السيارات في مصر، انتقل إلى كار مصر: "));const link=document.createElement("a");link.href="https://carmasr.ah13-ar.com/";link.target="_blank";link.rel="noopener";link.textContent=currentLang==="en"?"Open Car Masr ↗":"افتح كار مصر ↗";result.append(link);return;}const rules=[
      [/موقع|ويب|برمج|كود|تطبيق|software|website|app|coding|developer|program/i,"برمجة وتقنية","تطوير مواقع وتطبيقات وبرمجيات"],
      [/تصميم|شعار|هوية|ui|ux|design|logo|brand/i,"تصميم وإبداع","تصميم جرافيك وهوية وتجربة مستخدم"],
      [/ترجم|كتابة|مقال|محتوى|translate|writing|content|copy/i,"كتابة وترجمة","كتابة وتحرير وترجمة ومحتوى"],
      [/تسويق|اعلان|مبيعات|سوشيال|marketing|ads|sales|social/i,"تسويق ومبيعات","تسويق رقمي وإعلانات وإدارة منصات"],
      [/وظيف|عمل|راتب|توظيف|job|career|hiring|remote/i,"وظائف عن بعد","وظائف وفرص عمل وتوظيف"],
      [/عقار|شقة|منزل|إيجار|بيع|real estate|property|rent|house/i,"عقارات","عقارات للبيع والإيجار"],
      [/منتج|جهاز|أثاث|ملابس|product|item|electronics|furniture/i,"منتجات","منتجات وأغراض للبيع في مصر"],
      [/تعليم|درس|مدرس|دورة|تعلم|course|learn|tutor/i,"تعليم وتدريب","دروس ودورات وتدريب"],
      [/مشروع|مستقل|freelanc|project|business/i,"مشاريع وأعمال","مشاريع وطلبات تنفيذ ومستقلون"],
      [/منزل|سباك|كهرب|تنظيف|صيانة|home service|plumb|electric|clean|repair/i,"خدمات منزلية","صيانة وتنظيف وخدمات منزلية"],
      [/لياق|رياض|تغذية|fitness|sport|nutrition|gym/i,"صحة ولياقة","لياقة وتدريب وصحة عامة"],
      [/تصوير|فيديو|مونتاج|photo|video|editing/i,"تصوير وفيديو","تصوير ومونتاج وإنتاج مرئي"],
      [/استشار|إدارة|business consulting|consultant|management/i,"استشارات وأعمال","استشارات وإدارة وتطوير أعمال"],
      [/قانون|محام|legal|lawyer|contract/i,"خدمات قانونية","استشارات قانونية وعقود"],
      [/محاسب|محاسبة|مالية|ضرائب|account|finance|tax/i,"خدمات مالية ومحاسبة","محاسبة ومالية وضرائب"],
      [/موارد بشرية|توظيف|سيرة ذاتية|hr|recruit|resume/i,"موارد بشرية","توظيف وموارد بشرية وسير ذاتية"],
      [/مناسبة|حفلة|مؤتمر|event|party|conference/i,"فعاليات ومناسبات","تنظيم فعاليات ومناسبات"],
      [/قالب|ملف رقمي|كتاب إلكتروني|digital product|template|ebook/i,"منتجات رقمية","قوالب وملفات ومنتجات رقمية"],
      [/أمن سيبراني|اختراق|حماية|cyber|security|penetration/i,"أمن سيبراني","أمن معلومات واختبار حماية"],
      [/استضافة|دومين|نطاق|hosting|domain/i,"استضافة ودومينات","استضافة مواقع ونطاقات"]
    ];
    const hit=rules.find(r=>r[0].test(q)); const cat=hit?hit[1]:"خدمات مصغرة"; const terms=hit?hit[2]:"خدمات مستقلة ومهارات وطلبات متنوعة";
    currentFilter=cat; $("#categoryFilter").value=cat; $("#searchInput").value=query; loadListings();
    const termsEnglish={"برمجة وتقنية":"website and app development","تصميم وإبداع":"graphic design and user experience","كتابة وترجمة":"writing, editing and translation","تسويق ومبيعات":"digital marketing and sales","وظائف عن بعد":"remote jobs and hiring","عقارات":"property for sale and rent","سيارات":"cars and vehicles","تعليم وتدريب":"courses, tutoring and training","مشاريع وأعمال":"projects and freelancer proposals","خدمات مصغرة":"freelance services","خدمات منزلية":"home maintenance and cleaning","صحة ولياقة":"fitness and wellness","تصوير وفيديو":"photography and video editing","استشارات وأعمال":"business consulting","خدمات قانونية":"legal services and contracts","خدمات مالية ومحاسبة":"accounting and finance","موارد بشرية":"recruitment and human resources","فعاليات ومناسبات":"events and event planning","منتجات رقمية":"digital products and templates","أمن سيبراني":"cybersecurity","استضافة ودومينات":"web hosting and domains"};
    const catEnglish={"برمجة وتقنية":"Technology","تصميم وإبداع":"Design & Creative","كتابة وترجمة":"Writing & Translation","تسويق ومبيعات":"Marketing & Sales","وظائف عن بعد":"Remote Jobs","عقارات":"Real Estate","سيارات":"Cars","تعليم وتدريب":"Education & Training","مشاريع وأعمال":"Projects & Business","خدمات مصغرة":"Microservices","خدمات منزلية":"Home Services","صحة ولياقة":"Health & Fitness","تصوير وفيديو":"Photo & Video","استشارات وأعمال":"Business Consulting","خدمات قانونية":"Legal Services","خدمات مالية ومحاسبة":"Finance & Accounting","موارد بشرية":"Human Resources","فعاليات ومناسبات":"Events","منتجات رقمية":"Digital Products","أمن سيبراني":"Cybersecurity","استضافة ودومينات":"Hosting & Domains"};
    const msg=currentLang==="en"?`Best matching category: ${catEnglish[cat]||cat}. Try these related terms: ${termsEnglish[cat]||terms}. You can refine your search or choose another category.`:`أقرب مجال لطلبك: ${cat}. جرّب البحث بالكلمات: ${terms}. يمكنك تعديل كلمات البحث أو اختيار قسم آخر.`;
    $("#assistantResult").textContent=msg; $("#listings").scrollIntoView({behavior:"smooth"});
  }
  function wire(){
    $("#year").textContent=new Date().getFullYear();
    initPhoneInputs();
    const drawer=$("#sideDrawer"), backdrop=$("#drawerBackdrop");
    const drawerOpen=()=>{drawer.classList.add("open");backdrop.classList.add("open");$("#menuToggle").setAttribute("aria-expanded","true");};
    const drawerClose=()=>{drawer.classList.remove("open");backdrop.classList.remove("open");$("#menuToggle").setAttribute("aria-expanded","false");};
    $("#mobilePost").onclick=()=>openPostForAccount(catalogMode==="products"?"منتج للبيع":catalogMode==="freelance"?(catalogListingType||"خدمة"):"");$("#mobileAccount").onclick=()=>{if(session){fillProfileForm();show("accountDialog");}else{setAuthMode("login");show("authDialog");}};
    $("#menuToggle").onclick=drawerOpen; $("#drawerClose").onclick=drawerClose; backdrop.onclick=drawerClose;
    drawer.querySelectorAll("a").forEach(a=>a.addEventListener("click",drawerClose));
    $("#drawerCategoriesToggle").onclick=()=>{const sub=$("#drawerCategories");sub.classList.toggle("hidden");$("#drawerCategoriesToggle").setAttribute("aria-expanded",String(!sub.classList.contains("hidden")));};
    $$('[data-category-link]').forEach(a=>a.onclick=e=>{e.preventDefault();const category=a.dataset.categoryLink;if(category==="منتجات")openCatalog("products");else if(arabOnlineCategories.has(category))openCatalog("freelance",category);else{closeCatalog();currentFilter=category;$("#categoryFilter").value=currentFilter;loadListings();$("#listings").scrollIntoView({behavior:"smooth"});}});
    $$('[data-open-catalog]').forEach(a=>a.onclick=e=>{e.preventDefault();openCatalog(a.dataset.openCatalog);});
    $$('[data-show-all-listings]').forEach(a=>a.onclick=e=>{e.preventDefault();openCatalog("freelance");});
    $("#catalogPageClose").onclick=closeCatalog;$("#mobilePageClose").onclick=closeCatalog;$("#mobileHome").onclick=e=>{e.preventDefault();closeCatalog();};
    $("#mobileProducts").onclick=e=>{e.preventDefault();openCatalog("products");};$("#mobileFreelance").onclick=e=>{e.preventDefault();openCatalog("freelance");};
    $("#catalogPagePost").onclick=()=>openPostForAccount(catalogMode==="products"?"منتج للبيع":catalogListingType||"خدمة");
    $("#catalogChips").onclick=e=>{const b=e.target.closest("[data-catalog-category]");if(!b)return;currentFilter=b.dataset.catalogCategory||"";$("#categoryFilter").value=currentFilter;buildCatalogChips();loadListings();};
    $("#catalogTypeTabs").onclick=e=>{const b=e.target.closest("[data-catalog-type]");if(!b)return;catalogListingType=b.dataset.catalogType;buildCatalogChips();loadListings();};
    $("#catalogSearch").oninput=()=>{clearTimeout(catalogSearchTimer);catalogSearchTimer=setTimeout(loadListings,220);};
    $("#drawerLogin").onclick=()=>{drawerClose(); if(session){fillProfileForm();show("accountDialog");}else{setAuthMode("login");show("authDialog");}};
    $("#drawerFeedback").onclick=()=>{drawerClose();if(session)show("feedbackDialog");else{setAuthMode("login");show("authDialog");}};
    $("#drawerPost").onclick=()=>{drawerClose();openPostForAccount();};
    $("#themeToggle").onclick=toggleTheme; $("#themeTopToggle").onclick=toggleTheme;$("#adminThemeToggle").onclick=toggleTheme;
    try{if(localStorage.getItem("wasla-theme")==="dark")document.body.classList.add("dark");}catch(e){}
    ["#themeToggle"].forEach(sel=>{const b=$(sel);if(b)b.textContent=document.body.classList.contains("dark")?"☀ الوضع النهاري":"☾ الوضع الليلي";});
    if($("#adminThemeToggle"))$("#adminThemeToggle").textContent=document.body.classList.contains("dark")?"☀ الوضع النهاري":"☾ الوضع الليلي";
    $("#themeTopToggle").textContent=document.body.classList.contains("dark")?"☀":"☾";
    try{const requestedLang=new URLSearchParams(window.location.search).get("lang");translatePage(requestedLang==="en"||(!requestedLang&&localStorage.getItem("wasla-language")==="en")?"en":"ar");}catch(e){translatePage("ar");}
    $("#langBtn").onclick=()=>{const next=currentLang==="ar"?"en":"ar",mode=catalogMode,filter=currentFilter,type=catalogListingType;translatePage(next);if(mode){catalogListingType=type;openCatalog(mode,filter,true);}};
    $("#drawerHome").onclick=e=>{if(catalogMode){e.preventDefault();closeCatalog();}};
    window.addEventListener("load",()=>setTimeout(()=>$("#pageLoader")?.classList.add("done"),650));
    $("#assistantForm").onsubmit=e=>{e.preventDefault();assistantSuggest($("#assistantQuery").value.trim());};
    $("#assistantTop").onclick=()=>{document.querySelector("#assistant").scrollIntoView({behavior:"smooth"});};
    $("#drawerAssistant").onclick=()=>{drawerClose();};
    $$('[data-preset]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();openCatalog("freelance",a.dataset.preset);}));
    if($("#authOpen")) $("#authOpen").onclick=()=>{setAuthMode("login");show("authDialog");};
    $$('[data-eye]').forEach(btn=>btn.addEventListener('click',()=>{const input=$('#'+btn.dataset.eye);input.type=input.type==='password'?'text':'password';btn.textContent=input.type==='password'?'◉':'◎';btn.setAttribute('aria-label',input.type==='password'?'إظهار كلمة المرور':'إخفاء كلمة المرور');}));
    $("#heroPost").onclick=()=>openPostForAccount();
    if($("#featurePost")) $("#featurePost").onclick=()=>openPostForAccount();
    if($("#postOpen")) $("#postOpen").onclick=()=>openPostForAccount();
    $("#ctaSignup").onclick=()=>{setAuthMode("signup");show("authDialog");};
    if($("#accountBtn")) $("#accountBtn").onclick=()=>{if(session){fillProfileForm();show("accountDialog");}else{setAuthMode("login");show("authDialog");}};
    if($("#profileForm")) $("#profileForm").onsubmit=handleProfileSave;
    if($("#profileAvatar")) $("#profileAvatar").onchange=e=>{const file=e.target.files?.[0];if(file&&/^image\/(jpeg|png|webp)$/.test(file.type))$("#profilePreview").src=URL.createObjectURL(file);};
    if($("#headerPost")) $("#headerPost").onclick=()=>openPostForAccount();
    if($("#drawerAdmin")) $("#drawerAdmin").onclick=()=>{drawerClose();openAdmin();};
    $("#footerAuth").onclick=()=>{setAuthMode("login");show("authDialog");};
    $("#footerPost").onclick=()=>openPostForAccount();
    $("#authForm").onsubmit=handleAuth; $("#postForm").onsubmit=handlePost;$("#feedbackForm").onsubmit=handleFeedback;$("#postCategory").onchange=()=>{syncOtherCategory();syncPostType();};$("#postType").onchange=syncPostType;$("#postForm").addEventListener("reset",()=>setTimeout(()=>{syncOtherCategory();syncPostType();},0));
    $$('[data-auth-mode]').forEach(b=>b.onclick=()=>setAuthMode(b.dataset.authMode));
    $$('[data-close]').forEach(b=>b.onclick=()=>{if(b.dataset.close==='postDialog')editingListingId=null;close(b.dataset.close);});
    $("#signOut").onclick=async()=>{await supabase.auth.signOut();session=null;profile=null;updateHeader();close("accountDialog");toast("تم تسجيل الخروج.");};
    $("#adminOpen").onclick=()=>openAdmin("listings");
    $("#myListings").onclick=()=>{close("accountDialog");openMyListings();};
    $("#myListingsBox").onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.edit)editMyListing(b.dataset.edit);if(b.dataset.remove)removeMyListing(b.dataset.remove);};
    $("#refreshListings").onclick=loadListings;
    const showProducts=()=>openCatalog("products");
    $("#browseProducts").onclick=showProducts;
    $("#postProduct").onclick=()=>openPostForAccount("منتج للبيع");
    $("#postType").onchange=syncPostType;
    $("#sortListings").onchange=loadListings;
    $("#myFavorites").onclick=openFavorites;
    $("#listingGrid").onclick=e=>{const b=e.target.closest("[data-favorite]");if(b)toggleFavorite(b.dataset.favorite);};
    $("#catalogGrid").onclick=e=>{const b=e.target.closest("[data-favorite]");if(b)toggleFavorite(b.dataset.favorite);};
    $("#searchForm").onsubmit=e=>{e.preventDefault();currentFilter=$("#categoryFilter").value;loadListings();};
    $("#categoryFilter").onchange=e=>{currentFilter=e.target.value;loadListings();};
    $$('[data-search]').forEach(b=>b.onclick=()=>{$("#searchInput").value=b.dataset.search;currentFilter="";$("#categoryFilter").value="";loadListings();});
    $$(".category-card").forEach(b=>b.onclick=()=>{currentFilter=b.dataset.category;$("#categoryFilter").value=currentFilter;$("#listings").scrollIntoView({behavior:"smooth"});loadListings();});
    $("#adminListings").onclick=e=>{const a=e.target.closest("button");if(!a)return;if(a.dataset.approve)adminAction(a.dataset.approve,{status:"active"});if(a.dataset.reject)adminAction(a.dataset.reject,{status:"rejected"});if(a.dataset.delete&&confirm("حذف الإعلان وصورته نهائيًا؟"))adminAction(a.dataset.delete,{},true);};
    $("#adminDialog").addEventListener("click",async e=>{
      const tab=e.target.closest("[data-admin-view]");if(tab){setAdminView(tab.dataset.adminView);return;}
      const saveCat=e.target.closest("[data-category-save]");if(saveCat){const row=saveCat.closest("[data-category]");const result=await supabase.from("categories").update({name:row.querySelector("[data-cat-name]").value.trim(),description:row.querySelector("[data-cat-description]").value.trim()||null,is_active:row.querySelector("[data-cat-active]").checked}).eq("id",saveCat.dataset.categorySave);if(result.error)toast(result.error.message);else{toast(adminCopy("تم حفظ القسم.","Category saved."));await fillCategories();loadAdminCategories();}return;}
      const deleteCat=e.target.closest("[data-category-delete]");if(deleteCat){if(!confirm(adminCopy("حذف هذا القسم؟","Delete this category?")))return;const result=await supabase.from("categories").delete().eq("id",deleteCat.dataset.categoryDelete);if(result.error)toast(result.error.message);else{toast(adminCopy("تم حذف القسم.","Category deleted."));await fillCategories();loadAdminCategories();}return;}
      const role=e.target.closest("[data-user-role]");if(role){const result=await supabase.from("profiles").update({role:role.dataset.nextRole}).eq("id",role.dataset.userRole);if(result.error)toast(result.error.message);else{toast(adminCopy("تم تحديث صلاحية الحساب.","Account role updated."));loadAdminUsers();}return;}
      const userDelete=e.target.closest("[data-user-delete]");if(userDelete){if(!confirm("سيُحذف الحساب وملفه وإعلاناته ورسائله نهائيًا. هل تريد المتابعة؟"))return;try{const paths=(await collectStorageFiles()).filter(path=>path.startsWith(userDelete.dataset.userDelete+"/"));if(paths.length){const removed=await supabase.storage.from("wasla-listing-images").remove(paths);if(removed.error)throw removed.error;}const result=await supabase.rpc("admin_delete_user",{target_user_id:userDelete.dataset.userDelete});if(result.error)throw result.error;toast("تم حذف الحساب وبياناته.");loadAdminUsers();}catch(err){toast("تعذر حذف الحساب: "+(err.message||err));}return;}
      const report=e.target.closest("[data-report-save]");if(report){const status=report.closest(".admin-row").querySelector("[data-report-status]").value;const result=await supabase.from("reports").update({status}).eq("id",report.dataset.reportSave);if(result.error)toast(result.error.message);else{toast(adminCopy("تم تحديث البلاغ.","Report updated."));loadAdminReports();}return;}
      const reportDelete=e.target.closest("[data-report-delete]");if(reportDelete){const result=await supabase.from("reports").delete().eq("id",reportDelete.dataset.reportDelete);if(result.error)toast(result.error.message);else loadAdminReports();return;}
      const feedbackSave=e.target.closest("[data-feedback-save]");if(feedbackSave){const status=feedbackSave.closest(".admin-row").querySelector("[data-feedback-status]").value;const result=await supabase.from("feedback").update({status}).eq("id",feedbackSave.dataset.feedbackSave);if(result.error)toast(result.error.message);else loadAdminFeedback();return;}
      const feedbackDelete=e.target.closest("[data-feedback-delete]");if(feedbackDelete){const result=await supabase.from("feedback").delete().eq("id",feedbackDelete.dataset.feedbackDelete);if(result.error)toast(result.error.message);else loadAdminFeedback();return;}
      const storageDelete=e.target.closest("[data-storage-delete]");if(storageDelete){if(!confirm("هل تريد حذف هذا الملف نهائيًا؟"))return;const result=await supabase.storage.from("wasla-listing-images").remove([storageDelete.dataset.storageDelete]);if(result.error)toast(result.error.message);else loadAdminFiles();return;}
      const message=e.target.closest("[data-message-delete]");if(message){const result=await supabase.from("messages").delete().eq("id",message.dataset.messageDelete);if(result.error)toast(result.error.message);else loadAdminMessages();return;}
      const favorite=e.target.closest("[data-favorite-delete]");if(favorite){const result=await supabase.from("favorites").delete().eq("user_id",favorite.dataset.favoriteDelete).eq("listing_id",favorite.dataset.listingId);if(result.error)toast(result.error.message);else loadAdminFavorites();}
    });

    window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstallPrompt=e;});
    $("#installButton").onclick=async()=>{if(deferredInstallPrompt){deferredInstallPrompt.prompt();const choice=await deferredInstallPrompt.userChoice;$("#installStatus").textContent=choice.outcome==="accepted"?"تم قبول تثبيت وصلة.":"تم إلغاء التثبيت. يمكنك المحاولة لاحقًا من قائمة المتصفح.";deferredInstallPrompt=null;}else{$("#installStatus").textContent="إذا كان متصفحك يدعم التثبيت، افتح قائمة المتصفح واختر Install app أو Add to Home Screen ثم وافق.";}};
    if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(err=>console.warn("Service worker:",err)));
  }
  function bootBackend(){
    if(backendStarted||!window.supabase||!C.SUPABASE_URL||!C.SUPABASE_ANON_KEY)return;
    backendStarted=true;
    try{
      supabase=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});ready=true;
      const timeout=new Promise((_,reject)=>setTimeout(()=>reject(new Error("Backend connection timed out")),3500));
      Promise.race([supabase.auth.getSession(),timeout]).then(async({data})=>{
        session=data.session;await refreshProfile();await loadFavorites();await loadListings();
        supabase.auth.onAuthStateChange(async(_event,s)=>{session=s;await refreshProfile();await loadFavorites();await loadListings();});
      }).catch(err=>{console.warn("Backend is slow or unavailable:",err);const status=$("#listingStatus");if(status)status.textContent="الخدمة بطيئة مؤقتًا. يمكنك تصفح الموقع والمحاولة مجددًا.";});
    }catch(err){console.warn("Backend initialization failed:",err);backendStarted=false;}
  }
  function loadSupabase(){
    if(window.supabase){bootBackend();return;}
    const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";script.async=true;
    script.onload=bootBackend;script.onerror=()=>{const status=$("#listingStatus");if(status)status.textContent="تعذر الاتصال بالخدمة الآن. يمكنك تصفح الموقع.";};document.head.appendChild(script);
    setTimeout(()=>{if(!window.supabase){const status=$("#listingStatus");if(status)status.textContent="الخدمة بطيئة حاليًا. يمكنك تصفح الموقع.";}},3500);
  }
  async function init(){wire();initPhoneInputs();fillCategories().catch(err=>console.warn("Categories could not be loaded yet:",err));loadSupabase();}
  init();
})();
