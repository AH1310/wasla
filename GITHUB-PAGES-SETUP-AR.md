# نشر وصلة WASLA على GitHub Pages

## الخطوات
1. أنشئ أو افتح المستودع `AH1310/wasla`.
2. ارفع **محتويات** مجلد `wasla/` إلى جذر المستودع (يجب أن يكون `index.html` في الجذر، وليس داخل مجلد).
3. اذهب إلى **Settings → Pages**.
4. في **Build and deployment** اختر:
   - Source: **Deploy from a branch**
   - Branch: **main**
   - Folder: **/(root)**
5. اضغط **Save** وانتظر دقيقة أو دقيقتين.

## الدومين الخاص
- في **Settings → Pages → Custom domain** اكتب `wasla.ah13-ar.com` ثم فعّل **Enforce HTTPS**.
- عند مزود الدومين أضف سجل CNAME يشير `wasla` إلى `ah1310.github.io`.
- لا تحتاج ملف CNAME داخل المستودع إذا أضفت الدومين من واجهة GitHub.

## ملاحظات
- ملف `.nojekyll` موجود لتعطيل معالجة Jekyll.
- لا توجد خطوة Build ولا GitHub Actions.
- المسارات كلها نسبية، لذا يعمل الموقع على رابط GitHub Pages وعلى الدومين الخاص.
- تأكد من إضافة الدومين إلى Redirect URLs في Supabase.
