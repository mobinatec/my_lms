# Codesazan v6.1.5.12 — Security / RBAC Admin Lock

## هدف
جلوگیری قطعی از دسترسی کاربران عادی، مدرس، کارمند یا عضو تیم به namespace پنل مدیریت و جلوگیری از اعتماد فرانت‌اند به نقش ذخیره‌شده در sessionStorage.

## تغییرات
- `backend/src/middlewares/adminAuth.js`
  - تمام مسیرهای `/api/admin/*` اکنون فقط برای کاربری با `role=admin` قابل دسترسی هستند.
  - داشتن permission، `*` یا نقش‌های غیر admin به‌تنهایی دیگر برای عبور از `adminAuth` کافی نیست.
- `backend/src/modules/admin/auth.routes.js`
  - endpoint جدید `GET /api/admin/auth/me` برای اعتبارسنجی نشست واقعی مدیریت اضافه شد.
- `frontend/src/api/client.js`
  - `getAdminSession()` برای بررسی نشست مدیریت اضافه شد.
- `frontend/src/pages/Admin.jsx`
  - نقش ذخیره‌شده در `sessionStorage` دیگر به‌عنوان منبع اعتماد استفاده نمی‌شود.
  - هنگام ورود به `/admin`، توکن مدیریت از backend اعتبارسنجی می‌شود.
  - نشست جعلی/منقضی پاک شده و کاربر به فرم ورود مدیر برمی‌گردد.

## نتیجه امنیتی
- ثبت‌نام عادی همچنان `role=user` می‌سازد.
- حساب‌های `employee`, `teacher`, `team` و `user` نمی‌توانند با توکن خود به `/api/admin/*` دسترسی بگیرند.
- تنها مسیر ورود به پنل مدیریت، احراز هویت اختصاصی مدیر با `ADMIN_PASSWORD`/`ADMIN_PASSWORD_HASH` است.
- حتی اگر کسی `sessionStorage` مرورگر را دستکاری کند، backend دسترسی را رد می‌کند.

## نکته مهم
این تغییر دسترسی به پنل مدیریت را عمداً فقط برای `admin` نگه می‌دارد. APIهای اختصاصی مدرس و کارمند (`/api/learning/teacher` و `/api/employee`) همچنان از مسیرهای خودشان استفاده می‌کنند.

## Verification
- فایل‌های backend با `node --check` بررسی شدند.
- در محیط ساخت ZIP، `node_modules` نصب‌شده وجود نداشت؛ بنابراین `npm test` و `npm run build` در این محیط اجرا نشدند. این موضوع در گزارش تحویل لحاظ شده و ادعای build/runtime verification نشده است.
